import { Component, computed, effect, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  ArrowRight,
  Calendar,
  CircleCheck,
  ExternalLink,
  LucideAngularModule,
} from 'lucide-angular';
import { apiFetch, safeExternalHref } from '../../lib/security.ts';
import type { HireUsConfig, HireUsModel, PublicRoute, SiteSettings } from '../../types.ts';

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

@Component({
  selector: 'app-hire-us-page',
  standalone: true,
  imports: [FormsModule, LucideAngularModule],
  template: `
    <div class="mx-auto max-w-6xl px-6 py-16">
      <!-- Hero Banner -->
      <section class="border-b border-slate-200 pb-12">
        <p class="text-xs font-semibold tracking-wide text-[#1D4ED8]">
          {{ hireUs().eyebrow }}
        </p>
        <h1 class="mt-3 max-w-3xl font-display text-4xl font-bold tracking-tight text-[#0B1120] [text-wrap:balance]">
          {{ hireUs().title }}
        </h1>
        <p class="mt-4 max-w-3xl text-base leading-relaxed text-slate-600">
          {{ hireUs().subtitle }}
        </p>

        @if (hireUs().highlights.length > 0) {
          <div class="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            @for (hl of hireUs().highlights; track $index) {
              <div class="flex items-start gap-2 rounded-xl border border-slate-200 bg-white p-4 text-xs font-medium text-slate-700">
                <lucide-icon [img]="CircleCheckIcon" class="mt-0.5 h-4 w-4 shrink-0 text-[#1D4ED8]" [size]="16"></lucide-icon>
                <span>{{ hl }}</span>
              </div>
            }
          </div>
        }
      </section>

      <!-- Engagement Models -->
      @if (hireUs().show_models && hireUs().models.length > 0) {
        <section class="py-12">
          <div class="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <p class="text-xs font-semibold tracking-wide text-[#1D4ED8]">Engagement Models</p>
              <h2 class="mt-1 font-display text-2xl font-bold text-[#0B1120]">
                Flexible Ways to Work Together
              </h2>
            </div>
            <button
              type="button"
              (click)="navigate.emit({ route: 'contact' })"
              class="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-[#1D4ED8] hover:underline"
            >
              Need general inquiries or office map? Visit Contact
              <lucide-icon [img]="ArrowRightIcon" class="h-3.5 w-3.5" [size]="14"></lucide-icon>
            </button>
          </div>

          <div class="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
            @for (model of hireUs().models; track model.id) {
              <article
                [class]="
                  'flex flex-col justify-between rounded-xl border bg-white p-6 transition-colors ' +
                  (selectedModel() === model.title ? 'border-[#1D4ED8] ring-1 ring-[#1D4ED8]/20' : 'border-slate-200')
                "
              >
                <div>
                  <p class="font-mono text-[11px] font-semibold text-[#1D4ED8]">
                    {{ model.badge }}
                  </p>
                  <h3 class="mt-2 font-display text-xl font-bold text-[#0B1120]">
                    {{ model.title }}
                  </h3>
                  <p class="mt-2.5 text-sm leading-relaxed text-slate-600">
                    {{ model.description }}
                  </p>

                  @if (model.deliverables.length > 0) {
                    <ul class="mt-5 space-y-2 border-t border-slate-100 pt-4 text-xs text-slate-700">
                      @for (deliv of model.deliverables; track $index) {
                        <li class="flex items-start gap-2">
                          <lucide-icon [img]="CircleCheckIcon" class="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" [size]="14"></lucide-icon>
                          <span>{{ deliv }}</span>
                        </li>
                      }
                    </ul>
                  }
                </div>

                @if (hireUs().show_form) {
                  <button
                    type="button"
                    (click)="selectModel(model)"
                    class="mt-6 inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-[#0B1120] transition-colors hover:border-[#1D4ED8] hover:bg-[#1D4ED8] hover:text-white"
                  >
                    {{ selectedModel() === model.title ? 'Selected in Proposal Form' : 'Select ' + model.title }}
                  </button>
                }
              </article>
            }
          </div>
        </section>
      }

      <!-- Scheduling & Proposal Form -->
      @if (hireUs().show_form || safeCalendly()) {
        <section class="mt-4 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div class="space-y-6 lg:col-span-5">
            @if (safeCalendly()) {
              <div class="rounded-xl border border-slate-200 bg-white p-6">
                <div class="flex items-center gap-2 text-sm font-bold text-[#0B1120]">
                  <lucide-icon [img]="CalendarIcon" class="h-4 w-4 text-[#1D4ED8]" [size]="16"></lucide-icon>
                  <span>Schedule Calendly Discovery</span>
                </div>
                <p class="mt-2 text-xs leading-relaxed text-slate-600">
                  Book a live 30-minute scoping session directly with our engineering leadership.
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

            <div class="rounded-xl border border-slate-200 bg-[#0B1120] p-6 text-white">
              <p class="text-xs font-semibold text-blue-300">Direct Engineering Desk</p>
              <p class="mt-2 font-display text-lg font-bold">{{ brandName() }}</p>
              <p class="mt-2 text-xs leading-relaxed text-slate-300">
                Prefer to send an RFP or technical brief directly via email? Write to our architecture desk:
              </p>
              <a
                [href]="'mailto:' + contactEmail()"
                class="mt-4 inline-block font-mono text-xs font-semibold text-white underline decoration-blue-400 underline-offset-4 hover:text-blue-300"
              >
                {{ contactEmail() }}
              </a>
            </div>
          </div>

          @if (hireUs().show_form) {
            <div class="lg:col-span-7">
              <div id="hire-proposal-form" class="rounded-xl border border-slate-200 bg-white p-8">
                <h2 class="font-display text-xl font-bold text-[#0B1120]">
                  {{ hireUs().form_title }}
                </h2>
                @if (selectedModel()) {
                  <p class="mt-1 text-xs font-medium text-[#1D4ED8]">
                    Selected Engagement Model: {{ selectedModel() }}
                  </p>
                }

                @if (receiptId()) {
                  <div class="mt-5 rounded-lg border border-emerald-200 bg-emerald-50 p-6">
                    <div class="flex items-center gap-2 text-base font-semibold text-emerald-900">
                      <lucide-icon [img]="CircleCheckIcon" class="h-5 w-5 text-emerald-700" [size]="20"></lucide-icon>
                      <span>Proposal Request Received</span>
                    </div>
                    <p class="mt-2 text-sm leading-relaxed text-emerald-800">
                      Your request reference is <span class="font-mono font-semibold">{{ receiptId() }}</span>.
                      A principal engineer at {{ brandName() }} will reply within one business day.
                    </p>
                    <button
                      type="button"
                      (click)="receiptId.set(null)"
                      class="mt-5 cursor-pointer rounded-lg bg-emerald-900 px-4 py-2 text-xs font-medium text-white hover:bg-emerald-800"
                    >
                      Submit Another Scope
                    </button>
                  </div>
                } @else {
                  <form (ngSubmit)="handleSubmit()" class="mt-5 space-y-5">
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
                          name="hireName"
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
                          name="hireEmail"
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
                          name="hireCompany"
                          [(ngModel)]="company"
                          placeholder="Organization name"
                          class="mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-[#0B1120] focus:border-[#1D4ED8] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label class="block text-xs font-semibold text-slate-700">
                          Primary Service Track
                        </label>
                        <select
                          name="hireServiceInterest"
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
                        </select>
                      </div>
                    </div>

                    <div>
                      <label class="block text-xs font-semibold text-slate-700">
                        Estimated Engagement Budget
                      </label>
                      <select
                        name="hireBudgetRange"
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

                    <div>
                      <label class="block text-xs font-semibold text-slate-700">
                        Project Scope, Team Needs &amp; Timeline *
                      </label>
                      <textarea
                        name="hireMessage"
                        required
                        rows="5"
                        [(ngModel)]="message"
                        placeholder="Describe your team requirements, target architecture, timeline, or milestones..."
                        class="mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-[#0B1120] focus:border-[#1D4ED8] focus:outline-none"
                      ></textarea>
                    </div>

                    <button
                      type="submit"
                      [disabled]="submitting()"
                      class="w-full cursor-pointer rounded-lg bg-[#0B1120] px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {{ submitting() ? 'Submitting Proposal Request...' : hireUs().form_submit_label }}
                    </button>
                  </form>
                }
              </div>
            </div>
          }
        </section>
      }
    </div>
  `,
})
export class HireUsPageComponent {
  readonly ArrowRightIcon = ArrowRight;
  readonly CalendarIcon = Calendar;
  readonly CircleCheckIcon = CircleCheck;
  readonly ExternalLinkIcon = ExternalLink;

