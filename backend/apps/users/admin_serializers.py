"""
MVC ROLE: SERIALIZER — the admin's full view of one customer account.

Lives outside serializers.py because it composes the order serializers, which
themselves import from serializers.py (AddressSerializer).
"""
from decimal import Decimal

from rest_framework import serializers

from apps.orders.models import Order
from apps.orders.serializers import (
    ORDER_ITEM_PREFETCH, OrderSerializer, item_image_url, item_variant_label,
)
from .serializers import AddressSerializer, AdminUserSerializer


class AdminCustomerDetailSerializer(AdminUserSerializer):
    """Profile + saved addresses + full order history + what they bought."""
    avatar_url = serializers.SerializerMethodField()
    addresses = serializers.SerializerMethodField()
    orders = serializers.SerializerMethodField()
    purchased_products = serializers.SerializerMethodField()
    stats = serializers.SerializerMethodField()

    class Meta(AdminUserSerializer.Meta):
        fields = [
            'id', 'email', 'first_name', 'last_name', 'phone', 'role', 'is_active',
            'date_joined', 'avatar_url', 'addresses', 'stats', 'purchased_products', 'orders',
        ]

    def _orders(self, user):
        # Cached so stats, orders and purchases share one set of queries.
        if not hasattr(self, '_order_cache'):
            self._order_cache = list(
                user.orders.order_by('-created_at')
                .select_related('user', 'shipping_address')
                .prefetch_related(*ORDER_ITEM_PREFETCH, 'returns', 'status_history__changed_by')
            )
        return self._order_cache

    def _bought_items(self, user):
        return [
            (order, item)
            for order in self._orders(user) if order.status in Order.REVENUE_STATUSES
            for item in order.items.all()
        ]

    def get_avatar_url(self, user):
        request = self.context.get('request')
        if user.avatar and request:
            return request.build_absolute_uri(user.avatar.url)
        return None

    def get_addresses(self, user):
        saved = user.addresses.filter(is_deleted=False).order_by('-is_default', 'id')
        return AddressSerializer(saved, many=True).data

    def get_orders(self, user):
        return OrderSerializer(self._orders(user), many=True, context=self.context).data

    def get_purchased_products(self, user):
        """One row per product variant, newest purchase first."""
        request = self.context.get('request')
        rows = {}
        for order, item in self._bought_items(user):
            row = rows.get(item.variant_id)
            if row is None:
                row = rows[item.variant_id] = {
                    'variant': item.variant_id,
                    'name': item.product_name,
                    'sku': item.sku,
                    'variant_label': item_variant_label(item),
                    'product_slug': item.variant.product.slug,
                    'image_url': item_image_url(item, request),
                    'quantity': 0,
                    'total_spent': Decimal('0'),
                    'last_ordered_at': order.created_at,
                }
            row['quantity'] += item.quantity
            row['total_spent'] += item.total_price
        return [{**row, 'total_spent': f"{row['total_spent']:.2f}"} for row in rows.values()]

    def get_stats(self, user):
        orders = self._orders(user)
        spent = sum((o.total_amount for o in orders if o.status in Order.REVENUE_STATUSES), Decimal('0'))
        return {
            'order_count': len(orders),
            'total_spent': f'{spent:.2f}',
            'items_bought': sum(item.quantity for _, item in self._bought_items(user)),
        }
