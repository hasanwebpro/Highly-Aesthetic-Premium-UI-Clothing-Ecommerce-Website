import apiClient from './client';

export const paymentsApi = {
  initiatePayment: (data) => apiClient.post('/payments/initiate/', data),
  getPaymentStatus: (orderId) => apiClient.get(`/payments/${orderId}/status/`),
  getEasypaisaInfo: () => apiClient.get('/payments/easypaisa-info/'),
  confirmPayment: (orderId) => apiClient.post(`/payments/${orderId}/confirm/`),
  validateCoupon: (code, orderTotal) => apiClient.post('/pricing/coupons/validate/', { code, order_total: orderTotal }),
};
