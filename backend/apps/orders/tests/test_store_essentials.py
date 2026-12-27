"""
Delivery fee on checkout, admin category management and return resolution.
"""
from decimal import Decimal

import pytest

from apps.cart.models import Cart, CartItem
from apps.inventory.models import Inventory
from apps.orders.models import Order, OrderReturn
from apps.products.models import Category, Product, ProductVariant
from apps.site_settings.models import SiteSettings
from apps.users.models import User

pytestmark = pytest.mark.django_db


def make_variant(price):
    seller = User.objects.create_user(
        email='seller@example.com', password='SellerPass123!',
        first_name='Test', last_name='Seller', role='seller',
    )
    category = Category.objects.create(name='Men', slug='men')
    product = Product.objects.create(
        category=category, created_by=seller, name='Kurta', slug='kurta',
        base_price=Decimal(price), is_published=True,
    )
    variant = ProductVariant.objects.create(product=product, sku='KURTA-1')
    Inventory.objects.update_or_create(variant=variant, defaults={'quantity_on_hand': 50})
    return variant


def place_order(auth_client, user, address, price):
    cart = Cart.objects.create(user=user)
    CartItem.objects.create(cart=cart, variant=make_variant(price), quantity=1, unit_price=Decimal(price))
    return auth_client.post('/api/v1/orders/place/', {
        'shipping_address_id': address.id, 'payment_method': 'cod',
    })


class TestDeliveryFee:
    @pytest.fixture(autouse=True)
    def shipping_settings(self):
        settings_row = SiteSettings.get_solo()
        settings_row.free_delivery_threshold = 3000
        settings_row.delivery_fee = 250
        settings_row.save()

    def test_small_order_is_charged_the_delivery_fee(self, auth_client, customer_user, customer_address):
        response = place_order(auth_client, customer_user, customer_address, '1000.00')

        assert response.status_code == 201, response.data
        assert Decimal(response.data['shipping_cost']) == Decimal('250')
        assert Decimal(response.data['total_amount']) == Decimal('1250')

    def test_order_at_the_threshold_ships_free(self, auth_client, customer_user, customer_address):
        response = place_order(auth_client, customer_user, customer_address, '3000.00')

        assert response.status_code == 201, response.data
        assert Decimal(response.data['shipping_cost']) == Decimal('0')
        assert Decimal(response.data['total_amount']) == Decimal('3000')


class TestCategoryManagement:
    URL = '/api/v1/products/categories/manage/'

    def test_admin_creates_a_category_with_a_generated_slug(self, admin_client):
        response = admin_client.post(self.URL, {'name': 'Winter Shawls'})

        assert response.status_code == 201, response.data
        assert response.data['slug'] == 'winter-shawls'

    def test_duplicate_name_still_gets_a_unique_slug(self, admin_client):
        admin_client.post(self.URL, {'name': 'Kids'})
        response = admin_client.post(self.URL, {'name': 'Kids'})

        assert response.status_code == 201
        assert response.data['slug'] == 'kids-2'

    def test_admin_renames_and_hides_a_category(self, admin_client):
        category = Category.objects.create(name='Old', slug='old')

        response = admin_client.patch(f'{self.URL}{category.id}/', {'name': 'New', 'is_active': False})

        assert response.status_code == 200
        category.refresh_from_db()
        assert (category.name, category.is_active) == ('New', False)

    def test_deleting_a_category_with_products_is_refused(self, admin_client):
        variant = make_variant('100.00')

        response = admin_client.delete(f'{self.URL}{variant.product.category_id}/')

        assert response.status_code == 400
        assert Category.objects.filter(pk=variant.product.category_id).exists()

    def test_customer_cannot_manage_categories(self, auth_client):
        assert auth_client.post(self.URL, {'name': 'X'}).status_code == 403


class TestReturnResolution:
    def test_admin_sees_who_asked_and_can_approve(self, admin_client, customer_user, customer_address):
        order = Order.objects.create(
            user=customer_user, order_number='ORD-R', status='delivered',
            shipping_address=customer_address, payment_method='cod',
            subtotal=100, total_amount=100,
        )
        ret = OrderReturn.objects.create(order=order, kind='return', reason='damaged')

        listed = admin_client.get('/api/v1/orders/returns/').data
        response = admin_client.patch(f'/api/v1/orders/returns/{ret.id}/', {'status': 'approved'})

        assert listed[0]['customer_name'] == 'Test Customer'
        assert response.status_code == 200
        assert response.data['status'] == 'approved'
