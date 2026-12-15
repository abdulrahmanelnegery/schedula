import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  Appointment,
  AppointmentStatus,
  Employee,
  Paginated,
  Schedule,
  ScheduleExclusion,
  Service,
  Stats,
} from '../models';
import { ApiService } from './api.service';

export interface EmployeeInput {
  name: string;
  profile_photo_url: string | null;
  service_ids: number[];
}

export interface ServiceInput {
  title: string;
  duration: number;
  price: number;
}

export type ScheduleInput = Record<string, string | null>;

export interface AppointmentFilters {
  status?: string;
  employee_id?: number | null;
  date?: string;
  page?: number;
}

/** Admin endpoints (Sanctum token of an is_admin user). */
@Injectable({ providedIn: 'root' })
export class AdminService {
  private readonly api = inject(ApiService);

  stats(): Observable<Stats> {
    return this.api.get<Stats>('/admin/stats');
  }

  appointments(filters: AppointmentFilters): Observable<Paginated<Appointment>> {
    return this.api.get<Paginated<Appointment>>('/admin/appointments', { ...filters });
  }

  setStatus(id: number | string, status: AppointmentStatus): Observable<Appointment> {
    return this.api.patch<Appointment>(`/admin/appointments/${id}/status`, { status });
  }

  employees(): Observable<Employee[]> {
    return this.api.get<Employee[]>('/admin/employees');
  }

  employee(id: number): Observable<Employee> {
    return this.api.get<Employee>(`/admin/employees/${id}`);
  }

  createEmployee(input: EmployeeInput): Observable<Employee> {
    return this.api.post<Employee>('/admin/employees', input);
  }

  updateEmployee(id: number, input: EmployeeInput): Observable<Employee> {
    return this.api.put<Employee>(`/admin/employees/${id}`, input);
  }

  deleteEmployee(id: number): Observable<unknown> {
    return this.api.delete(`/admin/employees/${id}`);
  }

  services(): Observable<Service[]> {
    return this.api.get<Service[]>('/admin/services');
  }

  createService(input: ServiceInput): Observable<Service> {
    return this.api.post<Service>('/admin/services', input);
  }

  updateService(id: number, input: ServiceInput): Observable<Service> {
    return this.api.put<Service>(`/admin/services/${id}`, input);
  }

  deleteService(id: number): Observable<unknown> {
    return this.api.delete(`/admin/services/${id}`);
  }

  schedules(employeeId: number): Observable<Schedule[]> {
    return this.api.get<Schedule[]>(`/admin/employees/${employeeId}/schedules`);
  }

  createSchedule(employeeId: number, input: ScheduleInput): Observable<Schedule> {
    return this.api.post<Schedule>(`/admin/employees/${employeeId}/schedules`, input);
  }

  deleteSchedule(employeeId: number, scheduleId: number): Observable<unknown> {
    return this.api.delete(`/admin/employees/${employeeId}/schedules/${scheduleId}`);
  }

  exclusions(employeeId: number): Observable<ScheduleExclusion[]> {
    return this.api.get<ScheduleExclusion[]>(`/admin/employees/${employeeId}/exclusions`);
  }

  createExclusion(
    employeeId: number,
    input: { starts_at: string; ends_at: string },
  ): Observable<ScheduleExclusion> {
    return this.api.post<ScheduleExclusion>(`/admin/employees/${employeeId}/exclusions`, input);
  }

  deleteExclusion(employeeId: number, exclusionId: number): Observable<unknown> {
    return this.api.delete(`/admin/employees/${employeeId}/exclusions/${exclusionId}`);
  }
}
