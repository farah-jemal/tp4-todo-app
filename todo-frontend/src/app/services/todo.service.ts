import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, Subject, tap } from 'rxjs';
import { API_BASE_URL } from '../../environments/api';
import { Todo } from '../interfaces/todo';

@Injectable({
  providedIn: 'root',
})
export class TodoService {
  private http = inject(HttpClient);
  private apiUrl = `${API_BASE_URL}/todos`;

  private openNewModalSubject = new Subject<void>();
  openNewModal$ = this.openNewModalSubject.asObservable();

  totalCountSignal = signal<number>(0);
  doneCountSignal = signal<number>(0);

  requestOpenNewModal(): void {
    this.openNewModalSubject.next();
  }

  syncCounts(todos: Todo[]): void {
    this.totalCountSignal.set(todos.length);
    this.doneCountSignal.set(todos.filter((t) => t.done).length);
  }

  getTodos(): Observable<Todo[]> {
    return this.http.get<Todo[]>(this.apiUrl).pipe(
      tap((todos) => this.syncCounts(todos))
    );
  }

  getTodoById(id: string): Observable<Todo> {
    return this.http.get<Todo>(`${this.apiUrl}/${id}`);
  }

  addTodo(todo: Partial<Todo>): Observable<Todo> {
    return this.http.post<Todo>(`${this.apiUrl}/new`, todo);
  }

  updateTodo(todo: Todo): Observable<Todo> {
    return this.http.put<Todo>(`${this.apiUrl}/update/${todo._id}`, todo);
  }

  deleteTodo(id: string): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${this.apiUrl}/delete/${id}`);
  }
}
