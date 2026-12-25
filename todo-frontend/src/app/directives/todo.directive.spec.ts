import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TodoDirective } from './todo.directive';

@Component({
  standalone: true,
  imports: [TodoDirective],
  template: `<div app-todo class="test-card">Todo Item</div>`,
})
class TestHostComponent {}

describe('TodoDirective', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TestHostComponent],
    }).compileComponents();
  });

  it('applies box-shadow on mouseenter and clears it on mouseleave', () => {
    const fixture = TestBed.createComponent(TestHostComponent);
    fixture.detectChanges();
    const card: HTMLElement = fixture.nativeElement.querySelector('.test-card');

    card.dispatchEvent(new Event('mouseenter'));
    expect(card.style.boxShadow).toContain('rgba(0, 0, 0, 0.5)');

    card.dispatchEvent(new Event('mouseleave'));
    expect(card.style.boxShadow).toBe('none');
  });
});
