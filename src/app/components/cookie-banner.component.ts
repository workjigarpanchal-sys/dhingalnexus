import { Component, effect, input, output, signal } from '@angular/core';
import { LucideAngularModule, ShieldCheck, X } from 'lucide-angular';
import type { CookieConsentState, PublicRoute } from '../../types.ts';

@Component({
  selector: 'app-cookie-banner',
  standalone: true,
  imports: [LucideAngularModule],
  template: `
    @if (consent() === 'undecided' && !modalOpen()) {
      <aside
        aria-label="Cookie preference notice"
        class="fixed right-4 bottom-4 left-4 z-50 mx-auto max-w-3xl rounded-xl border border-slate-200 bg-white px-5 py-3.5 shadow-lg sm:left-auto"
      >
        <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div class="text-xs leading-relaxed text-slate-600">
            <span class="font-semibold text-[#0B1120]">Privacy &amp; Cookies: </span>
            Dhingal Nexus uses essential security cookies and optional first-party analytics.
            <button
              type="button"
              (click)="navigate.emit('cookies')"
              class="cursor-pointer font-medium text-[#1D4ED8] underline underline-offset-2"
            >
              Cookie Policy
            </button>
          </div>
          <div class="flex shrink-0 flex-wrap items-center gap-2">
            <button
              type="button"
              (click)="openModal.emit()"
              class="cursor-pointer whitespace-nowrap rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Settings
            </button>
            <button
              type="button"
              (click)="saveConsent.emit('essential')"
              class="cursor-pointer whitespace-nowrap rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Essential Only
            </button>
            <button
              type="button"
              (click)="saveConsent.emit('analytics')"
              class="cursor-pointer whitespace-nowrap rounded-lg bg-[#0B1120] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#1D4ED8]"
            >
              Accept Analytics
            </button>
          </div>
        </div>
      </aside>
    }

    @if (modalOpen()) {
      <div
        class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cookie-settings-title"
      >
        <div class="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
          <div class="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
            <div class="flex items-center gap-2.5">
              <lucide-icon [img]="ShieldCheckIcon" class="h-5 w-5 text-[#1D4ED8]" [size]="20"></lucide-icon>
              <h2 id="cookie-settings-title" class="font-display text-lg font-bold text-[#0B1120]">
                Cookie &amp; Privacy Settings
              </h2>
            </div>
            <button
              type="button"
              (click)="closeModal.emit()"
              class="cursor-pointer rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              aria-label="Close cookie settings"
            >
              <lucide-icon [img]="XIcon" class="h-4 w-4" [size]="16"></lucide-icon>
            </button>
          </div>

          <div class="mt-5 space-y-4">
            <div class="rounded-lg border border-slate-200 bg-slate-50 p-4">
              <div class="flex items-center justify-between gap-4">
                <div>
                  <p class="text-sm font-semibold text-[#0B1120]">Strictly Necessary Security Cookies</p>
                  <p class="mt-1 text-xs leading-relaxed text-slate-600">
                    Protects form submissions, CSRF verification, and authenticated admin sessions. Always active.
                  </p>
                </div>
                <span class="shrink-0 text-xs font-medium text-emerald-700">Always Active</span>
              </div>
            </div>

            <div class="rounded-lg border border-slate-200 p-4">
              <div class="flex items-center justify-between gap-4">
                <div>
                  <p class="text-sm font-semibold text-[#0B1120]">First-Party Visitor Analytics</p>
                  <p class="mt-1 text-xs leading-relaxed text-slate-600">
                    Measures page views, career interest, and referral channels without third-party trackers or raw IP storage.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  [attr.aria-checked]="analyticsEnabled()"
                  (click)="analyticsEnabled.set(!analyticsEnabled())"
                  [class]="
                    'relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors ' +
                    (analyticsEnabled() ? 'bg-[#1D4ED8]' : 'bg-slate-300')
                  "
                >
                  <span
                    [class]="
                      'inline-block h-4 w-4 transform rounded-full bg-white transition-transform ' +
                      (analyticsEnabled() ? 'translate-x-6' : 'translate-x-1')
                    "
                  ></span>
                </button>
              </div>
            </div>
          </div>

          <div class="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
            <button
              type="button"
              (click)="closeModal.emit(); navigate.emit('cookies')"
              class="cursor-pointer text-xs font-medium text-[#1D4ED8] hover:underline"
            >
              Read Cookie Policy
            </button>
            <div class="flex items-center gap-2.5">
              <button
                type="button"
                (click)="saveConsent.emit('essential'); closeModal.emit()"
                class="cursor-pointer rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Essential Only
              </button>
              <button
                type="button"
                (click)="saveConsent.emit(analyticsEnabled() ? 'analytics' : 'essential'); closeModal.emit()"
                class="cursor-pointer rounded-lg bg-[#0B1120] px-4 py-2 text-xs font-medium text-white hover:bg-[#1D4ED8]"
              >
                Save Preferences
              </button>
            </div>
          </div>
        </div>
      </div>
    }
  `,
})
export class CookieBannerComponent {
  readonly ShieldCheckIcon = ShieldCheck;
  readonly XIcon = X;

  readonly consent = input.required<CookieConsentState>();
  readonly modalOpen = input.required<boolean>();

  readonly openModal = output<void>();
  readonly closeModal = output<void>();
  readonly saveConsent = output<'analytics' | 'essential'>();
  readonly navigate = output<PublicRoute>();

  readonly analyticsEnabled = signal(false);

  constructor() {
    effect(() => {
      this.analyticsEnabled.set(this.consent() === 'analytics');
    });
  }
}
