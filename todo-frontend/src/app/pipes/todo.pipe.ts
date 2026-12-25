import { Pipe, PipeTransform } from '@angular/core';
import { Todo } from '../interfaces/todo';

@Pipe({
  name: 'todo',
  standalone: true,
})
export class TodoPipe implements PipeTransform {
  transform(todo: Todo): string {
    if (!todo || !todo.end_date || todo.done) {
      return '';
    }

    const currentDate = new Date().getTime();
    const endDate = new Date(todo.end_date).getTime();

    if (Number.isNaN(endDate)) {
      return '';
    }

    const twoDaysInMs = 2 * 24 * 60 * 60 * 1000;
    const diff = endDate - currentDate;

    return diff < twoDaysInMs ? 'todo-urgent-border' : '';
  }
}
