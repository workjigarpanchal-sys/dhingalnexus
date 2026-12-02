import { Component, computed, effect, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CircleCheck, LucideAngularModule } from 'lucide-angular';
import { apiFetch } from '../../lib/security.ts';
import type { CareerRole } from '../../types.ts';

@Component({
  selector: 'app-careers-page',
  standalone: true,
  imports: [FormsModule, LucideAngularModule],
  template: `
    <div class="mx-auto max-w-6xl px-6 py-16">
      <div class="max-w-3xl">
        <p class="text-xs font-semibold tracking-wide text-[#1D4ED8]">Careers at Dhingal Nexus</p>
        <h1 class="mt-2 font-display text-4xl font-bold tracking-tight text-[#0B1120] [text-wrap:balance]">
          Build Production AI, Robotics &amp; Commerce Infrastructure
        </h1>
        <p class="mt-4 text-base leading-relaxed text-slate-600">
          Join our engineering team at TNTC, Nikol, Ahmedabad or collaborate remotely across Applied
          AI, Geek+ Warehouse Robotics, Magento/Laravel, Python, and Angular/React/Node.js roles.
        </p>
      </div>

      <div class="mt-12 grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div class="space-y-4 lg:col-span-6">
          <h2 class="font-display text-lg font-bold text-[#0B1120]">
            Open Positions ({{ roles().length }})
          </h2>
          @if (loadError() && roles().length === 0) {
            <div class="space-y-3 rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">
              <p>{{ loadError() }}</p>
              <button
                type="button"
                (click)="retry.emit()"
                class="cursor-pointer rounded-lg bg-[#0B1120] px-4 py-2 text-xs font-medium text-white hover:bg-[#1D4ED8]"
              >
                Retry Loading Open Roles
              </button>
            </div>
          } @else if (loading() && roles().length === 0) {
            <div class="rounded-xl border border-slate-200 bg-white p-8 text-sm text-slate-500">
              Loading open positions...
            </div>
          } @else if (roles().length === 0) {
            <div class="rounded-xl border border-slate-200 bg-white p-8 text-sm text-slate-600">
              No open roles at the moment. Reach out directly at contact&#64;dhingalnexus.com.
            </div>
          } @else {
            @for (role of roles(); track role.id) {
              <button
                type="button"
                (click)="chooseRole(role)"
                [class]="
                  'w-full cursor-pointer rounded-xl border p-6 text-left transition-colors ' +
                  (activeRole()?.id === role.id
                    ? 'border-[#1D4ED8] bg-white ring-1 ring-[#1D4ED8]'
                    : 'border-slate-200 bg-white hover:border-slate-300')
                "
              >
                <div class="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span class="font-semibold text-[#1D4ED8]">{{ role.department }}</span>
                  <span aria-hidden="true">·</span>
                  <span>{{ role.location }}</span>
                  <span aria-hidden="true">·</span>
                  <span>{{ role.employment_type }}</span>
                </div>
                <h3 class="mt-2 font-display text-lg font-bold text-[#0B1120]">{{ role.title }}</h3>
                <p class="mt-2 text-sm leading-relaxed text-slate-600">{{ role.summary }}</p>
                <p class="mt-3 text-xs text-slate-500">
                  <span class="font-semibold text-slate-700">Core stack: </span>
                  {{ role.requirements }}
                </p>
              </button>
            }
          }
        </div>

        <div class="lg:col-span-6">
          <div class="sticky top-24 rounded-xl border border-slate-200 bg-white p-8">
            <h2 class="font-display text-xl font-bold text-[#0B1120]">
              {{ activeRole() ? 'Apply for ' + activeRole()!.title : 'Submit Application' }}
            </h2>
            <p class="mt-1 text-xs text-slate-500">
              Applications are reviewed directly by our engineering leads.
            </p>

            @if (submittedId()) {
              <div class="mt-6 rounded-lg border border-emerald-200 bg-emerald-50 p-5">
                <div class="flex items-center gap-2 text-sm font-semibold text-emerald-900">
                  <lucide-icon [img]="CircleCheckIcon" class="h-4 w-4 text-emerald-700" [size]="16"></lucide-icon>
                  <span>Application Received</span>
                </div>
                <p class="mt-2 text-xs leading-relaxed text-emerald-800">
                  Reference ID <span class="font-mono font-semibold">{{ submittedId() }}</span> has
                  been logged for {{ activeRole()?.title }}. Our hiring team will follow up via email.
                </p>
                <button
                  type="button"
                  (click)="submittedId.set(null)"
                  class="mt-4 cursor-pointer text-xs font-semibold text-emerald-900 underline"
                >
                  Submit another application
                </button>
              </div>
            } @else {
              <form (ngSubmit)="handleApply()" class="mt-6 space-y-4">
                @if (error()) {
                  <div class="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800">
                    {{ error() }}
                  </div>
                }

                <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label class="block text-xs font-semibold text-slate-700">Full Name *</label>
                    <input
                      type="text"
                      name="applicantName"
                      required
                      [(ngModel)]="applicantName"
                      placeholder="Aarav Patel"
                      class="mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-[#0B1120] focus:border-[#1D4ED8] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label class="block text-xs font-semibold text-slate-700">Email *</label>
                    <input
                      type="email"
                      name="applicantEmail"
                      required
                      [(ngModel)]="applicantEmail"
                      placeholder="aarav&#64;example.com"
                      class="mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-[#0B1120] focus:border-[#1D4ED8] focus:outline-none"
                    />
                  </div>
                </div>

                <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label class="block text-xs font-semibold text-slate-700">Phone *</label>
                    <input
                      type="tel"
                      name="phone"
                      required
                      [(ngModel)]="phone"
                      placeholder="+91 98250 00000"
                      class="mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-[#0B1120] focus:border-[#1D4ED8] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label class="block text-xs font-semibold text-slate-700">
                      GitHub / Portfolio URL
                    </label>
                    <input
                      type="url"
                      name="portfolioUrl"
                      [(ngModel)]="portfolioUrl"
                      placeholder="https://github.com/username"
                      class="mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-[#0B1120] focus:border-[#1D4ED8] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label class="block text-xs font-semibold text-slate-700">
                    Resume / LinkedIn URL (https://) *
                  </label>
                  <input
                    type="url"
                    name="resumeUrl"
                    required
                    [(ngModel)]="resumeUrl"
                    placeholder="https://linkedin.com/in/username"
                    class="mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-[#0B1120] focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>

                <div>
                  <label class="block text-xs font-semibold text-slate-700">
                    Relevant Systems &amp; Architecture Note *
                  </label>
                  <textarea
                    name="coverNote"
                    required
                    rows="4"
                    [(ngModel)]="coverNote"
                    placeholder="Summarize production systems, AI/RAG pipelines, WMS robotics, or commerce architectures you have shipped."
                    class="mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-[#0B1120] focus:border-[#1D4ED8] focus:outline-none"
                  ></textarea>
                </div>

                <button
                  type="submit"
                  [disabled]="submitting() || !activeRole()"
                  class="w-full cursor-pointer rounded-lg bg-[#0B1120] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {{ submitting() ? 'Submitting Application...' : 'Submit Application' }}
                </button>
              </form>
            }
          </div>
        </div>
      </div>
    </div>
  `,
})
export class CareersPageComponent {
  readonly CircleCheckIcon = CircleCheck;

