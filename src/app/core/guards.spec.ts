import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import {
  ActivatedRouteSnapshot,
  CanActivateFn,
  Router,
  RouterStateSnapshot,
  UrlTree,
  provideRouter,
} from '@angular/router';
import { adminGuard, authGuard, guestGuard } from './guards';

function signIn(isAdmin: boolean): void {
  localStorage.setItem('schedula.token', '1|abc');
  localStorage.setItem(
    'schedula.user',
    JSON.stringify({ id: 1, name: 'A', email: 'a@x.test', is_admin: isAdmin }),
  );
}

function run(guard: CanActivateFn, url = '/admin/employees'): string | true {
  TestBed.configureTestingModule({
    providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
  });
  const result = TestBed.runInInjectionContext(() =>
    guard({} as ActivatedRouteSnapshot, { url } as RouterStateSnapshot),
  );
  return result instanceof UrlTree ? TestBed.inject(Router).serializeUrl(result) : (result as true);
}

describe('route guards', () => {
  beforeEach(() => localStorage.clear());

  it('sends guests to sign in and remembers where they were going', () => {
    expect(run(authGuard, '/my/appointments')).toBe('/login?returnUrl=%2Fmy%2Fappointments');
  });

  it('lets signed-in customers into their pages', () => {
    signIn(false);
    expect(run(authGuard)).toBe(true);
  });

  it('keeps customers out of admin', () => {
    signIn(false);
    expect(run(adminGuard)).toBe('/');
  });

  it('lets admins into admin', () => {
    signIn(true);
    expect(run(adminGuard)).toBe(true);
  });

  it('sends guests from admin to sign in', () => {
    expect(run(adminGuard)).toBe('/login?returnUrl=%2Fadmin%2Femployees');
  });

  it('skips sign in for someone already signed in', () => {
    signIn(false);
    expect(run(guestGuard)).toBe('/');
  });
});
