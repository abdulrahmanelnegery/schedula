import { HttpErrorResponse } from '@angular/common/http';

export interface ApiError {
  message: string;
  fields: Record<string, string>;
}

/** Turns a Laravel error response into one message plus the first error per field. */
export function toApiError(error: unknown): ApiError {
  if (!(error instanceof HttpErrorResponse)) {
    return { message: 'Something went wrong. Please try again.', fields: {} };
  }
  if (error.status === 0) {
    return { message: 'Cannot reach the server. Check your connection and try again.', fields: {} };
  }
  const body = (error.error ?? {}) as { message?: string; errors?: Record<string, string[]> };
  const fields: Record<string, string> = {};
  for (const [field, messages] of Object.entries(body.errors ?? {})) {
    if (messages.length) {
      fields[field] = messages[0];
    }
  }
  const fallback =
    error.status === 404
      ? 'Not found.'
      : error.status === 403
        ? 'You do not have access to this.'
        : 'Something went wrong. Please try again.';
  return { message: body.message || fallback, fields };
}
