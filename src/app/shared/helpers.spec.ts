import { HttpErrorResponse } from '@angular/common/http';
import { FormControl, FormGroup } from '@angular/forms';
import { toApiError } from './api-error';
import { formatBizDate } from './biz-date.pipe';
import { isoDay, nextDays } from './dates';
import { safeReturnUrl } from '../features/auth/login.page';
import { passwordsMatch } from '../features/auth/register.page';

describe('toApiError', () => {
  it('takes the message and the first error of each field from a Laravel 422', () => {
    const error = new HttpErrorResponse({
      status: 422,
      error: {
        message: 'The email field is required.',
        errors: { email: ['The email field is required.', 'second'], name: ['Too long.'] },
      },
    });
    expect(toApiError(error)).toEqual({
      message: 'The email field is required.',
      fields: { email: 'The email field is required.', name: 'Too long.' },
    });
  });

  it('explains a network failure in plain words', () => {
    expect(toApiError(new HttpErrorResponse({ status: 0 })).message).toContain('Cannot reach');
  });

  it('falls back to a status message when the body has none', () => {
    expect(toApiError(new HttpErrorResponse({ status: 404, error: null })).message).toBe(
      'Not found.',
    );
    expect(toApiError(new Error('boom')).fields).toEqual({});
  });
});

describe('formatBizDate', () => {
  it('shows the time in the business offset, not the browser zone', () => {
    expect(formatBizDate('2026-03-02T09:00:00+02:00', 'HH:mm')).toBe('09:00');
    expect(formatBizDate('2026-03-02T09:30:00+00:00', 'HH:mm')).toBe('09:30');
    expect(formatBizDate('2026-03-02T23:15:00-05:00', 'd MMM HH:mm')).toBe('2 Mar 23:15');
  });
});

describe('dates', () => {
  it('formats a calendar day and lists the next days', () => {
    const days = nextDays(3, new Date(2026, 11, 31, 22, 0));
    expect(days.map(isoDay)).toEqual(['2026-12-31', '2027-01-01', '2027-01-02']);
  });
});

describe('safeReturnUrl', () => {
  it('accepts in-app paths only', () => {
    expect(safeReturnUrl('/my/appointments')).toBe('/my/appointments');
    expect(safeReturnUrl('https://evil.example')).toBeNull();
    expect(safeReturnUrl('//evil.example')).toBeNull();
    expect(safeReturnUrl('/\\evil.example')).toBeNull();
    expect(safeReturnUrl(undefined)).toBeNull();
  });
});

describe('passwordsMatch', () => {
  const form = (a: string, b: string) =>
    new FormGroup({ password: new FormControl(a), password_confirmation: new FormControl(b) });

  it('flags only a real mismatch', () => {
    expect(passwordsMatch(form('secret123', 'secret124'))).toEqual({ mismatch: true });
    expect(passwordsMatch(form('secret123', 'secret123'))).toBeNull();
    expect(passwordsMatch(form('secret123', ''))).toBeNull();
  });
});
