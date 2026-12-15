import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';
import { AuthService } from './core/auth.service';

describe('App shell', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
  });

  function navText(): string {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    return (fixture.nativeElement as HTMLElement).querySelector('nav')?.textContent ?? '';
  }

  it('offers sign in to guests and hides member links', () => {
    const text = navText();
    expect(text).toContain('Sign in');
    expect(text).not.toContain('My appointments');
    expect(text).not.toContain('Admin');
  });

  it('shows the admin link only to admins', () => {
    localStorage.setItem('schedula.token', 't');
    localStorage.setItem(
      'schedula.user',
      JSON.stringify({ id: 1, name: 'A', email: 'a@x.test', is_admin: true }),
    );
    const text = navText();
    expect(TestBed.inject(AuthService).isAdmin()).toBe(true);
    expect(text).toContain('My appointments');
    expect(text).toContain('Admin');
    expect(text).toContain('Sign out');
  });
});
