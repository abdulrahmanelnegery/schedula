import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AdminService } from '../../core/admin.service';
import { Service } from '../../models';
import { toApiError } from '../../shared/api-error';
import { MoneyPipe } from '../../shared/money.pipe';

@Component({
  selector: 'app-admin-services',
  imports: [ReactiveFormsModule, MoneyPipe],
  template: `
    <div class="page-head">
      <h1>Services</h1>
      @if (editing() === null) {
        <button class="btn primary" type="button" (click)="startCreate()">Add service</button>
      }
    </div>

    @if (error()) {
      <p class="alert error" role="alert">{{ error() }}</p>
    }

    @if (editing() !== null) {
      <section class="panel">
        <h2>{{ editing() === 0 ? 'New service' : 'Edit service' }}</h2>
        <form [formGroup]="form" (ngSubmit)="save()" novalidate class="grid-3">
          <label>Title <input formControlName="title" /></label>
          <label
            >Minutes <input formControlName="duration" type="number" min="5" max="480" step="5"
          /></label>
          <label>Price <input formControlName="price" type="number" min="0" step="0.01" /></label>
          <div class="actions">
            <button class="btn" type="button" (click)="editing.set(null)">Cancel</button>
            <button class="btn primary" type="submit" [disabled]="form.invalid || saving()">
              Save
            </button>
          </div>
        </form>
      </section>
    }

    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Service</th>
            <th>Minutes</th>
            <th>Price</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          @for (s of services(); track s.id) {
            <tr>
              <td>{{ s.title }}</td>
              <td>{{ s.duration_minutes }}</td>
              <td>{{ s.price_cents | money }}</td>
              <td class="actions">
                <button class="btn small" type="button" (click)="startEdit(s)">Edit</button>
                <button class="btn danger small" type="button" (click)="remove(s)">Delete</button>
              </td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
})
export class AdminServicesPage {
  private readonly admin = inject(AdminService);

  protected readonly services = signal<Service[]>([]);
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly editing = signal<number | null>(null);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    title: ['', [Validators.required, Validators.maxLength(255)]],
    duration: [30, [Validators.required, Validators.min(5), Validators.max(480)]],
    price: [0, [Validators.required, Validators.min(0)]],
  });

  constructor() {
    this.admin.services().subscribe({
      next: (list) => this.services.set(list),
      error: (err: unknown) => this.error.set(toApiError(err).message),
    });
  }

  protected startCreate(): void {
    this.form.reset({ title: '', duration: 30, price: 0 });
    this.editing.set(0);
  }

  protected startEdit(s: Service): void {
    this.form.reset({ title: s.title, duration: s.duration_minutes, price: s.price_cents / 100 });
    this.editing.set(s.id);
  }

  protected save(): void {
    const id = this.editing();
    const { title, duration, price } = this.form.getRawValue();
    // The API stores prices in cents.
    const input = { title, duration, price: Math.round(price * 100) };
    this.saving.set(true);
    this.error.set(null);
    const request = id ? this.admin.updateService(id, input) : this.admin.createService(input);
    request.subscribe({
      next: (saved) => {
        this.services.update((list) =>
          id ? list.map((s) => (s.id === saved.id ? saved : s)) : [...list, saved],
        );
        this.editing.set(null);
        this.saving.set(false);
      },
      error: (err: unknown) => {
        this.error.set(toApiError(err).message);
        this.saving.set(false);
      },
    });
  }

  protected remove(s: Service): void {
    if (!confirm(`Delete ${s.title}?`)) {
      return;
    }
    this.admin.deleteService(s.id).subscribe({
      next: () => this.services.update((list) => list.filter((x) => x.id !== s.id)),
      error: (err: unknown) => this.error.set(toApiError(err).message),
    });
  }
}
