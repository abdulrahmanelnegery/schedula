import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { AdminService, EmployeeInput } from '../../core/admin.service';
import { Employee, Service } from '../../models';
import { toApiError } from '../../shared/api-error';

@Component({
  selector: 'app-admin-employees',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="page-head">
      <h1>Employees</h1>
      @if (editing() === null) {
        <button class="btn primary" type="button" (click)="startCreate()">Add employee</button>
      }
    </div>

    @if (error()) {
      <p class="alert error" role="alert">{{ error() }}</p>
    }

    @if (editing() !== null) {
      <section class="panel">
        <h2>{{ editing() === 0 ? 'New employee' : 'Edit employee' }}</h2>
        <form [formGroup]="form" (ngSubmit)="save()" novalidate>
          <label>
            Name
            <input formControlName="name" />
          </label>
          <label>
            Photo URL <span class="muted small">(optional)</span>
            <input formControlName="profile_photo_url" type="url" placeholder="https://" />
            @if (fields()['profile_photo_url']) {
              <small class="field-error">{{ fields()['profile_photo_url'] }}</small>
            }
          </label>
          <fieldset>
            <legend>Services offered</legend>
            <div class="checks">
              @for (s of services(); track s.id) {
                <label class="check">
                  <input type="checkbox" [checked]="selected().has(s.id)" (change)="toggle(s.id)" />
                  {{ s.title }}
                </label>
              }
            </div>
          </fieldset>
          <div class="actions">
            <button class="btn" type="button" (click)="editing.set(null)">Cancel</button>
            <button class="btn primary" type="submit" [disabled]="form.invalid || saving()">
              Save
            </button>
          </div>
        </form>
      </section>
    }

    <ul class="list">
      @for (e of employees(); track e.id) {
        <li class="card row">
          <div>
            <h2>{{ e.name }}</h2>
            <p class="muted small">{{ serviceNames(e) || 'No services yet' }}</p>
          </div>
          <div class="actions">
            <a class="btn" [routerLink]="['/admin/employees', e.id]">Hours</a>
            <button class="btn" type="button" (click)="startEdit(e)">Edit</button>
            <button class="btn danger" type="button" (click)="remove(e)">Delete</button>
          </div>
        </li>
      } @empty {
        @if (!loading()) {
          <li class="muted">No employees yet.</li>
        }
      }
    </ul>
  `,
})
export class AdminEmployeesPage {
  private readonly admin = inject(AdminService);

  protected readonly employees = signal<Employee[]>([]);
  protected readonly services = signal<Service[]>([]);
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly fields = signal<Record<string, string>>({});
  /** null = no form, 0 = creating, otherwise the id being edited. */
  protected readonly editing = signal<number | null>(null);
  protected readonly selected = signal(new Set<number>());

  protected readonly form = inject(FormBuilder).nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(255)]],
    profile_photo_url: [''],
  });

  constructor() {
    forkJoin([this.admin.employees(), this.admin.services()]).subscribe({
      next: ([employees, services]) => {
        this.employees.set(employees);
        this.services.set(services);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.error.set(toApiError(err).message);
        this.loading.set(false);
      },
    });
  }

  protected serviceNames(e: Employee): string {
    return (e.services ?? []).map((s) => s.title).join(', ');
  }

  protected startCreate(): void {
    this.form.reset({ name: '', profile_photo_url: '' });
    this.selected.set(new Set());
    this.fields.set({});
    this.editing.set(0);
  }

  protected startEdit(e: Employee): void {
    this.form.reset({ name: e.name, profile_photo_url: e.profile_photo_url ?? '' });
    this.selected.set(new Set((e.services ?? []).map((s) => s.id)));
    this.fields.set({});
    this.editing.set(e.id);
  }

  protected toggle(id: number): void {
    this.selected.update((set) => {
      const next = new Set(set);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  protected save(): void {
    const id = this.editing();
    const { name, profile_photo_url } = this.form.getRawValue();
    const input: EmployeeInput = {
      name,
      profile_photo_url: profile_photo_url.trim() || null,
      service_ids: [...this.selected()],
    };
    this.saving.set(true);
    this.error.set(null);
    const request = id ? this.admin.updateEmployee(id, input) : this.admin.createEmployee(input);
    request.subscribe({
      next: (saved) => {
        this.employees.update((list) =>
          id ? list.map((e) => (e.id === saved.id ? saved : e)) : [...list, saved],
        );
        this.editing.set(null);
        this.saving.set(false);
      },
      error: (err: unknown) => {
        const apiError = toApiError(err);
        this.error.set(apiError.message);
        this.fields.set(apiError.fields);
        this.saving.set(false);
      },
    });
  }

  protected remove(e: Employee): void {
    if (!confirm(`Delete ${e.name}? Their schedules go too.`)) {
      return;
    }
    this.admin.deleteEmployee(e.id).subscribe({
      next: () => this.employees.update((list) => list.filter((x) => x.id !== e.id)),
      error: (err: unknown) => this.error.set(toApiError(err).message),
    });
  }
}
