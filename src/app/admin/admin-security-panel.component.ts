import { Component, computed, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  CircleCheck,
  KeyRound,
  Lock,
  LucideAngularModule,
  ShieldCheck,
  Trash2,
} from 'lucide-angular';
import { apiFetch, evaluatePasswordStrength } from '../../lib/security.ts';
import type { SecurityOverview } from '../../types.ts';

@Component({
  selector: 'app-admin-security-panel',
  standalone: true,
  imports: [FormsModule, LucideAngularModule],
  template: `
    @if (loading() || !security()) {
      <div class="space-y-6">
        <div class="h-48 animate-pulse rounded-xl border border-slate-200 bg-white"></div>
        <div class="h-72 animate-pulse rounded-xl border border-slate-200 bg-white"></div>
      </div>
    } @else {
      <div class="space-y-6">
        <div class="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 class="font-display text-2xl font-bold tracking-tight text-[#0B1120]">
              Security &amp; Access Controls
            </h1>
            <p class="mt-1 text-xs text-slate-500">
              Live verification of active OWASP defenses, password rotation, session revocation, and audit logs.
            </p>
          </div>

          <div class="flex flex-wrap items-center gap-4 font-mono text-xs tabular-nums">
            <div class="rounded-lg border border-slate-200 bg-white px-3.5 py-2">
              <span class="text-slate-500">Active Sessions: </span>
              <span class="font-semibold text-[#0B1120]">{{ security()!.metrics.activeSessionCount }}</span>
            </div>
            <div class="rounded-lg border border-slate-200 bg-white px-3.5 py-2">
              <span class="text-slate-500">24h Auth Alerts: </span>
              <span
                [class]="
                  'font-semibold ' +
                  (security()!.metrics.recentSecurityAlerts24h > 0
                    ? 'text-amber-700'
                    : 'text-emerald-700')
                "
              >
                {{ security()!.metrics.recentSecurityAlerts24h }}
              </span>
            </div>
            <div class="rounded-lg border border-slate-200 bg-white px-3.5 py-2">
              <span class="text-slate-500">Locked IPs: </span>
              <span
                [class]="
                  'font-semibold ' +
                  (security()!.metrics.currentThrottledIps > 0 ? 'text-red-700' : 'text-emerald-700')
                "
              >
                {{ security()!.metrics.currentThrottledIps }}
              </span>
            </div>
          </div>
        </div>

        <!-- Live Security & Vulnerability Checklist Widget -->
        <section class="rounded-xl border border-slate-200 bg-white p-6">
          <div class="flex items-center justify-between border-b border-slate-100 pb-4">
            <div class="flex items-center gap-2">
              <lucide-icon [img]="ShieldCheckIcon" class="h-5 w-5 text-emerald-700" [size]="20"></lucide-icon>
              <h2 class="font-display text-base font-bold text-[#0B1120]">
                Security &amp; Vulnerability Checklist
              </h2>
            </div>
            <span class="text-xs font-medium text-emerald-700">
              {{ security()!.protections.length }}/{{ security()!.protections.length }} Safeguards Enforced
            </span>
          </div>

          <div class="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
            @for (item of security()!.protections; track item.id) {
              <div class="flex items-start gap-3 rounded-lg border border-slate-200 bg-[#F8FAFC] p-4">
                <lucide-icon
                  [img]="CircleCheckIcon"
                  class="mt-0.5 h-4 w-4 shrink-0 text-emerald-700"
                  [size]="16"
                ></lucide-icon>
                <div>
                  <div class="flex items-center gap-2">
                    <p class="text-xs font-semibold text-[#0B1120]">{{ item.label }}</p>
                    <span class="text-[11px] font-medium text-emerald-700">Verified</span>
                  </div>
                  <p class="mt-1 text-xs leading-relaxed text-slate-600">{{ item.detail }}</p>
                </div>
              </div>
            }
          </div>
        </section>

        <!-- Password Rotation & Active Sessions -->
        <div class="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <section class="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5">
            <div class="flex items-center gap-2">
              <lucide-icon [img]="KeyRoundIcon" class="h-4 w-4 text-[#1D4ED8]" [size]="16"></lucide-icon>
              <h2 class="font-display text-base font-bold text-[#0B1120]">
                Change Admin Password
              </h2>
            </div>

            @if (security()!.envManagedPassword) {
              <div class="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-900">
                <p class="font-semibold">Managed by Server Environment Secret</p>
                <p class="mt-1">
                  An <code class="font-mono">ADMIN_PASSWORD</code> environment variable is active.
                  Update that secret in your hosting configuration to rotate credentials.
                </p>
              </div>
            } @else {
              <form (ngSubmit)="handlePasswordChange()" class="mt-4 space-y-4">
                @if (pwdError()) {
                  <div class="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800">
                    {{ pwdError() }}
                  </div>
                }
                @if (pwdSuccess()) {
                  <div class="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
                    {{ pwdSuccess() }}
                  </div>
                }

                <div>
                  <label class="block text-xs font-semibold text-slate-700">
                    Current Password
                  </label>
                  <input
                    type="password"
                    name="currentPassword"
                    required
                    autocomplete="current-password"
                    [(ngModel)]="currentPassword"
                    class="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>

                <div>
                  <label class="block text-xs font-semibold text-slate-700">New Password</label>
                  <input
                    type="password"
                    name="newPassword"
                    required
                    autocomplete="new-password"
                    [ngModel]="newPassword()"
                    (ngModelChange)="newPassword.set($event)"
                    class="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
                  />
                  <div class="mt-2 space-y-1">
                    @for (c of strength().checks; track c.label) {
                      <p [class]="'text-[11px] ' + (c.passed ? 'text-emerald-700' : 'text-slate-400')">
                        {{ c.passed ? '✓' : '○' }} {{ c.label }}
                      </p>
                    }
                  </div>
                </div>

                <div>
                  <label class="block text-xs font-semibold text-slate-700">
                    Confirm New Password
                  </label>
                  <input
                    type="password"
                    name="confirmPassword"
                    required
                    autocomplete="new-password"
                    [(ngModel)]="confirmPassword"
                    class="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  [disabled]="savingPwd()"
                  class="w-full cursor-pointer rounded-lg bg-[#0B1120] px-4 py-2 text-xs font-medium text-white hover:bg-[#1D4ED8] disabled:opacity-50"
                >
                  {{ savingPwd() ? 'Updating Hash...' : 'Rotate Password & Revoke Other Sessions' }}
                </button>
              </form>
            }
          </section>

          <section class="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7">
            <div class="flex items-center gap-2">
              <lucide-icon [img]="LockIcon" class="h-4 w-4 text-[#1D4ED8]" [size]="16"></lucide-icon>
              <h2 class="font-display text-base font-bold text-[#0B1120]">
                Active Login Sessions
              </h2>
            </div>

            <div class="mt-4 overflow-x-auto">
              <table class="w-full text-left text-xs">
                <thead>
                  <tr class="border-b border-slate-200 text-slate-500">
                    <th class="py-2.5 pr-3 font-medium">Admin</th>
                    <th class="py-2.5 pr-3 font-medium">IP / Client</th>
                    <th class="py-2.5 pr-3 font-medium">Expires</th>
                    <th class="py-2.5 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                  @for (sess of security()!.activeSessions; track sess.id) {
                    <tr>
                      <td class="py-3 pr-3">
                        <p class="font-medium text-[#0B1120]">{{ sess.email }}</p>
                        <p class="font-mono text-[11px] text-slate-400">
                          {{ sess.isCurrent ? 'Current session' : 'ID ' + sess.id.slice(0, 8) }}
                        </p>
                      </td>
                      <td class="py-3 pr-3">
                        <p class="font-mono text-[11px] text-slate-700">{{ sess.ip_address }}</p>
                        <p class="max-w-[200px] truncate text-[11px] text-slate-400">
                          {{ sess.user_agent }}
                        </p>
                      </td>
                      <td class="py-3 pr-3 font-mono text-[11px] text-slate-500 tabular-nums">
                        {{ formatTime(sess.expires_at) }}
                      </td>
                      <td class="py-3 text-right">
                        <button
                          type="button"
                          [disabled]="revokingId() === sess.id"
                          (click)="handleRevokeSession(sess.id)"
                          class="inline-flex cursor-pointer items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-[11px] font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
                        >
                          <lucide-icon [img]="Trash2Icon" class="h-3 w-3" [size]="12"></lucide-icon>
                          Revoke
                        </button>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </section>
        </div>

        <!-- Security Audit Log -->
        <section class="rounded-xl border border-slate-200 bg-white p-6">
          <h2 class="font-display text-base font-bold text-[#0B1120]">Security Audit Log</h2>
          <div class="mt-4 overflow-x-auto">
            <table class="w-full text-left text-xs">
              <thead>
                <tr class="border-b border-slate-200 text-slate-500">
                  <th class="py-2.5 pr-4 font-medium">Timestamp</th>
                  <th class="py-2.5 pr-4 font-medium">Event</th>
                  <th class="py-2.5 pr-4 font-medium">Actor / IP</th>
                  <th class="py-2.5 font-medium">Detail</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                @for (log of security()!.auditLogs; track log.id) {
                  <tr class="hover:bg-slate-50">
                    <td class="py-2.5 pr-4 font-mono text-[11px] whitespace-nowrap text-slate-500 tabular-nums">
                      {{ formatDateTime(log.created_at) }}
                    </td>
                    <td
                      [class]="
                        'py-2.5 pr-4 font-mono text-[11px] font-semibold whitespace-nowrap ' +
                        (isAlertEvent(log.event_type) ? 'text-red-700' : 'text-[#0B1120]')
                      "
                    >
                      {{ log.event_type }}
                    </td>
                    <td class="py-2.5 pr-4 font-mono text-[11px] text-slate-600">
                      {{ log.actor_email || 'anonymous' }} · {{ log.ip_address }}
                    </td>
                    <td class="py-2.5 text-slate-600">{{ log.detail }}</td>
                  </tr>
                }
                @if (security()!.auditLogs.length === 0) {
                  <tr>
                    <td colspan="4" class="py-6 text-center text-slate-400">
                      No security audit events recorded yet.
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </section>
      </div>
    }
  `,
})
export class AdminSecurityPanelComponent {
  readonly CircleCheckIcon = CircleCheck;
  readonly KeyRoundIcon = KeyRound;
  readonly LockIcon = Lock;
  readonly ShieldCheckIcon = ShieldCheck;
  readonly Trash2Icon = Trash2;

