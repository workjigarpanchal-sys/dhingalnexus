import { Component, computed, input, output } from '@angular/core';
import { safeExternalHref } from '../../lib/security.ts';
import type { AnchorTarget, LogoConfig, PublicRoute, SiteSettings, SocialLink } from '../../types.ts';

interface SitemapItem {
  label: string;
  anchor: AnchorTarget;
}

const DEFAULT_SOCIAL_LINKS: SocialLink[] = [
  { platform: 'LinkedIn', url: 'https://linkedin.com/company/dhingal-nexus', enabled: true },
  { platform: 'GitHub', url: 'https://github.com/dhingalnexus', enabled: true },
  { platform: 'X', url: 'https://x.com/dhingalnexus', enabled: true },
];

const SITEMAP_ITEMS: SitemapItem[] = [
  { label: 'Overview', anchor: 'top' },
  { label: 'Services', anchor: 'services' },
  { label: 'Expertise', anchor: 'expertise' },
  { label: 'Technical FAQs', anchor: 'faqs' },
  { label: 'Latest Blog', anchor: 'blog' },
  { label: 'Contact Section', anchor: 'contact' },
];

@Component({
  selector: 'app-footer',
  standalone: true,
  template: `
    <footer class="border-t border-slate-200 bg-white text-slate-600">
      <div class="mx-auto max-w-6xl px-6 py-14">
        <div class="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-12">
          <!-- Brand, Contact & Social Links -->
          <div class="sm:col-span-2 lg:col-span-5">
            @if (safeFooterLogoUrl()) {
              <div
                [class]="
                  'mb-4 flex ' +
                  (footerLogo().position === 'center'
                    ? 'justify-center'
                    : footerLogo().position === 'right'
                      ? 'justify-end'
                      : 'justify-start')
                "
              >
                <img
                  [src]="safeFooterLogoUrl()!"
                  [alt]="brandName()"
                  [style.width.px]="footerLogo().width"
                  [style.height.px]="footerLogo().height"
                  referrerpolicy="no-referrer"
                  class="rounded object-contain"
                />
              </div>
            }

            <a
              href="#top"
              (click)="handleAnchorClick($event, 'top')"
              class="inline-flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-[#0B1120] transition-colors hover:text-[#1D4ED8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2"
            >
              @if (!safeFooterLogoUrl()) {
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
              <span>{{ brandName() }}</span>
            </a>

            <p class="mt-3 max-w-md text-sm leading-relaxed text-slate-600">{{ footerSummary() }}</p>

            <div class="mt-5 text-sm text-slate-600">
              <p class="flex flex-wrap items-center gap-x-2 gap-y-1">
                <a
                  [href]="'mailto:' + contactEmail()"
                  class="font-medium text-[#0B1120] hover:text-[#1D4ED8] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                >
                  {{ contactEmail() }}
                </a>
                <span class="text-slate-300" aria-hidden="true">·</span>
                <span>dhingalnexus.com</span>
              </p>
            </div>

            @if (socialLinks().length > 0) {
              <div class="mt-5 flex flex-wrap items-center gap-2.5" aria-label="Social media links">
                @for (social of socialLinks(); track social.platform) {
                  <a
                    [href]="social.safeHref"
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    [attr.aria-label]="social.platform"
                    [title]="social.platform"
                    class="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600 transition-colors hover:border-[#1D4ED8] hover:bg-blue-50/50 hover:text-[#1D4ED8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2"
                  >
                    @switch (social.platform) {
                      @case ('LinkedIn') {
                        <svg class="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                          <path
                            d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77Z"
                          />
                        </svg>
                      }
                      @case ('GitHub') {
                        <svg class="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                          <path
                            d="M12 2A10 10 0 0 0 2 12c0 4.42 2.87 8.17 6.84 9.5.5.08.66-.23.66-.5v-1.69c-2.77.6-3.36-1.34-3.36-1.34-.46-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.87 1.52 2.34 1.07 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.55-1.11-4.55-4.92 0-1.11.38-2 1.03-2.71-.1-.25-.45-1.29.1-2.64 0 0 .84-.27 2.75 1.02.79-.22 1.65-.33 2.5-.33.85 0 1.71.11 2.5.33 1.91-1.29 2.75-1.02 2.75-1.02.55 1.35.2 2.39.1 2.64.65.71 1.03 1.6 1.03 2.71 0 3.82-2.34 4.66-4.57 4.91.36.31.69.92.69 1.85V21c0 .27.16.59.67.5C19.14 20.16 22 16.42 22 12A10 10 0 0 0 12 2Z"
                          />
                        </svg>
                      }
                      @case ('X') {
                        <svg class="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                          <path
                            d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"
                          />
                        </svg>
                      }
                      @case ('YouTube') {
                        <svg class="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                          <path
                            d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814ZM9.545 15.568V8.432L15.818 12l-6.273 3.568Z"
                          />
                        </svg>
                      }
                      @case ('Instagram') {
                        <svg class="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                          <path
                            d="M7.8 2h8.4C19.4 2 22 4.6 22 7.8v8.4a5.8 5.8 0 0 1-5.8 5.8H7.8C4.6 22 2 19.4 2 16.2V7.8A5.8 5.8 0 0 1 7.8 2m-.2 2A3.6 3.6 0 0 0 4 7.6v8.8C4 18.39 5.61 20 7.6 20h8.8a3.6 3.6 0 0 0 3.6-3.6V7.6C20 5.61 18.39 4 16.4 4H7.6m9.65 1.5a1.25 1.25 0 0 1 1.25 1.25A1.25 1.25 0 0 1 17.25 8 1.25 1.25 0 0 1 16 6.75a1.25 1.25 0 0 1 1.25-1.25M12 7a5 5 0 0 1 5 5 5 5 0 0 1-5 5 5 5 0 0 1-5-5 5 5 0 0 1 5-5m0 2a3 3 0 0 0-3 3 3 3 0 0 0 3 3 3 3 0 0 0 3-3 3 3 0 0 0-3-3Z"
                          />
                        </svg>
                      }
                    }
                  </a>
                }
              </div>
            }
          </div>

          <!-- Sitemap Column: Quick In-Page Navigation -->
          <nav class="lg:col-span-2" aria-label="Page sitemap">
            <p class="text-xs font-semibold tracking-wider text-[#0B1120]">Sitemap</p>
            <ul class="mt-4 space-y-2 text-sm">
              @for (item of sitemapItems; track item.anchor) {
                <li>
                  <a
                    [href]="'#' + item.anchor"
                    (click)="handleAnchorClick($event, item.anchor)"
                    class="inline-flex min-h-[32px] items-center whitespace-nowrap transition-colors hover:text-[#0B1120] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                  >
                    {{ item.label }}
                  </a>
                </li>
              }
            </ul>
          </nav>

          <!-- Company & Pages Column -->
          <nav class="lg:col-span-2" aria-label="Company pages">
            <p class="text-xs font-semibold tracking-wider text-[#0B1120]">Solutions &amp; Pages</p>
            <ul class="mt-4 space-y-2 text-sm">
              <li>
                <button
                  type="button"
                  (click)="navigate.emit('services')"
                  class="inline-flex min-h-[32px] cursor-pointer items-center whitespace-nowrap transition-colors hover:text-[#0B1120] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                >
                  Services Catalog
                </button>
              </li>
              <li>
                <button
                  type="button"
                  (click)="navigate.emit('hire-us')"
                  class="inline-flex min-h-[32px] cursor-pointer items-center whitespace-nowrap transition-colors hover:text-[#0B1120] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                >
                  Hire Us
                </button>
              </li>
              <li>
                <button
                  type="button"
                  (click)="navigate.emit('about')"
                  class="inline-flex min-h-[32px] cursor-pointer items-center whitespace-nowrap transition-colors hover:text-[#0B1120] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                >
                  About Us
                </button>
              </li>
              <li>
                <button
                  type="button"
                  (click)="navigate.emit('insights')"
                  class="inline-flex min-h-[32px] cursor-pointer items-center whitespace-nowrap transition-colors hover:text-[#0B1120] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                >
                  Engineering Blog
                </button>
              </li>
              <li>
                <button
                  type="button"
                  (click)="navigate.emit('careers')"
                  class="inline-flex min-h-[32px] cursor-pointer items-center whitespace-nowrap transition-colors hover:text-[#0B1120] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                >
                  Careers
                </button>
              </li>
              <li>
                <button
                  type="button"
                  (click)="navigate.emit('contact')"
                  class="inline-flex min-h-[32px] cursor-pointer items-center whitespace-nowrap transition-colors hover:text-[#0B1120] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                >
                  Contact Page
                </button>
              </li>
            </ul>
          </nav>

          <!-- Governance & Legal Column -->
          <nav class="lg:col-span-3" aria-label="Governance and legal">
            <p class="text-xs font-semibold tracking-wider text-[#0B1120]">Governance &amp; Legal</p>
            <ul class="mt-4 space-y-2 text-sm">
              <li>
                <button
                  type="button"
                  (click)="navigate.emit('privacy')"
                  class="inline-flex min-h-[32px] cursor-pointer items-center whitespace-nowrap transition-colors hover:text-[#0B1120] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                >
                  Legal &amp; Privacy Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  (click)="navigate.emit('terms')"
                  class="inline-flex min-h-[32px] cursor-pointer items-center whitespace-nowrap transition-colors hover:text-[#0B1120] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                >
                  Terms &amp; Conditions
                </button>
              </li>
              <li>
                <button
                  type="button"
                  (click)="navigate.emit('cookies')"
                  class="inline-flex min-h-[32px] cursor-pointer items-center whitespace-nowrap transition-colors hover:text-[#0B1120] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                >
                  Cookie Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  (click)="openCookieSettings.emit()"
                  class="inline-flex min-h-[32px] cursor-pointer items-center whitespace-nowrap transition-colors hover:text-[#0B1120] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                >
                  Cookie Settings
                </button>
              </li>
            </ul>
          </nav>
        </div>

        <div class="mt-12 flex flex-col gap-3 border-t border-slate-200 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>© {{ year }} {{ brandName() }}. All rights reserved.</p>
          <p>First-party analytics strictly respect your Cookie Settings.</p>
        </div>
      </div>
    </footer>
  `,
})
export class FooterComponent {
  readonly year = new Date().getFullYear();
  readonly sitemapItems = SITEMAP_ITEMS;

