import { Pipe, PipeTransform } from '@angular/core';
import { formatDate } from '@angular/common';

/**
 * Formats an API timestamp in the business's own time zone, taken from the
 * offset the API sends (e.g. "2025-06-25T09:00:00+00:00"), not the browser's.
 * A 09:00 slot then reads 09:00 for every visitor, wherever they are.
 */
export function formatBizDate(value: string, format: string): string {
  const offset = /([+-]\d{2}):?(\d{2})$/.exec(value);
  const zone = offset ? `${offset[1]}${offset[2]}` : value.endsWith('Z') ? '+0000' : undefined;
  return formatDate(value, format, 'en-US', zone);
}

@Pipe({ name: 'bizDate' })
export class BizDatePipe implements PipeTransform {
  transform(value: string | null | undefined, format = 'EEE d MMM y, HH:mm'): string {
    return value ? formatBizDate(value, format) : '';
  }
}
