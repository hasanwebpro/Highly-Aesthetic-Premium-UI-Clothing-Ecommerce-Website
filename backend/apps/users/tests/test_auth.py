import pytest


@pytest.mark.django_db
class TestLogin:
    def test_login_with_correct_credentials_succeeds(self, api_client, customer_user):
        response = api_client.post('/api/v1/auth/login/', {
            'email': 'customer@example.com',
            'password': 'TestPass123!',
        })
        assert response.status_code == 200
        assert 'access' in response.data
        assert response.data['user']['email'] == 'customer@example.com'

    def test_login_with_wrong_password_fails(self, api_client, customer_user):
        response = api_client.post('/api/v1/auth/login/', {
            'email': 'customer@example.com',
            'password': 'WrongPassword!',
        })
        assert response.status_code == 400
        assert 'access' not in response.data

    def test_login_with_unknown_email_fails(self, api_client):
        response = api_client.post('/api/v1/auth/login/', {
            'email': 'nobody@example.com',
            'password': 'whatever',
        })
        assert response.status_code == 400

    def test_repeated_failed_logins_get_rate_limited(self, api_client, customer_user):
        """Regression test for the login brute-force gap: LoginView is
        throttled to 10/min (settings.REST_FRAMEWORK DEFAULT_THROTTLE_RATES
        'login' scope) — the 11th attempt within a minute must be blocked
        with 429, not silently allowed through indefinitely."""
        bad_creds = {'email': 'customer@example.com', 'password': 'WrongPassword!'}

        for _ in range(10):
            response = api_client.post('/api/v1/auth/login/', bad_creds)
            assert response.status_code == 400

        blocked_response = api_client.post('/api/v1/auth/login/', bad_creds)
        assert blocked_response.status_code == 429
