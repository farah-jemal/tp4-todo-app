import { CommonModule, DatePipe } from '@angular/common';
import { Component, ElementRef, HostListener, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import {
  faBell,
  faCheck,
  faClock,
  faEnvelope,
  faFire,
  faGear,
  faPaperPlane,
  faRotate,
  faXmark,
} from '@fortawesome/free-solid-svg-icons';
import { Todo } from '../../interfaces/todo';
import { NotificationService } from '../../services/notification.service';
import { TodoService } from '../../services/todo.service';

@Component({
  selector: 'app-notification-center',
  standalone: true,
  imports: [CommonModule, FormsModule, FontAwesomeModule, DatePipe],
  templateUrl: './notification-center.html',
  styleUrl: './notification-center.css',
})
export class NotificationCenter {
  private hostRef = inject(ElementRef<HTMLElement>);
  private notificationService = inject(NotificationService);
  private todoService = inject(TodoService);

  urgentTodos = this.todoService.urgentTodosSignal;
  emailConfigured = this.notificationService.emailConfiguredSignal;
  effectiveEmail = this.notificationService.effectiveEmailSignal;

  isOpen = signal(false);
  activeTab = signal<'alerts' | 'settings'>('alerts');
  isLoadingPrefs = signal(false);
  isBusy = signal(false);
  sendingTodoId = signal<string | null>(null);
  feedback = signal<{ text: string; kind: 'success' | 'info' | 'error' } | null>(null);

  emailEnabled = true;
  notify48h = true;
  notify24h = true;
  notificationEmail = '';

  faBell = faBell;
  faFire = faFire;
  faEnvelope = faEnvelope;
  faPaperPlane = faPaperPlane;
  faGear = faGear;
  faCheck = faCheck;
  faClock = faClock;
  faRotate = faRotate;
  faXmark = faXmark;

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (this.isOpen() && !this.hostRef.nativeElement.contains(event.target as Node)) {
      this.isOpen.set(false);
    }
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.isOpen.set(false);
  }

  togglePanel(): void {
    const next = !this.isOpen();
    this.isOpen.set(next);
    if (next) {
      this.loadPreferences();
    }
  }

  switchTab(tab: 'alerts' | 'settings'): void {
    this.activeTab.set(tab);
    this.feedback.set(null);
  }

  loadPreferences(): void {
    this.isLoadingPrefs.set(true);
    this.notificationService.getPreferences().subscribe({
      next: ({ prefs }) => {
        this.emailEnabled = prefs.emailEnabled;
        this.notify48h = prefs.notify48h;
        this.notify24h = prefs.notify24h;
        this.notificationEmail = prefs.notificationEmail || '';
        this.isLoadingPrefs.set(false);
      },
      error: () => {
        this.isLoadingPrefs.set(false);
      },
    });
  }

  savePreferences(): void {
    if (this.isBusy()) return;
    this.isBusy.set(true);
    this.feedback.set(null);

    this.notificationService
      .updatePreferences({
        emailEnabled: this.emailEnabled,
        notify48h: this.notify48h,
        notify24h: this.notify24h,
        notificationEmail: this.notificationEmail.trim(),
      })
      .subscribe({
        next: (res) => {
          this.isBusy.set(false);
          this.feedback.set({
            text: res.effectiveEmail
              ? `Preferences saved! Emails target: ${res.effectiveEmail}`
              : 'Preferences saved (enter a valid email address to receive alerts).',
            kind: 'success',
          });
        },
        error: (err) => {
          this.isBusy.set(false);
          this.feedback.set({
            text: err?.error?.message || 'Unable to save notification preferences.',
            kind: 'error',
          });
        },
      });
  }

  sendTestEmail(): void {
    if (this.isBusy()) return;
    this.isBusy.set(true);
    this.feedback.set(null);

    this.notificationService.sendTestEmail().subscribe({
      next: (res) => {
        this.isBusy.set(false);
        this.feedback.set({
          text: res.message,
          kind: res.sent ? 'success' : 'info',
        });
      },
      error: (err) => {
        this.isBusy.set(false);
        this.feedback.set({
          text: err?.error?.message || 'Unable to send test email.',
          kind: 'error',
        });
      },
    });
  }

  sendReminder(todo: Todo): void {
    if (this.sendingTodoId()) return;
    this.sendingTodoId.set(todo._id);
    this.feedback.set(null);

    this.notificationService.sendTodoReminder(todo._id).subscribe({
      next: (res) => {
        this.sendingTodoId.set(null);
        if (res.todo) {
          this.todoService.getTodos().subscribe();
        }
        this.feedback.set({
          text: res.message,
          kind: res.sent ? 'success' : 'info',
        });
      },
      error: (err) => {
        this.sendingTodoId.set(null);
        this.feedback.set({
          text: err?.error?.message || 'Failed to send task reminder.',
          kind: 'error',
        });
      },
    });
  }

  runDeadlineCheck(): void {
    if (this.isBusy()) return;
    this.isBusy.set(true);
    this.feedback.set(null);

    this.notificationService.checkDeadlines().subscribe({
      next: (summary) => {
        this.isBusy.set(false);
        this.todoService.getTodos().subscribe();
        this.feedback.set({
          text:
            summary.emailsSent > 0
              ? `Check complete: ${summary.emailsSent} email(s) sent for ${summary.tasksMatched} urgent task(s).`
              : summary.tasksMatched > 0
                ? `${summary.tasksMatched} urgent task(s) detected (${summary.mode} mode).`
                : 'All deadlines checked — no new email reminders due right now.',
          kind: summary.emailsSent > 0 ? 'success' : 'info',
        });
      },
      error: (err) => {
        this.isBusy.set(false);
        this.feedback.set({
          text: err?.error?.message || 'Deadline check failed.',
          kind: 'error',
        });
      },
    });
  }

  getUrgencyTag(todo: Todo): string {
    const diffHours = (new Date(todo.end_date).getTime() - Date.now()) / (1000 * 60 * 60);
    if (diffHours <= 0) return 'Overdue';
    if (diffHours <= 24) return '< 24h';
    return '< 48h';
  }
}
