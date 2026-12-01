import { Component, computed, input, output, signal } from '@angular/core';
import { LucideAngularModule, Menu, X } from 'lucide-angular';
import { safeExternalHref } from '../../lib/security.ts';
import type { NavMenuItem, PublicRoute, SiteSettings } from '../../types.ts';

const DEFAULT_NAV: NavMenuItem[] = [
  { id: 'nav-services', label: 'What We Do', route: 'services', enabled: true },
  { id: 'nav-blog', label: 'Blog', route: 'insights', enabled: true },
  { id: 'nav-about', label: 'About Us', route: 'about', enabled: true },
  { id: 'nav-careers', label: 'Careers', route: 'careers', enabled: true },
];

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [LucideAngularModule],
  template: `
    <header class="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div class="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-6">
        <!-- Zone 1: Single-line Brand Wordmark (with optional admin-configured logo icon) -->
        <button
          type="button"
          (click)="handleNav('home')"
          class="inline-flex shrink-0 cursor-pointer items-center gap-2.5 whitespace-nowrap text-left font-display text-lg font-bold tracking-tight text-[#0B1120] transition-colors hover:text-[#1D4ED8]"
        >
          @if (safeLogoUrl()) {
            <img
              [src]="safeLogoUrl()!"
              [alt]="logoText()"
              referrerpolicy="no-referrer"
              class="h-6 w-6 rounded object-contain"
            />
          }
          <span>{{ logoText() }}</span>
        </button>

        <!-- Zone 2: Dynamic single-line text navigation links -->
        <nav class="hidden items-center gap-7 md:flex" aria-label="Main navigation">
          @for (item of navItems(); track item.id) {
            <button
              type="button"
              (click)="handleNav(item.route)"
              [class]="
                'cursor-pointer whitespace-nowrap shrink-0 py-1 text-sm font-medium transition-colors ' +
                (currentRoute() === item.route
                  ? 'text-[#0B1120] underline decoration-[#1D4ED8] decoration-2 underline-offset-8'
                  : 'text-slate-600 hover:text-[#0B1120] hover:underline hover:decoration-slate-300 hover:underline-offset-8')
              "
            >
              {{ item.label }}
            </button>
          }
        </nav>

        <!-- Zone 3: 1 primary action -->
        <div class="flex shrink-0 items-center gap-3">
          <button
            type="button"
            (click)="handleNav('contact')"
            class="hidden shrink-0 cursor-pointer items-center justify-center whitespace-nowrap rounded-lg bg-[#0B1120] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#1D4ED8] md:inline-flex"
          >
            {{ ctaLabel() }}
          </button>

          <button
            type="button"
            (click)="mobileOpen.set(!mobileOpen())"
            class="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 md:hidden"
            [attr.aria-label]="mobileOpen() ? 'Close navigation menu' : 'Open navigation menu'"
          >
            <lucide-icon [img]="mobileOpen() ? XIcon : MenuIcon" class="h-5 w-5" [size]="20"></lucide-icon>
          </button>
        </div>
      </div>

      @if (mobileOpen()) {
        <div class="border-t border-slate-200 bg-white px-6 py-4 md:hidden">
          <div class="flex flex-col gap-3">
            @for (item of navItems(); track item.id) {
              <button
                type="button"
                (click)="handleNav(item.route)"
                [class]="
                  'py-2 text-left text-sm font-medium ' +
                  (currentRoute() === item.route ? 'text-[#1D4ED8]' : 'text-slate-700')
                "
              >
                {{ item.label }}
              </button>
            }
            <button
              type="button"
              (click)="handleNav('contact')"
              class="mt-2 inline-flex items-center justify-center rounded-lg bg-[#0B1120] px-4 py-2.5 text-sm font-medium text-white"
            >
              {{ ctaLabel() }}
            </button>
          </div>
        </div>
      }
    </header>
  `,
})
export class NavbarComponent {
  readonly MenuIcon = Menu;
  readonly XIcon = X;

  readonly currentRoute = input.required<PublicRoute>();
  readonly settings = input<SiteSettings | null>(null);
  readonly navigate = output<PublicRoute>();

  readonly mobileOpen = signal(false);

  readonly navItems = computed(() => {
    const s = this.settings();
    const list = s?.nav_items?.length ? s.nav_items : DEFAULT_NAV;
    return list.filter((item) => item.enabled);
  });

  readonly logoText = computed(() => this.settings()?.logo_text || 'Dhingal Nexus');
  readonly safeLogoUrl = computed(() => {
    const url = this.settings()?.logo_url;
    return url ? safeExternalHref(url) : null;
  });
  readonly ctaLabel = computed(() => this.settings()?.header_cta_label || 'Hire Us');

  handleNav(route: PublicRoute): void {
    this.mobileOpen.set(false);
    this.navigate.emit(route);
  }
}
