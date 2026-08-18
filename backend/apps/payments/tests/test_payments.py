"""
Regression tests for the payment-verification fix.

Before this fix, InitiatePaymentView treated any non-redirect gateway
response as an immediately-confirmed payment — so an Easypaisa "payment"
(just a customer-typed transaction ID, never verified against anything)
marked the order 'paid' on the spot, and 'card' ran a fake sandbox charge
with raw card data. These tests pin down the corrected behaviour so it
can't silently regress: COD confirms immediately (nothing to verify), while
Easypaisa stays 'pending' until an admin explicitly confirms it, and 'card'
is not a selectable payment method at all until a real processor exists.
"""
import pytest
from apps.orders.models import Order
from apps.payments.models import PaymentTransaction
from apps.payments.strategies import PaymentStrategyFactory


def _make_order(customer_user, customer_address, payment_method='cod'):
    return Order.objects.create(
        user=customer_user,
        order_number=f'ORD-TEST-{payment_method.upper()}-001',
        subtotal=1000,
        total_amount=1000,
        shipping_address=customer_address,
        payment_method=payment_method,
    )


@pytest.mark.django_db
class TestInitiatePayment:
    def test_cod_marks_order_paid_immediately(self, auth_client, customer_user, customer_address):
        order = _make_order(customer_user, customer_address, 'cod')

        response = auth_client.post('/api/v1/payments/initiate/', {'order_number': order.order_number})

        assert response.status_code == 200
        order.refresh_from_db()
        assert order.payment_status == 'paid'

    def test_easypaisa_stays_pending_until_admin_confirms(self, auth_client, customer_user, customer_address):
        order = _make_order(customer_user, customer_address, 'easypaisa')

        response = auth_client.post('/api/v1/payments/initiate/', {
            'order_number': order.order_number,
            'transaction_ref': '123456789012',
        })

        assert response.status_code == 200
        order.refresh_from_db()
        # This is the core regression check: a customer-supplied transaction
        # ID alone must NEVER be enough to mark an order paid.
        assert order.payment_status == 'pending'

        transaction = PaymentTransaction.objects.get(order=order)
        assert transaction.status == 'pending'

    def test_card_is_not_an_available_payment_method(self):
        with pytest.raises(ValueError):
            PaymentStrategyFactory.get_strategy('card')


@pytest.mark.django_db
class TestConfirmPayment:
    def test_admin_can_confirm_a_pending_payment(self, admin_client, customer_user, customer_address):
        order = _make_order(customer_user, customer_address, 'easypaisa')
        assert order.payment_status == 'pending'

        response = admin_client.post(f'/api/v1/payments/{order.id}/confirm/')

        assert response.status_code == 200
        order.refresh_from_db()
        assert order.payment_status == 'paid'

    def test_non_admin_cannot_confirm_a_payment(self, auth_client, customer_user, customer_address):
        order = _make_order(customer_user, customer_address, 'easypaisa')

        response = auth_client.post(f'/api/v1/payments/{order.id}/confirm/')

        assert response.status_code == 403
        order.refresh_from_db()
        assert order.payment_status == 'pending'

    def test_cannot_confirm_an_already_paid_order(self, admin_client, customer_user, customer_address):
        order = _make_order(customer_user, customer_address, 'cod')
        order.payment_status = 'paid'
        order.save()

        response = admin_client.post(f'/api/v1/payments/{order.id}/confirm/')

        assert response.status_code == 400


@pytest.mark.django_db
class TestPaymentCallback:
    def test_callback_is_rejected_when_hash_key_not_configured(
        self, api_client, customer_user, customer_address, settings
    ):
        """Regression test for the spoofable callback: with no
        EASYPAISA_HASH_KEY configured (the default — see .env.production.example),
        the callback endpoint must refuse to touch order state at all,
        rather than trusting whatever a POST body claims."""
        settings.EASYPAISA_HASH_KEY = ''
        order = _make_order(customer_user, customer_address, 'easypaisa')
        PaymentTransaction.objects.create(
            order=order, gateway='easypaisa', transaction_id='EP-fake',
            amount=order.total_amount, status='pending',
        )

        response = api_client.post(
            '/api/v1/payments/callback/?gateway=easypaisa',
            {'orderRefNum': order.order_number},
        )

        assert response.status_code == 503
        order.refresh_from_db()
        assert order.payment_status == 'pending'
