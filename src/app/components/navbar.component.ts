import { Component, computed, HostListener, input, output, signal } from '@angular/core';
import { ChevronDown, LucideAngularModule, Menu, X } from 'lucide-angular';
import { safeExternalHref } from '../../lib/security.ts';
import type { LogoConfig, NavMenuItem, NavSubMenuItem, PublicRoute, SiteSettings } from '../../types.ts';

const DEFAULT_NAV: NavMenuItem[] = [
  {
    id: 'nav-services',
    label: 'What We Do',
    route: 'services',
    enabled: true,
    children: [
      { id: 'sub-ai-agents', label: 'AI Agents & RAG', route: 'services', enabled: true },
      { id: 'sub-robotics', label: 'Geek+ Warehouse Robotics', route: 'services', enabled: true },
      { id: 'sub-commerce', label: 'Magento, Shopify & Laravel', route: 'services', enabled: true },
    ],
  },
  { id: 'nav-blog', label: 'Blog', route: 'insights', enabled: true, children: [] },
  { id: 'nav-about', label: 'About Us', route: 'about', enabled: true, children: [] },
  { id: 'nav-careers', label: 'Careers', route: 'careers', enabled: true, children: [] },
  { id: 'nav-contact', label: 'Contact', route: 'contact', enabled: true, children: [] },
];

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [LucideAngularModule],
  template: `
    <header class="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div class="mx-auto flex min-h-16 max-w-6xl items-center justify-between gap-6 px-6 py-2">
        <!-- Position: Left (default) -->
        @if (headerLogo().position === 'left') {
          <button
            type="button"
            (click)="handleNav('home')"
            class="inline-flex shrink-0 cursor-pointer items-center gap-2.5 whitespace-nowrap text-left font-display text-lg font-bold tracking-tight text-[#0B1120] transition-colors hover:text-[#1D4ED8]"
          >
            @if (safeLogoUrl()) {
              <img
                [src]="safeLogoUrl()!"
                [alt]="logoText()"
                [style.width.px]="headerLogo().width"
                [style.height.px]="headerLogo().height"
                referrerpolicy="no-referrer"
                class="rounded object-contain"
              />
            }
            <span>{{ logoText() }}</span>
          </button>
        }

        <!-- Dynamic single-line text navigation links with optional submenus -->
        <nav
          [class]="
            'hidden items-center gap-6 md:flex ' +
            (headerLogo().position === 'center' ? 'flex-1 justify-start' : '')
          "
          aria-label="Main navigation"
        >
          @for (item of navItems(); track item.id) {
            <div
              class="relative"
              (mouseenter)="onMouseEnterItem(item)"
              (mouseleave)="onMouseLeaveItem(item)"
            >
              <div class="flex items-center gap-0.5">
                <button
                  type="button"
                  (click)="handleTopLevelClick(item)"
                  [class]="
                    'cursor-pointer whitespace-nowrap shrink-0 py-1 text-sm font-medium transition-colors ' +
                    (isItemActive(item)
                      ? 'text-[#0B1120] underline decoration-[#1D4ED8] decoration-2 underline-offset-8'
                      : 'text-slate-600 hover:text-[#0B1120] hover:underline hover:decoration-slate-300 hover:underline-offset-8')
                  "
                >
                  {{ item.label }}
                </button>
                @if (enabledChildren(item).length > 0) {
                  <button
                    type="button"
                    (click)="toggleDropdown($event, item.id)"
                    [attr.aria-expanded]="openDropdownId() === item.id"
                    [attr.aria-label]="'Toggle ' + item.label + ' submenu'"
                    class="cursor-pointer rounded p-0.5 text-slate-400 transition-colors hover:text-[#0B1120]"
                  >
                    <lucide-icon
                      [img]="ChevronDownIcon"
                      [class]="
                        'h-3.5 w-3.5 transition-transform ' +
                        (openDropdownId() === item.id ? 'rotate-180 text-[#1D4ED8]' : '')
                      "
                      [size]="14"
                    ></lucide-icon>
                  </button>
                }
              </div>

              @if (enabledChildren(item).length > 0 && openDropdownId() === item.id) {
                <div
                  class="absolute left-0 top-full z-50 pt-2"
                  (click)="$event.stopPropagation()"
                >
                  <div class="min-w-56 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
                    @for (sub of enabledChildren(item); track sub.id) {
                      <button
                        type="button"
                        (click)="handleSubNav(sub)"
                        class="flex w-full cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-[#1D4ED8]"
                      >
                        <span>{{ sub.label }}</span>
                      </button>
                    }
                  </div>
                </div>
              }
            </div>
          }
        </nav>

        <!-- Position: Center -->
        @if (headerLogo().position === 'center') {
          <button
            type="button"
            (click)="handleNav('home')"
            class="inline-flex shrink-0 cursor-pointer items-center gap-2.5 whitespace-nowrap font-display text-lg font-bold tracking-tight text-[#0B1120] transition-colors hover:text-[#1D4ED8]"
          >
            @if (safeLogoUrl()) {
              <img
                [src]="safeLogoUrl()!"
                [alt]="logoText()"
                [style.width.px]="headerLogo().width"
                [style.height.px]="headerLogo().height"
                referrerpolicy="no-referrer"
                class="rounded object-contain"
              />
            }
            <span>{{ logoText() }}</span>
          </button>
        }

        <!-- Right action cluster (includes Brand if position === 'right') -->
        <div
          [class]="
            'flex shrink-0 items-center gap-4 ' +
            (headerLogo().position === 'center' ? 'flex-1 justify-end' : '')
          "
        >
          @if (headerLogo().position === 'right') {
            <button
              type="button"
              (click)="handleNav('home')"
              class="inline-flex shrink-0 cursor-pointer items-center gap-2.5 whitespace-nowrap font-display text-lg font-bold tracking-tight text-[#0B1120] transition-colors hover:text-[#1D4ED8]"
            >
              @if (safeLogoUrl()) {
                <img
                  [src]="safeLogoUrl()!"
                  [alt]="logoText()"
                  [style.width.px]="headerLogo().width"
                  [style.height.px]="headerLogo().height"
                  referrerpolicy="no-referrer"
                  class="rounded object-contain"
                />
              }
              <span>{{ logoText() }}</span>
            </button>
          }

          <button
            type="button"
            (click)="handleNav('hire-us')"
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
          <div class="flex flex-col gap-2">
            @for (item of navItems(); track item.id) {
              <div>
                <button
                  type="button"
                  (click)="handleNav(item.route)"
                  [class]="
                    'w-full py-2 text-left text-sm font-medium ' +
                    (currentRoute() === item.route ? 'text-[#1D4ED8]' : 'text-slate-700')
                  "
                >
                  {{ item.label }}
                </button>
                @if (enabledChildren(item).length > 0) {
                  <div class="ml-3 flex flex-col gap-1 border-l border-slate-200 pl-3 pb-1">
                    @for (sub of enabledChildren(item); track sub.id) {
                      <button
                        type="button"
                        (click)="handleSubNav(sub)"
                        class="py-1.5 text-left text-xs font-medium text-slate-600 hover:text-[#1D4ED8]"
                      >
                        {{ sub.label }}
                      </button>
                    }
                  </div>
                }
              </div>
            }
            <button
              type="button"
              (click)="handleNav('hire-us')"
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
  readonly ChevronDownIcon = ChevronDown;
  readonly MenuIcon = Menu;
  readonly XIcon = X;

  readonly currentRoute = input.required<PublicRoute>();
  readonly settings = input<SiteSettings | null>(null);
  readonly navigate = output<{ route: PublicRoute; service?: string }>();

  readonly mobileOpen = signal(false);
  readonly openDropdownId = signal<string | null>(null);

  readonly navItems = computed(() => {
    const s = this.settings();
    const list = s?.nav_items?.length ? s.nav_items : DEFAULT_NAV;
    return list.filter((item) => item.enabled);
  });

  readonly logoText = computed(() => this.settings()?.logo_text || 'Dhingal Nexus');
  readonly headerLogo = computed<LogoConfig>(() => {
    const s = this.settings();
    return (
      s?.header_logo || {
        url: s?.logo_url || '',
        width: 32,
        height: 32,
        position: 'left',
      }
    );
  });
  readonly safeLogoUrl = computed(() => {
    const url = this.headerLogo().url || this.settings()?.logo_url;
    return url ? safeExternalHref(url) : null;
  });
  readonly ctaLabel = computed(() => this.settings()?.header_cta_label || 'Hire Us');

  @HostListener('document:click')
  onDocumentClick(): void {
    this.openDropdownId.set(null);
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.openDropdownId.set(null);
    this.mobileOpen.set(false);
  }

  enabledChildren(item: NavMenuItem): NavSubMenuItem[] {
    return (item.children || []).filter((c) => c.enabled);
  }

  isItemActive(item: NavMenuItem): boolean {
    if (this.currentRoute() === item.route) return true;
    return this.enabledChildren(item).some((c) => c.route === this.currentRoute());
  }

  onMouseEnterItem(item: NavMenuItem): void {
    if (this.enabledChildren(item).length > 0) {
      this.openDropdownId.set(item.id);
    }
  }

  onMouseLeaveItem(item: NavMenuItem): void {
    if (this.openDropdownId() === item.id) {
      this.openDropdownId.set(null);
    }
  }

  toggleDropdown(event: Event, id: string): void {
    event.stopPropagation();
    this.openDropdownId.set(this.openDropdownId() === id ? null : id);
  }

  handleTopLevelClick(item: NavMenuItem): void {
    this.handleNav(item.route);
  }

  handleSubNav(sub: NavSubMenuItem): void {
    this.openDropdownId.set(null);
    this.mobileOpen.set(false);
    const service = sub.service?.trim() ? sub.service.trim() : undefined;
    this.navigate.emit({ route: sub.route, service });
  }

  handleNav(route: PublicRoute, service?: string): void {
    this.openDropdownId.set(null);
    this.mobileOpen.set(false);
    this.navigate.emit({ route, service });
  }
}
