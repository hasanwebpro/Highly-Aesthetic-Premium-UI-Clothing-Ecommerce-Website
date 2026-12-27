"""
Admin category management — separate from the public CategoryListView, which
shows only active top-level categories.
"""
from django.db.models import Count, ProtectedError
from django.utils.text import slugify
from rest_framework import generics, serializers, status
from rest_framework.response import Response

from core.permissions import IsAdmin
from .models import Category


def unique_category_slug(name):
    base = slugify(name)[:110] or 'category'
    slug, n = base, 2
    while Category.objects.filter(slug=slug).exists():
        slug, n = f'{base}-{n}', n + 1
    return slug


class CategoryAdminSerializer(serializers.ModelSerializer):
    product_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = Category
        fields = ['id', 'name', 'slug', 'is_active', 'sort_order', 'product_count']
        # The slug is the storefront URL: set once on create, stable on rename.
        read_only_fields = ['id', 'slug']

    def create(self, validated_data):
        validated_data['slug'] = unique_category_slug(validated_data['name'])
        return super().create(validated_data)


class CategoryAdminListView(generics.ListCreateAPIView):
    """GET/POST /api/v1/products/categories/manage/  [Admin]"""
    serializer_class = CategoryAdminSerializer
    permission_classes = [IsAdmin]
    pagination_class = None  # a store has tens of categories, not thousands

    def get_queryset(self):
        return Category.objects.annotate(product_count=Count('products')).order_by('sort_order', 'name')


class CategoryAdminDetailView(generics.RetrieveUpdateDestroyAPIView):
    """GET/PATCH/DELETE /api/v1/products/categories/manage/{id}/  [Admin]"""
    serializer_class = CategoryAdminSerializer
    permission_classes = [IsAdmin]
    queryset = Category.objects.annotate(product_count=Count('products'))

    def destroy(self, request, *args, **kwargs):
        try:
            self.get_object().delete()
        except ProtectedError:
            return Response(
                {'message': 'This category still has products. Move or delete them first, or hide the category instead.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        return Response(status=status.HTTP_204_NO_CONTENT)
