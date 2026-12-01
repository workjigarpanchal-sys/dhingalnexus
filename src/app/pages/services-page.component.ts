import { Component, output } from '@angular/core';
import { ArrowRight, LucideAngularModule } from 'lucide-angular';
import type { PublicRoute } from '../../types.ts';
import { ResilientImageComponent } from '../components/resilient-image.component.ts';

@Component({
  selector: 'app-services-page',
  standalone: true,
  imports: [LucideAngularModule, ResilientImageComponent],
  template: `
    <div class="mx-auto max-w-6xl px-6 py-16">
      <div class="max-w-3xl">
        <p class="text-xs font-semibold tracking-wide text-[#1D4ED8]">What We Do</p>
        <h1 class="mt-2 font-display text-4xl font-bold tracking-tight text-[#0B1120] [text-wrap:balance]">
          Full-Spectrum AI, Warehouse Robotics &amp; Web Engineering
        </h1>
        <p class="mt-4 text-base leading-relaxed text-slate-600">
          From autonomous AI agents and Geek+ robotic fulfillment to Magento, Shopify, Laravel,
          WordPress, Python, Angular, React, and Node.js systems, we deliver maintainable software
          built for measurable operational impact.
        </p>
      </div>

      <div class="mt-14 space-y-10">
        @for (svc of services; track svc.index) {
          <section class="grid grid-cols-1 overflow-hidden rounded-xl border border-slate-200 bg-white lg:grid-cols-12">
            <div class="min-h-[240px] border-b border-slate-200 lg:col-span-4 lg:border-r lg:border-b-0">
              <app-resilient-image
                [src]="svc.image"
                [alt]="svc.title"
                imgClass="h-full w-full object-cover"
              ></app-resilient-image>
            </div>
            <div class="flex flex-col justify-between p-8 lg:col-span-8">
              <div>
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <span class="font-mono text-xs font-semibold text-slate-500">
                    {{ svc.index }}. Solution Area
                  </span>
                  <span class="font-mono text-xs font-medium text-[#1D4ED8]">{{ svc.metric }}</span>
                </div>
                <h2 class="mt-2 font-display text-2xl font-bold text-[#0B1120]">{{ svc.title }}</h2>
                <p class="mt-3 text-sm leading-relaxed text-slate-600">{{ svc.summary }}</p>
                <ul class="mt-5 grid grid-cols-1 gap-2 text-sm text-slate-700 sm:grid-cols-2">
                  @for (item of svc.deliverables; track item) {
                    <li class="flex items-start gap-2">
                      <span class="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#1D4ED8]"></span>
                      <span>{{ item }}</span>
                    </li>
                  }
                </ul>
              </div>
              <div class="mt-7 border-t border-slate-100 pt-5">
                <button
                  type="button"
                  (click)="navigate.emit({ route: 'contact', service: svc.serviceKey })"
                  class="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#0B1120] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#1D4ED8]"
                >
                  Hire Us for {{ svc.serviceKey }}
                  <lucide-icon [img]="ArrowRightIcon" class="h-3.5 w-3.5" [size]="14"></lucide-icon>
                </button>
              </div>
            </div>
          </section>
        }
      </div>

      <!-- Industries We Serve -->
      <section class="mt-20 border-t border-slate-200 pt-16">
        <div class="max-w-2xl">
          <p class="text-xs font-semibold tracking-wide text-[#1D4ED8]">Industries We Serve</p>
          <h2 class="mt-2 font-display text-3xl font-bold tracking-tight text-[#0B1120]">
            Domain-Tested Across Physical &amp; Digital Operations
          </h2>
        </div>

        <div class="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          @for (ind of industries; track ind.name) {
            <div class="rounded-xl border border-slate-200 bg-white p-6">
              <h3 class="font-display text-lg font-bold text-[#0B1120]">{{ ind.name }}</h3>
              <p class="mt-2 text-sm leading-relaxed text-slate-600">{{ ind.detail }}</p>
            </div>
          }
        </div>
      </section>
    </div>
  `,
})
export class ServicesPageComponent {
  readonly ArrowRightIcon = ArrowRight;
  readonly navigate = output<{ route: PublicRoute; service?: string }>();