  readonly settings = input<SiteSettings | null>(null);
  readonly navigate = output<PublicRoute>();
  readonly anchorNavigate = output<AnchorTarget>();
  readonly openCookieSettings = output<void>();

  readonly brandName = computed(() => this.settings()?.brand_name || 'Dhingal Nexus');
  readonly footerLogo = computed<LogoConfig>(() => {
    const s = this.settings();
    return (
      s?.footer_logo || {
        url: '',
        width: 36,
        height: 36,
        position: 'left',
      }
    );
  });
  readonly safeFooterLogoUrl = computed(() => {
    const url = this.footerLogo().url;
    return url ? safeExternalHref(url) : null;
  });
  readonly footerSummary = computed(
    () =>
      this.settings()?.footer_summary ||
      'Engineering autonomous AI agents, private RAG & LLM pipelines, Geek+ warehouse robotics integrations, and scalable commerce platforms.'
  );
  readonly contactEmail = computed(() => this.settings()?.contact_email || 'contact@dhingalnexus.com');

  readonly socialLinks = computed(() => {
    const s = this.settings();
    const links = s ? s.social_links || [] : DEFAULT_SOCIAL_LINKS;
    return links
      .map((item) => ({ ...item, safeHref: safeExternalHref(item.url) }))
      .filter((item): item is typeof item & { safeHref: string } => item.enabled && Boolean(item.safeHref));
  });

  handleAnchorClick(event: Event, anchor: AnchorTarget): void {
    event.preventDefault();
    this.anchorNavigate.emit(anchor);
  }
}
