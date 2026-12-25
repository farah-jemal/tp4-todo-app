import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { API_BASE_URL } from '../../environments/api';
import { Todo } from '../interfaces/todo';

export interface NotificationPrefs {
  emailEnabled: boolean;
  notify48h: boolean;
  notify24h: boolean;
  notificationEmail: string;
}

export interface NotificationPrefsResponse {
  prefs: NotificationPrefs;
  effectiveEmail: string | null;
  emailConfigured: boolean;
}

export interface NotificationActionResponse {
  sent: boolean;
  mode: string;
  toEmail: string;
  message: string;
  todo?: Todo;
}

export interface DeadlineCheckSummary {
  checkedUsers: number;
  tasksMatched: number;
  emailsSent: number;
  mode: string;
}

@Injectable({
  providedIn: 'root',
})
export class NotificationService {
  private http = inject(HttpClient);
  private baseUrl = `${API_BASE_URL}/notifications`;

  prefsSignal = signal<NotificationPrefs>({
    emailEnabled: true,
    notify48h: true,
    notify24h: true,
    notificationEmail: '',
  });
  effectiveEmailSignal = signal<string | null>(null);
  emailConfiguredSignal = signal<boolean>(false);

  getPreferences(): Observable<NotificationPrefsResponse> {
    return this.http.get<NotificationPrefsResponse>(`${this.baseUrl}/preferences`).pipe(
      tap((res) => this.syncPrefs(res))
    );
  }

  updatePreferences(prefs: Partial<NotificationPrefs>): Observable<NotificationPrefsResponse> {
    return this.http.put<NotificationPrefsResponse>(`${this.baseUrl}/preferences`, prefs).pipe(
      tap((res) => this.syncPrefs(res))
    );
  }

  sendTestEmail(): Observable<NotificationActionResponse> {
    return this.http.post<NotificationActionResponse>(`${this.baseUrl}/test`, {});
  }

  sendTodoReminder(todoId: string): Observable<NotificationActionResponse> {
    return this.http.post<NotificationActionResponse>(`${this.baseUrl}/send-reminder/${todoId}`, {});
  }

  checkDeadlines(): Observable<DeadlineCheckSummary> {
    return this.http.post<DeadlineCheckSummary>(`${this.baseUrl}/check-deadlines`, {});
  }

  private syncPrefs(res: NotificationPrefsResponse): void {
    this.prefsSignal.set(res.prefs);
    this.effectiveEmailSignal.set(res.effectiveEmail);
    this.emailConfiguredSignal.set(res.emailConfigured);
  }
}
