import { Routes } from '@angular/router';
import { authorizationGuard } from './services/authorization.service';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./components/todo-list/todo-list').then((m) => m.TodoList),
    canActivate: [authorizationGuard],
  },
  {
    path: 'todo-list',
    loadComponent: () => import('./components/todo-list/todo-list').then((m) => m.TodoList),
    canActivate: [authorizationGuard],
  },
  {
    path: 'sign-in',
    loadComponent: () =>
      import('./components/todo-reactive-form/todo-reactive-form').then((m) => m.TodoReactiveForm),
  },
  {
    path: '**',
    redirectTo: '',
  },
];
