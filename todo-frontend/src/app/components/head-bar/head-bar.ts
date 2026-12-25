import { Component, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import {
  faCheckDouble,
  faListCheck,
  faPlus,
  faRightFromBracket,
  faRightToBracket,
} from '@fortawesome/free-solid-svg-icons';
import { AuthService } from '../../services/auth.service';
import { TodoService } from '../../services/todo.service';
import { NotificationCenter } from '../notification-center/notification-center';

@Component({
  imports: [FontAwesomeModule, NotificationCenter],
  selector: 'app-head-bar',
  styleUrl: './head-bar.css',
  templateUrl: './head-bar.html',
})
export class HeadBar {
  router = inject(Router);
  authService = inject(AuthService);
  todoService = inject(TodoService);

  isAuthenticated = this.authService.isAuthenticatedSignal;
  currentLogin = this.authService.currentLoginSignal;
  totalCount = this.todoService.totalCountSignal;
  doneCount = this.todoService.doneCountSignal;

  userInitial = computed(() => {
    const login = this.currentLogin();
    return login ? login.charAt(0).toUpperCase() : 'T';
  });

  faCheckDouble = faCheckDouble;
  faListCheck = faListCheck;
  faPlus = faPlus;
  faRightToBracket = faRightToBracket;
  faRightFromBracket = faRightFromBracket;

  goToTodoList() {
    this.router.navigate(['']);
  }

  goToNewTodo() {
    if (!this.authService.isAuthenticated()) {
      this.router.navigate(['/sign-in']);
      return;
    }

    const currentPath = this.router.url.split('?')[0];
    if (currentPath === '/' || currentPath === '/todo-list') {
      this.todoService.requestOpenNewModal();
    } else {
      this.router.navigate([''], { queryParams: { new: 'true' } });
    }
  }

  goToSignIn() {
    if (this.authService.isAuthenticated()) {
      this.todoService.syncCounts([]);
      this.authService.logout();
    } else {
      this.router.navigate(['/sign-in']);
    }
  }
}
