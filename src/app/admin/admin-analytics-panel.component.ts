import { Component, computed, input, output, signal } from '@angular/core';
import type { AnalyticsOverview } from '../../types.ts';

@Component({
  selector: 'app-admin-analytics-panel',
  standalone: true,
  template: `
    @if (loading() || !analytics()) {
      <div class="space-y-6">
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          @for (i of [1, 2, 3, 4]; track i) {
            <div class="h-28 animate-pulse rounded-xl border border-slate-200 bg-white"></div>
          }
        </div>
        <div class="h-80 animate-pulse rounded-xl border border-slate-200 bg-white"></div>
      </div>
    } @else {
      <div class="space-y-6">
        <!-- Header & Timeframe Selector -->
        <div class="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 class="font-display text-2xl font-bold tracking-tight text-[#0B1120]">
              Unified Visitor, Inquiry &amp; Career Analytics
            </h1>
            <p class="mt-1 text-xs text-slate-500">
              First-party consent-gated traffic paired with live lead and recruitment funnels.
            </p>
          </div>

          <div class="flex w-fit items-center gap-1 rounded-lg bg-slate-200/70 p-1">
            @for (r of ranges; track r) {
              <button
                type="button"
                (click)="changeRange.emit(r)"
                [class]="
                  'cursor-pointer whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ' +
                  (range() === r
                    ? 'bg-white text-[#0B1120] shadow-sm'
                    : 'text-slate-600 hover:text-[#0B1120]')
                "
              >
                {{ r === '7d' ? '7 Days' : r === '14d' ? '14 Days' : '30 Days' }}
              </button>
            }
          </div>
        </div>

        <!-- 4 KPI Strip -->
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div class="rounded-xl border border-slate-200 bg-white p-5">
            <p class="text-xs font-medium text-slate-500">Website Page Views</p>
            <p class="mt-2 font-mono text-2xl font-semibold text-[#0B1120] tabular-nums">
              {{ analytics()!.summary.totalViews.toLocaleString() }}
            </p>
            <p class="mt-1.5 text-xs text-slate-500 tabular-nums">
              {{ analytics()!.summary.uniqueSessions.toLocaleString() }} unique sessions
            </p>
          </div>

          <div class="rounded-xl border border-slate-200 bg-white p-5">
            <p class="text-xs font-medium text-slate-500">Inquiries &amp; Hire-Us Leads</p>
            <p class="mt-2 font-mono text-2xl font-semibold text-[#0B1120] tabular-nums">
              {{ analytics()!.summary.allTimeInquiries.toLocaleString() }}
            </p>
            <p class="mt-1.5 text-xs text-slate-500 tabular-nums">
              {{ analytics()!.summary.rangeInquiries }} in last {{ range() }} ·
              <button
                type="button"
                (click)="jumpToTab.emit('inquiries')"
                class="cursor-pointer font-medium text-[#1D4ED8] hover:underline"
              >
                Open pipeline
              </button>
            </p>
          </div>

          <div class="rounded-xl border border-slate-200 bg-white p-5">
            <p class="text-xs font-medium text-slate-500">Career Funnel</p>
            <p class="mt-2 font-mono text-2xl font-semibold text-[#0B1120] tabular-nums">
              {{ analytics()!.summary.allTimeApplications.toLocaleString() }}
              <span class="text-sm font-normal text-slate-500">applicants</span>
            </p>
            <p class="mt-1.5 text-xs text-slate-500 tabular-nums">
              {{ analytics()!.summary.careerViews.toLocaleString() }} career views ·
              <button
                type="button"
                (click)="jumpToTab.emit('careers')"
                class="cursor-pointer font-medium text-[#1D4ED8] hover:underline"
              >
                Review roles
              </button>
            </p>
          </div>

          <div class="rounded-xl border border-slate-200 bg-white p-5">
            <p class="text-xs font-medium text-slate-500">Session-to-Lead Conversion</p>
            <p class="mt-2 font-mono text-2xl font-semibold text-[#0B1120] tabular-nums">
              {{ analytics()!.summary.leadConversionRate }}%
            </p>
            <p class="mt-1.5 text-xs text-slate-500">
              Combined inquiries + applications / sessions
            </p>
          </div>
        </div>

        <!-- Daily Trend Chart -->
        <section class="rounded-xl border border-slate-200 bg-white p-6">
          <div class="flex flex-col justify-between gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
            <div>
              <h2 class="font-display text-base font-bold text-[#0B1120]">
                Daily Traffic &amp; Conversion Trend
              </h2>
              <p class="text-xs text-slate-500">
                Hover any day column to inspect exact views, unique sessions, inquiries, and applications.
              </p>
            </div>
            @if (hoveredDay()) {
              <div class="flex flex-wrap items-center gap-4 font-mono text-xs text-slate-700 tabular-nums">
                <span class="font-semibold text-[#0B1120]">{{ hoveredDay()!.date }}</span>
                <span>Views: {{ hoveredDay()!.views }}</span>
                <span>Sessions: {{ hoveredDay()!.sessions }}</span>
                <span class="text-[#1D4ED8]">Inquiries: {{ hoveredDay()!.inquiries }}</span>
                <span class="text-emerald-700">Apps: {{ hoveredDay()!.applications }}</span>
              </div>
            } @else {
              <div class="flex items-center gap-4 text-xs text-slate-500">
                <span class="inline-flex items-center gap-1.5">
                  <span class="h-2.5 w-2.5 rounded-sm bg-[#1D4ED8]"></span> Page Views
                </span>
                <span class="inline-flex items-center gap-1.5">
                  <span class="h-2.5 w-2.5 rounded-sm bg-slate-900"></span> Unique Sessions
                </span>
              </div>
            }
          </div>

          <div class="mt-6">
            <div class="flex h-52 items-end gap-1.5 sm:gap-2">
              @for (day of analytics()!.dailyTrend; track day.date; let idx = $index) {
                <div
                  (mouseenter)="hoveredIdx.set(idx)"
                  (mouseleave)="hoveredIdx.set(null)"
                  [class]="
                    'group relative flex h-full flex-1 flex-col items-center justify-end rounded-md px-0.5 py-1 transition-colors ' +
                    (hoveredIdx() === idx ? 'bg-slate-100' : '')
                  "
                >
                  <div class="flex h-full w-full items-end justify-center gap-0.5">
                    <div
                      [style.height.%]="barPct(day.views, 4)"
                      class="w-full max-w-[14px] rounded-t bg-[#1D4ED8] transition-all"
                      [title]="day.date + ': ' + day.views + ' views'"
                    ></div>
                    <div
                      [style.height.%]="barPct(day.sessions, 2)"
                      class="w-full max-w-[10px] rounded-t bg-[#0B1120] transition-all"
                      [title]="day.date + ': ' + day.sessions + ' sessions'"
                    ></div>
                  </div>
                  @if (day.inquiries > 0 || day.applications > 0) {
                    <div class="mt-1 flex items-center gap-0.5 font-mono text-[10px] text-emerald-700 tabular-nums">
                      +{{ day.inquiries + day.applications }}
                    </div>
                  }
                </div>
              }
            </div>
            <div class="mt-2 flex justify-between font-mono text-[11px] text-slate-400 tabular-nums">
              <span>{{ firstTrendDate() }}</span>
              <span>{{ midTrendDate() }}</span>
              <span>{{ lastTrendDate() }}</span>
            </div>
          </div>
        </section>

        <!-- Top Pages & Referrer Channels -->
        <div class="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <section class="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7">
            <h2 class="font-display text-base font-bold text-[#0B1120]">
              Top Visited Pages ({{ range() }})
            </h2>
            <div class="mt-4 overflow-x-auto">
              <table class="w-full text-left text-xs">
                <thead>
                  <tr class="border-b border-slate-200 text-slate-500">
                    <th class="py-2.5 pr-4 font-medium">Page Path</th>
                    <th class="py-2.5 pr-4 font-medium">Title</th>
                    <th class="py-2.5 pr-4 text-right font-medium">Views</th>
                    <th class="py-2.5 text-right font-medium">Sessions</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                  @for (page of analytics()!.topPages; track page.path) {
                    <tr class="hover:bg-slate-50">
                      <td class="py-2.5 pr-4 font-mono font-medium text-[#0B1120]">{{ page.path }}</td>
                      <td class="py-2.5 pr-4 text-slate-600">{{ page.page_title }}</td>
                      <td class="py-2.5 pr-4 text-right font-mono font-semibold text-[#0B1120] tabular-nums">
                        {{ page.views }}
                      </td>
                      <td class="py-2.5 text-right font-mono text-slate-600 tabular-nums">
                        {{ page.unique_sessions }}
                      </td>
                    </tr>
                  }
                  @if (analytics()!.topPages.length === 0) {
                    <tr>
                      <td colspan="4" class="py-6 text-center text-slate-400">
                        No consented visitor telemetry recorded in this timeframe.
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </section>

          <section class="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5">
            <h2 class="font-display text-base font-bold text-[#0B1120]">Referrer Sources</h2>
            <div class="mt-5 space-y-4">
              @for (ref of analytics()!.referrers; track ref.source) {
                <div>
                  <div class="flex items-center justify-between text-xs">
                    <span class="font-medium text-[#0B1120]">{{ ref.source }}</span>
                    <span class="font-mono text-slate-600 tabular-nums">
                      {{ ref.count }} ({{ referrerPct(ref.count) }}%)
                    </span>
                  </div>
                  <div class="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      class="h-full rounded-full bg-[#1D4ED8]"
                      [style.width.%]="referrerPct(ref.count)"
                    ></div>
                  </div>
                </div>
              }
              @if (analytics()!.referrers.length === 0) {
                <p class="text-xs text-slate-400">No referrer records available yet.</p>
              }
            </div>
          </section>
        </div>

        <!-- Inquiry Pipeline & Service Interest + Career Breakdown -->
        <div class="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <section class="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5">
            <h2 class="font-display text-base font-bold text-[#0B1120]">
              Inquiry Pipeline &amp; Service Mix
            </h2>

            <div class="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              @for (st of pipelineStages; track st.label) {
                <div class="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <p class="text-[11px] font-medium text-slate-500">{{ st.label }}</p>
                  <p class="mt-1 font-mono text-lg font-semibold text-[#0B1120] tabular-nums">
                    {{ pipelineCount(st.label) }}
                  </p>
                </div>
              }
            </div>

            <div class="mt-6 space-y-3 border-t border-slate-100 pt-5">
              <p class="text-xs font-semibold text-slate-700">Service Interest Breakdown</p>
              @for (item of analytics()!.serviceBreakdown; track item.service) {
                <div>
                  <div class="flex justify-between text-xs">
                    <span class="text-slate-700">{{ item.service }}</span>
                    <span class="font-mono font-semibold text-[#0B1120] tabular-nums">
                      {{ item.count }}
                    </span>
                  </div>
                  <div class="mt-1 h-1.5 w-full rounded-full bg-slate-100">
                    <div
                      class="h-full rounded-full bg-[#0B1120]"
                      [style.width.%]="serviceWidthPct(item.count)"
                    ></div>
                  </div>
                </div>
              }
            </div>
          </section>

          <section class="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7">
            <div class="flex items-center justify-between">
              <h2 class="font-display text-base font-bold text-[#0B1120]">
                Career Applicants by Open Role
              </h2>
              <span class="font-mono text-xs text-slate-500 tabular-nums">
                {{ analytics()!.summary.careerViews }} career views →
                {{ analytics()!.summary.allTimeApplications }} applications
              </span>
            </div>

            <div class="mt-4 overflow-x-auto">
              <table class="w-full text-left text-xs">
                <thead>
                  <tr class="border-b border-slate-200 text-slate-500">
                    <th class="py-2.5 pr-4 font-medium">Role</th>
                    <th class="py-2.5 pr-3 text-right font-medium">Total</th>
                    <th class="py-2.5 pr-3 text-right font-medium">Applied</th>
                    <th class="py-2.5 pr-3 text-right font-medium">Shortlisted</th>
                    <th class="py-2.5 pr-3 text-right font-medium">Interview</th>
                    <th class="py-2.5 text-right font-medium">Rejected</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                  @for (row of analytics()!.careerByRole; track row.role_id) {
                    <tr class="hover:bg-slate-50">
                      <td class="py-3 pr-4">
                        <p class="font-medium text-[#0B1120]">{{ row.role_title }}</p>
                        <p class="text-[11px] text-slate-500">
                          {{ row.department }} · {{ row.is_open ? 'Open' : 'Paused' }}
                        </p>
                      </td>
                      <td class="py-3 pr-3 text-right font-mono font-semibold text-[#0B1120] tabular-nums">
                        {{ row.applicant_count }}
                      </td>
                      <td class="py-3 pr-3 text-right font-mono text-slate-600 tabular-nums">
                        {{ row.applied_count }}
                      </td>
                      <td class="py-3 pr-3 text-right font-mono text-amber-700 tabular-nums">
                        {{ row.shortlisted_count }}
                      </td>
                      <td class="py-3 pr-3 text-right font-mono text-emerald-700 tabular-nums">
                        {{ row.interview_count }}
                      </td>
                      <td class="py-3 text-right font-mono text-slate-400 tabular-nums">
                        {{ row.rejected_count }}
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>
    }
  `,
})
export class AdminAnalyticsPanelComponent {
  readonly analytics = input<AnalyticsOverview | null>(null);
  readonly loading = input.required<boolean>();
  readonly range = input.required<'7d' | '14d' | '30d'>();

