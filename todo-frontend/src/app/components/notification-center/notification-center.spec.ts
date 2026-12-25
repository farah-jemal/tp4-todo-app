import { provideHttpClient } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NotificationCenter } from './notification-center';

describe('NotificationCenter', () => {
  let component: NotificationCenter;
  let fixture: ComponentFixture<NotificationCenter>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [NotificationCenter],
      providers: [provideHttpClient()],
    }).compileComponents();

    fixture = TestBed.createComponent(NotificationCenter);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create and compute urgency tags accurately', () => {
    expect(component).toBeTruthy();

    const overdue = {
      _id: '1',
      name: 'Late task',
      description: 'desc',
      creation_date: new Date(),
      end_date: new Date(Date.now() - 2 * 3600 * 1000),
      done: false,
    };
    const under24h = {
      ...overdue,
      _id: '2',
      end_date: new Date(Date.now() + 10 * 3600 * 1000),
    };
    const under48h = {
      ...overdue,
      _id: '3',
      end_date: new Date(Date.now() + 36 * 3600 * 1000),
    };

    expect(component.getUrgencyTag(overdue)).toBe('Overdue');
    expect(component.getUrgencyTag(under24h)).toBe('< 24h');
    expect(component.getUrgencyTag(under48h)).toBe('< 48h');
  });
});