  readonly roles = input.required<CareerRole[]>();
  readonly loading = input<boolean>(false);
  readonly loadError = input<string | null>(null);
  readonly retry = output<void>();

  readonly selectedRole = signal<CareerRole | null>(null);
  readonly activeRole = computed(() => this.selectedRole() || this.roles()[0] || null);

  applicantName = '';
  applicantEmail = '';
  phone = '';
  portfolioUrl = '';
  resumeUrl = '';
  coverNote = '';

  readonly submitting = signal(false);
  readonly error = signal<string | null>(null);
  readonly submittedId = signal<string | null>(null);

  constructor() {
    effect(() => {
      const list = this.roles();
      if (!this.selectedRole() && list.length > 0) {
        this.selectedRole.set(list[0]);
      }
    });
  }

  chooseRole(role: CareerRole): void {
    this.selectedRole.set(role);
    this.submittedId.set(null);
    this.error.set(null);
  }

  async handleApply(): Promise<void> {
    const role = this.activeRole();
    if (!role) return;
    this.error.set(null);
    this.submitting.set(true);

    const res = await apiFetch<{ ok: boolean; id: string }>('/api/careers/apply', {
      method: 'POST',
      skipCsrf: true,
      body: JSON.stringify({
        roleId: role.id,
        applicantName: this.applicantName,
        applicantEmail: this.applicantEmail,
        phone: this.phone,
        portfolioUrl: this.portfolioUrl,
        resumeUrl: this.resumeUrl,
        coverNote: this.coverNote,
      }),
    });

    this.submitting.set(false);
    if (!res.ok || !res.data) {
      this.error.set(res.error || 'Could not submit application.');
      return;
    }

    this.submittedId.set(res.data.id);
    this.applicantName = '';
    this.applicantEmail = '';
    this.phone = '';
    this.portfolioUrl = '';
    this.resumeUrl = '';
    this.coverNote = '';
  }
}
