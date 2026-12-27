"""
Admin visibility into customers and what they bought:
GET /api/v1/auth/users/, GET /api/v1/auth/users/{id}/ and the customer/item
fields on the order endpoints.
"""
from decimal import Decimal

import pytest

from apps.orders.models import Order, OrderItem
from apps.products.models import (
    Attribute, AttributeValue, Category, Product, ProductImage,
    ProductVariant, VariantAttributeValue,
)
from apps.users.models import User

pytestmark = pytest.mark.django_db


@pytest.fixture
def variant():
    category = Category.objects.create(name='Men', slug='men')
    seller = User.objects.create_user(
        email='seller@example.com', password='SellerPass123!',
        first_name='Test', last_name='Seller', role='seller',
    )
    product = Product.objects.create(
        category=category, created_by=seller, name='Linen Kurta', slug='linen-kurta',
        base_price=Decimal('2500.00'), is_published=True,
    )
    ProductImage.objects.create(product=product, image='products/kurta.jpg', is_primary=True)
    variant = ProductVariant.objects.create(product=product, sku='KURTA-M')
    size = Attribute.objects.create(name='Size')
    medium = AttributeValue.objects.create(attribute=size, value='M')
    VariantAttributeValue.objects.create(variant=variant, attribute_value=medium)
    return variant


def make_order(user, address, variant, number, status, quantity=1):
    total = Decimal('2500.00') * quantity
    order = Order.objects.create(
        user=user, order_number=number, status=status, shipping_address=address,
        payment_method='cod', subtotal=total, total_amount=total,
    )
    OrderItem.objects.create(
        order=order, variant=variant, product_name='Linen Kurta', sku=variant.sku,
        quantity=quantity, unit_price=Decimal('2500.00'), total_price=total,
    )
    return order


@pytest.fixture
def orders(customer_user, customer_address, variant):
    return [
        make_order(customer_user, customer_address, variant, 'ORD-1', 'delivered', quantity=2),
        make_order(customer_user, customer_address, variant, 'ORD-2', 'confirmed'),
        make_order(customer_user, customer_address, variant, 'ORD-3', 'cancelled', quantity=5),
    ]


class TestAdminUserList:
    def test_each_user_has_order_count_and_spend_excluding_cancelled(self, admin_client, customer_user, orders):
        response = admin_client.get('/api/v1/auth/users/', {'role': 'customer'})

        assert response.status_code == 200
        [row] = response.data['results']
        assert row['id'] == customer_user.id
        assert row['order_count'] == 3
        assert Decimal(row['total_spent']) == Decimal('7500.00')

    def test_search_matches_email(self, admin_client, customer_user):
        response = admin_client.get('/api/v1/auth/users/', {'search': 'customer@'})

        assert [u['email'] for u in response.data['results']] == ['customer@example.com']

    def test_customer_cannot_list_users(self, auth_client):
        assert auth_client.get('/api/v1/auth/users/').status_code == 403


class TestAdminCustomerDetail:
    def test_returns_profile_addresses_orders_and_purchases(
        self, admin_client, customer_user, customer_address, orders,
    ):
        response = admin_client.get(f'/api/v1/auth/users/{customer_user.id}/')

        assert response.status_code == 200
        data = response.data
        assert data['email'] == 'customer@example.com'
        assert [a['city'] for a in data['addresses']] == ['Lahore']
        assert {o['order_number'] for o in data['orders']} == {'ORD-1', 'ORD-2', 'ORD-3'}
        assert data['stats']['order_count'] == 3
        assert data['stats']['items_bought'] == 3
        assert Decimal(data['stats']['total_spent']) == Decimal('7500.00')

        [bought] = data['purchased_products']
        assert bought['name'] == 'Linen Kurta'
        assert bought['variant_label'] == 'Size: M'
        assert bought['quantity'] == 3
        assert Decimal(bought['total_spent']) == Decimal('7500.00')
        assert bought['image_url'].endswith('/media/products/kurta.jpg')

    def test_customer_with_no_orders_has_empty_history(self, admin_client, customer_user):
        data = admin_client.get(f'/api/v1/auth/users/{customer_user.id}/').data

        assert data['orders'] == []
        assert data['purchased_products'] == []
        assert Decimal(data['stats']['total_spent']) == Decimal('0')

    def test_customer_cannot_read_another_profile(self, auth_client, admin_user):
        assert auth_client.get(f'/api/v1/auth/users/{admin_user.id}/').status_code == 403

    def test_patch_still_updates_the_account(self, admin_client, customer_user):
        response = admin_client.patch(f'/api/v1/auth/users/{customer_user.id}/', {'is_active': False})

        assert response.status_code == 200
        customer_user.refresh_from_db()
        assert customer_user.is_active is False


class TestAdminOrders:
    def test_list_identifies_the_customer_and_items(self, admin_client, customer_user, orders):
        response = admin_client.get('/api/v1/orders/')

        row = next(o for o in response.data if o['order_number'] == 'ORD-1')
        assert row['customer'] == {
            'id': customer_user.id, 'name': 'Test Customer', 'email': 'customer@example.com',
        }
        assert row['items'][0]['product_name'] == 'Linen Kurta'
        assert row['items'][0]['quantity'] == 2
        assert row['item_count'] == 1

    def test_detail_shows_item_image_and_variant(self, admin_client, orders):
        data = admin_client.get('/api/v1/orders/ORD-1/').data

        item = data['items'][0]
        assert item['variant_label'] == 'Size: M'
        assert item['image_url'].endswith('/media/products/kurta.jpg')
        assert data['customer']['email'] == 'customer@example.com'

    def test_seller_sees_the_customer_name_but_not_the_email(self, api_client, orders):
        api_client.force_authenticate(User.objects.get(role='seller'))

        row = api_client.get('/api/v1/orders/').data[0]

        assert row['customer']['name'] == 'Test Customer'
        assert 'email' not in row['customer']

