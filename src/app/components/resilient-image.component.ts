import { Component, input, signal } from '@angular/core';

@Component({
  selector: 'app-resilient-image',
  standalone: true,
  template: `
    @if (failed() || !src()) {
      <div
        [class]="'flex items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6 text-center text-xs font-medium text-slate-300 ' + imgClass()"
      >
        <span>{{ alt() }}</span>
      </div>
    } @else {
      <img
        [src]="src()"
        [alt]="alt()"
        referrerpolicy="no-referrer"
        (error)="failed.set(true)"
        [class]="imgClass()"
      />
    }
  `,
})
export class ResilientImageComponent {
  readonly src = input.required<string>();
  readonly alt = input.required<string>();
  readonly imgClass = input<string>('');
  readonly failed = signal(false);
}
