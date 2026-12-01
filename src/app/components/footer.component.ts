import { Component, computed, input, output } from '@angular/core';
import { ExternalLink, LucideAngularModule } from 'lucide-angular';
import { safeExternalHref } from '../../lib/security.ts';
import type { PublicRoute, SiteSettings } from '../../types.ts';

@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [LucideAngularModule],
  template: `
    <footer class="border-t border-slate-200 bg-white text-slate-600">
      <div class="mx-auto max-w-6xl px-6 py-14">
        <div class="grid grid-cols-1 gap-10 md:grid-cols-4">
          <div class="md:col-span-2">
            <p class="font-display text-lg font-bold tracking-tight text-[#0B1120]">
              {{ brandName() }}
            </p>
            <p class="mt-3 max-w-md text-sm leading-relaxed text-slate-600">{{ footerSummary() }}</p>
            <div class="mt-5 space-y-1.5 text-sm text-slate-600">
              <p>
                <a
                  [href]="'mailto:' + contactEmail()"
                  class="font-medium text-[#0B1120] hover:text-[#1D4ED8] hover:underline"
                >
                  {{ contactEmail() }}
                </a>
                <span class="mx-2 text-slate-300" aria-hidden="true">·</span>
                <span>dhingalnexus.com</span>
              </p>
              <p class="text-xs leading-relaxed text-slate-500">{{ officeAddress() }}</p>
              <p class="font-mono text-xs text-slate-500 tabular-nums">
                {{ latFormatted() }}° N, {{ lngFormatted() }}° E
              </p>
            </div>

            @if (socialLinks().length > 0) {
              <div class="mt-5 flex flex-wrap items-center gap-4 text-xs font-medium text-slate-600">
                @for (social of socialLinks(); track social.platform) {
                  <a
                    [href]="social.safeHref"
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    class="inline-flex items-center gap-1 hover:text-[#1D4ED8] hover:underline"
                  >
                    <span>{{ social.platform }}</span>
                    <lucide-icon [img]="ExternalLinkIcon" class="h-3 w-3" [size]="12"></lucide-icon>
                  </a>
                }
              </div>
            }
          </div>

          <div>
            <p class="text-xs font-semibold tracking-wider text-[#0B1120]">Solutions</p>
            <ul class="mt-4 space-y-2.5 text-sm">
              <li>
                <button
                  type="button"
                  (click)="navigate.emit('services')"
                  class="cursor-pointer hover:text-[#0B1120] hover:underline"
                >
                  AI Agents, RAG &amp; GenAI
                </button>
              </li>
              <li>
                <button
                  type="button"
                  (click)="navigate.emit('services')"
                  class="cursor-pointer hover:text-[#0B1120] hover:underline"
                >
                  Geek+ Warehouse Robotics
                </button>
              </li>
              <li>
                <button
                  type="button"
                  (click)="navigate.emit('services')"
                  class="cursor-pointer hover:text-[#0B1120] hover:underline"
                >
                  Magento, Shopify &amp; Laravel
                </button>
              </li>
              <li>
                <button
                  type="button"
                  (click)="navigate.emit('insights')"
                  class="cursor-pointer hover:text-[#0B1120] hover:underline"
                >
                  Engineering Blog
                </button>
              </li>
              <li>
                <button
                  type="button"
                  (click)="navigate.emit('careers')"
                  class="cursor-pointer hover:text-[#0B1120] hover:underline"
                >
                  Careers
                </button>
              </li>
            </ul>
          </div>

          <div>
            <p class="text-xs font-semibold tracking-wider text-[#0B1120]">Governance &amp; Legal</p>
            <ul class="mt-4 space-y-2.5 text-sm">
              <li>
                <button
                  type="button"
                  (click)="navigate.emit('privacy')"
                  class="cursor-pointer hover:text-[#0B1120] hover:underline"
                >
                  Legal &amp; Privacy Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  (click)="navigate.emit('terms')"
                  class="cursor-pointer hover:text-[#0B1120] hover:underline"
                >
                  Terms &amp; Conditions
                </button>
              </li>
              <li>
                <button
                  type="button"
                  (click)="navigate.emit('cookies')"
                  class="cursor-pointer hover:text-[#0B1120] hover:underline"
                >
                  Cookie Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  (click)="openCookieSettings.emit()"
                  class="cursor-pointer hover:text-[#0B1120] hover:underline"
                >
                  Cookie Settings
                </button>
              </li>
              <li>
                <button
                  type="button"
                  (click)="navigate.emit('admin')"
                  class="cursor-pointer font-medium text-slate-700 hover:text-[#1D4ED8] hover:underline"
                >
                  Admin Console
                </button>
              </li>
            </ul>
          </div>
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
  readonly ExternalLinkIcon = ExternalLink;
  readonly year = new Date().getFullYear();

  readonly settings = input<SiteSettings | null>(null);
  readonly navigate = output<PublicRoute>();
  readonly openCookieSettings = output<void>();

  readonly brandName = computed(() => this.settings()?.brand_name || 'Dhingal Nexus');
  readonly footerSummary = computed(
    () =>
      this.settings()?.footer_summary ||
      'Engineering autonomous AI agents, private RAG & LLM pipelines, Geek+ warehouse robotics integrations, and scalable commerce platforms.'
  );
  readonly contactEmail = computed(() => this.settings()?.contact_email || 'contact@dhingalnexus.com');
  readonly officeAddress = computed(
    () =>
      this.settings()?.office_address ||
      'TNTC (The Nikol Trade Center), Virat Nagar Rd, near Kanba Hospital, Nikol, Ahmedabad, Gujarat 380049, India'
  );
  readonly latFormatted = computed(() => (this.settings()?.latitude ?? 23.033).toFixed(4));
  readonly lngFormatted = computed(() => (this.settings()?.longitude ?? 72.6681).toFixed(4));

  readonly socialLinks = computed(() => {
    const links = this.settings()?.social_links || [];
    return links
      .map((s) => ({ ...s, safeHref: safeExternalHref(s.url) }))
      .filter((s): s is typeof s & { safeHref: string } => s.enabled && Boolean(s.safeHref));
  });
}
