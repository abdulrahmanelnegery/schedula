// Production build. The API is expected under the same origin at /api/v1
// (for example behind the same Nginx); change apiUrl if it lives elsewhere.
export const environment = {
  production: true,
  apiUrl: '/api/v1',
  // The shop's currency and number format. The API stores prices in cents
  // without a currency, so this is the one place to change it.
  currency: 'USD',
  locale: 'en-US',
};
