import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-admin-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <nav class="tabs" aria-label="Admin">
      <a routerLink="/admin" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }"
        >Dashboard</a
      >
      <a routerLink="/admin/appointments" routerLinkActive="active">Appointments</a>
      <a routerLink="/admin/employees" routerLinkActive="active">Employees</a>
      <a routerLink="/admin/services" routerLinkActive="active">Services</a>
    </nav>
    <router-outlet />
  `,
})
export class AdminShellComponent {}