  readonly changeRange = output<'7d' | '14d' | '30d'>();
  readonly jumpToTab = output<'inquiries' | 'careers'>();

  readonly hoveredIdx = signal<number | null>(null);
  readonly ranges: Array<'7d' | '14d' | '30d'> = ['7d', '14d', '30d'];
  readonly pipelineStages: Array<{ label: 'New' | 'In Review' | 'Contacted' | 'Closed'; color: string }> = [
    { label: 'New', color: 'bg-[#1D4ED8]' },
    { label: 'In Review', color: 'bg-amber-600' },
    { label: 'Contacted', color: 'bg-emerald-600' },
    { label: 'Closed', color: 'bg-slate-500' },
  ];

  readonly maxViews = computed(() => {
    const trend = this.analytics()?.dailyTrend || [];
    return Math.max(10, ...trend.map((d) => d.views));
  });

  readonly totalRefs = computed(() => {
    const refs = this.analytics()?.referrers || [];
    return Math.max(
      1,
      refs.reduce((sum, r) => sum + r.count, 0)
    );
  });

  readonly maxServiceCount = computed(() => {
    const list = this.analytics()?.serviceBreakdown || [];
    return Math.max(1, ...list.map((s) => s.count));
  });

  readonly hoveredDay = computed(() => {
    const idx = this.hoveredIdx();
    const trend = this.analytics()?.dailyTrend || [];
    return idx !== null ? trend[idx] || null : null;
  });

  readonly firstTrendDate = computed(() => this.analytics()?.dailyTrend[0]?.date || '');
  readonly midTrendDate = computed(() => {
    const t = this.analytics()?.dailyTrend || [];
    return t[Math.floor(t.length / 2)]?.date || '';
  });
  readonly lastTrendDate = computed(() => {
    const t = this.analytics()?.dailyTrend || [];
    return t[t.length - 1]?.date || '';
  });

  barPct(value: number, minPct: number): number {
    return Math.max(minPct, Math.round((value / this.maxViews()) * 100));
  }

  referrerPct(count: number): number {
    return Math.round((count / this.totalRefs()) * 100);
  }

  serviceWidthPct(count: number): number {
    return Math.round((count / this.maxServiceCount()) * 100);
  }

  pipelineCount(label: 'New' | 'In Review' | 'Contacted' | 'Closed'): number {
    const list = this.analytics()?.inquiryPipeline || [];
    return list.find((p) => p.status === label)?.count || 0;
  }
}
