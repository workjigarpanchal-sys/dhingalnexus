import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import {
  Calendar,
  CircleCheck,
  ExternalLink,
  LucideAngularModule,
  MapPin,
} from 'lucide-angular';
import { apiFetch, safeExternalHref } from '../../lib/security.ts';
import type { SiteSettings } from '../../types.ts';

@Component({
  selector: 'app-contact-page',
  standalone: true,
  imports: [FormsModule, LucideAngularModule],
  template: `
    <div class="mx-auto max-w-6xl px-6 py-16">
      <div class="grid grid-cols-1 gap-12 lg:grid-cols-12">
        <div class="space-y-8 lg:col-span-5">
          <div>
            <p class="text-xs font-semibold tracking-wide text-[#1D4ED8]">Hire Us &amp; Contact</p>
            <h1 class="mt-2 font-display text-4xl font-bold tracking-tight text-[#0B1120] [text-wrap:balance]">
              Scope Your Build or Schedule a Call
            </h1>
            <p class="mt-4 text-sm leading-relaxed text-slate-600">
              Share your AI, RAG, Geek+ warehouse robotics, or commerce architecture requirements.
              Every inquiry is reviewed by a principal engineer within one business day.
            </p>
          </div>

          @if (safeCalendly()) {
            <div class="rounded-xl border border-slate-200 bg-white p-6">
              <div class="flex items-center gap-2 text-sm font-bold text-[#0B1120]">
                <lucide-icon [img]="CalendarIcon" class="h-4 w-4 text-[#1D4ED8]" [size]="16"></lucide-icon>
                <span>Calendly Architecture Discovery</span>
              </div>
              <p class="mt-2 text-xs leading-relaxed text-slate-600">
                Prefer a live 30-minute technical session? Reserve a slot directly on our engineering
                calendar.
              </p>
              <a
                [href]="safeCalendly()!"
                target="_blank"
                rel="noopener noreferrer nofollow"
                class="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-medium text-white hover:bg-blue-700"
              >
                Book Calendly Meeting
                <lucide-icon [img]="ExternalLinkIcon" class="h-3.5 w-3.5" [size]="14"></lucide-icon>
              </a>
            </div>
          }

          <div class="space-y-4 rounded-xl border border-slate-200 bg-white p-6 text-sm">
            <div>
              <p class="text-xs font-semibold text-slate-500">Direct Engineering Desk</p>
              <a
                [href]="'mailto:' + contactEmail()"
                class="mt-1 block font-medium text-[#0B1120] hover:text-[#1D4ED8] hover:underline"
              >
                {{ contactEmail() }}
              </a>
            </div>
            <div class="border-t border-slate-100 pt-4">
              <p class="text-xs font-semibold text-slate-500">Ahmedabad Office</p>
              <p class="mt-1 text-xs leading-relaxed text-slate-700">{{ officeAddress() }}</p>
              <p class="mt-1 font-mono text-xs text-slate-500 tabular-nums">
                {{ latFormatted() }}° N, {{ lngFormatted() }}° E
              </p>
            </div>
          </div>
        </div>

        <div class="lg:col-span-7">
          <div class="rounded-xl border border-slate-200 bg-white p-8">
            @if (receiptId()) {
              <div class="rounded-lg border border-emerald-200 bg-emerald-50 p-6">
                <div class="flex items-center gap-2 text-base font-semibold text-emerald-900">
                  <lucide-icon [img]="CircleCheckIcon" class="h-5 w-5 text-emerald-700" [size]="20"></lucide-icon>
                  <span>Inquiry Logged Successfully</span>
                </div>
                <p class="mt-2 text-sm leading-relaxed text-emerald-800">
                  Your inquiry reference is <span class="font-mono font-semibold">{{ receiptId() }}</span>.
                  Our engineering team at Dhingal Nexus will respond shortly.
                </p>
                <button
                  type="button"
                  (click)="receiptId.set(null)"
                  class="mt-5 cursor-pointer rounded-lg bg-emerald-900 px-4 py-2 text-xs font-medium text-white hover:bg-emerald-800"
                >
                  Send Another Message
                </button>
              </div>
            } @else {
              <form (ngSubmit)="handleSubmit()" class="space-y-5">
                @if (error()) {
                  <div class="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800">
                    {{ error() }}
                  </div>
                }

                <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label class="block text-xs font-semibold text-slate-700">Your Name *</label>
                    <input
                      type="text"
                      name="name"
                      required
                      [(ngModel)]="name"
                      placeholder="Vikram Shah"
                      class="mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-[#0B1120] focus:border-[#1D4ED8] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label class="block text-xs font-semibold text-slate-700">Work Email *</label>
                    <input
                      type="email"
                      name="email"
                      required
                      [(ngModel)]="email"
                      placeholder="vikram&#64;company.com"
                      class="mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-[#0B1120] focus:border-[#1D4ED8] focus:outline-none"
                    />
                  </div>
                </div>

                <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label class="block text-xs font-semibold text-slate-700">Company</label>
                    <input
                      type="text"
                      name="company"
                      [(ngModel)]="company"
                      placeholder="Organization name"
                      class="mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-[#0B1120] focus:border-[#1D4ED8] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label class="block text-xs font-semibold text-slate-700">Inquiry Type</label>
                    <select
                      name="source"
                      [(ngModel)]="source"
                      class="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-[#0B1120] focus:border-[#1D4ED8] focus:outline-none"
                    >
                      <option value="Hire Us">Hire Us / Project Engagement</option>
                      <option value="Service Inquiry">Technical Service Scoping</option>
                      <option value="Contact">General Contact</option>
                    </select>
                  </div>
                </div>

                <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label class="block text-xs font-semibold text-slate-700">
                      Service or Technology
                    </label>
                    <select
                      name="serviceInterest"
                      [(ngModel)]="serviceInterest"
                      class="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-[#0B1120] focus:border-[#1D4ED8] focus:outline-none"
                    >
                      <option value="AI Agents">AI Agents</option>
                      <option value="Enterprise RAG">RAG Development</option>
                      <option value="Gen AI & LLMs">Gen AI &amp; LLM Solutions</option>
                      <option value="Custom AI Chatbot">Custom AI Chatbot</option>
                      <option value="Geek+ Robotics">Geek+ Warehouse Robotics</option>
                      <option value="Magento 1 / 2">Magento 1 / 2 Development</option>
                      <option value="Shopify">Shopify Development</option>
                      <option value="Laravel">Laravel Development</option>
                      <option value="WordPress">WordPress Development</option>
                      <option value="Python">Python Development</option>
                      <option value="Angular / React / Node.js">Angular / React / Express + Node.js</option>
                      <option value="Custom Engineering">Custom Engineering</option>
                      <option value="General Inquiry">General Inquiry</option>
                    </select>
                  </div>
                  <div>
                    <label class="block text-xs font-semibold text-slate-700">
                      Estimated Budget
                    </label>
                    <select
                      name="budgetRange"
                      [(ngModel)]="budgetRange"
                      class="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-[#0B1120] focus:border-[#1D4ED8] focus:outline-none"
                    >
                      <option value="Exploring">Exploring / Advisory</option>
                      <option value="<$15k">&lt;$15k</option>
                      <option value="$15k–$25k">$15k–$25k</option>
                      <option value="$25k–$40k">$25k–$40k</option>
                      <option value="$40k–$80k">$40k–$80k</option>
                      <option value="$80k+">$80k+</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label class="block text-xs font-semibold text-slate-700">
                    Project Scope &amp; Objectives *
                  </label>
                  <textarea
                    name="message"
                    required
                    rows="5"
                    [(ngModel)]="message"
                    placeholder="Describe your target architecture, timeline, ERP/WMS stack, or AI automation goals..."
                    class="mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-[#0B1120] focus:border-[#1D4ED8] focus:outline-none"
                  ></textarea>
                </div>

                <button
                  type="submit"
                  [disabled]="submitting()"
                  class="w-full cursor-pointer rounded-lg bg-[#0B1120] px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {{ submitting() ? 'Submitting Inquiry...' : 'Submit Project Inquiry' }}
                </button>
              </form>
            }
          </div>
        </div>
      </div>

      <!-- Interactive Office Map pinned from Admin Latitude & Longitude -->
      <section class="mt-14 overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div class="flex flex-col justify-between gap-4 border-b border-slate-200 px-6 py-4 sm:flex-row sm:items-center">
          <div class="flex items-start gap-2.5">
            <lucide-icon [img]="MapPinIcon" class="mt-0.5 h-4 w-4 shrink-0 text-[#1D4ED8]" [size]="16"></lucide-icon>
            <div>
              <h2 class="font-display text-sm font-bold text-[#0B1120]">
                {{ brandName() }} — Office Location Map
              </h2>
              <p class="mt-0.5 text-xs text-slate-600">{{ officeAddress() }}</p>
              <p class="mt-0.5 font-mono text-[11px] text-slate-500 tabular-nums">
                {{ latFormatted() }}° N, {{ lngFormatted() }}° E
              </p>
            </div>
          </div>
          <a
            [href]="mapExternalUrl()"
            target="_blank"
            rel="noopener noreferrer nofollow"
            class="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] hover:underline"
          >
            Open Interactive Map &amp; Directions
            <lucide-icon [img]="ExternalLinkIcon" class="h-3.5 w-3.5" [size]="14"></lucide-icon>
          </a>
        </div>
        <div class="h-80 w-full bg-slate-100">
          <iframe
            title="Office Location Map"
            [src]="safeMapEmbedUrl()"
            class="h-full w-full border-0"
            loading="lazy"
            referrerpolicy="no-referrer"
          ></iframe>
        </div>
      </section>
    </div>
  `,
})
export class ContactPageComponent {
  private readonly sanitizer = inject(DomSanitizer);

