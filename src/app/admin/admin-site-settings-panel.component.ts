import { Component, computed, effect, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  ArrowDown,
  ArrowUp,
  Briefcase,
  Calendar,
  CircleCheck,
  CornerDownRight,
  Eye,
  Globe,
  LucideAngularModule,
  MapPin,
  Plus,
  Search,
  Share2,
  Trash2,
  Upload,
} from 'lucide-angular';
import { apiFetch, safeExternalHref } from '../../lib/security.ts';
import type {
  HireUsConfig,
  HireUsModel,
  HomeSectionsVisibility,
  LogoConfig,
  LogoPosition,
  NavMenuItem,
  NavRoute,
  NavSubMenuItem,
  SeoConfig,
  SiteSettings,
  SocialLink,
} from '../../types.ts';

const ROUTE_OPTIONS: Array<{ value: NavRoute; label: string }> = [
  { value: 'home', label: '/home (Landing)' },
  { value: 'services', label: '/services (What We Do)' },
  { value: 'insights', label: '/insights (Blog)' },
  { value: 'about', label: '/about (About Us)' },
  { value: 'careers', label: '/careers (Careers)' },
  { value: 'hire-us', label: '/hire-us (Hire Us)' },
  { value: 'contact', label: '/contact (Contact & Map)' },
  { value: 'privacy', label: '/privacy (Privacy Policy)' },
  { value: 'terms', label: '/terms (Terms)' },
  { value: 'cookies', label: '/cookies (Cookie Policy)' },
];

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

const DEFAULT_SOCIALS: SocialLink[] = [
  { platform: 'LinkedIn', url: 'https://linkedin.com/company/dhingal-nexus', enabled: true },
  { platform: 'GitHub', url: 'https://github.com/dhingalnexus', enabled: true },
  { platform: 'X', url: 'https://x.com/dhingalnexus', enabled: true },
  { platform: 'YouTube', url: '', enabled: false },
  { platform: 'Instagram', url: '', enabled: false },
];

const DEFAULT_HEADER_LOGO: LogoConfig = {
  url: '',
  width: 32,
  height: 32,
  position: 'left',
};

const DEFAULT_FOOTER_LOGO: LogoConfig = {
  url: '',
  width: 36,
  height: 36,
  position: 'left',
};

const DEFAULT_HOME_SECTIONS: HomeSectionsVisibility = {
  hero: true,
  metrics: true,
  services: true,
  testimonials: true,
  faqs: true,
  blog: true,
};

const DEFAULT_HIRE_US: HireUsConfig = {
  eyebrow: 'Dedicated Teams & Turnkey Delivery',
  title: 'Hire Dhingal Nexus Principal Engineers',
  subtitle:
    'Partner directly with our Ahmedabad & global engineering pods for autonomous AI agents, private RAG pipelines, Geek+ warehouse robotics, and enterprise Magento, Shopify, Laravel, React, and Python builds.',
  show_models: true,
  models: [
    {
      id: 'model-pod',
      title: 'Dedicated Engineering Pod',
      badge: 'Monthly Retainer · 2–6 Engineers',
      description:
        'Embedded senior engineers integrating directly into your Slack, Jira, and GitHub workflows with weekly sprint demos.',
      deliverables: [
        'Principal architect oversight included',
        'Full CI/CD, automated tests & OWASP checks',
        'Predictable bi-weekly velocity reporting',
      ],
    },
    {
      id: 'model-turnkey',
      title: 'Fixed-Scope Architecture Build',
      badge: 'Milestone Delivery · 4–12 Weeks',
      description:
        'End-to-end delivery of custom RAG pipelines, Geek+ RCS/WMS connectors, or Magento 2 / Shopify / Laravel migrations.',
      deliverables: [
        'Signed technical blueprint & milestone SLAs',
        'Load & security verification prior to handoff',
        'Comprehensive runbooks & team training',
      ],
    },
    {
      id: 'model-advisory',
      title: 'Fractional AI & Robotics Advisory',
      badge: 'Architecture Review · Sprint Audits',
      description:
        'Deep technical audits for LLM hallucination reduction, warehouse wave latency bottlenecks, and checkout scaling.',
      deliverables: [
        'Root-cause latency & cost diagnostics',
        'Vendor-neutral stack recommendations',
        'Production hardening checklist',
      ],
    },
  ],
  highlights: [
    'Direct principal engineer review within 1 business day',
    'Clean IP ownership & repository handoff from day one',
    'Zero-vulnerability OWASP Top 10 & strict SQL/XSS hardening',
    'Proven across AI Agents, Geek+ Robotics & High-Traffic Commerce',
  ],
  show_calendly: true,
  show_form: true,
  form_title: 'Tell Us About Your Build',
  form_submit_label: 'Request Engineering Proposal',
};

const HOME_SECTION_LABELS: Array<{
  key: keyof HomeSectionsVisibility;
  title: string;
  description: string;
}> = [
  {
    key: 'hero',
    title: 'Hero Banner & Primary CTA',
    description: 'Headline, studio summary, Hire Us / Calendly buttons, and main hero illustration.',
  },
  {
    key: 'metrics',
    title: 'Quantified Proof Metrics Strip',
    description: '4 KPI metrics row (99.4% pick accuracy, <120ms dispatch, 68% triage, <340ms p95).',
  },
  {
    key: 'services',
    title: 'What We Do Bento Grid',
    description: 'Applied AI, Geek+ Robotics, Digital Commerce, and Full-Stack Hardening cards.',
  },
  {
    key: 'testimonials',
    title: 'Client Proof & Testimonials',
    description: 'Published engineering outcome testimonials from the CMS.',
  },
  {
    key: 'faqs',
    title: 'Technical & Engagement FAQs',
    description: 'Expandable FAQ accordion powered by published FAQ records.',
  },
  {
    key: 'blog',
    title: 'Engineering Blog Preview',
    description: 'Latest 2 published technical articles with direct reader links.',
  },
];

function mergeSocialLinks(incoming?: SocialLink[]): SocialLink[] {
  const existing = incoming?.length ? incoming.map((s) => ({ ...s })) : [];
  for (const fallback of DEFAULT_SOCIALS) {
    if (!existing.some((s) => s.platform === fallback.platform)) {
      existing.push({ ...fallback });
    }
  }
  return existing;
}

function clampDim(val: unknown, fallback: number, min: number, max: number): number {
  const n = Number(val);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : fallback;
}

