import { Component, computed, HostListener, input, output, signal } from '@angular/core';
import { ChevronDown, LucideAngularModule, Menu, X } from 'lucide-angular';
import { safeExternalHref } from '../../lib/security.ts';
import type { AnchorTarget, LogoConfig, NavMenuItem, NavSubMenuItem, PublicRoute, SiteSettings } from '../../types.ts';

export type { AnchorTarget };

interface ResolvedHeaderItem {
  id: string;
  label: string;
  route: PublicRoute;
  anchor?: AnchorTarget;
  children: NavSubMenuItem[];
}

const DEFAULT_NAV: NavMenuItem[] = [
  {
    id: 'nav-services',
    label: 'Services',
    route: 'services',
    enabled: true,
    children: [
      { id: 'sub-ai-agents', label: 'AI Agents & RAG', route: 'services', enabled: true },
      { id: 'sub-robotics', label: 'Geek+ Warehouse Robotics', route: 'services', enabled: true },
      { id: 'sub-commerce', label: 'Magento, Shopify & Laravel', route: 'services', enabled: true },
    ],
  },
  { id: 'nav-expertise', label: 'Expertise', route: 'about', enabled: true, children: [] },
  { id: 'nav-blog', label: 'Blog', route: 'insights', enabled: true, children: [] },
  { id: 'nav-careers', label: 'Careers', route: 'careers', enabled: true, children: [] },
  { id: 'nav-contact', label: 'Contact', route: 'contact', enabled: true, children: [] },
];

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [LucideAngularModule],
  template: `
    <header class="fixed inset-x-0 top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div class="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-6">
        <!-- Zone 1: Brand Logo (Left default) -->
        @if (headerLogo().position === 'left') {
          <a
            href="#top"
            (click)="handleLogoClick($event)"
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
            } @else {
              <svg
                class="h-7 w-7 shrink-0"
                viewBox="0 0 32 32"
                fill="none"
                aria-hidden="true"
              >
                <rect width="32" height="32" rx="7" fill="#0B1120" />
                <path
                  d="M9.5 21.5V10.5L16 14.5L22.5 10.5V21.5"
                  stroke="#FFFFFF"
                  stroke-width="2.2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
                <circle cx="16" cy="21" r="2.2" fill="#1D4ED8" />
              </svg>
            }
            <span>{{ logoText() }}</span>
          </a>
        }

        <!-- Zone 2: Single-line Anchor & Navigation Links -->
        <nav
          [class]="
            'hidden items-center gap-6 md:flex ' +
            (headerLogo().position === 'center' ? 'flex-1 justify-start' : '')
          "
          aria-label="Main navigation"
        >
          @for (item of headerLinks(); track item.id) {
            <div
              class="relative"
              (mouseenter)="onMouseEnterItem(item)"
              (mouseleave)="onMouseLeaveItem(item)"
            >
              <div class="flex items-center gap-0.5">
                @if (item.anchor) {
                  <a
                    [href]="'#' + item.anchor"
                    (click)="handleAnchorClick($event, item.anchor)"
                    [class]="
                      'cursor-pointer whitespace-nowrap shrink-0 py-1 text-sm font-medium transition-colors ' +
                      (activeAnchor() === item.anchor
                        ? 'text-[#0B1120] underline decoration-[#1D4ED8] decoration-2 underline-offset-8'
                        : 'text-slate-600 hover:text-[#0B1120] hover:underline hover:decoration-slate-300 hover:underline-offset-8')
                    "
                  >
                    {{ item.label }}
                  </a>
                } @else {
                  <button
                    type="button"
                    (click)="handleNav(item.route)"
                    [class]="
                      'cursor-pointer whitespace-nowrap shrink-0 py-1 text-sm font-medium transition-colors ' +
                      (isItemActive(item)
                        ? 'text-[#0B1120] underline decoration-[#1D4ED8] decoration-2 underline-offset-8'
                        : 'text-slate-600 hover:text-[#0B1120] hover:underline hover:decoration-slate-300 hover:underline-offset-8')
                    "
                  >
                    {{ item.label }}
                  </button>
                }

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
          <a
            href="#top"
            (click)="handleLogoClick($event)"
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
            } @else {
              <svg
                class="h-7 w-7 shrink-0"
                viewBox="0 0 32 32"
                fill="none"
                aria-hidden="true"
              >
                <rect width="32" height="32" rx="7" fill="#0B1120" />
                <path
                  d="M9.5 21.5V10.5L16 14.5L22.5 10.5V21.5"
                  stroke="#FFFFFF"
                  stroke-width="2.2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
                <circle cx="16" cy="21" r="2.2" fill="#1D4ED8" />
              </svg>
            }
            <span>{{ logoText() }}</span>
          </a>
        }

        <!-- Zone 3: Right action cluster -->
        <div
          [class]="
            'flex shrink-0 items-center gap-4 ' +
            (headerLogo().position === 'center' ? 'flex-1 justify-end' : '')
          "
        >
          @if (headerLogo().position === 'right') {
            <a
              href="#top"
              (click)="handleLogoClick($event)"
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
              } @else {
                <svg
                  class="h-7 w-7 shrink-0"
                  viewBox="0 0 32 32"
                  fill="none"
                  aria-hidden="true"
                >
                  <rect width="32" height="32" rx="7" fill="#0B1120" />
                  <path
                    d="M9.5 21.5V10.5L16 14.5L22.5 10.5V21.5"
                    stroke="#FFFFFF"
                    stroke-width="2.2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                  <circle cx="16" cy="21" r="2.2" fill="#1D4ED8" />
                </svg>
              }
              <span>{{ logoText() }}</span>
            </a>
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
            [attr.aria-expanded]="mobileOpen()"
          >
            <lucide-icon [img]="mobileOpen() ? XIcon : MenuIcon" class="h-5 w-5" [size]="20"></lucide-icon>
          </button>
        </div>
      </div>

      @if (mobileOpen()) {
        <div class="border-t border-slate-200 bg-white px-6 py-4 shadow-sm md:hidden">
          <div class="flex flex-col gap-1">
            @for (item of headerLinks(); track item.id) {
              <div>
                @if (item.anchor) {
                  <a
                    [href]="'#' + item.anchor"
                    (click)="handleAnchorClick($event, item.anchor)"
                    [class]="
                      'block w-full py-2.5 text-left text-sm font-medium ' +
                      (activeAnchor() === item.anchor ? 'text-[#1D4ED8]' : 'text-slate-700 hover:text-[#0B1120]')
                    "
                  >
                    {{ item.label }}
                  </a>
                } @else {
                  <button
                    type="button"
                    (click)="handleNav(item.route)"
                    [class]="
                      'w-full py-2.5 text-left text-sm font-medium ' +
                      (currentRoute() === item.route ? 'text-[#1D4ED8]' : 'text-slate-700 hover:text-[#0B1120]')
                    "
                  >
                    {{ item.label }}
                  </button>
                }
                @if (enabledChildren(item).length > 0) {
                  <div class="ml-3 flex flex-col gap-1 border-l border-slate-200 pb-1 pl-3">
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
              class="mt-3 inline-flex items-center justify-center rounded-lg bg-[#0B1120] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#1D4ED8]"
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
  readonly anchorNavigate = output<AnchorTarget>();

  readonly mobileOpen = signal(false);
  readonly openDropdownId = signal<string | null>(null);
  readonly activeAnchor = signal<AnchorTarget | null>(null);

  readonly headerLinks = computed<ResolvedHeaderItem[]>(() => {
    const s = this.settings();
    const rawList = s?.nav_items?.length ? s.nav_items : DEFAULT_NAV;
    const enabled = rawList.filter((item) => item.enabled);

    const servicesSource = enabled.find(
      (i) => i.route === 'services' || i.id === 'nav-services'
    );
    const contactSource = enabled.find(
      (i) => i.route === 'contact' || i.id === 'nav-contact'
    );

    const resolved: ResolvedHeaderItem[] = [
      {
        id: 'anchor-services',
        label: 'Services',
        route: 'services',
        anchor: 'services',
        children: servicesSource?.children || DEFAULT_NAV[0].children || [],
      },
      {
        id: 'anchor-expertise',
        label: 'Expertise',
        route: 'about',
        anchor: 'expertise',
        children: [],
      },
    ];

    for (const item of enabled) {
      if (item === servicesSource || item === contactSource) continue;
      if (item.route === 'about' && item.label.toLowerCase() === 'expertise') continue;
      if (resolved.length < 4 && (item.route === 'insights' || item.route === 'careers')) {
        resolved.push({
          id: item.id,
          label: item.label,
          route: item.route,
          children: item.children || [],
        });
      }
    }

    resolved.push({
      id: 'anchor-contact',
      label: 'Contact',
      route: 'contact',
      anchor: 'contact',
      children: contactSource?.children || [],
    });

    return resolved;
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

  enabledChildren(item: ResolvedHeaderItem): NavSubMenuItem[] {
    return (item.children || []).filter((c) => c.enabled);
  }

  isItemActive(item: ResolvedHeaderItem): boolean {
    if (this.currentRoute() === item.route) return true;
    return this.enabledChildren(item).some((c) => c.route === this.currentRoute());
  }

  onMouseEnterItem(item: ResolvedHeaderItem): void {
    if (this.enabledChildren(item).length > 0) {
      this.openDropdownId.set(item.id);
    }
  }

  onMouseLeaveItem(item: ResolvedHeaderItem): void {
    if (this.openDropdownId() === item.id) {
      this.openDropdownId.set(null);
    }
  }

  toggleDropdown(event: Event, id: string): void {
    event.stopPropagation();
    this.openDropdownId.set(this.openDropdownId() === id ? null : id);
  }

  handleLogoClick(event: Event): void {
    event.preventDefault();
    this.activeAnchor.set(null);
    this.handleNav('home');
  }

  handleAnchorClick(event: Event, anchor: AnchorTarget): void {
    event.preventDefault();
    this.openDropdownId.set(null);
    this.mobileOpen.set(false);
    this.activeAnchor.set(anchor);
    this.anchorNavigate.emit(anchor);
  }

  handleSubNav(sub: NavSubMenuItem): void {
    this.openDropdownId.set(null);
    this.mobileOpen.set(false);
    this.activeAnchor.set(null);
    const service = sub.service?.trim() ? sub.service.trim() : undefined;
    this.navigate.emit({ route: sub.route, service });
  }

  handleNav(route: PublicRoute, service?: string): void {
    this.openDropdownId.set(null);
    this.mobileOpen.set(false);
    this.activeAnchor.set(null);
    this.navigate.emit({ route, service });
  }
}