  readonly CalendarIcon = Calendar;
  readonly CircleCheckIcon = CircleCheck;
  readonly ExternalLinkIcon = ExternalLink;
  readonly MapPinIcon = MapPin;

  readonly initialService = input<string | undefined>(undefined);
  readonly settings = input<SiteSettings | null>(null);

  name = '';
  email = '';
  company = '';
  serviceInterest = 'AI Agents';
  budgetRange = '$25k–$40k';
  source: 'Hire Us' | 'Contact' | 'Service Inquiry' = 'Hire Us';
  message = '';

  readonly submitting = signal(false);
  readonly error = signal<string | null>(null);
  readonly receiptId = signal<string | null>(null);

  constructor() {
    effect(() => {
      const svc = this.initialService();
      if (svc) {
        this.serviceInterest = svc;
      }
    });
  }

  readonly brandName = computed(() => this.settings()?.brand_name || 'Dhingal Nexus');
  readonly contactEmail = computed(() => this.settings()?.contact_email || 'contact@dhingalnexus.com');
  readonly officeAddress = computed(
    () =>
      this.settings()?.office_address ||
      'TNTC (The Nikol Trade Center), Virat Nagar Rd, near Kanba Hospital, Nikol, Ahmedabad, Gujarat 380049, India'
  );
  readonly lat = computed(() => {
    const raw = Number(this.settings()?.latitude ?? 23.033);
    return Number.isFinite(raw) ? Math.min(90, Math.max(-90, raw)) : 23.033;
  });
  readonly lng = computed(() => {
    const raw = Number(this.settings()?.longitude ?? 72.6681);
    return Number.isFinite(raw) ? Math.min(180, Math.max(-180, raw)) : 72.6681;
  });
  readonly latFormatted = computed(() => this.lat().toFixed(4));
  readonly lngFormatted = computed(() => this.lng().toFixed(4));
  readonly safeCalendly = computed(() => {
    const s = this.settings();
    if (s && s.calendly_enabled === false) return null;
    const url = s?.calendly_url;
    return url ? safeExternalHref(url) : null;
  });

