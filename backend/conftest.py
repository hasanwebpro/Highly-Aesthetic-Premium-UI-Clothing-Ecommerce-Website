import pytest
from django.core.cache import cache
from rest_framework.test import APIClient

from apps.users.models import Address, User


@pytest.fixture(autouse=True)
def clear_cache():
    """DRF throttling stores request counts in Django's cache, which isn't
    part of the DB transaction pytest-django rolls back between tests — left
    alone, an earlier test's throttled requests would bleed into the next
    test's quota. Reset before every test so each one starts unthrottled."""
    cache.clear()
    yield
    cache.clear()


@pytest.fixture
def api_client():
    return APIClient()


@pytest.fixture
def customer_user(db):
    return User.objects.create_user(
        email='customer@example.com',
        password='TestPass123!',
        first_name='Test',
        last_name='Customer',
        role='customer',
    )


@pytest.fixture
def admin_user(db):
    return User.objects.create_user(
        email='admin@example.com',
        password='AdminPass123!',
        first_name='Test',
        last_name='Admin',
        role='admin',
    )


@pytest.fixture
def customer_address(customer_user):
    return Address.objects.create(
        user=customer_user,
        label='Home',
        street='123 Test Street',
        city='Lahore',
        is_default=True,
    )


@pytest.fixture
def auth_client(api_client, customer_user):
    """An APIClient authenticated as customer_user via a real JWT."""
    from rest_framework_simplejwt.tokens import RefreshToken
    token = RefreshToken.for_user(customer_user).access_token
    api_client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')
    return api_client


@pytest.fixture
def admin_client(api_client, admin_user):
    """An APIClient authenticated as admin_user via a real JWT."""
    from rest_framework_simplejwt.tokens import RefreshToken
    token = RefreshToken.for_user(admin_user).access_token
    api_client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')
    return api_client
