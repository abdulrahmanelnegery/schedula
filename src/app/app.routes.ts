import { Routes } from '@angular/router';
import { adminGuard, authGuard, guestGuard } from './core/guards';

export const routes: Routes = [
  // Public booking flow: service → employee → slot → confirmation.
  {
    path: '',
    title: 'Book an appointment · Schedula',
    loadComponent: () =>
      import('./features/booking/services-list.page').then((m) => m.ServicesListPage),
  },
  {
    path: 'services/:id/employees',
    title: 'Choose who · Schedula',
    loadComponent: () =>
      import('./features/booking/employee-select.page').then((m) => m.EmployeeSelectPage),
  },
  {
    path: 'book/:empId/:svcId',
    title: 'Pick a time · Schedula',
    loadComponent: () => import('./features/booking/book.page').then((m) => m.BookPage),
  },
  {
    path: 'confirmation/:uuid',
    title: 'Booked · Schedula',
    loadComponent: () =>
      import('./features/booking/confirmation.page').then((m) => m.ConfirmationPage),
  },
  {
    path: 'lookup',
    title: 'Find a booking · Schedula',
    loadComponent: () => import('./features/booking/lookup.page').then((m) => m.LookupPage),
  },

  // Auth
  {
    path: 'login',
    title: 'Sign in · Schedula',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/login.page').then((m) => m.LoginPage),
  },
  {
    path: 'register',
    title: 'Create account · Schedula',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/register.page').then((m) => m.RegisterPage),
  },
  {
    path: 'forgot-password',
    title: 'Reset password · Schedula',
    loadComponent: () =>
      import('./features/auth/forgot-password.page').then((m) => m.ForgotPasswordPage),
  },
  {
    path: 'reset-password',
    title: 'Choose a new password · Schedula',
    loadComponent: () =>
      import('./features/auth/reset-password.page').then((m) => m.ResetPasswordPage),
  },

  // Signed-in customer
  {
    path: 'my/appointments',
    title: 'My appointments · Schedula',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/customer/my-appointments.page').then((m) => m.MyAppointmentsPage),
  },

  // Admin
  {
    path: 'admin',
    canActivate: [adminGuard],
    loadComponent: () =>
      import('./features/admin/admin-shell.component').then((m) => m.AdminShellComponent),
    children: [
      {
        path: '',
        title: 'Dashboard · Schedula admin',
        loadComponent: () => import('./features/admin/dashboard.page').then((m) => m.DashboardPage),
      },
      {
        path: 'appointments',
        title: 'Appointments · Schedula admin',
        loadComponent: () =>
          import('./features/admin/appointments.page').then((m) => m.AdminAppointmentsPage),
      },
      {
        path: 'employees',
        title: 'Employees · Schedula admin',
        loadComponent: () =>
          import('./features/admin/employees.page').then((m) => m.AdminEmployeesPage),
      },
      {
        path: 'employees/:id',
        title: 'Working hours · Schedula admin',
        loadComponent: () =>
          import('./features/admin/employee-hours.page').then((m) => m.EmployeeHoursPage),
      },
      {
        path: 'services',
        title: 'Services · Schedula admin',
        loadComponent: () =>
          import('./features/admin/services.page').then((m) => m.AdminServicesPage),
      },
    ],
  },

  { path: '**', redirectTo: '' },
];
