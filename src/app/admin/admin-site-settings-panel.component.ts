import { Component, computed, effect, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  Calendar,
  CircleCheck,
  Globe,
  LucideAngularModule,
  MapPin,
  Search,
  Share2,
} from 'lucide-angular';
import { apiFetch } from '../../lib/security.ts';
import type { NavMenuItem, SeoConfig, SiteSettings, SocialLink } from '../../types.ts';

const DEFAULT_NAV: NavMenuItem[] = [
  { id: 'nav-services', label: 'What We Do', route: 'services', enabled: true },
  { id: 'nav-blog', label: 'Blog', route: 'insights', enabled: true },
  { id: 'nav-about', label: 'About Us', route: 'about', enabled: true },
  { id: 'nav-careers', label: 'Careers', route: 'careers', enabled: true },
];

const DEFAULT_SOCIALS: SocialLink[] = [
  { platform: 'LinkedIn', url: 'https://linkedin.com', enabled: true },
  { platform: 'GitHub', url: 'https://github.com', enabled: true },
  { platform: 'X', url: 'https://x.com', enabled: false },
  { platform: 'YouTube', url: '', enabled: false },
  { platform: 'Instagram', url: '', enabled: false },
];

@Component({
  selector: 'app-admin-site-settings-panel',
  standalone: true,
  imports: [FormsModule, LucideAngularModule],
  template: `
    <div class="space-y-6">
      <div class="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 class="font-display text-2xl font-bold text-[#0B1120]">
            Site Branding, Integrations &amp; SEO Performance
          </h1>
          <p class="mt-1 text-xs text-slate-500">
            Manage header logo &amp; menu, footer links, social profiles, Calendly booking, office
            coordinates, and route-level SEO tags.
          </p>
        </div>

        <div class="flex w-fit items-center gap-1 rounded-lg bg-slate-200/70 p-1">
          <button
            type="button"
            (click)="subTab.set('branding')"
            [class]="
              'cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium ' +
              (subTab() === 'branding' ? 'bg-white text-[#0B1120] shadow-sm' : 'text-slate-600')
            "
          >
            Header, Footer, Map &amp; Calendly
          </button>
          <button
            type="button"
            (click)="subTab.set('seo')"
            [class]="
              'cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium ' +
              (subTab() === 'seo' ? 'bg-white text-[#0B1120] shadow-sm' : 'text-slate-600')
            "
          >
            SEO Performance ({{ seoConfigs().length }})
          </button>
        </div>
      </div>

      @if (subTab() === 'branding') {
        <form (ngSubmit)="handleSaveSettings()" class="space-y-6">
          @if (settingsMsg()) {
            <div
              [class]="
                'rounded-lg border px-4 py-3 text-xs font-medium ' +
                (settingsMsg()!.type === 'ok'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-red-200 bg-red-50 text-red-800')
              "
            >
              {{ settingsMsg()!.text }}
            </div>
          }

          <!-- Brand & Header -->
          <section class="space-y-4 rounded-xl border border-slate-200 bg-white p-6">
            <div class="flex items-center gap-2 border-b border-slate-100 pb-3">
              <lucide-icon [img]="GlobeIcon" class="h-4 w-4 text-[#1D4ED8]" [size]="16"></lucide-icon>
              <h2 class="font-display text-base font-bold text-[#0B1120]">
                Brand Identity, Logo &amp; Header Menu
              </h2>
            </div>

            <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label class="block text-xs font-semibold text-slate-700">Company Name</label>
                <input
                  type="text"
                  name="brandName"
                  required
                  [(ngModel)]="brandName"
                  class="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700">Header Logo Text</label>
                <input
                  type="text"
                  name="logoText"
                  required
                  [(ngModel)]="logoText"
                  class="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700">
                  Logo Image URL (optional https://)
                </label>
                <input
                  type="url"
                  name="logoUrl"
                  [(ngModel)]="logoUrl"
                  placeholder="https://dhingalnexus.com/logo.png"
                  class="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs"
                />
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700">Primary CTA Label</label>
                <input
                  type="text"
                  name="headerCtaLabel"
                  required
                  [(ngModel)]="headerCtaLabel"
                  class="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div class="pt-2">
              <p class="text-xs font-semibold text-slate-700">Top Navigation Menu Items</p>
              <div class="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
                @for (item of navItems(); track item.id; let idx = $index) {
                  <div class="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                    <input
                      type="checkbox"
                      [name]="'nav-enabled-' + item.id"
                      [checked]="item.enabled"
                      (change)="toggleNavItem(idx, $any($event.target).checked)"
                    />
                    <input
                      type="text"
                      [name]="'nav-label-' + item.id"
                      required
                      [ngModel]="item.label"
                      (ngModelChange)="updateNavLabel(idx, $event)"
                      class="flex-1 rounded border border-slate-200 bg-white px-2.5 py-1 text-xs"
                    />
                    <span class="font-mono text-[11px] text-slate-500">/{{ item.route }}</span>
                  </div>
                }
              </div>
            </div>
          </section>

          <!-- Office Address, Coordinates & Calendly -->
          <div class="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <section class="space-y-4 rounded-xl border border-slate-200 bg-white p-6">
              <div class="flex items-center gap-2 border-b border-slate-100 pb-3">
                <lucide-icon [img]="MapPinIcon" class="h-4 w-4 text-[#1D4ED8]" [size]="16"></lucide-icon>
                <h2 class="font-display text-base font-bold text-[#0B1120]">
                  Office Address &amp; Contact Map
                </h2>
              </div>

              <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label class="block text-xs font-semibold text-slate-700">Contact Email</label>
                  <input
                    type="email"
                    name="contactEmail"
                    required
                    [(ngModel)]="contactEmail"
                    class="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700">Website URL</label>
                  <input
                    type="url"
                    name="websiteUrl"
                    required
                    [(ngModel)]="websiteUrl"
                    class="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs"
                  />
                </div>
              </div>

              <div>
                <label class="block text-xs font-semibold text-slate-700">
                  Registered Office Address
                </label>
                <textarea
                  name="officeAddress"
                  rows="2"
                  required
                  [(ngModel)]="officeAddress"
                  class="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                ></textarea>
              </div>

              <div class="grid grid-cols-2 gap-4">
                <div>
                  <label class="block text-xs font-semibold text-slate-700">Latitude</label>
                  <input
                    type="number"
                    name="latitude"
                    step="0.0001"
                    required
                    [(ngModel)]="latitude"
                    class="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700">Longitude</label>
                  <input
                    type="number"
                    name="longitude"
                    step="0.0001"
                    required
                    [(ngModel)]="longitude"
                    class="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs tabular-nums"
                  />
                </div>
              </div>
            </section>

            <section class="space-y-4 rounded-xl border border-slate-200 bg-white p-6">
              <div class="flex items-center gap-2 border-b border-slate-100 pb-3">
                <lucide-icon [img]="CalendarIcon" class="h-4 w-4 text-[#1D4ED8]" [size]="16"></lucide-icon>
                <h2 class="font-display text-base font-bold text-[#0B1120]">
                  Calendly Meeting &amp; Footer Summary
                </h2>
              </div>

              <div>
                <label class="block text-xs font-semibold text-slate-700">
                  Calendly Booking URL
                </label>
                <input
                  type="url"
                  name="calendlyUrl"
                  [(ngModel)]="calendlyUrl"
                  placeholder="https://calendly.com/dhingalnexus/30min"
                  class="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs"
                />
                <p class="mt-1 text-[11px] text-slate-400">
                  Displayed on the Home CTA and Hire Us / Contact scheduling card.
                </p>
              </div>

              <div>
                <label class="block text-xs font-semibold text-slate-700">
                  Footer Brand Summary
                </label>
                <textarea
                  name="footerSummary"
                  rows="3"
                  required
                  [(ngModel)]="footerSummary"
                  class="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                ></textarea>
              </div>
            </section>
          </div>

          <!-- Footer Social Media Links -->
          <section class="space-y-4 rounded-xl border border-slate-200 bg-white p-6">
            <div class="flex items-center gap-2 border-b border-slate-100 pb-3">
              <lucide-icon [img]="Share2Icon" class="h-4 w-4 text-[#1D4ED8]" [size]="16"></lucide-icon>
              <h2 class="font-display text-base font-bold text-[#0B1120]">
                Footer Social Media Links
              </h2>
            </div>

            <div class="grid grid-cols-1 gap-3 md:grid-cols-2">
              @for (social of socialLinks(); track social.platform; let idx = $index) {
                <div class="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                  <label class="flex w-28 items-center gap-2 text-xs font-semibold text-[#0B1120]">
                    <input
                      type="checkbox"
                      [name]="'social-enabled-' + social.platform"
                      [checked]="social.enabled"
                      (change)="toggleSocial(idx, $any($event.target).checked)"
                    />
                    <span>{{ social.platform }}</span>
                  </label>
                  <input
                    type="url"
                    [name]="'social-url-' + social.platform"
                    [ngModel]="social.url"
                    (ngModelChange)="updateSocialUrl(idx, $event)"
                    [placeholder]="'https://' + social.platform.toLowerCase() + '.com/...'"
                    class="flex-1 rounded border border-slate-200 bg-white px-2.5 py-1 font-mono text-xs"
                  />
                </div>
              }
            </div>
          </section>

          <div class="flex justify-end">
            <button
              type="submit"
              [disabled]="savingSettings()"
              class="cursor-pointer rounded-lg bg-[#0B1120] px-6 py-2.5 text-xs font-medium text-white hover:bg-[#1D4ED8] disabled:opacity-50"
            >
              {{ savingSettings() ? 'Saving Settings...' : 'Save Site Settings' }}
            </button>
          </div>
        </form>
      } @else {
        <div class="space-y-6">
          @if (seoMsg()) {
            <div
              [class]="
                'rounded-lg border px-4 py-3 text-xs font-medium ' +
                (seoMsg()!.type === 'ok'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-red-200 bg-red-50 text-red-800')
              "
            >
              {{ seoMsg()!.text }}
            </div>
          }

          <div class="flex w-fit flex-wrap gap-1.5 rounded-lg bg-slate-100 p-1">
            @for (cfg of seoConfigs(); track cfg.route_key) {
              <button
                type="button"
                (click)="selectSeoRoute(cfg.route_key)"
                [class]="
                  'cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium ' +
                  (selectedRouteKey() === cfg.route_key
                    ? 'bg-white text-[#0B1120] shadow-sm'
                    : 'text-slate-600 hover:text-[#0B1120]')
                "
              >
                {{ cfg.route_label }}
              </button>
            }
          </div>

          <div class="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <form
              (ngSubmit)="handleSaveSeo()"
              class="space-y-4 rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7"
            >
              <div class="flex items-center justify-between border-b border-slate-100 pb-3">
                <div class="flex items-center gap-2">
                  <lucide-icon [img]="SearchIcon" class="h-4 w-4 text-[#1D4ED8]" [size]="16"></lucide-icon>
                  <h2 class="font-display text-base font-bold text-[#0B1120]">
                    Meta &amp; Open Graph Editor ({{ selectedRouteKey() }})
                  </h2>
                </div>
                <span class="font-mono text-xs text-slate-500 tabular-nums">
                  Score: {{ seoPassCount() }}/4
                </span>
              </div>

              <div>
                <div class="flex justify-between">
                  <label class="text-xs font-semibold text-slate-700">Meta Title *</label>
                  <span class="font-mono text-[11px] text-slate-400 tabular-nums">
                    {{ metaTitle().trim().length }} / 65
                  </span>
                </div>
                <input
                  type="text"
                  name="metaTitle"
                  required
                  [ngModel]="metaTitle()"
                  (ngModelChange)="metaTitle.set($event)"
                  class="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                />
              </div>

              <div>
                <div class="flex justify-between">
                  <label class="text-xs font-semibold text-slate-700">Meta Description *</label>
                  <span class="font-mono text-[11px] text-slate-400 tabular-nums">
                    {{ metaDescription().trim().length }} / 160
                  </span>
                </div>
                <textarea
                  name="metaDescription"
                  rows="3"
                  required
                  [ngModel]="metaDescription()"
                  (ngModelChange)="metaDescription.set($event)"
                  class="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                ></textarea>
              </div>

              <div>
                <label class="block text-xs font-semibold text-slate-700">Open Graph Title *</label>
                <input
                  type="text"
                  name="ogTitle"
                  required
                  [ngModel]="ogTitle()"
                  (ngModelChange)="ogTitle.set($event)"
                  class="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label class="block text-xs font-semibold text-slate-700">
                  Open Graph Description *
                </label>
                <textarea
                  name="ogDescription"
                  rows="2"
                  required
                  [ngModel]="ogDescription()"
                  (ngModelChange)="ogDescription.set($event)"
                  class="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                ></textarea>
              </div>

              <div>
                <label class="block text-xs font-semibold text-slate-700">Canonical Path *</label>
                <input
                  type="text"
                  name="canonicalPath"
                  required
                  [ngModel]="canonicalPath()"
                  (ngModelChange)="canonicalPath.set($event)"
                  class="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs"
                />
              </div>

              <button
                type="submit"
                [disabled]="savingSeo()"
                class="cursor-pointer rounded-lg bg-[#0B1120] px-5 py-2 text-xs font-medium text-white hover:bg-[#1D4ED8] disabled:opacity-50"
              >
                {{ savingSeo() ? 'Saving SEO Metadata...' : 'Save SEO Metadata' }}
              </button>
            </form>

            <!-- SEO Readiness & Search Snippet Preview -->
            <div class="space-y-6 lg:col-span-5">
              <div class="rounded-xl border border-slate-200 bg-white p-6">
                <p class="text-xs font-semibold text-slate-500">Search Result Snippet Preview</p>
                <div class="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4">
                  <p class="font-mono text-[11px] text-emerald-700">
                    {{ websiteBaseUrl() }}{{ canonicalPath() }}
                  </p>
                  <p class="mt-1 line-clamp-1 text-base font-semibold text-[#1D4ED8]">
                    {{ metaTitle() || 'Untitled Page' }}
                  </p>
                  <p class="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600">
                    {{ metaDescription() }}
                  </p>
                </div>
              </div>

              <div class="rounded-xl border border-slate-200 bg-white p-6">
                <p class="text-xs font-semibold text-slate-500">SEO Readiness Checklist</p>
                <ul class="mt-4 space-y-2.5">
                  @for (chk of seoChecks(); track chk.label) {
                    <li
                      [class]="
                        'flex items-start gap-2 text-xs ' +
                        (chk.passed ? 'text-emerald-700' : 'text-amber-700')
                      "
                    >
                      <lucide-icon [img]="CircleCheckIcon" class="mt-0.5 h-3.5 w-3.5 shrink-0" [size]="14"></lucide-icon>
                      <span>{{ chk.label }}</span>
                    </li>
                  }
                </ul>
              </div>
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class AdminSiteSettingsPanelComponent {
  readonly CalendarIcon = Calendar;
  readonly CircleCheckIcon = CircleCheck;
  readonly GlobeIcon = Globe;
  readonly MapPinIcon = MapPin;
  readonly SearchIcon = Search;
  readonly Share2Icon = Share2;

  readonly settings = input<SiteSettings | null>(null);
  readonly seoConfigs = input.required<SeoConfig[]>();

  readonly refresh = output<void>();
  readonly publicContentUpdated = output<void>();

  readonly subTab = signal<'branding' | 'seo'>('branding');

  brandName = 'Dhingal Nexus';
  logoText = 'Dhingal Nexus';
  logoUrl = '';
  headerCtaLabel = 'Hire Us';
  footerSummary = '';
  contactEmail = 'contact@dhingalnexus.com';
  websiteUrl = 'https://dhingalnexus.com';
  officeAddress = '';
  latitude = '23.0330';
  longitude = '72.6681';
  calendlyUrl = '';

  readonly navItems = signal<NavMenuItem[]>(DEFAULT_NAV);
  readonly socialLinks = signal<SocialLink[]>(DEFAULT_SOCIALS);
  readonly savingSettings = signal(false);
  readonly settingsMsg = signal<{ type: 'ok' | 'err'; text: string } | null>(null);

  readonly selectedRouteKey = signal<SeoConfig['route_key']>('home');
  readonly metaTitle = signal('');
  readonly metaDescription = signal('');
  readonly ogTitle = signal('');
  readonly ogDescription = signal('');
  readonly canonicalPath = signal('/');
  readonly savingSeo = signal(false);
  readonly seoMsg = signal<{ type: 'ok' | 'err'; text: string } | null>(null);

  readonly websiteBaseUrl = computed(() => this.websiteUrl.replace(/\/$/, ''));

  readonly seoChecks = computed(() => {
    const titleLen = this.metaTitle().trim().length;
    const descLen = this.metaDescription().trim().length;
    const ogOk = this.ogTitle().trim().length >= 10 && this.ogDescription().trim().length >= 20;
    const canonicalOk = this.canonicalPath().trim().startsWith('/');

    return [
      {
        label: `Meta Title Length (${titleLen} chars · target 30–65)`,
        passed: titleLen >= 30 && titleLen <= 65,
      },
      {
        label: `Meta Description Length (${descLen} chars · target 80–160)`,
        passed: descLen >= 80 && descLen <= 160,
      },
      {
        label: 'Open Graph Title & Description populated',
        passed: ogOk,
      },
      {
        label: 'Valid root-relative canonical path',
        passed: canonicalOk,
      },
    ];
  });

  readonly seoPassCount = computed(() => this.seoChecks().filter((c) => c.passed).length);

  constructor() {
    effect(() => {
      const s = this.settings();
      if (!s) return;
      this.brandName = s.brand_name || 'Dhingal Nexus';
      this.logoText = s.logo_text || 'Dhingal Nexus';
      this.logoUrl = s.logo_url || '';
      this.headerCtaLabel = s.header_cta_label || 'Hire Us';
      this.footerSummary = s.footer_summary || '';
      this.contactEmail = s.contact_email || 'contact@dhingalnexus.com';
      this.websiteUrl = s.website_url || 'https://dhingalnexus.com';
      this.officeAddress = s.office_address || '';
      this.latitude = String(s.latitude ?? 23.033);
      this.longitude = String(s.longitude ?? 72.6681);
      this.calendlyUrl = s.calendly_url || '';
      this.navItems.set(s.nav_items?.length ? s.nav_items.map((x) => ({ ...x })) : DEFAULT_NAV);
      this.socialLinks.set(
        s.social_links?.length ? s.social_links.map((x) => ({ ...x })) : DEFAULT_SOCIALS
      );
    });

    effect(() => {
      const configs = this.seoConfigs();
      const key = this.selectedRouteKey();
      const active = configs.find((c) => c.route_key === key) || configs[0];
      if (!active) return;
      if (active.route_key !== key) {
        this.selectedRouteKey.set(active.route_key);
      }
      this.metaTitle.set(active.meta_title);
      this.metaDescription.set(active.meta_description);
      this.ogTitle.set(active.og_title);
      this.ogDescription.set(active.og_description);
      this.canonicalPath.set(active.canonical_path);
    });
  }

  toggleNavItem(idx: number, enabled: boolean): void {
    const next = [...this.navItems()];
    next[idx] = { ...next[idx], enabled };
    this.navItems.set(next);
  }

  updateNavLabel(idx: number, label: string): void {
    const next = [...this.navItems()];
    next[idx] = { ...next[idx], label };
    this.navItems.set(next);
  }

  toggleSocial(idx: number, enabled: boolean): void {
    const next = [...this.socialLinks()];
    next[idx] = { ...next[idx], enabled };
    this.socialLinks.set(next);
  }

  updateSocialUrl(idx: number, url: string): void {
    const next = [...this.socialLinks()];
    next[idx] = { ...next[idx], url };
    this.socialLinks.set(next);
  }

  selectSeoRoute(key: SeoConfig['route_key']): void {
    this.selectedRouteKey.set(key);
    this.seoMsg.set(null);
  }

  async handleSaveSettings(): Promise<void> {
    this.settingsMsg.set(null);
    const parsedLat = Number(this.latitude);
    const parsedLng = Number(this.longitude);
    if (!Number.isFinite(parsedLat) || parsedLat < -90 || parsedLat > 90) {
      this.settingsMsg.set({ type: 'err', text: 'Latitude must be between -90 and 90.' });
      return;
    }
    if (!Number.isFinite(parsedLng) || parsedLng < -180 || parsedLng > 180) {
      this.settingsMsg.set({ type: 'err', text: 'Longitude must be between -180 and 180.' });
      return;
    }

    this.savingSettings.set(true);
    const res = await apiFetch<{ ok: boolean }>('/api/admin/settings', {
      method: 'PUT',
      body: JSON.stringify({
        brandName: this.brandName,
        logoText: this.logoText,
        logoUrl: this.logoUrl,
        headerCtaLabel: this.headerCtaLabel,
        footerSummary: this.footerSummary,
        contactEmail: this.contactEmail,
        websiteUrl: this.websiteUrl,
        officeAddress: this.officeAddress,
        latitude: parsedLat,
        longitude: parsedLng,
        calendlyUrl: this.calendlyUrl,
        navItems: this.navItems(),
        socialLinks: this.socialLinks(),
      }),
    });
    this.savingSettings.set(false);

    if (!res.ok) {
      this.settingsMsg.set({ type: 'err', text: res.error || 'Could not update site settings.' });
      return;
    }

    this.settingsMsg.set({
      type: 'ok',
      text: 'Header, footer, social links, Calendly, and map settings saved.',
    });
    this.refresh.emit();
    this.publicContentUpdated.emit();
  }

  async handleSaveSeo(): Promise<void> {
    this.seoMsg.set(null);
    this.savingSeo.set(true);
    const res = await apiFetch<{ ok: boolean }>(
      `/api/admin/seo/${encodeURIComponent(this.selectedRouteKey())}`,
      {
        method: 'PUT',
        body: JSON.stringify({
          metaTitle: this.metaTitle(),
          metaDescription: this.metaDescription(),
          ogTitle: this.ogTitle(),
          ogDescription: this.ogDescription(),
          canonicalPath: this.canonicalPath(),
        }),
      }
    );
    this.savingSeo.set(false);

    if (!res.ok) {
      this.seoMsg.set({ type: 'err', text: res.error || 'Could not save SEO configuration.' });
      return;
    }

    this.seoMsg.set({ type: 'ok', text: `SEO metadata saved for "${this.selectedRouteKey()}".` });
    this.refresh.emit();
    this.publicContentUpdated.emit();
  }
}
