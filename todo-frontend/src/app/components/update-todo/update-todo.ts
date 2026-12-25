import { CommonModule } from '@angular/common';
import { Component, EventEmitter, HostListener, Input, OnChanges, Output, SimpleChanges, inject, signal } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { faPenToSquare, faXmark } from '@fortawesome/free-solid-svg-icons';
import { Todo } from '../../interfaces/todo';
import { TodoService } from '../../services/todo.service';

@Component({
  selector: 'app-update-todo',
  standalone: true,
  imports: [CommonModule, FormsModule, FontAwesomeModule],
  templateUrl: './update-todo.html',
  styleUrl: './update-todo.css',
})
export class UpdateTodo implements OnChanges {
  private todoService = inject(TodoService);

  @Input() todo: Todo | null = null;
  @Output() closeModal = new EventEmitter<void>();
  @Output() todoUpdated = new EventEmitter<Todo>();

  name = '';
  endDate = '';
  description = '';
  done = false;

  isSubmitting = signal(false);
  errorMessage = signal<string | null>(null);

  faPenToSquare = faPenToSquare;
  faXmark = faXmark;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['todo'] && this.todo) {
      this.name = this.todo.name || '';
      this.description = this.todo.description || '';
      this.done = !!this.todo.done;
      this.endDate = this.formatDateForInput(this.todo.end_date);
      this.errorMessage.set(null);
    }
  }

  private formatDateForInput(value: Date | string | undefined): string {
    if (!value) {
      return '';
    }
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) {
      return '';
    }
    return parsed.toISOString().split('T')[0];
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.close();
  }

  updateTodo(form: NgForm): void {
    if (!this.todo || form.invalid || this.isSubmitting()) {
      form.control.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);
    this.errorMessage.set(null);

    const payload: Todo = {
      ...this.todo,
      name: this.name.trim(),
      description: this.description.trim(),
      done: this.done,
      end_date: this.endDate ? new Date(this.endDate) : this.todo.end_date,
    };

    this.todoService.updateTodo(payload).subscribe({
      next: (updated) => {
        this.isSubmitting.set(false);
        this.todoUpdated.emit(updated);
      },
      error: (err) => {
        this.isSubmitting.set(false);
        this.errorMessage.set(err?.error?.message || 'Unable to update todo. Please try again.');
      },
    });
  }

  close(): void {
    this.closeModal.emit();
  }
}
