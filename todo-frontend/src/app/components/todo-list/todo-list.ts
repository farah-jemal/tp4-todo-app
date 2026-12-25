import { CommonModule, DatePipe, NgClass } from '@angular/common';
import { Component, ElementRef, HostListener, OnDestroy, OnInit, ViewChild, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import {
  faArrowUpWideShort,
  faCalendarDay,
  faCheck,
  faCheckDouble,
  faClock,
  faFire,
  faList,
  faMagnifyingGlass,
  faPenToSquare,
  faPlus,
  faRotate,
  faTrash,
  faX,
} from '@fortawesome/free-solid-svg-icons';
import { Subscription } from 'rxjs';
import { TodoDirective } from '../../directives/todo.directive';
import { Todo } from '../../interfaces/todo';
import { TodoPipe } from '../../pipes/todo.pipe';
import { AuthService } from '../../services/auth.service';
import { TodoService } from '../../services/todo.service';
import { TodoDetail } from '../todo-detail/todo-detail';
import { TodoTemplateDrivenForm } from '../todo-template-driven-form/todo-template-driven-form';
import { UpdateTodo } from '../update-todo/update-todo';

type FilterMode = 'all' | 'active' | 'done' | 'urgent';
type SortMode = 'end_date' | 'newest' | 'name' | 'status';

@Component({
  selector: 'app-todo-list',
  standalone: true,
  imports: [
    CommonModule,
    NgClass,
    DatePipe,
    FormsModule,
    FontAwesomeModule,
    TodoDirective,
    TodoPipe,
    TodoDetail,
    TodoTemplateDrivenForm,
    UpdateTodo,
  ],
  templateUrl: './todo-list.html',
  styleUrl: './todo-list.css',
})
export class TodoList implements OnInit, OnDestroy {
  private todoService = inject(TodoService);
  private authService = inject(AuthService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  private subscriptions = new Subscription();
  private toastTimer: ReturnType<typeof setTimeout> | null = null;

  todos = signal<Todo[]>([]);
  isLoading = signal<boolean>(true);
  errorMessage = signal<string | null>(null);

  searchQuery = signal<string>('');
  activeFilter = signal<FilterMode>('all');
  sortBy = signal<SortMode>('end_date');

  selectedTodo = signal<Todo | null>(null);
  todoToUpdate = signal<Todo | null>(null);
  isDetailVisible = signal<boolean>(false);
  isNewModalVisible = signal<boolean>(false);
  isUpdateModalVisible = signal<boolean>(false);

  toast = signal<{ message: string; type: 'success' | 'info' | 'error'; undoTodo?: Todo } | null>(null);
  isRefreshing = signal<boolean>(false);
  @ViewChild('searchInput') searchInputRef?: ElementRef<HTMLInputElement>;

  userName = computed(() => this.authService.currentNameSignal() || 'Creator');

  totalCount = computed(() => this.todos().length);
  doneCount = computed(() => this.todos().filter((t) => t.done).length);
  pendingCount = computed(() => this.todos().filter((t) => !t.done).length);
  urgentCount = computed(() => this.todos().filter((t) => this.isTodoUrgent(t)).length);

  completionRate = computed(() => {
    const total = this.totalCount();
    if (total === 0) {
      return 0;
    }
    return Math.round((this.doneCount() / total) * 100);
  });

  readonly ringCircumference = 2 * Math.PI * 36;
  ringDashOffset = computed(() => {
    return this.ringCircumference - (this.completionRate() / 100) * this.ringCircumference;
  });

  filteredTodos = computed(() => {
    const query = this.searchQuery().trim().toLowerCase();
    const filter = this.activeFilter();
    const sort = this.sortBy();

    const filtered = this.todos().filter((todo) => {
      if (filter === 'active' && todo.done) return false;
      if (filter === 'done' && !todo.done) return false;
      if (filter === 'urgent' && !this.isTodoUrgent(todo)) return false;

      if (query) {
        const nameMatch = (todo.name || '').toLowerCase().includes(query);
        const descMatch = (todo.description || '').toLowerCase().includes(query);
        return nameMatch || descMatch;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sort === 'name') {
        return a.name.localeCompare(b.name);
      }
      if (sort === 'status') {
        return Number(a.done) - Number(b.done);
      }
      if (sort === 'newest') {
        return new Date(b.creation_date || 0).getTime() - new Date(a.creation_date || 0).getTime();
      }
      return new Date(a.end_date || 0).getTime() - new Date(b.end_date || 0).getTime();
    });
  });

  // FontAwesome icons
  faX = faX;
  faCheck = faCheck;
  faList = faList;
  faPenToSquare = faPenToSquare;
  faTrash = faTrash;
  faPlus = faPlus;
  faMagnifyingGlass = faMagnifyingGlass;
  faFire = faFire;
  faCheckDouble = faCheckDouble;
  faClock = faClock;
  faCalendarDay = faCalendarDay;
  faArrowUpWideShort = faArrowUpWideShort;
  faRotate = faRotate;

  ngOnInit(): void {
    this.loadTodos();

    this.subscriptions.add(
      this.authService.refreshProfile().subscribe({
        error: () => {
          // Ignore silent profile refresh errors if backend hasn't restarted yet
        },
      })
    );

    this.subscriptions.add(
      this.todoService.openNewModal$.subscribe(() => {
        this.showNewTodoModal();
      })
    );

    this.subscriptions.add(
      this.route.queryParamMap.subscribe((params) => {
        if (params.get('new') === 'true') {
          this.showNewTodoModal();
          this.router.navigate([], {
            relativeTo: this.route,
            queryParams: {},
            replaceUrl: true,
          });
        }
      })
    );
  }

  @HostListener('document:keydown', ['$event'])
  onGlobalKeydown(event: KeyboardEvent): void {
    const target = event.target as HTMLElement | null;
    const isTyping =
      target?.tagName === 'INPUT' ||
      target?.tagName === 'TEXTAREA' ||
      target?.tagName === 'SELECT' ||
      target?.isContentEditable;

    if (isTyping || this.isDetailVisible() || this.isNewModalVisible() || this.isUpdateModalVisible()) {
      return;
    }

    if (event.key === '/') {
      event.preventDefault();
      this.searchInputRef?.nativeElement.focus();
    } else if (event.key.toLowerCase() === 'n') {
      event.preventDefault();
      this.showNewTodoModal();
    }
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
    if (this.toastTimer) {
      clearTimeout(this.toastTimer);
    }
  }

  refreshFromDb(): void {
    this.isRefreshing.set(true);
    this.todoService.getTodos().subscribe({
      next: (data) => {
        this.todos.set(data);
        this.todoService.syncCounts(data);
        this.isRefreshing.set(false);
        this.showToast('Workspace synced!', 'info');
      },
      error: () => {
        this.isRefreshing.set(false);
        this.showToast('Unable to sync tasks.', 'error');
      },
    });
  }

  loadTodos(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);
    this.todoService.getTodos().subscribe({
      next: (data) => {
        this.todos.set(data);
        this.todoService.syncCounts(data);
        this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
        this.errorMessage.set('Could not load tasks right now. Please check your connection and try again.');
      },
    });
  }

  isTodoUrgent(todo: Todo): boolean {
    if (!todo.end_date || todo.done) {
      return false;
    }
    const diff = new Date(todo.end_date).getTime() - new Date().getTime();
    return diff < 2 * 24 * 60 * 60 * 1000;
  }

  getDueBadgeLabel(todo: Todo): string {
    if (!todo.end_date) {
      return 'No due date';
    }
    if (todo.done) {
      return 'Completed';
    }
    const diffMs = new Date(todo.end_date).getTime() - new Date().getTime();
    const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
    if (diffDays < 0) {
      return `${Math.abs(diffDays)}d overdue`;
    }
    if (diffDays === 0) {
      return 'Due today';
    }
    if (diffDays === 1) {
      return 'Due tomorrow';
    }
    if (diffDays < 2) {
      return 'Due < 2 days';
    }
    return `${diffDays}d remaining`;
  }

  setFilter(mode: FilterMode): void {
    this.activeFilter.set(mode);
  }

  showDetail(todo: Todo): void {
    this.selectedTodo.set(todo);
    this.isDetailVisible.set(true);

    this.todoService.getTodoById(todo._id).subscribe({
      next: (fresh) => {
        this.selectedTodo.set(fresh);
      },
      error: () => {
        // Keep optimistic local selection if network call fails
      },
    });
  }

  closeDetail(): void {
    this.isDetailVisible.set(false);
    this.selectedTodo.set(null);
  }

  showNewTodoModal(): void {
    this.isDetailVisible.set(false);
    this.isUpdateModalVisible.set(false);
    this.isNewModalVisible.set(true);
  }

  closeNewTodoModal(): void {
    this.isNewModalVisible.set(false);
  }

  showUpdate(todo: Todo): void {
    this.isDetailVisible.set(false);
    this.isNewModalVisible.set(false);
    this.todoToUpdate.set({ ...todo });
    this.isUpdateModalVisible.set(true);
  }

  closeUpdateModal(): void {
    this.isUpdateModalVisible.set(false);
    this.todoToUpdate.set(null);
  }

  onTodoAdded(created: Todo): void {
    const nextList = [created, ...this.todos()];
    this.todos.set(nextList);
    this.todoService.syncCounts(nextList);
    this.closeNewTodoModal();
    this.showToast(`"${created.name}" added to your workspace!`, 'success');
  }

  onTodoUpdated(updated: Todo): void {
    const nextList = this.todos().map((t) => (t._id === updated._id ? updated : t));
    this.todos.set(nextList);
    this.todoService.syncCounts(nextList);
    if (this.selectedTodo()?._id === updated._id) {
      this.selectedTodo.set(updated);
    }
    this.closeUpdateModal();
    this.showToast(`"${updated.name}" updated!`, 'success');
  }

  toggleQuickDone(todo: Todo, event: Event): void {
    event.stopPropagation();
    const updatedPayload: Todo = { ...todo, done: !todo.done };
    this.todoService.updateTodo(updatedPayload).subscribe({
      next: (saved) => {
        const nextList = this.todos().map((t) => (t._id === saved._id ? saved : t));
        this.todos.set(nextList);
        this.todoService.syncCounts(nextList);
        this.showToast(
          saved.done ? `"${saved.name}" marked as done!` : `"${saved.name}" reopened.`,
          'info'
        );
      },
      error: () => {
        this.showToast('Failed to update task status.', 'error');
      },
    });
  }

  deleteTodo(todo: Todo): void {
    this.todoService.deleteTodo(todo._id).subscribe({
      next: () => {
        const nextList = this.todos().filter((t) => t._id !== todo._id);
        this.todos.set(nextList);
        this.todoService.syncCounts(nextList);
        this.showToast(`"${todo.name}" deleted.`, 'info', todo);
      },
      error: () => {
        this.showToast('Unable to delete task.', 'error');
      },
    });
  }

  undoDelete(deletedTodo: Todo): void {
    const payload: Partial<Todo> = {
      name: deletedTodo.name,
      description: deletedTodo.description,
      done: deletedTodo.done,
      creation_date: deletedTodo.creation_date,
      end_date: deletedTodo.end_date,
    };
    this.todoService.addTodo(payload).subscribe({
      next: (restored) => {
        const nextList = [restored, ...this.todos()];
        this.todos.set(nextList);
        this.todoService.syncCounts(nextList);
        this.showToast(`"${restored.name}" restored!`, 'success');
      },
      error: () => {
        this.showToast('Could not restore task.', 'error');
      },
    });
  }

  private showToast(message: string, type: 'success' | 'info' | 'error', undoTodo?: Todo): void {
    this.toast.set({ message, type, undoTodo });
    if (this.toastTimer) {
      clearTimeout(this.toastTimer);
    }
    this.toastTimer = setTimeout(() => {
      this.toast.set(null);
    }, undoTodo ? 5000 : 3200);
  }
}
