import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  Appointment,
  Availability,
  BookingRequest,
  Employee,
  Paginated,
  Service,
} from '../models';
import { ApiService } from './api.service';

/** Public booking flow and the signed-in customer's own appointments. */
@Injectable({ providedIn: 'root' })
export class BookingService {
  private readonly api = inject(ApiService);

  services(): Observable<Service[]> {
    return this.api.get<Service[]>('/services');
  }

  service(id: number): Observable<Service> {
    return this.api.get<Service>(`/services/${id}`);
  }

  employees(serviceId?: number): Observable<Employee[]> {
    return this.api.get<Employee[]>('/employees', { service_id: serviceId });
  }

  employee(id: number): Observable<Employee> {
    return this.api.get<Employee>(`/employees/${id}`);
  }

  availability(employeeId: number, serviceId: number, date: string): Observable<Availability> {
    return this.api.get<Availability>(`/employees/${employeeId}/availability`, {
      service_id: serviceId,
      date,
    });
  }

  book(request: BookingRequest): Observable<Appointment> {
    return this.api.post<Appointment>('/appointments', request);
  }

  lookup(uuid: string, email: string): Observable<Appointment> {
    return this.api.get<Appointment>(`/appointments/${uuid}`, { email });
  }

  myAppointments(page = 1): Observable<Paginated<Appointment>> {
    return this.api.get<Paginated<Appointment>>('/my/appointments', { page });
  }

  cancel(uuid: string): Observable<Appointment> {
    return this.api.post<Appointment>(`/my/appointments/${uuid}/cancel`);
  }

  reschedule(uuid: string, startsAt: string): Observable<Appointment> {
    return this.api.post<Appointment>(`/my/appointments/${uuid}/reschedule`, {
      starts_at: startsAt,
    });
  }
}
