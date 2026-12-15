// `ng serve` and development builds: the Laravel API from `php artisan serve`.
export const environment = {
  production: false,
  apiUrl: 'http://localhost:8000/api/v1',
  // The shop's currency and number format. The API stores prices in cents
  // without a currency, so this is the one place to change it.
  currency: 'USD',
  locale: 'en-US',
};