  readonly mapExternalUrl = computed(() => {
    const la = this.lat().toFixed(4);
    const ln = this.lng().toFixed(4);
    return `https://www.openstreetmap.org/?mlat=${la}&mlon=${ln}#map=16/${la}/${ln}`;
  });

  readonly safeMapEmbedUrl = computed<SafeResourceUrl>(() => {
    const la = this.lat();
    const ln = this.lng();
    const delta = 0.008;
    const rawUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${(ln - delta).toFixed(4)}%2C${(la - delta).toFixed(4)}%2C${(ln + delta).toFixed(4)}%2C${(la + delta).toFixed(4)}&layer=mapnik&marker=${la.toFixed(4)}%2C${ln.toFixed(4)}`;
    return this.sanitizer.bypassSecurityTrustResourceUrl(rawUrl);
  });

  async handleSubmit(): Promise<void> {
    this.error.set(null);
    this.submitting.set(true);

    const res = await apiFetch<{ ok: boolean; id: string }>('/api/inquiries', {
      method: 'POST',
      skipCsrf: true,
      body: JSON.stringify({
        name: this.name,
        email: this.email,
        company: this.company,
        serviceInterest: this.serviceInterest,
        budgetRange: this.budgetRange,
        message: this.message,
        source: this.source,
      }),
    });

    this.submitting.set(false);
    if (!res.ok || !res.data) {
      this.error.set(res.error || 'Could not submit inquiry.');
      return;
    }

    this.receiptId.set(res.data.id);
    this.name = '';
    this.email = '';
    this.company = '';
    this.message = '';
  }
}
