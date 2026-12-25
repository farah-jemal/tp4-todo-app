import { CommonModule, DatePipe } from '@angular/common';
import { Component, EventEmitter, HostListener, Input, Output, inject, signal } from '@angular/core';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import {
  faCalendarCheck,
  faCalendarPlus,
  faCheck,
  faClock,
  faPenToSquare,
  faXmark,
} from '@fortawesome/free-solid-svg-icons';
import { Todo } from '../../interfaces/todo';
import { TodoService } from '../../services/todo.service';

@Component({
  selector: 'app-todo-detail',
  standalone: true,
  imports: [CommonModule, FontAwesomeModule, DatePipe],
  templateUrl: './todo-detail.html',
  styleUrl: './todo-detail.css',
})
export class TodoDetail {
  private todoService = inject(TodoService);

  @Input() todo: Todo | null = null;
  @Output() closeModal = new EventEmitter<void>();
  @Output() todoUpdated = new EventEmitter<Todo>();
  @Output() editRequested = new EventEmitter<Todo>();

  isUpdating = signal(false);

  faCheck = faCheck;
  faXmark = faXmark;
  faCalendarPlus = faCalendarPlus;
  faCalendarCheck = faCalendarCheck;
  faPenToSquare = faPenToSquare;
  faClock = faClock;

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.close();
  }

  updateTodo(todo: Todo): void {
    if (this.isUpdating()) {
      return;
    }
    this.isUpdating.set(true);
    const updatedPayload: Todo = {
      ...todo,
      done: !todo.done,
    };

    this.todoService.updateTodo(updatedPayload).subscribe({
      next: (saved) => {
        this.todo = saved;
        this.isUpdating.set(false);
        this.todoUpdated.emit(saved);
      },
      error: () => {
        this.isUpdating.set(false);
      },
    });
  }

  onEditClick(): void {
    if (this.todo) {
      this.editRequested.emit(this.todo);
    }
  }

  close(): void {
    this.closeModal.emit();
  }
}
