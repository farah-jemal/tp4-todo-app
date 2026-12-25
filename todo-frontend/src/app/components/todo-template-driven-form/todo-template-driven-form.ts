import { CommonModule } from '@angular/common';
import { Component, EventEmitter, HostListener, Output, inject, signal } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { faPlus, faXmark } from '@fortawesome/free-solid-svg-icons';
import { Todo } from '../../interfaces/todo';
import { TodoService } from '../../services/todo.service';

@Component({
  selector: 'app-todo-template-driven-form',
  standalone: true,
  imports: [CommonModule, FormsModule, FontAwesomeModule],
  templateUrl: './todo-template-driven-form.html',
  styleUrl: './todo-template-driven-form.css',
})
export class TodoTemplateDrivenForm {
  private todoService = inject(TodoService);

  @Output() closeModal = new EventEmitter<void>();
  @Output() todoAdded = new EventEmitter<Todo>();

  name = '';
  endDate = this.getDefaultDate();
  description = '';

  isSubmitting = signal(false);
  errorMessage = signal<string | null>(null);

  faPlus = faPlus;
  faXmark = faXmark;

  private getDefaultDate(): string {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().split('T')[0];
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.close();
  }

  addTodo(form: NgForm): void {
    if (form.invalid || this.isSubmitting()) {
      form.control.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);
    this.errorMessage.set(null);

    const newTodo: Partial<Todo> = {
      name: this.name.trim(),
      description: this.description.trim(),
      done: false,
      creation_date: new Date(),
      end_date: new Date(this.endDate),
    };

    this.todoService.addTodo(newTodo).subscribe({
      next: (created) => {
        this.isSubmitting.set(false);
        this.todoAdded.emit(created);
        form.resetForm({
          name: '',
          endDate: this.getDefaultDate(),
          description: '',
        });
      },
      error: (err) => {
        this.isSubmitting.set(false);
        this.errorMessage.set(err?.error?.message || 'Unable to create todo. Check backend connection.');
      },
    });
  }

  close(): void {
    this.closeModal.emit();
  }
}
