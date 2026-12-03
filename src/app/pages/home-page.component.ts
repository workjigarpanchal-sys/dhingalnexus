import { Component, computed, effect, input, output, signal } from '@angular/core';
import {
  ArrowRight,
  ArrowUpRight,
  Calendar,
  ChevronDown,
  LucideAngularModule,
} from 'lucide-angular';
import { safeExternalHref } from '../../lib/security.ts';
import type { BlogPost, FaqItem, PublicRoute, SiteSettings, Testimonial } from '../../types.ts';
import { ResilientImageComponent } from '../components/resilient-image.component.ts';

@Component({
  selector: 'app-home-page',
  standalone: true,
  imports: [LucideAngularModule, ResilientImageComponent],
  template: `
    <div id="top" class="scroll-mt-20">
      <!-- Hero Split -->
      @if (sections().hero || sections().metrics) {
        <section class="border-b border-slate-200 bg-white">
          <div class="mx-auto max-w-6xl px-6 py-16 lg:py-20">
            @if (sections().hero) {
              <div class="grid grid-cols-1 items-stretch gap-12 lg:grid-cols-12">
                <div class="flex flex-col justify-between lg:col-span-6">
                  <div>
                    <p class="text-xs font-semibold tracking-wide text-[#1D4ED8]">
                      Dhingal Nexus · Ahmedabad &amp; Global Engineering
                    </p>
                    <h1
                      class="mt-4 font-display font-bold tracking-tight text-[#0B1120] [text-wrap:balance]"
                      style="font-size: clamp(2.25rem, 4vw, 3.75rem); line-height: 1.06"
                    >
                      Production AI, Geek+ Robotics &amp; Scalable Commerce
                    </h1>
                    <p class="mt-6 max-w-xl text-base leading-relaxed text-slate-600">
                      Dhingal Nexus designs and ships autonomous AI agents, private RAG pipelines,
                      Geek+ warehouse automation middleware, and high-throughput Magento, Shopify,
                      Laravel, Python, and TypeScript platforms built for measurable uptime.
                    </p>
                  </div>

                  <div class="mt-10 flex flex-wrap items-center gap-5">
                    <button
                      type="button"
                      (click)="navigate.emit({ route: 'contact' })"
                      class="inline-flex shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg bg-[#0B1120] px-6 py-3 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#1D4ED8]"
                    >
                      Get in Touch
                      <lucide-icon [img]="ArrowRightIcon" class="h-4 w-4" [size]="16"></lucide-icon>
                    </button>
                    @if (safeCalendly()) {
                      <a
                        [href]="safeCalendly()!"
                        target="_blank"
                        rel="noopener noreferrer nofollow"
                        class="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-5 py-3 text-sm font-medium text-[#0B1120] transition-colors duration-150 hover:border-[#1D4ED8] hover:text-[#1D4ED8]"
                      >
                        <lucide-icon [img]="CalendarIcon" class="h-4 w-4" [size]="16"></lucide-icon>
                        Book Discovery Call
                      </a>
                    }
                    <button
                      type="button"
                      (click)="navigate.emit({ route: 'services' })"
                      class="inline-flex shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap py-2 text-sm font-medium text-slate-700 underline-offset-4 transition-colors hover:text-[#0B1120] hover:underline"
                    >
                      What We Do
                    </button>
                  </div>
                </div>

                <div class="lg:col-span-6">
                  <div class="aspect-[16/10] h-full min-h-[280px] overflow-hidden rounded-xl border border-slate-200 bg-slate-900 lg:aspect-auto">
                    <app-resilient-image
                      src="/src/assets/images/hero_dhingal_engineering_1795782941056.jpg"
                      alt="Dhingal Nexus enterprise AI and robotics engineering workspace"
                      imgClass="h-full w-full object-cover"
                    ></app-resilient-image>
                  </div>
                </div>
              </div>
            }

          <!-- Quantified Proof Strip -->
          @if (sections().metrics) {
            <div [class]="'grid grid-cols-2 gap-6 lg:grid-cols-4 ' + (sections().hero ? 'mt-14 border-t border-slate-200 pt-10' : '')">
              <div>
                <p class="font-mono text-2xl font-semibold text-[#0B1120] tabular-nums">99.4%</p>
                <p class="mt-1 text-xs leading-relaxed text-slate-600">
                  Geek+ goods-to-person pick accuracy across synchronized WMS waves
                </p>
              </div>
              <div>
                <p class="font-mono text-2xl font-semibold text-[#0B1120] tabular-nums">&lt;120ms</p>
                <p class="mt-1 text-xs leading-relaxed text-slate-600">
                  Order-to-RCS dispatch acknowledgment across peak fulfillment bursts
                </p>
              </div>
              <div>
                <p class="font-mono text-2xl font-semibold text-[#0B1120] tabular-nums">68%</p>
                <p class="mt-1 text-xs leading-relaxed text-slate-600">
                  Supply-chain exception tickets auto-resolved by audited AI agents
                </p>
              </div>
              <div>
                <p class="font-mono text-2xl font-semibold text-[#0B1120] tabular-nums">&lt;340ms</p>
                <p class="mt-1 text-xs leading-relaxed text-slate-600">
                  Checkout p95 latency on Magento 2 &amp; Laravel headless deployments
                </p>
              </div>
            </div>
          }
        </div>
      </section>
      }

      <!-- Asymmetric Bento Capabilities -->
      @if (sections().services) {
        <section id="services" class="mx-auto max-w-6xl scroll-mt-20 px-6 py-20">
        <div class="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-end">
          <div>
            <p class="text-xs font-semibold tracking-wide text-[#1D4ED8]">What We Do</p>
            <h2 class="mt-2 font-display text-3xl font-bold tracking-tight text-[#0B1120]">
              Core Engineering Practices &amp; Tech Stack
            </h2>
          </div>
          <button
            type="button"
            (click)="navigate.emit({ route: 'services' })"
            class="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap text-sm font-medium text-[#1D4ED8] hover:underline"
          >
            Explore all services &amp; industries
            <lucide-icon [img]="ArrowUpRightIcon" class="h-4 w-4" [size]="16"></lucide-icon>
          </button>
        </div>

        <div class="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
          <article class="flex flex-col justify-between overflow-hidden rounded-xl border border-slate-200 bg-white lg:col-span-2">
            <div class="grid h-full grid-cols-1 md:grid-cols-12">
              <div class="flex flex-col justify-between p-8 md:col-span-7">
                <div>
                  <p class="font-mono text-xs font-medium text-slate-500">01. Applied AI &amp; LLMs</p>
                  <h3 class="mt-2 font-display text-2xl font-bold text-[#0B1120]">
                    AI Agents, RAG, Gen AI &amp; Custom Chatbots
                  </h3>
                  <p class="mt-3 text-sm leading-relaxed text-slate-600">
                    Deterministic tool-calling AI agents, hybrid BM25 + semantic RAG pipelines,
                    private LLM fine-tuning, and domain-trained customer support chatbots with strict
                    tenant ACLs.
                  </p>
                </div>
                <div class="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-5">
                  <span class="text-xs text-slate-500">
                    AI Agents · RAG · Gen AI · LLMs · Python
                  </span>
                  <button
                    type="button"
                    (click)="navigate.emit({ route: 'contact', service: 'Enterprise RAG' })"
                    class="cursor-pointer whitespace-nowrap text-xs font-semibold text-[#1D4ED8] hover:underline"
                  >
                    Scope AI Build →
                  </button>
                </div>
              </div>
              <div class="min-h-[220px] border-t border-slate-200 md:col-span-5 md:border-t-0 md:border-l">
                <app-resilient-image
                  src="/src/assets/images/service_ai_rag_1795782940990.jpg"
                  alt="Enterprise RAG and autonomous AI compute infrastructure"
                  imgClass="h-full w-full object-cover"
                ></app-resilient-image>
              </div>
            </div>
          </article>

          <article class="flex flex-col justify-between overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div class="h-44 border-b border-slate-200">
              <app-resilient-image
                src="/src/assets/images/service_geek_robotics_1795782941774.jpg"
                alt="Geek+ warehouse robotics AMR fleet operations"
                imgClass="h-full w-full object-cover"
              ></app-resilient-image>
            </div>
            <div class="flex flex-1 flex-col justify-between p-6">
              <div>
                <p class="font-mono text-xs font-medium text-slate-500">02. Warehouse Automation</p>
                <h3 class="mt-2 font-display text-xl font-bold text-[#0B1120]">
                  Geek+ Robotics Integration
                </h3>
                <p class="mt-2.5 text-sm leading-relaxed text-slate-600">
                  Direct integration between Geek+ P800, RS, and PopPick fleets and enterprise
                  WMS/ERP systems with idempotent wave reconciliation.
                </p>
              </div>
              <div class="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                <span class="text-xs text-slate-500">2.8x lines picked per labor hour</span>
                <button
                  type="button"
                  (click)="navigate.emit({ route: 'contact', service: 'Geek+ Robotics' })"
                  class="cursor-pointer whitespace-nowrap text-xs font-semibold text-[#1D4ED8] hover:underline"
                >
                  Inquire →
                </button>
              </div>
            </div>
          </article>

          <article class="flex flex-col justify-between overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div class="h-44 border-b border-slate-200">
              <app-resilient-image
                src="/src/assets/images/service_ecommerce_web_1795782942041.jpg"
                alt="Enterprise Magento, Shopify, Laravel, and WordPress commerce engineering"
                imgClass="h-full w-full object-cover"
              ></app-resilient-image>
            </div>
            <div class="flex flex-1 flex-col justify-between p-6">
              <div>
                <p class="font-mono text-xs font-medium text-slate-500">03. Digital Commerce</p>
                <h3 class="mt-2 font-display text-xl font-bold text-[#0B1120]">
                  Magento 1/2, Shopify, Laravel &amp; WordPress
                </h3>
                <p class="mt-2.5 text-sm leading-relaxed text-slate-600">
                  Magento 1 to Magento 2 migrations, Shopify Plus storefronts, Laravel ERP queues,
                  and hardened WordPress publishing architectures.
                </p>
              </div>
              <div class="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                <span class="text-xs text-slate-500">99.98% checkout availability</span>
                <button
                  type="button"
                  (click)="navigate.emit({ route: 'contact', service: 'Magento 1 / 2' })"
                  class="cursor-pointer whitespace-nowrap text-xs font-semibold text-[#1D4ED8] hover:underline"
                >
                  Inquire →
                </button>
              </div>
            </div>
          </article>

          <article class="flex flex-col justify-between rounded-xl border border-slate-200 bg-[#0B1120] p-8 text-slate-100 lg:col-span-2">
            <div>
              <p class="font-mono text-xs text-slate-400">
                04. Full-Stack Engineering &amp; Zero-Vulnerability Hardening
              </p>
              <h3 class="mt-2 font-display text-2xl font-bold text-white">
                Python, Angular, React, Express &amp; Node.js Platforms
              </h3>
              <p class="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300">
                Custom B2B portals, real-time operational telemetry dashboards, and microservice
                APIs built with TypeScript, Angular, React, Express/Node.js, and Python—hardened
                against OWASP Top 10 threats from day one.
              </p>
            </div>
            <div class="mt-8 grid grid-cols-1 gap-4 border-t border-slate-800 pt-6 sm:grid-cols-3">
              <div>
                <p class="font-mono text-sm font-semibold text-white">Python &amp; Node.js</p>
                <p class="mt-1 text-xs text-slate-400">FastAPI, Express &amp; async workers</p>
              </div>
              <div>
                <p class="font-mono text-sm font-semibold text-white">React &amp; Angular</p>
                <p class="mt-1 text-xs text-slate-400">Strict TypeScript SPAs &amp; consoles</p>
              </div>
              <div>
                <p class="font-mono text-sm font-semibold text-white">OWASP Hardened</p>
                <p class="mt-1 text-xs text-slate-400">CSP, CSRF, XSS &amp; prepared SQL</p>
              </div>
            </div>
          </article>
        </div>
      </section>
      }

      <!-- Expertise & Verified Outcomes -->
      <section id="expertise" class="scroll-mt-20 border-t border-slate-200 bg-white">
        @if (sections().testimonials && testimonials().length > 0) {
          <div class="mx-auto max-w-6xl px-6 py-20">
            <p class="text-xs font-semibold tracking-wide text-[#1D4ED8]">Domain Expertise &amp; Proof</p>
            <h2 class="mt-2 font-display text-3xl font-bold tracking-tight text-[#0B1120]">
              Verified Engineering Outcomes
            </h2>

            <div class="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
              @for (t of testimonials(); track t.id) {
                <article class="flex flex-col justify-between rounded-xl border border-slate-200 bg-[#F8FAFC] p-6">
                  <div>
                    <p class="font-mono text-xs font-semibold text-[#1D4ED8]">
                      {{ t.metric_outcome }}
                    </p>
                    <p class="mt-4 text-sm leading-relaxed text-slate-700">“{{ t.quote }}”</p>
                  </div>
                  <div class="mt-6 border-t border-slate-200 pt-4">
                    <p class="text-sm font-bold text-[#0B1120]">{{ t.client_name }}</p>
                    <p class="text-xs text-slate-500">
                      {{ t.role }} · {{ t.company }} · {{ t.service_tag }}
                    </p>
                  </div>
                </article>
              }
            </div>
          </div>
        } @else {
          <div class="mx-auto max-w-6xl px-6 py-16">
            <p class="text-xs font-semibold tracking-wide text-[#1D4ED8]">Domain Expertise</p>
            <h2 class="mt-2 font-display text-3xl font-bold tracking-tight text-[#0B1120]">
              Applied AI, Warehouse Robotics &amp; Enterprise Commerce
            </h2>
            <p class="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600">
              Our principal engineers bridge autonomous AI agents, Geek+ AMR fleet controllers,
              and high-concurrency Magento, Shopify, Laravel, Python, and TypeScript systems.
            </p>
          </div>
        }
      </section>

      <!-- FAQ Section -->
      @if (sections().faqs && faqs().length > 0) {
        <section id="faqs" class="scroll-mt-20 border-t border-slate-200 bg-[#F8FAFC]">
          <div class="mx-auto max-w-4xl px-6 py-20">
            <div class="text-center">
              <p class="text-xs font-semibold tracking-wide text-[#1D4ED8]">FAQ</p>
              <h2 class="mt-2 font-display text-3xl font-bold tracking-tight text-[#0B1120]">
                Technical &amp; Engagement Questions
              </h2>
            </div>

            <div class="mt-10 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
              @for (faq of faqs(); track faq.id) {
                <div class="px-6 py-4">
                  <button
                    type="button"
                    (click)="toggleFaq(faq.id)"
                    class="flex w-full cursor-pointer items-center justify-between gap-4 py-2 text-left"
                    [attr.aria-expanded]="openFaqId() === faq.id"
                  >
                    <span class="font-display text-base font-semibold text-[#0B1120]">
                      {{ faq.question }}
                    </span>
                    <lucide-icon
                      [img]="ChevronDownIcon"
                      [class]="'h-4 w-4 shrink-0 text-slate-500 transition-transform ' + (openFaqId() === faq.id ? 'rotate-180' : '')"
                      [size]="16"
                    ></lucide-icon>
                  </button>
                  @if (openFaqId() === faq.id) {
                    <div class="pt-2 pb-3 text-sm leading-relaxed text-slate-600">
                      <p>{{ faq.answer }}</p>
                      <p class="mt-2 font-mono text-[11px] text-slate-400">{{ faq.category }}</p>
                    </div>
                  }
                </div>
              }
            </div>
          </div>
        </section>
      }

      <!-- Latest Blog Preview -->
      @if (sections().blog) {
        <section id="blog" class="scroll-mt-20 border-t border-slate-200 bg-white">
          <div class="mx-auto max-w-6xl px-6 py-20">
            <div class="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-end">
              <div>
                <p class="text-xs font-semibold tracking-wide text-[#1D4ED8]">Engineering Blog</p>
                <h2 class="mt-2 font-display text-3xl font-bold tracking-tight text-[#0B1120]">
                  Field Notes from Production Deployments
                </h2>
              </div>
              <button
                type="button"
                (click)="navigate.emit({ route: 'insights' })"
                class="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap text-sm font-medium text-[#1D4ED8] hover:underline"
              >
                Read all blog articles
                <lucide-icon [img]="ArrowUpRightIcon" class="h-4 w-4" [size]="16"></lucide-icon>
              </button>
            </div>

            <div class="mt-10 grid grid-cols-1 gap-8 md:grid-cols-2">
              @for (post of previewPosts(); track post.id) {
                <article class="group flex flex-col justify-between rounded-xl border border-slate-200 bg-[#F8FAFC] p-6 transition-colors hover:border-slate-300">
                  <div>
                    <div class="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span class="font-medium text-[#0B1120]">{{ post.category }}</span>
                      <span aria-hidden="true">·</span>
                      <span>{{ post.read_time }}</span>
                      <span aria-hidden="true">·</span>
                      <span>{{ post.author }}</span>
                    </div>
                    <h3 class="mt-3 font-display text-xl font-bold text-[#0B1120] group-hover:text-[#1D4ED8]">
                      {{ post.title }}
                    </h3>
                    <p class="mt-2.5 text-sm leading-relaxed text-slate-600">{{ post.excerpt }}</p>
                  </div>
                  <div class="mt-6">
                    <button
                      type="button"
                      (click)="openPost.emit(post)"
                      class="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-[#0B1120] hover:text-[#1D4ED8]"
                    >
                      Read technical article
                      <lucide-icon [img]="ArrowRightIcon" class="h-3.5 w-3.5" [size]="14"></lucide-icon>
                    </button>
                  </div>
                </article>
              }
            </div>
          </div>
        </section>
      }
      <!-- Contact Band -->
      <section id="contact" class="scroll-mt-20 border-t border-slate-200 bg-[#F8FAFC]">
        <div class="mx-auto flex max-w-6xl flex-col justify-between gap-8 px-6 py-16 lg:flex-row lg:items-center">
          <div class="max-w-2xl">
            <p class="text-xs font-semibold tracking-wide text-[#1D4ED8]">Contact</p>
            <h2 class="mt-2 font-display text-3xl font-bold tracking-tight text-[#0B1120] [text-wrap:balance]">
              Ready to Scope Your Engineering Build?
            </h2>
            <p class="mt-3 text-sm leading-relaxed text-slate-600">
              Reach our Ahmedabad and global engineering desk directly at
              <a
                [href]="'mailto:' + contactEmail()"
                class="font-medium text-[#0B1120] underline decoration-slate-300 underline-offset-4 hover:text-[#1D4ED8]"
              >
                {{ contactEmail() }}
              </a>
              or send a project brief with our interactive office map on the Contact page.
            </p>
          </div>

          <div class="flex flex-wrap items-center gap-4">
            <button
              type="button"
              (click)="navigate.emit({ route: 'contact' })"
              class="inline-flex shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg bg-[#0B1120] px-6 py-3 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#1D4ED8]"
            >
              Get in Touch
              <lucide-icon [img]="ArrowRightIcon" class="h-4 w-4" [size]="16"></lucide-icon>
            </button>
            @if (safeCalendly()) {
              <a
                [href]="safeCalendly()!"
                target="_blank"
                rel="noopener noreferrer nofollow"
                class="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-5 py-3 text-sm font-medium text-[#0B1120] transition-colors duration-150 hover:border-[#1D4ED8] hover:text-[#1D4ED8]"
              >
                <lucide-icon [img]="CalendarIcon" class="h-4 w-4" [size]="16"></lucide-icon>
                Book Discovery Call
              </a>
            }
          </div>
        </div>
      </section>
    </div>
  `,
})
export class HomePageComponent {
  readonly ArrowRightIcon = ArrowRight;
  readonly ArrowUpRightIcon = ArrowUpRight;
  readonly CalendarIcon = Calendar;
  readonly ChevronDownIcon = ChevronDown;

