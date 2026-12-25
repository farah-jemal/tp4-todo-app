import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import {
  faArrowRightToBracket,
  faCheckCircle,
  faEnvelope,
  faEye,
  faEyeSlash,
  faLock,
  faShieldHalved,
  faUser,
  faUserPlus,
  faWandMagicSparkles,
} from '@fortawesome/free-solid-svg-icons';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-todo-reactive-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FontAwesomeModule],
  templateUrl: './todo-reactive-form.html',
  styleUrl: './todo-reactive-form.css',
})
export class TodoReactiveForm implements OnInit {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private router = inject(Router);

  mode = signal<'login' | 'register'>('login');
  showPassword = signal(false);
  isSubmitting = signal(false);
  errorMessage = signal<string | null>(null);

  authForm: FormGroup = this.fb.group({
    fullName: [''],
    login: ['', [Validators.required, Validators.minLength(3)]],
    password: ['', [Validators.required, Validators.minLength(3)]],
  });

  faShieldHalved = faShieldHalved;
  faEnvelope = faEnvelope;
  faLock = faLock;
  faUser = faUser;
  faEye = faEye;
  faEyeSlash = faEyeSlash;
  faArrowRightToBracket = faArrowRightToBracket;
  faUserPlus = faUserPlus;
  faWandMagicSparkles = faWandMagicSparkles;
  faCheckCircle = faCheckCircle;

  ngOnInit(): void {
    if (this.authService.isAuthenticated()) {
      this.router.navigate(['']);
    }
  }

  switchMode(nextMode: 'login' | 'register'): void {
    this.mode.set(nextMode);
    this.errorMessage.set(null);
  }

  togglePasswordVisibility(): void {
    this.showPassword.update((v) => !v);
  }

  fillDemoCredentials(): void {
    this.mode.set('login');
    this.errorMessage.set(null);
    this.authForm.patchValue({
      login: 'mail@gmail.com',
      password: 'bingo',
    });
  }

  onSubmit(): void {
    if (this.authForm.invalid || this.isSubmitting()) {
      this.authForm.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);
    this.errorMessage.set(null);

    const { login, password, fullName } = this.authForm.value;
    const request$ =
      this.mode() === 'login'
        ? this.authService.login(login, password)
        : this.authService.register(login, password, fullName);

    request$.subscribe({
      next: () => {
        this.isSubmitting.set(false);
        this.router.navigate(['']);
      },
      error: (err) => {
        this.isSubmitting.set(false);
        this.errorMessage.set(
          err?.error?.message || 'Authentication failed. Check credentials and backend server.'
        );
      },
    });
  }
}
