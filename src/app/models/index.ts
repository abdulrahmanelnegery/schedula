// Interfaces that mirror the schedula-api JSON responses (see its docs/API.md).

export interface Service {
  id: number;
  title: string;
  slug: string;
  duration_minutes: number;
  price_cents: number;
  price_formatted: string;
  employees?: Employee[];
}

export interface Employee {
  id: number;
  name: string;
  slug: string;
  profile_photo_url: string | null;
  services?: Service[];
}

export type AppointmentStatus = 'pending' | 'confirmed' | 'canceled' | 'completed' | 'no_show';

export const APPOINTMENT_STATUSES: AppointmentStatus[] = [
  'pending',
  'confirmed',
  'canceled',
  'completed',
  'no_show',
];

export interface Appointment {
  uuid: string;
  status: AppointmentStatus;
  name: string;
  email: string;
  starts_at: string;
  ends_at: string;
  canceled_at: string | null;
  rescheduled_at: string | null;
  employee?: Employee;
  service?: Service;
}

export interface Availability {
  employee_id: number;
  service_id: number;
  date: string;
  duration_minutes: number;
  slots: string[];
}

export interface User {
  id: number;
  name: string;
  email: string;
  is_admin: boolean;
}

export interface AuthResponse {
  user: User;
  token: string;
}

export interface Paginated<T> {
  data: T[];
  meta: { current_page: number; last_page: number; per_page: number; total: number };
}

export interface BookingRequest {
  employee_id: number;
  service_id: number;
  starts_at: string;
  name: string;
  email: string;
}

export interface DaySchedule {
  starts_at: string;
  ends_at: string;
}

export const WEEK_DAYS = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
] as const;
export type WeekDay = (typeof WEEK_DAYS)[number];

export interface Schedule {
  id: number;
  period_starts: string;
  period_ends: string;
  days: Record<WeekDay, DaySchedule | null>;
}

export interface ScheduleExclusion {
  id: number;
  starts_at: string;
  ends_at: string;
}

export interface Stats {
  today_count: number;
  this_week_count: number;
  this_week_revenue_cents: number;
  pending_count: number;
  busiest_employees_this_month: { id: number; name: string; appointment_count: number }[];
}
