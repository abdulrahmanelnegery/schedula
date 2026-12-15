import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { ApiService } from './api.service';
import { AuthService } from './auth.service';

/** Adds JSON headers and the bearer token to requests for our API only. */
export const tokenInterceptor: HttpInterceptorFn = (req, next) => {
  const api = inject(ApiService);
  if (!api.isApiUrl(req.url)) {
    return next(req);
  }
  const token = inject(AuthService).token();
  const setHeaders: Record<string, string> = { Accept: 'application/json' };
  if (token) {
    setHeaders['Authorization'] = `Bearer ${token}`;
  }
  return next(req.clone({ setHeaders }));
};

/** An expired or revoked token ends the session and sends the user to sign in again. */
export const unauthorizedInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return next(req).pipe(
    catchError((error: unknown) => {
      const isAuthCall = /\/auth\/(login|register)$/.test(req.url);
      if (error instanceof HttpErrorResponse && error.status === 401 && !isAuthCall) {
        const hadSession = auth.isAuthenticated();
        auth.clearSession();
        if (hadSession) {
          void router.navigate(['/login'], { queryParams: { returnUrl: router.url } });
        }
      }
      return throwError(() => error);
    }),
  );
};
