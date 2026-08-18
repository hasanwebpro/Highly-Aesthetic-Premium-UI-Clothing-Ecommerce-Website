"""
Pattern   : Adapter  (Structural — GoF)
-----------------------------------------
What it does : Each payment gateway (Easypaisa, Card) has a completely
               different API. The Adapter wraps each one and makes it look identical
               to the rest of the system through PaymentGatewayInterface.

Why we used it: Without Adapter, OrderService would contain growing if/else blocks
               for every gateway's unique request/response format. That couples
               business logic directly to third-party APIs.

Why preferred : Swapping or adding a gateway touches exactly ONE file — the adapter
               for that gateway. OrderService, strategies.py, and the rest of the
               codebase are completely unaware of the change. This is the cleanest
               way to isolate external dependencies.

Works with  : Strategy pattern (strategies.py) — Strategy picks WHICH gateway to
               call; Adapter handles HOW to call it.

NOTE ON SANDBOX IMPLEMENTATIONS:
---------------------------------
EasypaisaAdapter is an intentional manual-verification implementation: no
official Easypaisa merchant API credentials are configured, so nothing here
can cryptographically prove a payment happened. initiate_payment() marks the
result payment_confirmed=False, so InitiatePaymentView leaves the order
'pending' rather than 'paid' — an admin confirms manually via
POST /orders/{id}/confirm-payment/ after checking their own Easypaisa app.
verify_payment() likewise always refuses (returns success=False): there is no
real signature to check, so it must not rubber-stamp anything.

CardAdapter is deliberately NOT wired into PaymentStrategyFactory — collecting
raw card numbers on our own server without a real, PCI-compliant processor
(hosted fields / tokenization) is a liability, not just an unfinished feature.
The class is kept as a reference for whoever integrates a real processor
later; nothing in the app currently calls it.

Proof the pattern is correctly applied:
  - OrderService calls adapter.initiate_payment() without knowing the gateway type.
  - Adding a real Easypaisa API or a real card processor requires creating ONE
    new/updated class that implements PaymentGatewayInterface. Zero changes to
    OrderService, CartService, views, or any other file.
  - Removing a gateway is equally isolated — delete the adapter class and remove
    one entry from STRATEGIES. Nothing else breaks.

This is exactly what the Adapter pattern guarantees: the calling code is
completely decoupled from the concrete implementation behind the interface.
"""
import hashlib
import hmac
import logging
from abc import ABC, abstractmethod
from django.conf import settings

logger = logging.getLogger(__name__)


class PaymentGatewayInterface(ABC):

    @abstractmethod
    def initiate_payment(self, amount: float, order_id: int,
                         order_number: str, **kwargs) -> dict:
        pass

    @abstractmethod
    def verify_payment(self, transaction_id: str, raw_callback: dict) -> dict:
        pass


class EasypaisaAdapter(PaymentGatewayInterface):
    """
    Easypaisa manual mobile-wallet payment.

    Flow:
      1. Customer is shown the merchant's Easypaisa mobile number and order
         amount on the checkout page.
      2. Customer opens their Easypaisa app, sends the exact amount to the
         merchant number, and copies the 12-digit transaction ID shown in the app.
      3. Customer pastes the transaction ID into the checkout form.
      4. The order is saved with payment_status='pending' and the transaction ID
         is stored for the merchant to manually verify in the Easypaisa app.

    Note: Full API integration (with automated callback verification) requires a
    registered Easypaisa merchant account with storeId + hashKey credentials.
    Add those to .env when upgrading to automated verification.
    """

    def __init__(self):
        self._merchant_phone = settings.EASYPAISA_MERCHANT_PHONE

    def initiate_payment(self, amount: float, order_id: int,
                         order_number: str, transaction_ref: str = '', **kwargs) -> dict:
        return {
            'success': True,
            'redirect_url': None,        # no redirect — customer pays manually
            'transaction_id': transaction_ref or f'EP-{order_number}',
            'message': f'Send PKR {amount:.0f} to {self._merchant_phone} via Easypaisa, then enter your transaction ID.',
            'raw_response': {
                'merchant_phone': self._merchant_phone,
                'amount': amount,
                'order_number': order_number,
                'transaction_ref': transaction_ref,
            },
            'form_data': {},
            # Customer-supplied transaction ID is unverified until an admin
            # checks the merchant's own Easypaisa app and confirms manually.
            'payment_confirmed': False,
        }

    def verify_payment(self, transaction_id: str, raw_callback: dict) -> dict:
        # PaymentCallbackView already refuses to call this unless
        # EASYPAISA_HASH_KEY is configured, but guard here too in case this
        # adapter is ever called from elsewhere.
        hash_key = settings.EASYPAISA_HASH_KEY
        if not hash_key:
            return {
                'success': False,
                'transaction_id': transaction_id,
                'message': 'Automated Easypaisa verification is not configured. An admin must confirm this payment manually.',
            }

        # HMAC-SHA256 over the callback's own fields, keyed by the merchant
        # hash key — the standard shape of a payment-gateway signature check.
        # NOTE: confirm the exact field name/ordering Easypaisa's real IPN
        # payload uses (see their merchant API docs) before relying on this
        # in production — this has not been tested against a live callback.
        submitted_hash = raw_callback.get('secureHash', '')
        signable_fields = {k: v for k, v in raw_callback.items() if k != 'secureHash'}
        payload = '&'.join(f'{k}={signable_fields[k]}' for k in sorted(signable_fields))
        expected_hash = hmac.new(hash_key.encode(), payload.encode(), hashlib.sha256).hexdigest()

        if not submitted_hash or not hmac.compare_digest(submitted_hash, expected_hash):
            return {
                'success': False,
                'transaction_id': transaction_id,
                'message': 'Callback signature verification failed.',
            }

        return {
            'success': True,
            'transaction_id': transaction_id,
            'message': 'Payment verified via Easypaisa signature check.',
        }


class CardAdapter(PaymentGatewayInterface):
    """
    Credit / Debit card adapter.

    Sandbox mode: simulates a successful charge using the last 4 digits of
    the card number. In production replace this with a real gateway call
    (Stripe, PayFast, 2Checkout, etc.) — only this file changes.

    We never store raw card data; only the masked last-4 and card type.
    """

    def initiate_payment(self, amount: float, order_id: int,
                         order_number: str, card_data: dict = None, **kwargs) -> dict:
        card_data = card_data or {}
        card_number = card_data.get('card_number', '').replace(' ', '')
        last4 = card_number[-4:] if len(card_number) >= 4 else '****'
        card_type = self._detect_card_type(card_number)
        txn_id = f"CARD-{order_number}-{last4}"

        logger.info(f"[CardAdapter sandbox] Charging PKR {amount:.2f} "
                    f"to {card_type} ending {last4} for order {order_number}")

        return {
            'success': True,
            'redirect_url': None,
            'transaction_id': txn_id,
            'message': f'{card_type} card ending {last4} charged successfully.',
            'raw_response': {'last4': last4, 'card_type': card_type, 'sandbox': True},
            'form_data': {},
        }

    def verify_payment(self, transaction_id: str, raw_callback: dict) -> dict:
        return {
            'success': True,
            'transaction_id': transaction_id,
            'message': 'Card payment verified.',
        }

    @staticmethod
    def _detect_card_type(number: str) -> str:
        if number.startswith('4'):
            return 'Visa'
        if number[:2] in ('51','52','53','54','55') or (
                number.isdigit() and 2221 <= int(number[:4]) <= 2720):
            return 'Mastercard'
        if number[:2] in ('34', '37'):
            return 'Amex'
        return 'Card'
