"""
MVC ROLE: SERIALIZER — shapes Order data for both list and detail API responses.
DESIGN PATTERN: Two-speed serialization (compact list vs full detail)

WHY TWO ORDER SERIALIZERS?
---------------------------
OrderListSerializer — used by GET /orders/ (many=True)
  Returns only the fields needed for an order list table:
  id, order_number, status, payment_method, payment_status, total_amount, item_count, created_at
  Fetching full item + status_history data for 50 orders in a list would
  create N+1 queries and return megabytes of JSON nobody reads in a list view.

OrderSerializer — used by GET /orders/{order_number}/ (single object)
  Returns everything: items, status_history, shipping_address (nested).
  The detail page renders the full timeline and line-item breakdown.

SERIALIZER COMPOSITION (nested serializers):
  OrderSerializer embeds:
    OrderItemSerializer     → line items with snapshot product_name + sku
    OrderStatusHistorySerializer → full audit trail for the tracking timeline
    AddressSerializer       → the shipping address fields the UI shows

WHY SNAPSHOT FIELDS MATTER IN THE SERIALIZER:
  OrderItemSerializer exposes product_name and sku from OrderItem columns
  (not from variant.product.name). This is correct — we want the name
  that was current at order time, not today's name.

INPUT SERIALIZERS (write-only validators):
  PlaceOrderSerializer validates: shipping_address_id, payment_method, notes.
  UpdateOrderStatusSerializer validates the status transition (choices list).
  These never serialize model instances — they just validate POST/PATCH bodies.
"""
from rest_framework import serializers
from apps.users.serializers import AddressSerializer
from .models import Order, OrderItem, OrderStatusHistory, OrderReturn


def item_image_url(item, request=None):
    """Best photo for a line item: the bought variant's, else the product's primary."""
    images = list(item.variant.product.images.all())
    if not images:
        return None
    best = next((i for i in images if i.variant_id == item.variant_id), None) \
        or next((i for i in images if i.is_primary), images[0])
    url = best.image.url
    return request.build_absolute_uri(url) if request else url


def item_variant_label(item):
    """'Color: Red, Size: M' — empty for simple products."""
    values = sorted(item.variant.attribute_values.all(), key=lambda v: v.attribute.name)
    return ', '.join(f'{v.attribute.name}: {v.value}' for v in values)


# Prefetch list every queryset serialising line items must use to avoid N+1.
ORDER_ITEM_PREFETCH = (
    'items__variant__product__images',
    'items__variant__attribute_values__attribute',
)


def order_customer(order, request=None):
    """Who placed the order. The email goes only to admins and the customer."""
    data = {'id': order.user_id, 'name': order.user.get_full_name()}
    viewer = getattr(request, 'user', None)
    if viewer and (viewer.id == order.user_id or getattr(viewer, 'role', None) == 'admin'):
        data['email'] = order.user.email
    return data


class OrderItemSerializer(serializers.ModelSerializer):
    image_url = serializers.SerializerMethodField()
    variant_label = serializers.SerializerMethodField()
    product_slug = serializers.CharField(source='variant.product.slug', read_only=True)

    class Meta:
        model = OrderItem
        fields = [
            'id', 'variant', 'product_name', 'product_slug', 'variant_label', 'image_url',
            'sku', 'quantity', 'unit_price', 'total_price',
        ]

    def get_image_url(self, obj):
        return item_image_url(obj, self.context.get('request'))

    def get_variant_label(self, obj):
        return item_variant_label(obj)


class OrderStatusHistorySerializer(serializers.ModelSerializer):
    changed_by_name = serializers.CharField(source='changed_by.get_full_name', read_only=True)

    class Meta:
        model = OrderStatusHistory
        fields = ['old_status', 'new_status', 'note', 'changed_by_name', 'changed_at']


# ── Return serializers ───────────────────────────────────────────────────────
# Same Read/Write split as the order serializers above:
#   OrderReturnSerializer  → read DTO (embeds *_display labels for the UI)
#   CreateReturnSerializer → write validator for the customer's POST
#   ResolveReturnSerializer→ write validator for the staff PATCH (status workflow)
# read_only_fields on OrderReturnSerializer stop a customer from setting their
# own status/admin_note — those are driven only through OrderService.
class OrderReturnSerializer(serializers.ModelSerializer):
    kind_display = serializers.CharField(source='get_kind_display', read_only=True)
    reason_display = serializers.CharField(source='get_reason_display', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    order_number = serializers.CharField(source='order.order_number', read_only=True)
    customer_name = serializers.CharField(source='order.user.get_full_name', read_only=True)

    class Meta:
        model = OrderReturn
        fields = [
            'id', 'order', 'order_number', 'customer_name', 'kind', 'kind_display', 'reason', 'reason_display',
            'status', 'status_display', 'customer_note', 'admin_note',
            'created_at', 'resolved_at',
        ]
        read_only_fields = ['status', 'admin_note', 'resolved_at']


class CreateReturnSerializer(serializers.Serializer):
    kind = serializers.ChoiceField(choices=['return', 'refund', 'exchange'])
    reason = serializers.ChoiceField(choices=[
        'wrong_size', 'damaged', 'wrong_item', 'not_as_described', 'changed_mind', 'other',
    ])
    customer_note = serializers.CharField(required=False, default='', allow_blank=True)


class ResolveReturnSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=['approved', 'rejected', 'completed'])
    admin_note = serializers.CharField(required=False, default='', allow_blank=True)


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    status_history = OrderStatusHistorySerializer(many=True, read_only=True)
    shipping_address = AddressSerializer(read_only=True)
    returns = OrderReturnSerializer(many=True, read_only=True)
    customer = serializers.SerializerMethodField()

    def get_customer(self, obj):
        return order_customer(obj, self.context.get('request'))

    class Meta:
        model = Order
        fields = [
            'id', 'customer', 'order_number', 'status', 'payment_method', 'payment_status',
            'subtotal', 'shipping_cost', 'discount_amount', 'total_amount',
            'coupon_code', 'shipping_address', 'notes',
            'estimated_delivery', 'rider_name', 'tracking_note',
            'items', 'status_history', 'returns', 'created_at', 'updated_at',
        ]


class OrderListSerializer(serializers.ModelSerializer):
    """Compact serializer for order list views."""
    item_count = serializers.SerializerMethodField()
    items = OrderItemSerializer(many=True, read_only=True)
    customer = serializers.SerializerMethodField()

    class Meta:
        model = Order
        fields = [
            'id', 'order_number', 'status', 'payment_method', 'payment_status',
            'total_amount', 'item_count', 'created_at',
            'customer', 'items', 'estimated_delivery', 'rider_name',
        ]

    def get_item_count(self, obj):
        return len(obj.items.all())

    def get_customer(self, obj):
        return order_customer(obj, self.context.get('request'))


class PlaceOrderSerializer(serializers.Serializer):
    shipping_address_id = serializers.IntegerField()
    payment_method = serializers.ChoiceField(choices=['cod', 'easypaisa', 'card'])
    notes = serializers.CharField(required=False, default='', allow_blank=True)


class UpdateOrderStatusSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=[
        'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded'
    ])
    note = serializers.CharField(required=False, default='', allow_blank=True)
    rider_name = serializers.CharField(required=False, default='', allow_blank=True)
    tracking_note = serializers.CharField(required=False, default='', allow_blank=True)
