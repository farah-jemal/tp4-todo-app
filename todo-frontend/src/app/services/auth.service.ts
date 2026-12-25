import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { API_BASE_URL } from '../../environments/api';
import { User } from '../interfaces/user';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);

  private readonly tokenKey = 'token';
  private readonly loginKey = 'user_login';
  private readonly nameKey = 'user_name';

  isAuthenticatedSignal = signal<boolean>(this.hasValidToken());
  currentLoginSignal = signal<string | null>(this.readStorage(this.loginKey));
  currentNameSignal = signal<string | null>(this.readStorage(this.nameKey));

  private readStorage(key: string): string | null {
    if (typeof window === 'undefined') {
      return null;
    }
    return localStorage.getItem(key);
  }

  private hasValidToken(): boolean {
    const token = this.readStorage(this.tokenKey);
    return !!token && token.trim().length > 0;
  }

  login(login: string, password: string): Observable<User> {
    return this.http.post<User>(`${API_BASE_URL}/auth/login`, { login, password }).pipe(
      tap((user) => this.persistSession(user))
    );
  }

  register(login: string, password: string, fullName?: string): Observable<User> {
    return this.http.post<User>(`${API_BASE_URL}/auth/register`, { login, password, fullName }).pipe(
      tap((user) => this.persistSession(user))
    );
  }

  refreshProfile(): Observable<User> {
    return this.http.get<User>(`${API_BASE_URL}/auth/me`).pipe(
      tap((user) => {
        if (user && user.login) {
          localStorage.setItem(this.loginKey, user.login);
          localStorage.setItem(this.nameKey, user.fullName || user.login);
          this.currentLoginSignal.set(user.login);
          this.currentNameSignal.set(user.fullName || user.login);
        }
      })
    );
  }

  private persistSession(user: User): void {
    if (user.token) {
      localStorage.setItem(this.tokenKey, user.token);
      localStorage.setItem(this.loginKey, user.login);
      localStorage.setItem(this.nameKey, user.fullName || user.login);
      this.isAuthenticatedSignal.set(true);
      this.currentLoginSignal.set(user.login);
      this.currentNameSignal.set(user.fullName || user.login);
    }
  }

  logout(): void {
    localStorage.removeItem(this.tokenKey);
    localStorage.removeItem(this.loginKey);
    localStorage.removeItem(this.nameKey);
    this.isAuthenticatedSignal.set(false);
    this.currentLoginSignal.set(null);
    this.currentNameSignal.set(null);
    this.router.navigate(['/sign-in']);
  }

  getToken(): string | null {
    return this.readStorage(this.tokenKey);
  }

  isAuthenticated(): boolean {
    const valid = this.hasValidToken();
    if (this.isAuthenticatedSignal() !== valid) {
      this.isAuthenticatedSignal.set(valid);
    }
    return valid;
  }
}