@Component({
  selector: 'app-admin-site-settings-panel',
  standalone: true,
  imports: [FormsModule, LucideAngularModule],
  template: `
    <div class="space-y-6">
      <div class="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <h1 class="font-display text-2xl font-bold text-[#0B1120]">
            Site Branding, Logos, Pages &amp; SEO
          </h1>
          <p class="mt-1 text-xs text-slate-500">
            Manage header/footer logos (upload, size &amp; position), menus, Calendly toggle,
            homepage section visibility, Hire Us content, and SEO metadata.
          </p>
        </div>

        <div class="flex w-fit flex-wrap items-center gap-1 rounded-lg bg-slate-200/70 p-1">
          <button
            type="button"
            (click)="subTab.set('branding')"
            [class]="
              'cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium ' +
              (subTab() === 'branding' ? 'bg-white text-[#0B1120] shadow-sm' : 'text-slate-600')
            "
          >
            Logos, Menus &amp; Map
          </button>
          <button
            type="button"
            (click)="subTab.set('home-sections')"
            [class]="
              'cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium ' +
              (subTab() === 'home-sections' ? 'bg-white text-[#0B1120] shadow-sm' : 'text-slate-600')
            "
          >
            Homepage Sections
          </button>
          <button
            type="button"
            (click)="subTab.set('hire-us')"
            [class]="
              'cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium ' +
              (subTab() === 'hire-us' ? 'bg-white text-[#0B1120] shadow-sm' : 'text-slate-600')
            "
          >
            Hire Us Page
          </button>
          <button
            type="button"
            (click)="subTab.set('seo')"
            [class]="
              'cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium ' +
              (subTab() === 'seo' ? 'bg-white text-[#0B1120] shadow-sm' : 'text-slate-600')
            "
          >
            SEO ({{ seoConfigs().length }})
          </button>
        </div>
      </div>

      @if (settingsMsg() && subTab() !== 'seo') {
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

      @if (subTab() === 'branding') {
        <form (ngSubmit)="handleSaveSettings()" class="space-y-6">
          <!-- Brand Identity + Header & Footer Logo Uploads -->
          <section class="space-y-5 rounded-xl border border-slate-200 bg-white p-6">
            <div class="flex items-center gap-2 border-b border-slate-100 pb-3">
              <lucide-icon [img]="GlobeIcon" class="h-4 w-4 text-[#1D4ED8]" [size]="16"></lucide-icon>
              <h2 class="font-display text-base font-bold text-[#0B1120]">
                Brand Identity, Header Logo &amp; Footer Logo
              </h2>
            </div>

            <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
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
                <label class="block text-xs font-semibold text-slate-700">Header Wordmark Text</label>
                <input
                  type="text"
                  name="logoText"
                  required
                  [(ngModel)]="logoText"
                  class="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700">Primary CTA Label (Hire Us)</label>
                <input
                  type="text"
                  name="headerCtaLabel"
                  required
                  [(ngModel)]="headerCtaLabel"
                  class="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                />
              </div>
            </div>

            <!-- Header & Footer Logo Cards -->
            <div class="grid grid-cols-1 gap-6 pt-2 lg:grid-cols-2">
              <!-- Header Logo Config -->
              <div class="space-y-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <div class="flex items-center justify-between">
                  <p class="text-xs font-bold text-[#0B1120]">Header Logo Upload &amp; Layout</p>
                  @if (safePreviewUrl(headerLogo().url)) {
                    <button
                      type="button"
                      (click)="updateLogoField('header', 'url', '')"
                      class="cursor-pointer text-[11px] font-medium text-red-600 hover:underline"
                    >
                      Remove Logo
                    </button>
                  }
                </div>

                <div class="flex items-center gap-3">
                  <label class="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#0B1120] hover:border-[#1D4ED8] hover:text-[#1D4ED8]">
                    <lucide-icon [img]="UploadIcon" class="h-3.5 w-3.5" [size]="14"></lucide-icon>
                    <span>{{ uploadingTarget() === 'header' ? 'Uploading...' : 'Upload Logo Image' }}</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      (change)="handleLogoFileSelected('header', $event)"
                      class="hidden"
                    />
                  </label>
                  <span class="text-[11px] text-slate-500">PNG, JPG, WebP or GIF (max 1 MB)</span>
                </div>

                <div>
                  <label class="block text-[11px] font-semibold text-slate-600">
                    Or Paste Header Logo URL
                  </label>
                  <input
                    type="text"
                    name="headerLogoUrl"
                    [ngModel]="headerLogo().url"
                    (ngModelChange)="updateLogoField('header', 'url', $event)"
                    placeholder="https://dhingalnexus.com/logo.png or uploaded path"
                    class="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs"
                  />
                </div>

                <div class="grid grid-cols-3 gap-3">
                  <div>
                    <label class="block text-[11px] font-semibold text-slate-600">Width (px)</label>
                    <input
                      type="number"
                      name="headerLogoWidth"
                      min="16"
                      max="320"
                      [ngModel]="headerLogo().width"
                      (ngModelChange)="updateLogoDimension('header', 'width', $event)"
                      class="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs tabular-nums"
                    />
                  </div>
                  <div>
                    <label class="block text-[11px] font-semibold text-slate-600">Height (px)</label>
                    <input
                      type="number"
                      name="headerLogoHeight"
                      min="16"
                      max="120"
                      [ngModel]="headerLogo().height"
                      (ngModelChange)="updateLogoDimension('header', 'height', $event)"
                      class="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs tabular-nums"
                    />
                  </div>
                  <div>
                    <label class="block text-[11px] font-semibold text-slate-600">Position</label>
                    <select
                      name="headerLogoPos"
                      [ngModel]="headerLogo().position"
                      (ngModelChange)="updateLogoPosition('header', $event)"
                      class="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs"
                    >
                      <option value="left">Left</option>
                      <option value="center">Center</option>
                      <option value="right">Right</option>
                    </select>
                  </div>
                </div>

                @if (safePreviewUrl(headerLogo().url)) {
                  <div class="rounded-lg border border-slate-200 bg-white p-3">
                    <p class="mb-2 text-[10px] font-semibold text-slate-400">Header Preview</p>
                    <div
                      [class]="
                        'flex items-center ' +
                        (headerLogo().position === 'center'
                          ? 'justify-center'
                          : headerLogo().position === 'right'
                            ? 'justify-end'
                            : 'justify-start')
                      "
                    >
                      <img
                        [src]="safePreviewUrl(headerLogo().url)!"
                        alt="Header logo preview"
                        [style.width.px]="headerLogo().width"
                        [style.height.px]="headerLogo().height"
                        class="rounded object-contain"
                      />
                    </div>
                  </div>
                }
              </div>

              <!-- Footer Logo Config -->
              <div class="space-y-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <div class="flex items-center justify-between">
                  <p class="text-xs font-bold text-[#0B1120]">Footer Logo Upload &amp; Layout</p>
                  @if (safePreviewUrl(footerLogo().url)) {
                    <button
                      type="button"
                      (click)="updateLogoField('footer', 'url', '')"
                      class="cursor-pointer text-[11px] font-medium text-red-600 hover:underline"
                    >
                      Remove Logo
                    </button>
                  }
                </div>

                <div class="flex items-center gap-3">
                  <label class="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#0B1120] hover:border-[#1D4ED8] hover:text-[#1D4ED8]">
                    <lucide-icon [img]="UploadIcon" class="h-3.5 w-3.5" [size]="14"></lucide-icon>
                    <span>{{ uploadingTarget() === 'footer' ? 'Uploading...' : 'Upload Logo Image' }}</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      (change)="handleLogoFileSelected('footer', $event)"
                      class="hidden"
                    />
                  </label>
                  <span class="text-[11px] text-slate-500">PNG, JPG, WebP or GIF (max 1 MB)</span>
                </div>

                <div>
                  <label class="block text-[11px] font-semibold text-slate-600">
                    Or Paste Footer Logo URL
                  </label>
                  <input
                    type="text"
                    name="footerLogoUrl"
                    [ngModel]="footerLogo().url"
                    (ngModelChange)="updateLogoField('footer', 'url', $event)"
                    placeholder="https://dhingalnexus.com/footer-logo.png or uploaded path"
                    class="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs"
                  />
                </div>

                <div class="grid grid-cols-3 gap-3">
                  <div>
                    <label class="block text-[11px] font-semibold text-slate-600">Width (px)</label>
                    <input
                      type="number"
                      name="footerLogoWidth"
                      min="16"
                      max="320"
                      [ngModel]="footerLogo().width"
                      (ngModelChange)="updateLogoDimension('footer', 'width', $event)"
                      class="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs tabular-nums"
                    />
                  </div>
                  <div>
                    <label class="block text-[11px] font-semibold text-slate-600">Height (px)</label>
                    <input
                      type="number"
                      name="footerLogoHeight"
                      min="16"
                      max="120"
                      [ngModel]="footerLogo().height"
                      (ngModelChange)="updateLogoDimension('footer', 'height', $event)"
                      class="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs tabular-nums"
                    />
                  </div>
                  <div>
                    <label class="block text-[11px] font-semibold text-slate-600">Position</label>
                    <select
                      name="footerLogoPos"
                      [ngModel]="footerLogo().position"
                      (ngModelChange)="updateLogoPosition('footer', $event)"
                      class="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs"
                    >
                      <option value="left">Left</option>
                      <option value="center">Center</option>
                      <option value="right">Right</option>
                    </select>
                  </div>
                </div>

                @if (safePreviewUrl(footerLogo().url)) {
                  <div class="rounded-lg border border-slate-200 bg-white p-3">
                    <p class="mb-2 text-[10px] font-semibold text-slate-400">Footer Preview</p>
                    <div
                      [class]="
                        'flex items-center ' +
                        (footerLogo().position === 'center'
                          ? 'justify-center'
                          : footerLogo().position === 'right'
                            ? 'justify-end'
                            : 'justify-start')
                      "
                    >
                      <img
                        [src]="safePreviewUrl(footerLogo().url)!"
                        alt="Footer logo preview"
                        [style.width.px]="footerLogo().width"
                        [style.height.px]="footerLogo().height"
                        class="rounded object-contain"
                      />
                    </div>
                  </div>
                }
              </div>
            </div>

            <!-- Header Menu & Submenus -->
            <div class="space-y-3 pt-2">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p class="text-xs font-semibold text-slate-700">
                    Top Navigation Menu &amp; Dropdown Submenus
                  </p>
                  <p class="text-[11px] text-slate-500">
                    Reorder links, toggle visibility, pick destination pages, or attach dropdown
                    submenus.
                  </p>
                </div>
                <button
                  type="button"
                  (click)="addMenuItem()"
                  [disabled]="navItems().length >= 12"
                  class="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-[#0B1120] hover:border-[#1D4ED8] hover:text-[#1D4ED8] disabled:opacity-40"
                >
                  <lucide-icon [img]="PlusIcon" class="h-3.5 w-3.5" [size]="14"></lucide-icon>
                  Add Menu Item
                </button>
              </div>

              <div class="space-y-3">
                @for (item of navItems(); track item.id; let idx = $index) {
                  <div class="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                    <div class="flex flex-wrap items-center gap-2.5">
                      <input
                        type="checkbox"
                        [name]="'nav-enabled-' + item.id"
                        [checked]="item.enabled"
                        (change)="toggleNavItem(idx, $any($event.target).checked)"
                        title="Show menu item"
                        class="h-4 w-4 cursor-pointer rounded border-slate-300"
                      />

                      <input
                        type="text"
                        [name]="'nav-label-' + item.id"
                        required
                        [ngModel]="item.label"
                        (ngModelChange)="updateNavLabel(idx, $event)"
                        placeholder="Menu label"
                        class="min-w-[150px] flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium"
                      />

                      <select
                        [name]="'nav-route-' + item.id"
                        [ngModel]="item.route"
                        (ngModelChange)="updateNavRoute(idx, $event)"
                        class="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-700"
                      >
                        @for (opt of routeOptions; track opt.value) {
                          <option [value]="opt.value">{{ opt.label }}</option>
                        }
                      </select>

                      <div class="flex items-center gap-1">
                        <button
                          type="button"
                          (click)="addSubMenuItem(idx)"
                          [disabled]="(item.children?.length || 0) >= 12"
                          title="Add dropdown submenu"
                          class="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-700 hover:border-[#1D4ED8] hover:text-[#1D4ED8] disabled:opacity-40"
                        >
                          <lucide-icon [img]="PlusIcon" class="h-3 w-3" [size]="12"></lucide-icon>
                          Submenu
                        </button>
                        <button
                          type="button"
                          (click)="moveNavItem(idx, -1)"
                          [disabled]="idx === 0"
                          title="Move up"
                          class="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-[#0B1120] disabled:opacity-35"
                        >
                          <lucide-icon [img]="ArrowUpIcon" class="h-3.5 w-3.5" [size]="14"></lucide-icon>
                        </button>
                        <button
                          type="button"
                          (click)="moveNavItem(idx, 1)"
                          [disabled]="idx === navItems().length - 1"
                          title="Move down"
                          class="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-[#0B1120] disabled:opacity-35"
                        >
                          <lucide-icon [img]="ArrowDownIcon" class="h-3.5 w-3.5" [size]="14"></lucide-icon>
                        </button>
                        <button
                          type="button"
                          (click)="removeNavItem(idx)"
                          [disabled]="navItems().length <= 1"
                          title="Delete menu item"
                          class="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-red-600 hover:border-red-300 hover:bg-red-50 disabled:opacity-35"
                        >
                          <lucide-icon [img]="Trash2Icon" class="h-3.5 w-3.5" [size]="14"></lucide-icon>
                        </button>
                      </div>
                    </div>

                    @if (item.children && item.children.length > 0) {
                      <div class="mt-3 space-y-2 border-t border-slate-200/80 pl-5 pt-3">
                        @for (sub of item.children; track sub.id; let sIdx = $index) {
                          <div class="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-2">
                            <lucide-icon
                              [img]="CornerDownRightIcon"
                              class="h-3.5 w-3.5 shrink-0 text-slate-400"
                              [size]="14"
                            ></lucide-icon>
                            <input
                              type="checkbox"
                              [name]="'sub-enabled-' + sub.id"
                              [checked]="sub.enabled"
                              (change)="toggleSubMenuItem(idx, sIdx, $any($event.target).checked)"
                              title="Show submenu item"
                              class="h-3.5 w-3.5 cursor-pointer rounded border-slate-300"
                            />
                            <input
                              type="text"
                              [name]="'sub-label-' + sub.id"
                              required
                              [ngModel]="sub.label"
                              (ngModelChange)="updateSubMenuLabel(idx, sIdx, $event)"
                              placeholder="Submenu label"
                              class="min-w-[140px] flex-1 rounded border border-slate-200 px-2 py-1 text-xs"
                            />
                            <select
                              [name]="'sub-route-' + sub.id"
                              [ngModel]="sub.route"
                              (ngModelChange)="updateSubMenuRoute(idx, sIdx, $event)"
                              class="rounded border border-slate-200 bg-slate-50 px-2 py-1 font-mono text-[11px] text-slate-700"
                            >
                              @for (opt of routeOptions; track opt.value) {
                                <option [value]="opt.value">{{ opt.label }}</option>
                              }
                            </select>
                            <input
                              type="text"
                              [name]="'sub-service-' + sub.id"
                              [ngModel]="sub.service || ''"
                              (ngModelChange)="updateSubMenuService(idx, sIdx, $event)"
                              placeholder="Optional topic/service"
                              class="w-36 rounded border border-slate-200 px-2 py-1 text-[11px] text-slate-600"
                            />
                            <button
                              type="button"
                              (click)="removeSubMenuItem(idx, sIdx)"
                              title="Delete submenu item"
                              class="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded border border-slate-200 text-red-600 hover:bg-red-50"
                            >
                              <lucide-icon [img]="Trash2Icon" class="h-3 w-3" [size]="12"></lucide-icon>
                            </button>
                          </div>
                        }
                      </div>
                    }
                  </div>
                }
              </div>
            </div>
          </section>

          <!-- Office Address, Coordinates & Calendly Master Toggle -->
          <div class="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <section class="space-y-4 rounded-xl border border-slate-200 bg-white p-6">
              <div class="flex items-center gap-2 border-b border-slate-100 pb-3">
                <lucide-icon [img]="MapPinIcon" class="h-4 w-4 text-[#1D4ED8]" [size]="16"></lucide-icon>
                <h2 class="font-display text-base font-bold text-[#0B1120]">
                  Office Address &amp; Contact Page Map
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
                  Registered Office Address (Contact Page)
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
                  <label class="block text-xs font-semibold text-slate-700">Map Latitude</label>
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
                  <label class="block text-xs font-semibold text-slate-700">Map Longitude</label>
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
              <p class="text-[11px] text-slate-400">
                Used to render the embedded interactive map on the Contact page.
              </p>
            </section>

            <section class="space-y-4 rounded-xl border border-slate-200 bg-white p-6">
              <div class="flex items-center gap-2 border-b border-slate-100 pb-3">
                <lucide-icon [img]="CalendarIcon" class="h-4 w-4 text-[#1D4ED8]" [size]="16"></lucide-icon>
                <h2 class="font-display text-base font-bold text-[#0B1120]">
                  Calendly Meeting Feature &amp; Footer Summary
                </h2>
              </div>

              <label class="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5">
                <div>
                  <span class="block text-xs font-semibold text-[#0B1120]">
                    Enable Calendly Meeting Feature (All Frontside)
                  </span>
                  <span class="block text-[11px] text-slate-500">
                    Controls Calendly buttons &amp; booking cards on Home, Hire Us, and Contact pages.
                  </span>
                </div>
                <input
                  type="checkbox"
                  name="calendlyEnabled"
                  [checked]="calendlyEnabled()"
                  (change)="calendlyEnabled.set($any($event.target).checked)"
                  class="h-4 w-4 cursor-pointer rounded border-slate-300"
                />
              </label>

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

          <!-- Footer Social Media Icons -->
          <section class="space-y-4 rounded-xl border border-slate-200 bg-white p-6">
            <div class="flex items-center justify-between border-b border-slate-100 pb-3">
              <div class="flex items-center gap-2">
                <lucide-icon [img]="Share2Icon" class="h-4 w-4 text-[#1D4ED8]" [size]="16"></lucide-icon>
                <h2 class="font-display text-base font-bold text-[#0B1120]">
                  Footer Social Media Icons
                </h2>
              </div>
              <span class="text-[11px] text-slate-500">
                Enabled profiles appear as brand icons in the website footer.
              </span>
            </div>

            <div class="grid grid-cols-1 gap-3 md:grid-cols-2">
              @for (social of socialLinks(); track social.platform; let idx = $index) {
                <div class="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                  <label class="flex w-32 items-center gap-2 text-xs font-semibold text-[#0B1120]">
                    <input
                      type="checkbox"
                      [name]="'social-enabled-' + social.platform"
                      [checked]="social.enabled"
                      (change)="toggleSocial(idx, $any($event.target).checked)"
                      class="h-4 w-4 cursor-pointer rounded border-slate-300"
                    />
                    <span class="inline-flex h-6 w-6 items-center justify-center rounded border border-slate-200 bg-white text-slate-700">
                      @switch (social.platform) {
                        @case ('LinkedIn') {
                          <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                            <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77Z" />
                          </svg>
                        }
                        @case ('GitHub') {
                          <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                            <path d="M12 2A10 10 0 0 0 2 12c0 4.42 2.87 8.17 6.84 9.5.5.08.66-.23.66-.5v-1.69c-2.77.6-3.36-1.34-3.36-1.34-.46-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.87 1.52 2.34 1.07 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.55-1.11-4.55-4.92 0-1.11.38-2 1.03-2.71-.1-.25-.45-1.29.1-2.64 0 0 .84-.27 2.75 1.02.79-.22 1.65-.33 2.5-.33.85 0 1.71.11 2.5.33 1.91-1.29 2.75-1.02 2.75-1.02.55 1.35.2 2.39.1 2.64.65.71 1.03 1.6 1.03 2.71 0 3.82-2.34 4.66-4.57 4.91.36.31.69.92.69 1.85V21c0 .27.16.59.67.5C19.14 20.16 22 16.42 22 12A10 10 0 0 0 12 2Z" />
                          </svg>
                        }
                        @case ('X') {
                          <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                          </svg>
                        }
                        @case ('YouTube') {
                          <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                            <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814ZM9.545 15.568V8.432L15.818 12l-6.273 3.568Z" />
                          </svg>
                        }
                        @case ('Instagram') {
                          <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                            <path d="M7.8 2h8.4C19.4 2 22 4.6 22 7.8v8.4a5.8 5.8 0 0 1-5.8 5.8H7.8C4.6 22 2 19.4 2 16.2V7.8A5.8 5.8 0 0 1 7.8 2m-.2 2A3.6 3.6 0 0 0 4 7.6v8.8C4 18.39 5.61 20 7.6 20h8.8a3.6 3.6 0 0 0 3.6-3.6V7.6C20 5.61 18.39 4 16.4 4H7.6m9.65 1.5a1.25 1.25 0 0 1 1.25 1.25A1.25 1.25 0 0 1 17.25 8 1.25 1.25 0 0 1 16 6.75a1.25 1.25 0 0 1 1.25-1.25M12 7a5 5 0 0 1 5 5 5 5 0 0 1-5 5 5 5 0 0 1-5-5 5 5 0 0 1 5-5m0 2a3 3 0 0 0-3 3 3 3 0 0 0 3 3 3 3 0 0 0 3-3 3 3 0 0 0-3-3Z" />
                          </svg>
                        }
                      }
                    </span>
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
      } @else if (subTab() === 'home-sections') {
        <form (ngSubmit)="handleSaveSettings()" class="space-y-6">
          <section class="space-y-4 rounded-xl border border-slate-200 bg-white p-6">
            <div class="flex items-center gap-2 border-b border-slate-100 pb-3">
              <lucide-icon [img]="EyeIcon" class="h-4 w-4 text-[#1D4ED8]" [size]="16"></lucide-icon>
              <div>
                <h2 class="font-display text-base font-bold text-[#0B1120]">
                  Home Page Section Visibility
                </h2>
                <p class="text-[11px] text-slate-500">
                  Show or hide individual blocks on the public Home landing page.
                </p>
              </div>
            </div>

            <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
              @for (item of homeSectionLabels; track item.key) {
                <label class="flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 transition-colors hover:border-[#1D4ED8]/50">
                  <div>
                    <span class="block text-xs font-bold text-[#0B1120]">{{ item.title }}</span>
                    <span class="mt-1 block text-[11px] leading-relaxed text-slate-500">
                      {{ item.description }}
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    [name]="'home-sec-' + item.key"
                    [checked]="homeSections()[item.key]"
                    (change)="toggleHomeSection(item.key, $any($event.target).checked)"
                    class="mt-1 h-4 w-4 shrink-0 cursor-pointer rounded border-slate-300"
                  />
                </label>
              }
            </div>
          </section>

          <div class="flex justify-end">
            <button
              type="submit"
              [disabled]="savingSettings()"
              class="cursor-pointer rounded-lg bg-[#0B1120] px-6 py-2.5 text-xs font-medium text-white hover:bg-[#1D4ED8] disabled:opacity-50"
            >
              {{ savingSettings() ? 'Saving...' : 'Save Homepage Visibility' }}
            </button>
          </div>
        </form>
      } @else if (subTab() === 'hire-us') {
        <form (ngSubmit)="handleSaveSettings()" class="space-y-6">
          <section class="space-y-5 rounded-xl border border-slate-200 bg-white p-6">
            <div class="flex items-center gap-2 border-b border-slate-100 pb-3">
              <lucide-icon [img]="BriefcaseIcon" class="h-4 w-4 text-[#1D4ED8]" [size]="16"></lucide-icon>
              <div>
                <h2 class="font-display text-base font-bold text-[#0B1120]">
                  Hire Us Page Content &amp; Sections
                </h2>
                <p class="text-[11px] text-slate-500">
                  Manage the dedicated Hire Us page copy, highlights, engagement model cards, and
                  proposal form.
                </p>
              </div>
            </div>

            <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label class="block text-xs font-semibold text-slate-700">Hero Eyebrow Label</label>
                <input
                  type="text"
                  name="hireEyebrow"
                  required
                  [ngModel]="hireUs().eyebrow"
                  (ngModelChange)="updateHireUsField('eyebrow', $event)"
                  class="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700">Hero Main Headline</label>
                <input
                  type="text"
                  name="hireTitle"
                  required
                  [ngModel]="hireUs().title"
                  (ngModelChange)="updateHireUsField('title', $event)"
                  class="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div>
              <label class="block text-xs font-semibold text-slate-700">Hero Subtitle</label>
              <textarea
                name="hireSubtitle"
                rows="2"
                required
                [ngModel]="hireUs().subtitle"
                (ngModelChange)="updateHireUsField('subtitle', $event)"
                class="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              ></textarea>
            </div>

            <div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <label class="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-semibold text-[#0B1120]">
                <span>Show Engagement Models</span>
                <input
                  type="checkbox"
                  name="hireShowModels"
                  [checked]="hireUs().show_models"
                  (change)="updateHireUsField('show_models', $any($event.target).checked)"
                  class="h-4 w-4 cursor-pointer rounded border-slate-300"
                />
              </label>
              <label class="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-semibold text-[#0B1120]">
                <span>Show Calendly Booking</span>
                <input
                  type="checkbox"
                  name="hireShowCalendly"
                  [checked]="hireUs().show_calendly"
                  (change)="updateHireUsField('show_calendly', $any($event.target).checked)"
                  class="h-4 w-4 cursor-pointer rounded border-slate-300"
                />
              </label>
              <label class="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-semibold text-[#0B1120]">
                <span>Show Proposal Form</span>
                <input
                  type="checkbox"
                  name="hireShowForm"
                  [checked]="hireUs().show_form"
                  (change)="updateHireUsField('show_form', $any($event.target).checked)"
                  class="h-4 w-4 cursor-pointer rounded border-slate-300"
                />
              </label>
            </div>

            <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label class="block text-xs font-semibold text-slate-700">Proposal Form Title</label>
                <input
                  type="text"
                  name="hireFormTitle"
                  required
                  [ngModel]="hireUs().form_title"
                  (ngModelChange)="updateHireUsField('form_title', $event)"
                  class="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700">Submit Button Label</label>
                <input
                  type="text"
                  name="hireFormSubmitLabel"
                  required
                  [ngModel]="hireUs().form_submit_label"
                  (ngModelChange)="updateHireUsField('form_submit_label', $event)"
                  class="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                />
              </div>
            </div>

            <!-- Key Highlights Strip -->
            <div class="space-y-2 border-t border-slate-100 pt-4">
              <div class="flex items-center justify-between">
                <p class="text-xs font-semibold text-slate-700">Why-Hire-Us Highlights</p>
                <button
                  type="button"
                  (click)="addHireHighlight()"
                  [disabled]="hireUs().highlights.length >= 8"
                  class="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-[#0B1120] hover:border-[#1D4ED8] hover:text-[#1D4ED8] disabled:opacity-40"
                >
                  <lucide-icon [img]="PlusIcon" class="h-3 w-3" [size]="12"></lucide-icon>
                  Add Highlight
                </button>
              </div>
              <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
                @for (hl of hireUs().highlights; track $index; let hIdx = $index) {
                  <div class="flex items-center gap-2">
                    <input
                      type="text"
                      [name]="'hire-hl-' + hIdx"
                      required
                      [ngModel]="hl"
                      (ngModelChange)="updateHireHighlight(hIdx, $event)"
                      class="flex-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      (click)="removeHireHighlight(hIdx)"
                      class="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-slate-200 text-red-600 hover:bg-red-50"
                    >
                      <lucide-icon [img]="Trash2Icon" class="h-3.5 w-3.5" [size]="14"></lucide-icon>
                    </button>
                  </div>
                }
              </div>
            </div>

            <!-- Engagement Model Cards -->
            <div class="space-y-3 border-t border-slate-100 pt-4">
              <div class="flex items-center justify-between">
                <div>
                  <p class="text-xs font-semibold text-slate-700">Engagement Model Cards</p>
                  <p class="text-[11px] text-slate-400">
                    Each deliverable appears as a bullet inside the card (one per line).
                  </p>
                </div>
                <button
                  type="button"
                  (click)="addHireModel()"
                  [disabled]="hireUs().models.length >= 6"
                  class="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-[#0B1120] hover:border-[#1D4ED8] hover:text-[#1D4ED8] disabled:opacity-40"
                >
                  <lucide-icon [img]="PlusIcon" class="h-3.5 w-3.5" [size]="14"></lucide-icon>
                  Add Model
                </button>
              </div>

              <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
                @for (model of hireUs().models; track model.id; let mIdx = $index) {
                  <div class="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                    <div class="flex items-center justify-between">
                      <span class="font-mono text-[11px] font-semibold text-slate-500">
                        Model {{ mIdx + 1 }}
                      </span>
                      <button
                        type="button"
                        (click)="removeHireModel(mIdx)"
                        class="inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium text-red-600 hover:underline"
                      >
                        <lucide-icon [img]="Trash2Icon" class="h-3 w-3" [size]="12"></lucide-icon>
                        Delete
                      </button>
                    </div>
                    <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <input
                        type="text"
                        [name]="'model-title-' + model.id"
                        required
                        [ngModel]="model.title"
                        (ngModelChange)="updateHireModelField(mIdx, 'title', $event)"
                        placeholder="Model title"
                        class="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold"
                      />
                      <input
                        type="text"
                        [name]="'model-badge-' + model.id"
                        required
                        [ngModel]="model.badge"
                        (ngModelChange)="updateHireModelField(mIdx, 'badge', $event)"
                        placeholder="Timeline / Badge"
                        class="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-[11px]"
                      />
                    </div>
                    <textarea
                      [name]="'model-desc-' + model.id"
                      rows="2"
                      required
                      [ngModel]="model.description"
                      (ngModelChange)="updateHireModelField(mIdx, 'description', $event)"
                      placeholder="Short description..."
                      class="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                    ></textarea>
                    <div>
                      <label class="block text-[11px] font-semibold text-slate-600">
                        Deliverables (one per line)
                      </label>
                      <textarea
                        [name]="'model-deliv-' + model.id"
                        rows="3"
                        [ngModel]="model.deliverables.join('\n')"
                        (ngModelChange)="updateHireModelDeliverables(mIdx, $event)"
                        class="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                      ></textarea>
                    </div>
                  </div>
                }
              </div>
            </div>
          </section>

          <div class="flex justify-end">
            <button
              type="submit"
              [disabled]="savingSettings()"
              class="cursor-pointer rounded-lg bg-[#0B1120] px-6 py-2.5 text-xs font-medium text-white hover:bg-[#1D4ED8] disabled:opacity-50"
            >
              {{ savingSettings() ? 'Saving...' : 'Save Hire Us Page' }}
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
  readonly ArrowDownIcon = ArrowDown;
  readonly ArrowUpIcon = ArrowUp;
  readonly BriefcaseIcon = Briefcase;
  readonly CalendarIcon = Calendar;
  readonly CircleCheckIcon = CircleCheck;
  readonly CornerDownRightIcon = CornerDownRight;
  readonly EyeIcon = Eye;
  readonly GlobeIcon = Globe;
  readonly MapPinIcon = MapPin;
  readonly PlusIcon = Plus;
  readonly SearchIcon = Search;
  readonly Share2Icon = Share2;
  readonly Trash2Icon = Trash2;
  readonly UploadIcon = Upload;

  readonly routeOptions = ROUTE_OPTIONS;
  readonly homeSectionLabels = HOME_SECTION_LABELS;

  readonly settings = input<SiteSettings | null>(null);
  readonly seoConfigs = input.required<SeoConfig[]>();

  readonly refresh = output<void>();
  readonly publicContentUpdated = output<void>();

  readonly subTab = signal<'branding' | 'home-sections' | 'hire-us' | 'seo'>('branding');

  brandName = 'Dhingal Nexus';
  logoText = 'Dhingal Nexus';
  headerCtaLabel = 'Hire Us';
  footerSummary = '';
  contactEmail = 'contact@dhingalnexus.com';
  websiteUrl = 'https://dhingalnexus.com';
  officeAddress = '';
  latitude = '23.0330';
  longitude = '72.6681';
  calendlyUrl = '';

  readonly calendlyEnabled = signal<boolean>(true);
  readonly headerLogo = signal<LogoConfig>({ ...DEFAULT_HEADER_LOGO });
  readonly footerLogo = signal<LogoConfig>({ ...DEFAULT_FOOTER_LOGO });
  readonly homeSections = signal<HomeSectionsVisibility>({ ...DEFAULT_HOME_SECTIONS });
  readonly hireUs = signal<HireUsConfig>({ ...DEFAULT_HIRE_US });
  readonly uploadingTarget = signal<'header' | 'footer' | null>(null);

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
      this.headerCtaLabel = s.header_cta_label || 'Hire Us';
      this.footerSummary = s.footer_summary || '';
      this.contactEmail = s.contact_email || 'contact@dhingalnexus.com';
      this.websiteUrl = s.website_url || 'https://dhingalnexus.com';
      this.officeAddress = s.office_address || '';
      this.latitude = String(s.latitude ?? 23.033);
      this.longitude = String(s.longitude ?? 72.6681);
      this.calendlyUrl = s.calendly_url || '';
      this.calendlyEnabled.set(s.calendly_enabled !== false);

      this.headerLogo.set({
        url: s.header_logo?.url ?? s.logo_url ?? '',
        width: clampDim(s.header_logo?.width, DEFAULT_HEADER_LOGO.width, 16, 320),
        height: clampDim(s.header_logo?.height, DEFAULT_HEADER_LOGO.height, 16, 120),
        position: s.header_logo?.position || 'left',
      });
      this.footerLogo.set({
        url: s.footer_logo?.url ?? '',
        width: clampDim(s.footer_logo?.width, DEFAULT_FOOTER_LOGO.width, 16, 320),
        height: clampDim(s.footer_logo?.height, DEFAULT_FOOTER_LOGO.height, 16, 120),
        position: s.footer_logo?.position || 'left',
      });

      this.homeSections.set({
        hero: s.home_sections?.hero ?? true,
        metrics: s.home_sections?.metrics ?? true,
        services: s.home_sections?.services ?? true,
        testimonials: s.home_sections?.testimonials ?? true,
        faqs: s.home_sections?.faqs ?? true,
        blog: s.home_sections?.blog ?? true,
      });

      const hu = s.hire_us || DEFAULT_HIRE_US;
      this.hireUs.set({
        ...hu,
        models: (hu.models || DEFAULT_HIRE_US.models).map((m) => ({
          ...m,
          deliverables: [...(m.deliverables || [])],
        })),
        highlights: [...(hu.highlights || DEFAULT_HIRE_US.highlights)],
      });

      this.navItems.set(
        s.nav_items?.length
          ? s.nav_items.map((x) => ({
              ...x,
              children: Array.isArray(x.children) ? x.children.map((c) => ({ ...c })) : [],
            }))
          : DEFAULT_NAV.map((x) => ({ ...x, children: x.children ? [...x.children] : [] }))
      );
      this.socialLinks.set(mergeSocialLinks(s.social_links));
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

  safePreviewUrl(url: string): string | null {
    return safeExternalHref(url);
  }

  async handleLogoFileSelected(target: 'header' | 'footer', event: Event): Promise<void> {
    const inputEl = event.target as HTMLInputElement;
    const file = inputEl.files?.[0];
    inputEl.value = '';
    if (!file) return;

    if (!['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(file.type)) {
      this.settingsMsg.set({
        type: 'err',
        text: 'Please choose a PNG, JPG, WebP, or GIF logo image.',
      });
      return;
    }
    if (file.size > 1_048_576) {
      this.settingsMsg.set({
        type: 'err',
        text: 'Logo image must be smaller than 1 MB.',
      });
      return;
    }

    this.settingsMsg.set(null);
    this.uploadingTarget.set(target);

    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Could not read file.'));
        reader.readAsDataURL(file);
      });

      const res = await apiFetch<{ ok: boolean; url: string }>('/api/admin/upload-logo', {
        method: 'POST',
        body: JSON.stringify({ target, dataUrl }),
      });

      if (!res.ok || !res.data?.url) {
        this.settingsMsg.set({ type: 'err', text: res.error || 'Logo upload failed.' });
        return;
      }

      this.updateLogoField(target, 'url', res.data.url);
      this.settingsMsg.set({
        type: 'ok',
        text: `${target === 'header' ? 'Header' : 'Footer'} logo uploaded. Click "Save Site Settings" to publish.`,
      });
    } catch {
      this.settingsMsg.set({ type: 'err', text: 'Failed to read selected logo file.' });
    } finally {
      this.uploadingTarget.set(null);
    }
  }

  updateLogoField(target: 'header' | 'footer', field: 'url', value: string): void {
    if (target === 'header') {
      this.headerLogo.set({ ...this.headerLogo(), [field]: value });
    } else {
      this.footerLogo.set({ ...this.footerLogo(), [field]: value });
    }
  }

  updateLogoDimension(target: 'header' | 'footer', dim: 'width' | 'height', value: unknown): void {
    const max = dim === 'width' ? 320 : 120;
    const clamped = clampDim(value, dim === 'width' ? 32 : 32, 16, max);
    if (target === 'header') {
      this.headerLogo.set({ ...this.headerLogo(), [dim]: clamped });
    } else {
      this.footerLogo.set({ ...this.footerLogo(), [dim]: clamped });
    }
  }

  updateLogoPosition(target: 'header' | 'footer', pos: LogoPosition): void {
    if (target === 'header') {
      this.headerLogo.set({ ...this.headerLogo(), position: pos });
    } else {
      this.footerLogo.set({ ...this.footerLogo(), position: pos });
    }
  }

  toggleHomeSection(key: keyof HomeSectionsVisibility, val: boolean): void {
    this.homeSections.set({ ...this.homeSections(), [key]: val });
  }

  updateHireUsField<K extends keyof HireUsConfig>(key: K, value: HireUsConfig[K]): void {
    this.hireUs.set({ ...this.hireUs(), [key]: value });
  }

  addHireHighlight(): void {
    const hu = this.hireUs();
    if (hu.highlights.length >= 8) return;
    this.hireUs.set({
      ...hu,
      highlights: [...hu.highlights, 'Dedicated senior engineering oversight'],
    });
  }

  updateHireHighlight(idx: number, val: string): void {
    const hu = this.hireUs();
    const next = [...hu.highlights];
    next[idx] = val;
    this.hireUs.set({ ...hu, highlights: next });
  }

  removeHireHighlight(idx: number): void {
    const hu = this.hireUs();
    this.hireUs.set({ ...hu, highlights: hu.highlights.filter((_, i) => i !== idx) });
  }

  addHireModel(): void {
    const hu = this.hireUs();
    if (hu.models.length >= 6) return;
    const nextModel: HireUsModel = {
      id: `model-${Date.now().toString(36)}`,
      title: 'Custom Engagement Model',
      badge: 'Flexible Scope',
      description: 'Tailored engineering sprint or advisory engagement.',
      deliverables: ['Weekly architecture sync', 'Dedicated delivery lead'],
    };
    this.hireUs.set({ ...hu, models: [...hu.models, nextModel] });
  }

  removeHireModel(idx: number): void {
    const hu = this.hireUs();
    this.hireUs.set({ ...hu, models: hu.models.filter((_, i) => i !== idx) });
  }

  updateHireModelField(
    idx: number,
    field: 'title' | 'badge' | 'description',
    val: string
  ): void {
    const hu = this.hireUs();
    const next = hu.models.map((m, i) => (i === idx ? { ...m, [field]: val } : m));
    this.hireUs.set({ ...hu, models: next });
  }

  updateHireModelDeliverables(idx: number, rawLines: string): void {
    const hu = this.hireUs();
    const lines = rawLines
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
      .slice(0, 8);
    const next = hu.models.map((m, i) => (i === idx ? { ...m, deliverables: lines } : m));
    this.hireUs.set({ ...hu, models: next });
  }

  addMenuItem(): void {
    const current = this.navItems();
    if (current.length >= 12) return;
    const id = `nav-${Date.now().toString(36)}`;
    this.navItems.set([
      ...current,
      { id, label: 'New Link', route: 'services', enabled: true, children: [] },
    ]);
  }

  removeNavItem(idx: number): void {
    const current = this.navItems();
    if (current.length <= 1) return;
    this.navItems.set(current.filter((_, i) => i !== idx));
  }

  moveNavItem(idx: number, delta: -1 | 1): void {
    const current = [...this.navItems()];
    const target = idx + delta;
    if (target < 0 || target >= current.length) return;
    const [moved] = current.splice(idx, 1);
    current.splice(target, 0, moved);
    this.navItems.set(current);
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

  updateNavRoute(idx: number, route: NavRoute): void {
    const next = [...this.navItems()];
    next[idx] = { ...next[idx], route };
    this.navItems.set(next);
  }

  addSubMenuItem(parentIdx: number): void {
    const next = [...this.navItems()];
    const parent = next[parentIdx];
    const children = [...(parent.children || [])];
    if (children.length >= 12) return;
    const sub: NavSubMenuItem = {
      id: `sub-${Date.now().toString(36)}-${children.length}`,
      label: 'Submenu Item',
      route: parent.route,
      service: '',
      enabled: true,
    };
    next[parentIdx] = { ...parent, children: [...children, sub] };
    this.navItems.set(next);
  }

  removeSubMenuItem(parentIdx: number, subIdx: number): void {
    const next = [...this.navItems()];
    const parent = next[parentIdx];
    const children = (parent.children || []).filter((_, i) => i !== subIdx);
    next[parentIdx] = { ...parent, children };
    this.navItems.set(next);
  }

  toggleSubMenuItem(parentIdx: number, subIdx: number, enabled: boolean): void {
    const next = [...this.navItems()];
    const parent = next[parentIdx];
    const children = [...(parent.children || [])];
    children[subIdx] = { ...children[subIdx], enabled };
    next[parentIdx] = { ...parent, children };
    this.navItems.set(next);
  }

  updateSubMenuLabel(parentIdx: number, subIdx: number, label: string): void {
    const next = [...this.navItems()];
    const parent = next[parentIdx];
    const children = [...(parent.children || [])];
    children[subIdx] = { ...children[subIdx], label };
    next[parentIdx] = { ...parent, children };
    this.navItems.set(next);
  }

  updateSubMenuRoute(parentIdx: number, subIdx: number, route: NavRoute): void {
    const next = [...this.navItems()];
    const parent = next[parentIdx];
    const children = [...(parent.children || [])];
    children[subIdx] = { ...children[subIdx], route };
    next[parentIdx] = { ...parent, children };
    this.navItems.set(next);
  }

  updateSubMenuService(parentIdx: number, subIdx: number, service: string): void {
    const next = [...this.navItems()];
    const parent = next[parentIdx];
    const children = [...(parent.children || [])];
    children[subIdx] = { ...children[subIdx], service };
    next[parentIdx] = { ...parent, children };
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

    const sanitizedNav = this.navItems().map((item) => ({
      id: item.id,
      label: item.label.trim() || 'Menu Link',
      route: item.route,
      enabled: item.enabled,
      children: (item.children || []).map((c) => ({
        id: c.id,
        label: c.label.trim() || 'Submenu Link',
        route: c.route,
        service: c.service?.trim() || '',
        enabled: c.enabled,
      })),
    }));

    const hl = this.headerLogo();
    const fl = this.footerLogo();
    const hu = this.hireUs();

    this.savingSettings.set(true);
    const res = await apiFetch<{ ok: boolean }>('/api/admin/settings', {
      method: 'PUT',
      body: JSON.stringify({
        brandName: this.brandName,
        logoText: this.logoText,
        logoUrl: hl.url,
        headerCtaLabel: this.headerCtaLabel,
        footerSummary: this.footerSummary,
        contactEmail: this.contactEmail,
        websiteUrl: this.websiteUrl,
        officeAddress: this.officeAddress,
        latitude: parsedLat,
        longitude: parsedLng,
        calendlyUrl: this.calendlyUrl,
        calendlyEnabled: this.calendlyEnabled(),
        headerLogo: {
          url: hl.url.trim(),
          width: clampDim(hl.width, 32, 16, 320),
          height: clampDim(hl.height, 32, 16, 120),
          position: hl.position,
        },
        footerLogo: {
          url: fl.url.trim(),
          width: clampDim(fl.width, 36, 16, 320),
          height: clampDim(fl.height, 36, 16, 120),
          position: fl.position,
        },
        homeSections: this.homeSections(),
        hireUs: {
          eyebrow: hu.eyebrow.trim() || DEFAULT_HIRE_US.eyebrow,
          title: hu.title.trim() || DEFAULT_HIRE_US.title,
          subtitle: hu.subtitle.trim() || DEFAULT_HIRE_US.subtitle,
          show_models: hu.show_models,
          models: hu.models.map((m) => ({
            id: m.id,
            title: m.title.trim() || 'Engagement Model',
            badge: m.badge.trim() || 'Flexible Scope',
            description: m.description.trim() || 'Engineering partnership',
            deliverables: m.deliverables.map((d) => d.trim()).filter(Boolean),
          })),
          highlights: hu.highlights.map((h) => h.trim()).filter(Boolean),
          show_calendly: hu.show_calendly,
          show_form: hu.show_form,
          form_title: hu.form_title.trim() || DEFAULT_HIRE_US.form_title,
          form_submit_label: hu.form_submit_label.trim() || DEFAULT_HIRE_US.form_submit_label,
        },
        navItems: sanitizedNav,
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
      text: 'Settings saved: logos, menus, Calendly toggle, homepage sections, Hire Us page, and map.',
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
