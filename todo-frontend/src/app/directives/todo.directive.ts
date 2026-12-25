import { Directive, ElementRef, HostListener, inject } from '@angular/core';

@Directive({
  selector: '[appTodo], [app-todo]',
  standalone: true,
})
export class TodoDirective {
  private el = inject(ElementRef);

  setShadow(shadow: string): void {
    this.el.nativeElement.style.boxShadow = shadow;
  }

  @HostListener('mouseenter')
  onMouseEnter(): void {
    this.setShadow('5px 5px 10px 2px rgba(0, 0, 0, 0.5), 0 14px 36px -8px rgba(236, 72, 153, 0.45)');
  }

  @HostListener('mouseleave')
  onMouseLeave(): void {
    this.setShadow('none');
  }
}
