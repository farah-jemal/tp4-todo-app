import { Todo } from '../interfaces/todo';
import { TodoPipe } from './todo.pipe';

describe('TodoPipe', () => {
  const pipe = new TodoPipe();

  it('returns urgent red border class when end_date is less than 2 days away and not done', () => {
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
    const todo: Todo = {
      _id: '1',
      name: 'Urgent task',
      description: 'Due soon',
      creation_date: new Date(),
      end_date: tomorrow,
      done: false,
    };
    expect(pipe.transform(todo)).toBe('todo-urgent-border');
  });

  it('returns empty string when end_date is more than 2 days away', () => {
    const nextWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    const todo: Todo = {
      _id: '2',
      name: 'Future task',
      description: 'Plenty of time',
      creation_date: new Date(),
      end_date: nextWeek,
      done: false,
    };
    expect(pipe.transform(todo)).toBe('');
  });

  it('returns empty string when todo is already done', () => {
    const tomorrow = new Date(Date.now() + 12 * 60 * 60 * 1000);
    const todo: Todo = {
      _id: '3',
      name: 'Completed urgent task',
      description: 'Already finished',
      creation_date: new Date(),
      end_date: tomorrow,
      done: true,
    };
    expect(pipe.transform(todo)).toBe('');
  });
});
