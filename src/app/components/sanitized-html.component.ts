import { Component, computed, inject, input } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { sanitizeHtmlClient } from '../../lib/security.ts';

@Component({
  selector: 'app-sanitized-html',
  standalone: true,
  template: `<div [class]="'dn-prose ' + className()" [innerHTML]="trustedCleanHtml()"></div>`,
})
export class SanitizedHtmlComponent {
  private readonly sanitizer = inject(DomSanitizer);

  readonly html = input.required<string>();
  readonly className = input<string>('');

  // Dual-layer protection: strict DOMPurify allowlist runs BEFORE Angular's SafeHtml wrapper
  readonly trustedCleanHtml = computed<SafeHtml>(() => {
    const clean = sanitizeHtmlClient(this.html() || '');
    return this.sanitizer.bypassSecurityTrustHtml(clean);
  });
}