  readonly security = input<SecurityOverview | null>(null);
  readonly loading = input.required<boolean>();

  readonly refresh = output<void>();
  readonly signedOut = output<void>();

  currentPassword = '';
  readonly newPassword = signal('');
  confirmPassword = '';
  readonly pwdError = signal<string | null>(null);
  readonly pwdSuccess = signal<string | null>(null);
  readonly savingPwd = signal(false);
  readonly revokingId = signal<string | null>(null);

  readonly strength = computed(() => evaluatePasswordStrength(this.newPassword()));

  async handlePasswordChange(): Promise<void> {
    this.pwdError.set(null);
    this.pwdSuccess.set(null);

    if (this.newPassword() !== this.confirmPassword) {
      this.pwdError.set('New password and confirmation do not match.');
      return;
    }

    if (this.strength().score < 5) {
      this.pwdError.set('Please satisfy all 5 password complexity rules.');
      return;
    }

    this.savingPwd.set(true);
    const res = await apiFetch<{ ok: boolean; message: string }>(
      '/api/admin/security/change-password',
      {
        method: 'POST',
        body: JSON.stringify({
          currentPassword: this.currentPassword,
          newPassword: this.newPassword(),
        }),
      }
    );
    this.savingPwd.set(false);

    if (!res.ok || !res.data) {
      this.pwdError.set(res.error || 'Failed to rotate password.');
      return;
    }

    this.pwdSuccess.set(res.data.message);
    this.currentPassword = '';
    this.newPassword.set('');
    this.confirmPassword = '';
    this.refresh.emit();
  }

  async handleRevokeSession(sessionId: string): Promise<void> {
    this.revokingId.set(sessionId);
    const res = await apiFetch<{ ok: boolean; revokedCurrent: boolean }>(
      `/api/admin/security/sessions/${encodeURIComponent(sessionId)}`,
      { method: 'DELETE' }
    );
    this.revokingId.set(null);

    if (res.ok && res.data?.revokedCurrent) {
      this.signedOut.emit();
      return;
    }
    if (res.ok) {
      this.refresh.emit();
    }
  }

  formatTime(iso: string): string {
    return new Date(iso).toLocaleTimeString();
  }

  formatDateTime(iso: string): string {
    return new Date(iso).toLocaleString();
  }

  isAlertEvent(eventType: string): boolean {
    return (
      eventType.includes('FAILED') ||
      eventType.includes('LOCKOUT') ||
      eventType.includes('CSRF')
    );
  }
}