  readonly services = [
    {
      index: '01',
      title: 'AI Agents, RAG, Gen AI, LLMs & Custom AI Chatbots',
      serviceKey: 'AI Agents',
      image: '/src/assets/images/service_ai_rag_1795782940990.jpg',
      summary:
        'Autonomous multi-step AI agents, hybrid Retrieval-Augmented Generation (RAG) knowledge hubs, Generative AI & LLM orchestration, and domain-specific AI chatbots built with strict schema validation and tenant isolation.',
      deliverables: [
        'Autonomous AI Agents with ERP/CRM tool-calling & human approval gates',
        'Hybrid BM25 + semantic RAG pipelines with inline document citations',
        'Custom AI Chatbots for customer support, order tracking & internal ops',
        'LLM evaluation harnesses & zero-data-leakage inference guardrails',
      ],
      metric: '68% reduction in manual L1/L2 exception tickets',
    },
    {
      index: '02',
      title: 'Geek+ Warehouse Robotics & RCS/WMS Integration',
      serviceKey: 'Geek+ Robotics',
      image: '/src/assets/images/service_geek_robotics_1795782941774.jpg',
      summary:
        'Production middleware connecting Geek+ P800, RS, and PopPick AMR fleets with SAP, NetSuite, Magento, and custom fulfillment stacks for continuous warehouse throughput.',
      deliverables: [
        'Idempotent wave dispatch, bin-presentation & put-wall callbacks',
        'Real-time exception recovery & cycle-count inventory reconciliation',
        'Live robot utilization, wave SLA & station throughput dashboards',
        'Zero-downtime ERP & 3PL carrier label synchronization',
      ],
      metric: '99.4% pick accuracy & <120ms API acknowledgment',
    },
    {
      index: '03',
      title: 'E-Commerce: Magento 1 & 2, Shopify & WordPress',
      serviceKey: 'Magento 1 / 2',
      image: '/src/assets/images/service_ecommerce_web_1795782942041.jpg',
      summary:
        'High-concurrency digital commerce systems covering Magento 1 to Magento 2 migrations, custom Shopify Plus storefronts, and hardened WordPress enterprise publishing.',
      deliverables: [
        'Magento 1 & Magento 2 custom module development & checkout tuning',
        'Shopify Plus headless builds, Shopify Functions & private apps',
        'Security-hardened WordPress enterprise sites & custom plugins',
        'Redis inventory locking & Varnish edge caching for flash traffic',
      ],
      metric: '<340ms p95 checkout under 10x promotional load',
    },
    {
      index: '04',
      title: 'Full-Stack Engineering: Laravel, Python, Angular, React & Node.js',
      serviceKey: 'Angular / React / Node.js',
      image: '/src/assets/images/blog_insight_cover_1795782942455.jpg',
      summary:
        'End-to-end web application, API gateway, and data pipeline engineering using Laravel, Python, Angular, React, and Express with Node.js—backed by OWASP Top 10 security hardening.',
      deliverables: [
        'Laravel queue architectures, B2B wholesale portals & billing ledgers',
        'Python data services, FastAPI microservices & AI model orchestration',
        'Angular & React TypeScript interfaces with real-time analytics',
        'Express + Node.js APIs with parameterized SQL, CSRF & CSP headers',
      ],
      metric: '99.98% production availability & zero-vulnerability audits',
    },
  ];

  readonly industries = [
    {
      name: 'Logistics & 3PL Warehousing',
      detail: 'Geek+ AMR fleet orchestration, wave planning, put-wall verification, and carrier EDI bridges.',
    },
    {
      name: 'Retail & D2C E-Commerce',
      detail: 'Magento 1/2, Shopify Plus, and omnichannel inventory sync across multiple fulfillment centers.',
    },
    {
      name: 'Healthcare & Life Sciences',
      detail: 'Access-controlled RAG assistants for clinical SOPs, claims triage, and compliant patient portals.',
    },
    {
      name: 'FinTech & Enterprise SaaS',
      detail: 'Automated invoice reconciliation agents, Express/Node.js APIs, and security-hardened admin consoles.',
    },
    {
      name: 'Industrial Manufacturing',
      detail: 'Technical CAD/manual RAG search, dealer B2B Laravel portals, and ERP telemetry dashboards.',
    },
    {
      name: 'Media & Digital Publishing',
      detail: 'High-traffic WordPress architectures, Angular/React frontends, and AI-assisted editorial search.',
    },
  ];
}
