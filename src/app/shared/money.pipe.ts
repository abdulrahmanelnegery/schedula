import { Pipe, PipeTransform } from '@angular/core';
import { environment } from '../../environments/environment';

/**
 * The API stores prices as whole cents with no currency (one business, one
 * currency), so the shop's currency lives in one place: the environment.
 */
export function formatMoney(cents: number, currency = environment.currency): string {
  return new Intl.NumberFormat(environment.locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
  }).format(cents / 100);
}

@Pipe({ name: 'money' })
export class MoneyPipe implements PipeTransform {
  transform(cents: number | null | undefined): string {
    return cents == null ? '' : formatMoney(cents);
  }
}
