import { Component, input, output } from '@angular/core';
import type { CmsPage } from '../../types.ts';
import { SanitizedHtmlComponent } from '../components/sanitized-html.component.ts';

@Component({
  selector: 'app-legal-page',
  standalone: true,
  imports: [SanitizedHtmlComponent],
  template: `
    <div class="mx-auto max-w-4xl px-6 py-16">
      <p class="text-xs font-semibold tracking-wide text-[#1D4ED8]">Legal &amp; Governance</p>
      <h1 class="mt-2 font-display text-4xl font-bold tracking-tight text-[#0B1120]">
        {{ page()?.title || 'Policy Document' }}
      </h1>
      @if (page()?.subtitle) {
        <p class="mt-3 text-base text-slate-600">{{ page()!.subtitle }}</p>
      }
      @if (page()?.updated_at) {
        <p class="mt-2 font-mono text-xs text-slate-400 tabular-nums">
          Last updated: {{ formatDate(page()!.updated_at) }}
        </p>
      }
      <div class="mt-8 rounded-xl border border-slate-200 bg-white p-8 sm:p-10">
        @if (page()) {
          <app-sanitized-html [html]="page()!.content_html"></app-sanitized-html>
        } @else if (error()) {
          <div class="space-y-3">
            <p class="text-sm font-medium text-red-700">{{ error() }}</p>
            <button
              type="button"
              (click)="retry.emit()"
              class="cursor-pointer rounded-lg bg-[#0B1120] px-4 py-2 text-xs font-medium text-white hover:bg-[#1D4ED8]"
            >
              Retry Loading Document
            </button>
          </div>
        } @else if (loading()) {
          <p class="text-sm text-slate-500">Loading document...</p>
        } @else {
          <p class="text-sm text-slate-500">Policy document content is currently unavailable.</p>
        }
      </div>
    </div>
  `,
})
export class LegalPageComponent {
  readonly page = input<CmsPage | undefined>(undefined);
  readonly loading = input<boolean>(false);
  readonly error = input<string | null>(null);
  readonly retry = output<void>();

  formatDate(iso: string): string {
    return new Date(iso).toLocaleDateString();
  }
}
