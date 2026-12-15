import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router, provideRouter } from '@angular/router';
import { environment } from '../../environments/environment';
import { tokenInterceptor, unauthorizedInterceptor } from './interceptors';
import { AuthService } from './auth.service';

const api = environment.apiUrl;

describe('HTTP interceptors', () => {
  let http: HttpClient;
  let backend: HttpTestingController;
  let router: Router;

  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('schedula.token', '1|abc');
    localStorage.setItem(
      'schedula.user',
      JSON.stringify({ id: 1, name: 'A', email: 'a@x.test', is_admin: false }),
    );
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([tokenInterceptor, unauthorizedInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
  });

  afterEach(() => backend.verify());

  it('sends the bearer token and JSON accept header to the API', () => {
    http.get(`${api}/my/appointments`).subscribe();
    const req = backend.expectOne(`${api}/my/appointments`);
    expect(req.request.headers.get('Authorization')).toBe('Bearer 1|abc');
    expect(req.request.headers.get('Accept')).toBe('application/json');
    req.flush({});
  });

  it('never sends the token to another host', () => {
    http.get('https://cdn.example.com/photo.jpg').subscribe();
    const req = backend.expectOne('https://cdn.example.com/photo.jpg');
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush('');
  });

  it('ends the session and goes to sign in when the token is rejected', () => {
    const navigate = jest.spyOn(router, 'navigate').mockResolvedValue(true);
    http.get(`${api}/my/appointments`).subscribe({ error: () => undefined });
    backend
      .expectOne(`${api}/my/appointments`)
      .flush({}, { status: 401, statusText: 'Unauthorized' });

    expect(TestBed.inject(AuthService).isAuthenticated()).toBe(false);
    expect(navigate).toHaveBeenCalledWith(
      ['/login'],
      expect.objectContaining({ queryParams: expect.any(Object) }),
    );
  });

  it('leaves a failed login attempt to the login page', () => {
    const navigate = jest.spyOn(router, 'navigate');
    http.post(`${api}/auth/login`, {}).subscribe({ error: () => undefined });
    backend.expectOne(`${api}/auth/login`).flush({}, { status: 401, statusText: 'Unauthorized' });

    expect(TestBed.inject(AuthService).isAuthenticated()).toBe(true);
    expect(navigate).not.toHaveBeenCalled();
  });
});
