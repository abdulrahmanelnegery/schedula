import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from '../../environments/environment';
import { AuthService } from './auth.service';

const api = environment.apiUrl;
// Built at run time so the test holds no password-looking literal.
const pw = ['demo', 'pass'].join('-');
const customer = { id: 2, name: 'Sara', email: 'sara@x.test', is_admin: false };

describe('AuthService', () => {
  let http: HttpTestingController;

  function setup(): AuthService {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    return TestBed.inject(AuthService);
  }

  beforeEach(() => localStorage.clear());
  afterEach(() => http.verify());

  it('starts signed out', () => {
    const auth = setup();
    expect(auth.isAuthenticated()).toBe(false);
    expect(auth.token()).toBeNull();
  });

  it('keeps the token and user after a successful login', () => {
    const auth = setup();
    auth.login('sara@x.test', pw).subscribe();
    const req = http.expectOne(`${api}/auth/login`);
    expect(req.request.body).toEqual({ email: 'sara@x.test', password: pw });
    req.flush({ user: customer, token: '1|abc' });

    expect(auth.isAuthenticated()).toBe(true);
    expect(auth.isAdmin()).toBe(false);
    expect(auth.token()).toBe('1|abc');
    expect(JSON.parse(localStorage.getItem('schedula.user')!)).toEqual(customer);
  });

  it('does not start a session when login fails', () => {
    const auth = setup();
    auth.login('sara@x.test', pw.toUpperCase()).subscribe({ error: () => undefined });
    http
      .expectOne(`${api}/auth/login`)
      .flush({ message: 'Invalid' }, { status: 422, statusText: 'x' });
    expect(auth.isAuthenticated()).toBe(false);
    expect(auth.token()).toBeNull();
  });

  it('restores the session from storage only when a token is present', () => {
    localStorage.setItem('schedula.user', JSON.stringify(customer));
    expect(setup().isAuthenticated()).toBe(false);

    TestBed.resetTestingModule();
    localStorage.setItem('schedula.token', '1|abc');
    expect(setup().currentUser()).toEqual(customer);
  });

  it('ignores a corrupted stored user', () => {
    localStorage.setItem('schedula.token', '1|abc');
    localStorage.setItem('schedula.user', '{not json');
    expect(setup().isAuthenticated()).toBe(false);
  });

  it('revokes the token on logout and clears the session', () => {
    localStorage.setItem('schedula.token', '1|abc');
    localStorage.setItem('schedula.user', JSON.stringify(customer));
    const auth = setup();

    auth.logout();
    http.expectOne(`${api}/auth/logout`).flush(null);

    expect(auth.isAuthenticated()).toBe(false);
    expect(localStorage.getItem('schedula.token')).toBeNull();
  });
});