  readonly initialService = input<string | undefined>(undefined);
  readonly settings = input<SiteSettings | null>(null);
  readonly navigate = output<{ route: PublicRoute; service?: string }>();

  name = '';
  email = '';
  company = '';
  serviceInterest = 'AI Agents';
  budgetRange = '$25k–$40k';
  message = '';

  readonly selectedModel = signal<string | null>(null);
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

  readonly hireUs = computed<HireUsConfig>(() => this.settings()?.hire_us || DEFAULT_HIRE_US);
  readonly brandName = computed(() => this.settings()?.brand_name || 'Dhingal Nexus');
  readonly contactEmail = computed(() => this.settings()?.contact_email || 'contact@dhingalnexus.com');

  readonly safeCalendly = computed(() => {
    const s = this.settings();
    if (s && s.calendly_enabled === false) return null;
    if (!this.hireUs().show_calendly) return null;
    const url = s?.calendly_url;
    return url ? safeExternalHref(url) : null;
  });

  selectModel(model: HireUsModel): void {
    this.selectedModel.set(model.title);
    if (!this.message.includes(model.title)) {
      this.message = `[Engagement Model: ${model.title}]\n` + this.message;
    }
    const el = document.getElementById('hire-proposal-form');
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async handleSubmit(): Promise<void> {
    this.error.set(null);
    this.submitting.set(true);

    const fullMessage = this.selectedModel() && !this.message.includes(this.selectedModel()!)
      ? `[Engagement Model: ${this.selectedModel()}]\n${this.message}`
      : this.message;

    const res = await apiFetch<{ ok: boolean; id: string }>('/api/inquiries', {
      method: 'POST',
      skipCsrf: true,
      body: JSON.stringify({
        name: this.name,
        email: this.email,
        company: this.company,
        serviceInterest: this.serviceInterest,
        budgetRange: this.budgetRange,
        message: fullMessage,
        source: 'Hire Us',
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
    this.selectedModel.set(null);
  }
}