  readonly posts = input.required<BlogPost[]>();
  readonly testimonials = input.required<Testimonial[]>();
  readonly faqs = input.required<FaqItem[]>();
  readonly settings = input<SiteSettings | null>(null);

  readonly navigate = output<{ route: PublicRoute; service?: string }>();
  readonly openPost = output<BlogPost>();

  readonly openFaqId = signal<string | null>(null);
  readonly sections = computed(() => ({
    hero: this.settings()?.home_sections?.hero ?? true,
    metrics: this.settings()?.home_sections?.metrics ?? true,
    services: this.settings()?.home_sections?.services ?? true,
    testimonials: this.settings()?.home_sections?.testimonials ?? true,
    faqs: this.settings()?.home_sections?.faqs ?? true,
    blog: this.settings()?.home_sections?.blog ?? true,
  }));
  readonly safeCalendly = computed(() => {
    const s = this.settings();
    if (s && s.calendly_enabled === false) return null;
    const url = s?.calendly_url;
    return url ? safeExternalHref(url) : null;
  });
  readonly contactEmail = computed(
    () => this.settings()?.contact_email || 'contact@dhingalnexus.com'
  );
  readonly previewPosts = computed(() => this.posts().slice(0, 2));

  constructor() {
    effect(() => {
      const list = this.faqs();
      if (!this.openFaqId() && list.length > 0) {
        this.openFaqId.set(list[0].id);
      }
    });
  }

  toggleFaq(id: string): void {
    this.openFaqId.set(this.openFaqId() === id ? null : id);
  }
}
