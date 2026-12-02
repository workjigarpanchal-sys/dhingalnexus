import { Component, computed, OnInit, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  Briefcase,
  ChartColumn,
  Download,
  ExternalLink,
  FileText,
  Globe,
  Inbox,
  LogOut,
  LucideAngularModule,
  Plus,
  Search,
  Shield,
  Trash2,
  type LucideIconData,
} from 'lucide-angular';
import {
  apiFetch,
  evaluatePasswordStrength,
  getInMemorySessionToken,
  safeExternalHref,
  setInMemoryCsrfToken,
  setInMemorySessionToken,
} from '../../lib/security.ts';
import type {
  AdminAuthStatus,
  AnalyticsOverview,
  ApplicationStatus,
  BlogPost,
  CareerApplicationRecord,
  CareerRole,
  CmsPage,
  FaqItem,
  InquiryRecord,
  InquiryStatus,
  SecurityOverview,
  SeoConfig,
  SiteSettings,
  Testimonial,
} from '../../types.ts';
import { SanitizedHtmlComponent } from '../components/sanitized-html.component.ts';
import { AdminAnalyticsPanelComponent } from './admin-analytics-panel.component.ts';
import { AdminSecurityPanelComponent } from './admin-security-panel.component.ts';
import { AdminSiteSettingsPanelComponent } from './admin-site-settings-panel.component.ts';

type AdminTab = 'analytics' | 'inquiries' | 'careers' | 'cms' | 'site' | 'security';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [
    FormsModule,
    LucideAngularModule,
    AdminAnalyticsPanelComponent,
    AdminSecurityPanelComponent,
    AdminSiteSettingsPanelComponent,
    SanitizedHtmlComponent,
  ],
  template: `
    @if (checkingAuth()) {
      <div class="flex min-h-screen items-center justify-center bg-[#F8FAFC] p-6">
        <p class="text-sm text-slate-600">Verifying security session...</p>
      </div>
    } @else if (!authStatus()?.authenticated) {
      <div class="flex min-h-screen items-center justify-center bg-[#F8FAFC] p-6">
        <div class="w-full max-w-md rounded-xl border border-slate-200 bg-white p-8">
          <div class="flex items-center justify-between">
            <span class="font-display text-lg font-bold text-[#0B1120]">Dhingal Nexus</span>
            <button
              type="button"
              (click)="exitToSite.emit()"
              class="cursor-pointer text-xs font-medium text-slate-500 hover:text-[#0B1120]"
            >
              ← Public Site
            </button>
          </div>

          <h1 class="mt-6 font-display text-2xl font-bold text-[#0B1120]">
            {{ authStatus()?.needsInitialSetup ? 'Initialize Administrator Account' : 'Admin Console Sign In' }}
          </h1>
          <p class="mt-2 text-xs leading-relaxed text-slate-600">
            {{
              authStatus()?.needsInitialSetup
                ? 'Claim the initial administrator account. Your password is hashed with bcrypt (12 rounds) and stored exclusively on the server.'
                : authStatus()?.envManaged
                  ? 'Server-managed authentication is active (ADMIN_PASSWORD). Enter your admin email and configured server password.'
                  : 'Sessions use short-lived HttpOnly JWT cookies with CSRF verification and progressive brute-force lockout.'
            }}
          </p>

          <form
            (ngSubmit)="authStatus()?.needsInitialSetup ? handleClaimAdmin() : handleLogin()"
            class="mt-6 space-y-4"
          >
            @if (authError()) {
              <div class="space-y-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800">
                <p>{{ authError() }}</p>
                @if (!authStatus()) {
                  <button
                    type="button"
                    (click)="checkSession()"
                    class="cursor-pointer font-semibold underline hover:text-red-950"
                  >
                    Retry Session Check
                  </button>
                }
              </div>
            }

            <div>
              <label class="block text-xs font-semibold text-slate-700">
                Administrator Email
              </label>
              <input
                type="email"
                name="adminEmail"
                required
                autocomplete="email"
                [(ngModel)]="emailInput"
                class="mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-[#0B1120] focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>

            <div>
              <label class="block text-xs font-semibold text-slate-700">Password</label>
              <input
                type="password"
                name="adminPassword"
                required
                [attr.autocomplete]="authStatus()?.needsInitialSetup ? 'new-password' : 'current-password'"
                [ngModel]="passwordInput()"
                (ngModelChange)="passwordInput.set($event)"
                class="mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-[#0B1120] focus:border-[#1D4ED8] focus:outline-none"
              />
              @if (authStatus()?.needsInitialSetup) {
                <div class="mt-2 space-y-1">
                  @for (c of passwordStrength().checks; track c.label) {
                    <p [class]="'text-[11px] ' + (c.passed ? 'text-emerald-700' : 'text-slate-400')">
                      {{ c.passed ? '✓' : '○' }} {{ c.label }}
                    </p>
                  }
                </div>
              }
            </div>

            @if (authStatus()?.needsInitialSetup) {
              <div>
                <label class="block text-xs font-semibold text-slate-700">
                  Confirm Password
                </label>
                <input
                  type="password"
                  name="confirmClaimPassword"
                  required
                  autocomplete="new-password"
                  [(ngModel)]="confirmClaimPassword"
                  class="mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-[#0B1120] focus:border-[#1D4ED8] focus:outline-none"
                />
              </div>
            }

            <button
              type="submit"
              [disabled]="authSubmitting()"
              class="w-full cursor-pointer rounded-lg bg-[#0B1120] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1D4ED8] disabled:opacity-50"
            >
              {{
                authSubmitting()
                  ? 'Authenticating...'
                  : authStatus()?.needsInitialSetup
                    ? 'Create Admin & Enter Console'
                    : 'Sign In Securely'
              }}
            </button>
          </form>
        </div>
      </div>
    } @else {
      <div class="flex min-h-screen flex-col bg-[#F8FAFC] lg:flex-row">
        <!-- Sidebar -->
        <aside class="w-full shrink-0 border-b border-slate-200 bg-white lg:w-64 lg:border-r lg:border-b-0">
          <div class="flex h-16 items-center justify-between border-b border-slate-200 px-6">
            <span class="font-display text-base font-bold text-[#0B1120]">Dhingal Nexus</span>
          </div>

          <nav class="flex gap-1 overflow-x-auto p-3 lg:flex-col lg:p-4" aria-label="Admin sections">
            @for (item of navItems; track item.id) {
              <button
                type="button"
                (click)="setTab(item.id)"
                [class]="
                  'flex cursor-pointer items-center gap-2.5 whitespace-nowrap rounded-lg px-3.5 py-2.5 text-left text-xs font-medium transition-colors ' +
                  (activeTab() === item.id
                    ? 'bg-[#0B1120] text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-[#0B1120]')
                "
              >
                <lucide-icon [img]="item.icon" class="h-4 w-4 shrink-0" [size]="16"></lucide-icon>
                <span>{{ item.label }}</span>
              </button>
            }
          </nav>

          <div class="hidden border-t border-slate-200 p-4 lg:block">
            <p class="text-[11px] text-slate-400">Signed in as</p>
            <p class="mt-0.5 truncate font-mono text-xs font-medium text-[#0B1120]">
              {{ authStatus()!.adminEmail }}
            </p>
          </div>
        </aside>

        <!-- Main Content -->
        <div class="flex-1">
          <header class="flex h-16 items-center justify-between border-b border-slate-200 bg-white px-6">
            <div class="flex items-center gap-2 text-xs text-slate-500">
              <span>Admin Console</span>
              <span aria-hidden="true">/</span>
              <span class="font-semibold text-[#0B1120]">{{ activeNavLabel() }}</span>
            </div>

            <div class="flex items-center gap-3">
              <button
                type="button"
                (click)="exitToSite.emit()"
                class="cursor-pointer whitespace-nowrap rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                View Public Site
              </button>
              <button
                type="button"
                (click)="handleSignOut()"
                class="inline-flex cursor-pointer whitespace-nowrap items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
              >
                <lucide-icon [img]="LogOutIcon" class="h-3.5 w-3.5" [size]="14"></lucide-icon>
                Sign Out
              </button>
            </div>
          </header>

          <main class="mx-auto max-w-6xl p-6">
            @if (activeTab() === 'analytics') {
              <app-admin-analytics-panel
                [analytics]="analytics()"
                [loading]="loadingAnalytics()"
                [range]="analyticsRange()"
                (changeRange)="changeAnalyticsRange($event)"
                (jumpToTab)="setTab($event)"
              ></app-admin-analytics-panel>
            }

            @if (activeTab() === 'inquiries') {
              <div class="space-y-6">
                <div class="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div>
                    <h1 class="font-display text-2xl font-bold text-[#0B1120]">
                      General &amp; Hire-Us Inquiries
                    </h1>
                    <p class="mt-1 text-xs text-slate-500">
                      Filter inbound project leads, update pipeline stages, and export CSV safely.
                    </p>
                  </div>
                  <button
                    type="button"
                    (click)="exportInquiriesCsv()"
                    class="inline-flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg bg-[#0B1120] px-4 py-2 text-xs font-medium text-white hover:bg-[#1D4ED8]"
                  >
                    <lucide-icon [img]="DownloadIcon" class="h-3.5 w-3.5" [size]="14"></lucide-icon>
                    Export CSV
                  </button>
                </div>

                <div class="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 md:flex-row md:items-center md:justify-between">
                  <div class="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
                    @for (st of inquiryStatuses; track st) {
                      <button
                        type="button"
                        (click)="setInqStatusFilter(st)"
                        [class]="
                          'cursor-pointer whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium ' +
                          (inqStatusFilter() === st
                            ? 'bg-white text-[#0B1120] shadow-sm'
                            : 'text-slate-600 hover:text-[#0B1120]')
                        "
                      >
                        {{ st }}
                      </button>
                    }
                  </div>

                  <div class="flex flex-wrap items-center gap-3">
                    <select
                      name="inqServiceFilter"
                      [ngModel]="inqServiceFilter()"
                      (ngModelChange)="setInqServiceFilter($event)"
                      class="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-[#0B1120]"
                    >
                      <option value="All">All Services</option>
                      <option value="AI Agents">AI Agents</option>
                      <option value="Enterprise RAG">Enterprise RAG</option>
                      <option value="Gen AI & LLMs">Gen AI &amp; LLMs</option>
                      <option value="Custom AI Chatbot">Custom AI Chatbot</option>
                      <option value="Geek+ Robotics">Geek+ Robotics</option>
                      <option value="Magento 1 / 2">Magento 1 / 2</option>
                      <option value="Shopify">Shopify</option>
                      <option value="Laravel">Laravel</option>
                      <option value="WordPress">WordPress</option>
                      <option value="Python">Python</option>
                      <option value="Angular / React / Node.js">Angular / React / Node.js</option>
                      <option value="Magento / Shopify / Laravel">Magento / Shopify / Laravel</option>
                      <option value="Custom Engineering">Custom Engineering</option>
                      <option value="General Inquiry">General Inquiry</option>
                    </select>

                    <div class="relative">
                      <lucide-icon
                        [img]="SearchIcon"
                        class="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                        [size]="14"
                      ></lucide-icon>
                      <input
                        type="search"
                        name="inqSearch"
                        [ngModel]="inqSearch()"
                        (ngModelChange)="setInqSearch($event)"
                        placeholder="Search leads..."
                        class="rounded-lg border border-slate-200 py-2 pr-3 pl-8 text-xs text-[#0B1120] focus:border-[#1D4ED8] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div class="overflow-hidden rounded-xl border border-slate-200 bg-white">
                  <div class="overflow-x-auto">
                    <table class="w-full text-left text-xs">
                      <thead>
                        <tr class="border-b border-slate-200 bg-slate-50 text-slate-500">
                          <th class="px-4 py-3 font-medium">Lead</th>
                          <th class="px-4 py-3 font-medium">Service &amp; Budget</th>
                          <th class="px-4 py-3 font-medium">Source</th>
                          <th class="px-4 py-3 font-medium">Date</th>
                          <th class="px-4 py-3 font-medium">Status</th>
                          <th class="px-4 py-3 text-right font-medium">Details</th>
                        </tr>
                      </thead>
                      <tbody class="divide-y divide-slate-100">
                        @for (inq of inquiries(); track inq.id) {
                          <tr class="hover:bg-slate-50">
                            <td class="px-4 py-3">
                              <p class="font-semibold text-[#0B1120]">{{ inq.name }}</p>
                              <p class="text-[11px] text-slate-500">
                                {{ inq.email }} {{ inq.company ? '· ' + inq.company : '' }}
                              </p>
                            </td>
                            <td class="px-4 py-3">
                              <p class="font-medium text-[#0B1120]">{{ inq.service_interest }}</p>
                              <p class="font-mono text-[11px] text-slate-500">{{ inq.budget_range }}</p>
                            </td>
                            <td class="px-4 py-3 text-slate-600">{{ inq.source }}</td>
                            <td class="px-4 py-3 font-mono text-[11px] text-slate-500 tabular-nums">
                              {{ formatDate(inq.created_at) }}
                            </td>
                            <td class="px-4 py-3">
                              <select
                                [ngModel]="inq.status"
                                (ngModelChange)="handleInquiryStatusChange(inq.id, $event)"
                                class="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-[#0B1120]"
                              >
                                <option value="New">New</option>
                                <option value="In Review">In Review</option>
                                <option value="Contacted">Contacted</option>
                                <option value="Closed">Closed</option>
                              </select>
                            </td>
                            <td class="px-4 py-3 text-right">
                              <button
                                type="button"
                                (click)="selectedInquiry.set(inq)"
                                class="cursor-pointer font-medium text-[#1D4ED8] hover:underline"
                              >
                                Inspect
                              </button>
                            </td>
                          </tr>
                        }
                        @if (inquiries().length === 0) {
                          <tr>
                            <td colspan="6" class="px-4 py-10 text-center text-slate-400">
                              No inquiries match your current filters.
                            </td>
                          </tr>
                        }
                      </tbody>
                    </table>
                  </div>
                </div>

                @if (selectedInquiry()) {
                  <div class="rounded-xl border border-slate-200 bg-white p-6">
                    <div class="flex items-start justify-between">
                      <div>
                        <p class="font-mono text-xs text-slate-400">{{ selectedInquiry()!.id }}</p>
                        <h3 class="mt-1 font-display text-lg font-bold text-[#0B1120]">
                          {{ selectedInquiry()!.name }} — {{ selectedInquiry()!.company || 'Direct Inquiry' }}
                        </h3>
                        <p class="text-xs text-slate-500">
                          {{ selectedInquiry()!.email }} · {{ selectedInquiry()!.service_interest }} ·
                          {{ selectedInquiry()!.budget_range }}
                        </p>
                      </div>
                      <button
                        type="button"
                        (click)="selectedInquiry.set(null)"
                        class="cursor-pointer text-xs font-medium text-slate-500 hover:text-[#0B1120]"
                      >
                        Close
                      </button>
                    </div>
                    <p class="mt-4 whitespace-pre-wrap rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed text-slate-700">
                      {{ selectedInquiry()!.message }}
                    </p>
                  </div>
                }
              </div>
            }

            @if (activeTab() === 'careers') {
              <div class="space-y-6">
                <div class="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div>
                    <h1 class="font-display text-2xl font-bold text-[#0B1120]">
                      Career Roles &amp; Applicants
                    </h1>
                    <p class="mt-1 text-xs text-slate-500">
                      Review applicant portfolios, update hiring status, and publish open positions.
                    </p>
                  </div>
                  <button
                    type="button"
                    (click)="showNewRoleForm.set(!showNewRoleForm())"
                    class="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#0B1120] px-4 py-2 text-xs font-medium text-white hover:bg-[#1D4ED8]"
                  >
                    <lucide-icon [img]="PlusIcon" class="h-3.5 w-3.5" [size]="14"></lucide-icon>
                    {{ showNewRoleForm() ? 'Cancel New Role' : 'Post Open Role' }}
                  </button>
                </div>

                @if (showNewRoleForm()) {
                  <form
                    (ngSubmit)="handleCreateRole()"
                    class="space-y-4 rounded-xl border border-slate-200 bg-white p-6"
                  >
                    <h2 class="font-display text-base font-bold text-[#0B1120]">
                      Create Career Opening
                    </h2>
                    <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
                      <input
                        type="text"
                        name="newRoleTitle"
                        required
                        placeholder="Role Title"
                        [(ngModel)]="newRoleTitle"
                        class="rounded-lg border border-slate-200 px-3 py-2 text-xs"
                      />
                      <input
                        type="text"
                        name="newRoleDept"
                        required
                        placeholder="Department"
                        [(ngModel)]="newRoleDept"
                        class="rounded-lg border border-slate-200 px-3 py-2 text-xs"
                      />
                      <input
                        type="text"
                        name="newRoleLoc"
                        required
                        placeholder="Location"
                        [(ngModel)]="newRoleLoc"
                        class="rounded-lg border border-slate-200 px-3 py-2 text-xs"
                      />
                    </div>
                    <textarea
                      name="newRoleSummary"
                      required
                      rows="2"
                      placeholder="Role summary..."
                      [(ngModel)]="newRoleSummary"
                      class="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                    ></textarea>
                    <input
                      type="text"
                      name="newRoleReqs"
                      required
                      placeholder="Key technical requirements..."
                      [(ngModel)]="newRoleReqs"
                      class="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                    />
                    <button
                      type="submit"
                      class="cursor-pointer rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-medium text-white"
                    >
                      Publish Role
                    </button>
                  </form>
                }

                <!-- Open Roles Quick Control -->
                <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
                  @for (r of roles(); track r.id) {
                    <div class="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4">
                      <div>
                        <p class="text-xs font-bold text-[#0B1120]">{{ r.title }}</p>
                        <p class="mt-0.5 text-[11px] text-slate-500">
                          {{ r.department }} · {{ r.location }}
                        </p>
                      </div>
                      <button
                        type="button"
                        (click)="handleToggleRole(r)"
                        [class]="
                          'cursor-pointer rounded-lg border px-3 py-1.5 text-[11px] font-medium ' +
                          (r.is_open === 1
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                            : 'border-slate-200 bg-slate-100 text-slate-600')
                        "
                      >
                        {{ r.is_open === 1 ? 'Open' : 'Paused' }}
                      </button>
                    </div>
                  }
                </div>

                <!-- Filters & Applicants Table -->
                <div class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
                  <div class="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
                    @for (st of applicationStatuses; track st) {
                      <button
                        type="button"
                        (click)="setAppStatusFilter(st)"
                        [class]="
                          'cursor-pointer whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium ' +
                          (appStatusFilter() === st
                            ? 'bg-white text-[#0B1120] shadow-sm'
                            : 'text-slate-600 hover:text-[#0B1120]')
                        "
                      >
                        {{ st }}
                      </button>
                    }
                  </div>

                  <select
                    name="appRoleFilter"
                    [ngModel]="appRoleFilter()"
                    (ngModelChange)="setAppRoleFilter($event)"
                    class="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-[#0B1120]"
                  >
                    <option value="All">All Roles</option>
                    @for (r of roles(); track r.id) {
                      <option [value]="r.id">{{ r.title }}</option>
                    }
                  </select>
                </div>

                <div class="overflow-hidden rounded-xl border border-slate-200 bg-white">
                  <div class="overflow-x-auto">
                    <table class="w-full text-left text-xs">
                      <thead>
                        <tr class="border-b border-slate-200 bg-slate-50 text-slate-500">
                          <th class="px-4 py-3 font-medium">Candidate</th>
                          <th class="px-4 py-3 font-medium">Role</th>
                          <th class="px-4 py-3 font-medium">Links</th>
                          <th class="px-4 py-3 font-medium">Note</th>
                          <th class="px-4 py-3 font-medium">Stage</th>
                        </tr>
                      </thead>
                      <tbody class="divide-y divide-slate-100">
                        @for (app of applications(); track app.id) {
                          <tr class="hover:bg-slate-50">
                            <td class="px-4 py-3">
                              <p class="font-semibold text-[#0B1120]">{{ app.applicant_name }}</p>
                              <p class="text-[11px] text-slate-500">
                                {{ app.applicant_email }} · {{ app.phone }}
                              </p>
                            </td>
                            <td class="px-4 py-3 font-medium text-[#0B1120]">
                              {{ app.role_title }}
                            </td>
                            <td class="px-4 py-3">
                              <div class="flex flex-col gap-1">
                                @if (safeHref(app.resume_url)) {
                                  <a
                                    [href]="safeHref(app.resume_url)!"
                                    target="_blank"
                                    rel="noopener noreferrer nofollow"
                                    class="inline-flex items-center gap-1 font-medium text-[#1D4ED8] hover:underline"
                                  >
                                    Resume
                                    <lucide-icon [img]="ExternalLinkIcon" class="h-3 w-3" [size]="12"></lucide-icon>
                                  </a>
                                }
                                @if (safeHref(app.portfolio_url)) {
                                  <a
                                    [href]="safeHref(app.portfolio_url)!"
                                    target="_blank"
                                    rel="noopener noreferrer nofollow"
                                    class="inline-flex items-center gap-1 text-slate-600 hover:underline"
                                  >
                                    Portfolio
                                    <lucide-icon [img]="ExternalLinkIcon" class="h-3 w-3" [size]="12"></lucide-icon>
                                  </a>
                                }
                              </div>
                            </td>
                            <td class="max-w-xs px-4 py-3 text-slate-600">{{ app.cover_note }}</td>
                            <td class="px-4 py-3">
                              <select
                                [ngModel]="app.status"
                                (ngModelChange)="handleApplicationStatusChange(app.id, $event)"
                                class="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-[#0B1120]"
                              >
                                <option value="Applied">Applied</option>
                                <option value="Shortlisted">Shortlisted</option>
                                <option value="Interview">Interview</option>
                                <option value="Rejected">Rejected</option>
                              </select>
                            </td>
                          </tr>
                        }
                        @if (applications().length === 0) {
                          <tr>
                            <td colspan="5" class="px-4 py-10 text-center text-slate-400">
                              No candidate applications match your filters.
                            </td>
                          </tr>
                        }
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            }

            @if (activeTab() === 'cms') {
              <div class="space-y-6">
                <div class="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div>
                    <h1 class="font-display text-2xl font-bold text-[#0B1120]">
                      XSS-Sanitized CMS &amp; Blog Editor
                    </h1>
                    <p class="mt-1 text-xs text-slate-500">
                      All rich HTML is sanitized with sanitize-html on save and DOMPurify on render.
                    </p>
                  </div>

                  <div class="flex w-fit flex-wrap items-center gap-1 rounded-lg bg-slate-200/70 p-1">
                    <button
                      type="button"
                      (click)="cmsMode.set('pages')"
                      [class]="
                        'cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium ' +
                        (cmsMode() === 'pages' ? 'bg-white text-[#0B1120] shadow-sm' : 'text-slate-600')
                      "
                    >
                      Company &amp; Legal Pages
                    </button>
                    <button
                      type="button"
                      (click)="cmsMode.set('blog')"
                      [class]="
                        'cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium ' +
                        (cmsMode() === 'blog' ? 'bg-white text-[#0B1120] shadow-sm' : 'text-slate-600')
                      "
                    >
                      Blog Articles ({{ blogPosts().length }})
                    </button>
                    <button
                      type="button"
                      (click)="cmsMode.set('testimonials')"
                      [class]="
                        'cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium ' +
                        (cmsMode() === 'testimonials' ? 'bg-white text-[#0B1120] shadow-sm' : 'text-slate-600')
                      "
                    >
                      Testimonials ({{ testimonials().length }})
                    </button>
                    <button
                      type="button"
                      (click)="cmsMode.set('faqs')"
                      [class]="
                        'cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium ' +
                        (cmsMode() === 'faqs' ? 'bg-white text-[#0B1120] shadow-sm' : 'text-slate-600')
                      "
                    >
                      FAQs ({{ faqs().length }})
                    </button>
                  </div>
                </div>

                @if (cmsNotice()) {
                  <div class="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
                    {{ cmsNotice() }}
                  </div>
                }

                @if (cmsMode() === 'pages') {
                  <div class="space-y-6">
                    <div class="flex w-fit flex-wrap gap-1.5 rounded-lg bg-slate-100 p-1">
                      @for (slug of cmsSlugs; track slug) {
                        <button
                          type="button"
                          (click)="handleSelectCmsSlug(slug)"
                          [class]="
                            'cursor-pointer rounded-md px-3.5 py-1.5 text-xs font-medium capitalize ' +
                            (editingSlug() === slug
                              ? 'bg-white text-[#0B1120] shadow-sm'
                              : 'text-slate-600 hover:text-[#0B1120]')
                          "
                        >
                          {{
                            slug === 'about'
                              ? 'About Us'
                              : slug === 'privacy'
                                ? 'Privacy Policy'
                                : slug === 'terms'
                                  ? 'Terms of Service'
                                  : 'Cookie Policy'
                          }}
                        </button>
                      }
                    </div>

                    <div class="grid grid-cols-1 gap-6 lg:grid-cols-2">
                      <form
                        (ngSubmit)="handleSaveCmsPage()"
                        class="space-y-4 rounded-xl border border-slate-200 bg-white p-6"
                      >
                        <div>
                          <label class="block text-xs font-semibold text-slate-700">
                            Page Title
                          </label>
                          <input
                            type="text"
                            name="pageTitle"
                            required
                            [(ngModel)]="pageTitle"
                            class="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                          />
                        </div>
                        <div>
                          <label class="block text-xs font-semibold text-slate-700">
                            Subtitle
                          </label>
                          <input
                            type="text"
                            name="pageSubtitle"
                            required
                            [(ngModel)]="pageSubtitle"
                            class="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                          />
                        </div>
                        <div>
                          <label class="block text-xs font-semibold text-slate-700">
                            Sanitized Rich HTML Content
                          </label>
                          <textarea
                            rows="12"
                            name="pageHtml"
                            required
                            [(ngModel)]="pageHtml"
                            class="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs"
                          ></textarea>
                        </div>
                        <button
                          type="submit"
                          class="cursor-pointer rounded-lg bg-[#0B1120] px-5 py-2 text-xs font-medium text-white hover:bg-[#1D4ED8]"
                        >
                          Sanitize &amp; Save Page
                        </button>
                      </form>

                      <div class="rounded-xl border border-slate-200 bg-white p-6">
                        <p class="border-b border-slate-100 pb-3 text-xs font-semibold text-slate-500">
                          Live DOMPurify Sanitized Preview
                        </p>
                        <div class="mt-4">
                          <h2 class="font-display text-xl font-bold text-[#0B1120]">{{ pageTitle }}</h2>
                          <p class="mt-1 text-xs text-slate-500">{{ pageSubtitle }}</p>
                          <div class="mt-4">
                            <app-sanitized-html [html]="pageHtml"></app-sanitized-html>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                } @else if (cmsMode() === 'blog') {
                  <div class="space-y-6">
                    <div class="flex justify-end">
                      <button
                        type="button"
                        (click)="startEditPost('new')"
                        class="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#0B1120] px-4 py-2 text-xs font-medium text-white hover:bg-[#1D4ED8]"
                      >
                        <lucide-icon [img]="PlusIcon" class="h-3.5 w-3.5" [size]="14"></lucide-icon>
                        New Blog Article
                      </button>
                    </div>

                    @if (editingPostId()) {
                      <div class="grid grid-cols-1 gap-6 lg:grid-cols-2">
                        <form
                          (ngSubmit)="handleSavePost()"
                          class="space-y-3.5 rounded-xl border border-slate-200 bg-white p-6"
                        >
                          <div class="flex items-center justify-between">
                            <h2 class="font-display text-base font-bold text-[#0B1120]">
                              {{ editingPostId() === 'new' ? 'Create Article' : 'Edit Article' }}
                            </h2>
                            <button
                              type="button"
                              (click)="editingPostId.set(null)"
                              class="cursor-pointer text-xs text-slate-500 hover:text-[#0B1120]"
                            >
                              Cancel
                            </button>
                          </div>

                          <input
                            type="text"
                            name="postTitle"
                            required
                            placeholder="Article title"
                            [(ngModel)]="postTitle"
                            class="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                          />
                          <div class="grid grid-cols-2 gap-3">
                            <input
                              type="text"
                              name="postSlug"
                              required
                              placeholder="url-slug"
                              [(ngModel)]="postSlug"
                              class="rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs"
                            />
                            <select
                              name="postCategory"
                              [(ngModel)]="postCategory"
                              class="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                            >
                              <option value="AI Agents">AI Agents</option>
                              <option value="Enterprise AI">Enterprise AI</option>
                              <option value="Robotics">Robotics</option>
                              <option value="Commerce">Commerce</option>
                              <option value="Security">Security</option>
                            </select>
                          </div>
                          <div class="grid grid-cols-2 gap-3">
                            <input
                              type="text"
                              name="postAuthor"
                              required
                              placeholder="Author"
                              [(ngModel)]="postAuthor"
                              class="rounded-lg border border-slate-200 px-3 py-2 text-xs"
                            />
                            <input
                              type="text"
                              name="postReadTime"
                              required
                              placeholder="5 min read"
                              [(ngModel)]="postReadTime"
                              class="rounded-lg border border-slate-200 px-3 py-2 text-xs"
                            />
                          </div>
                          <input
                            type="text"
                            name="postCover"
                            required
                            placeholder="Cover image path or https:// URL"
                            [(ngModel)]="postCover"
                            class="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs"
                          />
                          <textarea
                            rows="2"
                            name="postExcerpt"
                            required
                            placeholder="Short excerpt..."
                            [(ngModel)]="postExcerpt"
                            class="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                          ></textarea>
                          <textarea
                            rows="9"
                            name="postHtml"
                            required
                            placeholder="<h2>Heading</h2><p>Content...</p>"
                            [(ngModel)]="postHtml"
                            class="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs"
                          ></textarea>
                          <label class="flex items-center gap-2 text-xs text-slate-700">
                            <input
                              type="checkbox"
                              name="postPublished"
                              [(ngModel)]="postPublished"
                            />
                            Published on public Insights page
                          </label>
                          <button
                            type="submit"
                            class="cursor-pointer rounded-lg bg-[#0B1120] px-5 py-2 text-xs font-medium text-white hover:bg-[#1D4ED8]"
                          >
                            Sanitize &amp; Save Article
                          </button>
                        </form>

                        <div class="rounded-xl border border-slate-200 bg-white p-6">
                          <p class="border-b border-slate-100 pb-3 text-xs font-semibold text-slate-500">
                            Sanitized Article Render Preview
                          </p>
                          <h3 class="mt-4 font-display text-xl font-bold text-[#0B1120]">
                            {{ postTitle || 'Untitled Article' }}
                          </h3>
                          <div class="mt-4">
                            <app-sanitized-html [html]="postHtml"></app-sanitized-html>
                          </div>
                        </div>
                      </div>
                    } @else {
                      <div class="overflow-hidden rounded-xl border border-slate-200 bg-white">
                        <table class="w-full text-left text-xs">
                          <thead>
                            <tr class="border-b border-slate-200 bg-slate-50 text-slate-500">
                              <th class="px-4 py-3 font-medium">Title</th>
                              <th class="px-4 py-3 font-medium">Category</th>
                              <th class="px-4 py-3 font-medium">Status</th>
                              <th class="px-4 py-3 text-right font-medium">Actions</th>
                            </tr>
                          </thead>
                          <tbody class="divide-y divide-slate-100">
                            @for (post of blogPosts(); track post.id) {
                              <tr class="hover:bg-slate-50">
                                <td class="px-4 py-3">
                                  <p class="font-semibold text-[#0B1120]">{{ post.title }}</p>
                                  <p class="font-mono text-[11px] text-slate-400">/{{ post.slug }}</p>
                                </td>
                                <td class="px-4 py-3 text-slate-600">{{ post.category }}</td>
                                <td class="px-4 py-3">
                                  <span
                                    [class]="
                                      'font-medium ' +
                                      (post.published === 1 ? 'text-emerald-700' : 'text-slate-400')
                                    "
                                  >
                                    {{ post.published === 1 ? 'Published' : 'Draft' }}
                                  </span>
                                </td>
                                <td class="px-4 py-3 text-right">
                                  <div class="inline-flex items-center gap-3">
                                    <button
                                      type="button"
                                      (click)="startEditPost(post)"
                                      class="cursor-pointer font-medium text-[#1D4ED8] hover:underline"
                                    >
                                      Edit
                                    </button>
                                    <button
                                      type="button"
                                      (click)="handleDeletePost(post.id)"
                                      class="cursor-pointer text-red-700 hover:text-red-900"
                                      [attr.aria-label]="'Delete ' + post.title"
                                    >
                                      <lucide-icon [img]="Trash2Icon" class="h-3.5 w-3.5" [size]="14"></lucide-icon>
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            }
                          </tbody>
                        </table>
                      </div>
                    }
                  </div>
                } @else if (cmsMode() === 'testimonials') {
                  <div class="space-y-6">
                    <div class="flex justify-end">
                      <button
                        type="button"
                        (click)="startEditTestimonial('new')"
                        class="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#0B1120] px-4 py-2 text-xs font-medium text-white hover:bg-[#1D4ED8]"
                      >
                        <lucide-icon [img]="PlusIcon" class="h-3.5 w-3.5" [size]="14"></lucide-icon>
                        Add Client Testimonial
                      </button>
                    </div>

                    @if (editingTestId()) {
                      <form
                        (ngSubmit)="handleSaveTestimonial()"
                        class="space-y-4 rounded-xl border border-slate-200 bg-white p-6"
                      >
                        <div class="flex items-center justify-between">
                          <h2 class="font-display text-base font-bold text-[#0B1120]">
                            {{ editingTestId() === 'new' ? 'Create Testimonial' : 'Edit Testimonial' }}
                          </h2>
                          <button
                            type="button"
                            (click)="editingTestId.set(null)"
                            class="cursor-pointer text-xs text-slate-500 hover:text-[#0B1120]"
                          >
                            Cancel
                          </button>
                        </div>

                        <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
                          <input
                            type="text"
                            name="testClientName"
                            required
                            placeholder="Client Name"
                            [(ngModel)]="testClientName"
                            class="rounded-lg border border-slate-200 px-3 py-2 text-xs"
                          />
                          <input
                            type="text"
                            name="testRole"
                            required
                            placeholder="Role (e.g. VP Operations)"
                            [(ngModel)]="testRole"
                            class="rounded-lg border border-slate-200 px-3 py-2 text-xs"
                          />
                          <input
                            type="text"
                            name="testCompany"
                            required
                            placeholder="Company"
                            [(ngModel)]="testCompany"
                            class="rounded-lg border border-slate-200 px-3 py-2 text-xs"
                          />
                        </div>

                        <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
                          <input
                            type="text"
                            name="testTag"
                            required
                            placeholder="Service Tag (e.g. Geek+ Robotics)"
                            [(ngModel)]="testTag"
                            class="rounded-lg border border-slate-200 px-3 py-2 text-xs"
                          />
                          <input
                            type="text"
                            name="testMetric"
                            required
                            placeholder="Outcome Metric (e.g. 99.4% pick accuracy)"
                            [(ngModel)]="testMetric"
                            class="rounded-lg border border-slate-200 px-3 py-2 text-xs"
                          />
                          <input
                            type="number"
                            name="testOrder"
                            min="0"
                            placeholder="Sort Order"
                            [(ngModel)]="testOrder"
                            class="rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs"
                          />
                        </div>

                        <textarea
                          rows="3"
                          name="testQuote"
                          required
                          placeholder="Client testimonial quote..."
                          [(ngModel)]="testQuote"
                          class="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                        ></textarea>

                        <label class="flex items-center gap-2 text-xs text-slate-700">
                          <input
                            type="checkbox"
                            name="testPublished"
                            [(ngModel)]="testPublished"
                          />
                          Published on public Home page
                        </label>

                        <button
                          type="submit"
                          class="cursor-pointer rounded-lg bg-[#0B1120] px-5 py-2 text-xs font-medium text-white hover:bg-[#1D4ED8]"
                        >
                          Save Testimonial
                        </button>
                      </form>
                    } @else {
                      <div class="overflow-hidden rounded-xl border border-slate-200 bg-white">
                        <table class="w-full text-left text-xs">
                          <thead>
                            <tr class="border-b border-slate-200 bg-slate-50 text-slate-500">
                              <th class="px-4 py-3 font-medium">Client &amp; Company</th>
                              <th class="px-4 py-3 font-medium">Outcome &amp; Tag</th>
                              <th class="px-4 py-3 font-medium">Status</th>
                              <th class="px-4 py-3 text-right font-medium">Actions</th>
                            </tr>
                          </thead>
                          <tbody class="divide-y divide-slate-100">
                            @for (t of testimonials(); track t.id) {
                              <tr class="hover:bg-slate-50">
                                <td class="px-4 py-3">
                                  <p class="font-semibold text-[#0B1120]">{{ t.client_name }}</p>
                                  <p class="text-[11px] text-slate-500">
                                    {{ t.role }} · {{ t.company }}
                                  </p>
                                </td>
                                <td class="px-4 py-3">
                                  <p class="font-medium text-[#1D4ED8]">{{ t.metric_outcome }}</p>
                                  <p class="text-[11px] text-slate-500">{{ t.service_tag }}</p>
                                </td>
                                <td class="px-4 py-3">
                                  <span
                                    [class]="
                                      'font-medium ' +
                                      (t.published === 1 ? 'text-emerald-700' : 'text-slate-400')
                                    "
                                  >
                                    {{ t.published === 1 ? 'Published' : 'Hidden' }}
                                  </span>
                                </td>
                                <td class="px-4 py-3 text-right">
                                  <div class="inline-flex items-center gap-3">
                                    <button
                                      type="button"
                                      (click)="startEditTestimonial(t)"
                                      class="cursor-pointer font-medium text-[#1D4ED8] hover:underline"
                                    >
                                      Edit
                                    </button>
                                    <button
                                      type="button"
                                      (click)="handleDeleteTestimonial(t.id)"
                                      class="cursor-pointer text-red-700 hover:text-red-900"
                                      [attr.aria-label]="'Delete testimonial from ' + t.client_name"
                                    >
                                      <lucide-icon [img]="Trash2Icon" class="h-3.5 w-3.5" [size]="14"></lucide-icon>
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            }
                          </tbody>
                        </table>
                      </div>
                    }
                  </div>
                } @else {
                  <div class="space-y-6">
                    <div class="flex justify-end">
                      <button
                        type="button"
                        (click)="startEditFaq('new')"
                        class="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#0B1120] px-4 py-2 text-xs font-medium text-white hover:bg-[#1D4ED8]"
                      >
                        <lucide-icon [img]="PlusIcon" class="h-3.5 w-3.5" [size]="14"></lucide-icon>
                        Add FAQ Question
                      </button>
                    </div>

                    @if (editingFaqId()) {
                      <form
                        (ngSubmit)="handleSaveFaq()"
                        class="space-y-4 rounded-xl border border-slate-200 bg-white p-6"
                      >
                        <div class="flex items-center justify-between">
                          <h2 class="font-display text-base font-bold text-[#0B1120]">
                            {{ editingFaqId() === 'new' ? 'Create FAQ Question' : 'Edit FAQ Question' }}
                          </h2>
                          <button
                            type="button"
                            (click)="editingFaqId.set(null)"
                            class="cursor-pointer text-xs text-slate-500 hover:text-[#0B1120]"
                          >
                            Cancel
                          </button>
                        </div>

                        <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
                          <input
                            type="text"
                            name="faqQuestion"
                            required
                            placeholder="FAQ Question"
                            [(ngModel)]="faqQuestion"
                            class="rounded-lg border border-slate-200 px-3 py-2 text-xs sm:col-span-2"
                          />
                          <div class="grid grid-cols-2 gap-3">
                            <input
                              type="text"
                              name="faqCategory"
                              required
                              placeholder="Category"
                              [(ngModel)]="faqCategory"
                              class="rounded-lg border border-slate-200 px-3 py-2 text-xs"
                            />
                            <input
                              type="number"
                              name="faqOrder"
                              min="0"
                              placeholder="Order"
                              [(ngModel)]="faqOrder"
                              class="rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs"
                            />
                          </div>
                        </div>

                        <textarea
                          rows="4"
                          name="faqAnswer"
                          required
                          placeholder="Clear, accurate answer..."
                          [(ngModel)]="faqAnswer"
                          class="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                        ></textarea>

                        <label class="flex items-center gap-2 text-xs text-slate-700">
                          <input
                            type="checkbox"
                            name="faqPublished"
                            [(ngModel)]="faqPublished"
                          />
                          Published in public FAQ section
                        </label>

                        <button
                          type="submit"
                          class="cursor-pointer rounded-lg bg-[#0B1120] px-5 py-2 text-xs font-medium text-white hover:bg-[#1D4ED8]"
                        >
                          Save FAQ
                        </button>
                      </form>
                    } @else {
                      <div class="overflow-hidden rounded-xl border border-slate-200 bg-white">
                        <table class="w-full text-left text-xs">
                          <thead>
                            <tr class="border-b border-slate-200 bg-slate-50 text-slate-500">
                              <th class="px-4 py-3 font-medium">Question</th>
                              <th class="px-4 py-3 font-medium">Category</th>
                              <th class="px-4 py-3 font-medium">Status</th>
                              <th class="px-4 py-3 text-right font-medium">Actions</th>
                            </tr>
                          </thead>
                          <tbody class="divide-y divide-slate-100">
                            @for (faq of faqs(); track faq.id) {
                              <tr class="hover:bg-slate-50">
                                <td class="px-4 py-3">
                                  <p class="font-semibold text-[#0B1120]">{{ faq.question }}</p>
                                  <p class="mt-0.5 line-clamp-1 text-[11px] text-slate-500">
                                    {{ faq.answer }}
                                  </p>
                                </td>
                                <td class="px-4 py-3 text-slate-600">{{ faq.category }}</td>
                                <td class="px-4 py-3">
                                  <span
                                    [class]="
                                      'font-medium ' +
                                      (faq.published === 1 ? 'text-emerald-700' : 'text-slate-400')
                                    "
                                  >
                                    {{ faq.published === 1 ? 'Published' : 'Hidden' }}
                                  </span>
                                </td>
                                <td class="px-4 py-3 text-right">
                                  <div class="inline-flex items-center gap-3">
                                    <button
                                      type="button"
                                      (click)="startEditFaq(faq)"
                                      class="cursor-pointer font-medium text-[#1D4ED8] hover:underline"
                                    >
                                      Edit
                                    </button>
                                    <button
                                      type="button"
                                      (click)="handleDeleteFaq(faq.id)"
                                      class="cursor-pointer text-red-700 hover:text-red-900"
                                      [attr.aria-label]="'Delete FAQ ' + faq.question"
                                    >
                                      <lucide-icon [img]="Trash2Icon" class="h-3.5 w-3.5" [size]="14"></lucide-icon>
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            }
                          </tbody>
                        </table>
                      </div>
                    }
                  </div>
                }
              </div>
            }

            @if (activeTab() === 'site') {
              <app-admin-site-settings-panel
                [settings]="siteSettings()"
                [seoConfigs]="seoConfigs()"
                (refresh)="loadSiteAndSeo()"
                (publicContentUpdated)="cmsUpdated.emit()"
              ></app-admin-site-settings-panel>
            }

            @if (activeTab() === 'security') {
              <app-admin-security-panel
                [security]="security()"
                [loading]="loadingSecurity()"
                (refresh)="loadSecurity()"
                (signedOut)="handleSignOut()"
              ></app-admin-security-panel>
            }
          </main>
        </div>
      </div>
    }
  `,
})
export class AdminDashboardComponent implements OnInit {
  readonly DownloadIcon = Download;
  readonly ExternalLinkIcon = ExternalLink;
  readonly LogOutIcon = LogOut;
  readonly PlusIcon = Plus;
  readonly SearchIcon = Search;
  readonly Trash2Icon = Trash2;

  readonly exitToSite = output<void>();
  readonly cmsUpdated = output<void>();

  readonly authStatus = signal<AdminAuthStatus | null>(null);
  readonly checkingAuth = signal(true);

  emailInput = 'admin@dhingalnexus.com';
  readonly passwordInput = signal('');
  confirmClaimPassword = '';
  readonly authError = signal<string | null>(null);
  readonly authSubmitting = signal(false);

  readonly activeTab = signal<AdminTab>('analytics');

  readonly analyticsRange = signal<'7d' | '14d' | '30d'>('14d');
  readonly analytics = signal<AnalyticsOverview | null>(null);
  readonly loadingAnalytics = signal(false);

  readonly inquiries = signal<InquiryRecord[]>([]);
  readonly inqSearch = signal('');
  readonly inqStatusFilter = signal<string>('All');
  readonly inqServiceFilter = signal<string>('All');
  readonly selectedInquiry = signal<InquiryRecord | null>(null);

  readonly applications = signal<CareerApplicationRecord[]>([]);
  readonly roles = signal<CareerRole[]>([]);
  readonly appStatusFilter = signal<string>('All');
  readonly appRoleFilter = signal<string>('All');
  readonly showNewRoleForm = signal(false);
  newRoleTitle = '';
  newRoleDept = 'Applied AI';
  newRoleLoc = 'Ahmedabad (TNTC Nikol)';
  newRoleSummary = '';
  newRoleReqs = '';

  readonly cmsMode = signal<'pages' | 'blog' | 'testimonials' | 'faqs'>('pages');
  readonly cmsPages = signal<CmsPage[]>([]);
  readonly editingSlug = signal<'about' | 'privacy' | 'terms' | 'cookies'>('about');
  pageTitle = '';
  pageSubtitle = '';
  pageHtml = '';
  readonly cmsNotice = signal<string | null>(null);

  readonly blogPosts = signal<BlogPost[]>([]);
  readonly editingPostId = signal<string | 'new' | null>(null);
  postTitle = '';
  postSlug = '';
  postExcerpt = '';
  postCategory: BlogPost['category'] = 'Enterprise AI';
  postAuthor = 'Jigar Panchal';
  postReadTime = '5 min read';
  postCover = '/src/assets/images/blog_insight_cover_1795782942455.jpg';
  postHtml = '';
  postPublished = true;

  readonly testimonials = signal<Testimonial[]>([]);
  readonly editingTestId = signal<string | 'new' | null>(null);
  testClientName = '';
  testRole = '';
  testCompany = '';
  testQuote = '';
  testMetric = '';
  testTag = 'Enterprise RAG';
  testOrder = '1';
  testPublished = true;

  readonly faqs = signal<FaqItem[]>([]);
  readonly editingFaqId = signal<string | 'new' | null>(null);
  faqQuestion = '';
  faqAnswer = '';
  faqCategory = 'AI & RAG';
  faqOrder = '1';
  faqPublished = true;

  readonly siteSettings = signal<SiteSettings | null>(null);
  readonly seoConfigs = signal<SeoConfig[]>([]);

  readonly security = signal<SecurityOverview | null>(null);
  readonly loadingSecurity = signal(false);

  readonly inquiryStatuses = ['All', 'New', 'In Review', 'Contacted', 'Closed'] as const;
  readonly applicationStatuses = ['All', 'Applied', 'Shortlisted', 'Interview', 'Rejected'] as const;
  readonly cmsSlugs = ['about', 'privacy', 'terms', 'cookies'] as const;

  readonly navItems: Array<{ id: AdminTab; label: string; icon: LucideIconData }> = [
    { id: 'analytics', label: 'Analytics & Leads', icon: ChartColumn },
    { id: 'inquiries', label: 'Inquiries Pipeline', icon: Inbox },
    { id: 'careers', label: 'Careers & Applicants', icon: Briefcase },
    { id: 'cms', label: 'CMS, Blog & FAQs', icon: FileText },
    { id: 'site', label: 'Site, SEO & Integrations', icon: Globe },
    { id: 'security', label: 'Security & Access', icon: Shield },
  ];

  readonly passwordStrength = computed(() => evaluatePasswordStrength(this.passwordInput()));
  readonly activeNavLabel = computed(
    () => this.navItems.find((n) => n.id === this.activeTab())?.label || 'Overview'
  );

  ngOnInit(): void {
    void this.checkSession();
  }

  async checkSession(): Promise<void> {
    this.checkingAuth.set(true);
    this.authError.set(null);
    const res = await apiFetch<AdminAuthStatus>('/api/admin/auth/status');
    this.checkingAuth.set(false);
    if (res.ok && res.data) {
      this.authStatus.set(res.data);
      setInMemoryCsrfToken(res.data.csrfToken || null);
      if (res.data.adminEmail) {
        this.emailInput = res.data.adminEmail;
      } else if (res.data.envManaged && !this.emailInput.trim()) {
        this.emailInput = 'admin@dhingalnexus.com';
      }
      if (res.data.authenticated) {
        this.loadActiveTabData();
      }
    } else {
      this.authError.set(
        res.error || 'Unable to verify Admin API status. Ensure the Express server is running.'
      );
    }
  }

  setTab(tab: AdminTab): void {
    this.activeTab.set(tab);
    this.loadActiveTabData();
  }

  changeAnalyticsRange(range: '7d' | '14d' | '30d'): void {
    this.analyticsRange.set(range);
    void this.loadAnalytics(range);
  }

  private loadActiveTabData(): void {
    if (!this.authStatus()?.authenticated) return;
    const tab = this.activeTab();
    if (tab === 'analytics') void this.loadAnalytics(this.analyticsRange());
    if (tab === 'inquiries') void this.loadInquiries();
    if (tab === 'careers') void this.loadCareers();
    if (tab === 'cms') void this.loadCms();
    if (tab === 'site') void this.loadSiteAndSeo();
    if (tab === 'security') void this.loadSecurity();
  }

  async loadAnalytics(range: '7d' | '14d' | '30d'): Promise<void> {
    this.loadingAnalytics.set(true);
    const res = await apiFetch<AnalyticsOverview>(`/api/admin/analytics?range=${range}`);
    this.loadingAnalytics.set(false);
    if (res.ok && res.data) {
      this.analytics.set(res.data);
    }
  }

  async loadInquiries(): Promise<void> {
    const params = new URLSearchParams();
    if (this.inqStatusFilter() !== 'All') params.set('status', this.inqStatusFilter());
    if (this.inqServiceFilter() !== 'All') params.set('service', this.inqServiceFilter());
    if (this.inqSearch().trim()) params.set('search', this.inqSearch().trim());
    const res = await apiFetch<{ inquiries: InquiryRecord[] }>(
      `/api/admin/inquiries?${params.toString()}`
    );
    if (res.ok && res.data) {
      this.inquiries.set(res.data.inquiries);
    }
  }

  setInqStatusFilter(status: string): void {
    this.inqStatusFilter.set(status);
    void this.loadInquiries();
  }

  setInqServiceFilter(service: string): void {
    this.inqServiceFilter.set(service);
    void this.loadInquiries();
  }

  setInqSearch(query: string): void {
    this.inqSearch.set(query);
    void this.loadInquiries();
  }

  async loadCareers(): Promise<void> {
    const params = new URLSearchParams();
    if (this.appStatusFilter() !== 'All') params.set('status', this.appStatusFilter());
    if (this.appRoleFilter() !== 'All') params.set('roleId', this.appRoleFilter());
    const res = await apiFetch<{ applications: CareerApplicationRecord[]; roles: CareerRole[] }>(
      `/api/admin/careers/applications?${params.toString()}`
    );
    if (res.ok && res.data) {
      this.applications.set(res.data.applications);
      this.roles.set(res.data.roles);
    }
  }

  setAppStatusFilter(status: string): void {
    this.appStatusFilter.set(status);
    void this.loadCareers();
  }

  setAppRoleFilter(roleId: string): void {
    this.appRoleFilter.set(roleId);
    void this.loadCareers();
  }

  async loadCms(): Promise<void> {
    const [pagesRes, blogRes, testRes, faqRes] = await Promise.all([
      apiFetch<{ pages: CmsPage[] }>('/api/admin/cms/pages'),
      apiFetch<{ posts: BlogPost[] }>('/api/admin/blog'),
      apiFetch<{ testimonials: Testimonial[] }>('/api/admin/testimonials'),
      apiFetch<{ faqs: FaqItem[] }>('/api/admin/faqs'),
    ]);
    if (pagesRes.ok && pagesRes.data) {
      this.cmsPages.set(pagesRes.data.pages);
      const current =
        pagesRes.data.pages.find((p) => p.slug === this.editingSlug()) || pagesRes.data.pages[0];
      if (current) {
        this.editingSlug.set(current.slug);
        this.pageTitle = current.title;
        this.pageSubtitle = current.subtitle;
        this.pageHtml = current.content_html;
      }
    }
    if (blogRes.ok && blogRes.data) {
      this.blogPosts.set(blogRes.data.posts);
    }
    if (testRes.ok && testRes.data) {
      this.testimonials.set(testRes.data.testimonials);
    }
    if (faqRes.ok && faqRes.data) {
      this.faqs.set(faqRes.data.faqs);
    }
  }

  async loadSiteAndSeo(): Promise<void> {
    const [bootRes, seoRes] = await Promise.all([
      apiFetch<{ settings: SiteSettings | null }>('/api/site/bootstrap'),
      apiFetch<{ seo: SeoConfig[] }>('/api/admin/seo'),
    ]);
    if (bootRes.ok && bootRes.data) {
      this.siteSettings.set(bootRes.data.settings);
    }
    if (seoRes.ok && seoRes.data) {
      this.seoConfigs.set(seoRes.data.seo);
    }
  }

  async loadSecurity(): Promise<void> {
    this.loadingSecurity.set(true);
    const res = await apiFetch<SecurityOverview>('/api/admin/security/overview');
    this.loadingSecurity.set(false);
    if (res.ok && res.data) {
      this.security.set(res.data);
    }
  }

  async handleClaimAdmin(): Promise<void> {
    this.authError.set(null);
    if (this.passwordInput() !== this.confirmClaimPassword) {
      this.authError.set('Password and confirmation do not match.');
      return;
    }
    this.authSubmitting.set(true);
    const res = await apiFetch<{
      authenticated: boolean;
      adminEmail: string;
      csrfToken: string;
      sessionToken?: string;
    }>('/api/admin/auth/claim', {
      method: 'POST',
      skipCsrf: true,
      body: JSON.stringify({ email: this.emailInput, password: this.passwordInput() }),
    });
    this.authSubmitting.set(false);

    if (!res.ok || !res.data) {
      this.authError.set(res.error || 'Could not initialize admin account.');
      return;
    }

    setInMemoryCsrfToken(res.data.csrfToken);
    setInMemorySessionToken(res.data.sessionToken || null);
    this.passwordInput.set('');
    this.confirmClaimPassword = '';
    this.authStatus.set({
      authenticated: true,
      needsInitialSetup: false,
      envManaged: false,
      adminEmail: res.data.adminEmail,
      csrfToken: res.data.csrfToken,
    });
    this.loadActiveTabData();
  }

  async handleLogin(): Promise<void> {
    this.authError.set(null);
    this.authSubmitting.set(true);
    const res = await apiFetch<{
      authenticated: boolean;
      adminEmail: string;
      csrfToken: string;
      sessionToken?: string;
    }>('/api/admin/login', {
      method: 'POST',
      skipCsrf: true,
      body: JSON.stringify({ email: this.emailInput, password: this.passwordInput() }),
    });
    this.authSubmitting.set(false);

    if (!res.ok || !res.data) {
      this.authError.set(res.error || 'Authentication failed.');
      return;
    }

    setInMemoryCsrfToken(res.data.csrfToken);
    setInMemorySessionToken(res.data.sessionToken || null);
    this.passwordInput.set('');
    const prev = this.authStatus();
    this.authStatus.set({
      authenticated: true,
      needsInitialSetup: false,
      envManaged: prev?.envManaged ?? false,
      adminEmail: res.data.adminEmail,
      csrfToken: res.data.csrfToken,
    });
    this.loadActiveTabData();
  }

  async handleSignOut(): Promise<void> {
    await apiFetch('/api/admin/logout', { method: 'POST' });
    setInMemoryCsrfToken(null);
    setInMemorySessionToken(null);
    const prev = this.authStatus();
    this.authStatus.set(prev ? { ...prev, authenticated: false, csrfToken: null } : null);
  }

  async exportInquiriesCsv(): Promise<void> {
    const sessionToken = getInMemorySessionToken();
    const res = await fetch('/api/admin/inquiries/export', {
      credentials: 'include',
      headers: {
        'X-Requested-With': 'XMLHttpRequest',
        ...(sessionToken ? { Authorization: `Bearer ${sessionToken}` } : {}),
      },
    });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'dhingal-nexus-inquiries.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  async handleInquiryStatusChange(id: string, status: InquiryStatus): Promise<void> {
    const res = await apiFetch(`/api/admin/inquiries/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      this.inquiries.update((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status } : item))
      );
      const sel = this.selectedInquiry();
      if (sel?.id === id) {
        this.selectedInquiry.set({ ...sel, status });
      }
    }
  }

  async handleApplicationStatusChange(id: string, status: ApplicationStatus): Promise<void> {
    const res = await apiFetch(`/api/admin/careers/applications/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      this.applications.update((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status } : item))
      );
    }
  }

  async handleCreateRole(): Promise<void> {
    const res = await apiFetch('/api/admin/careers/roles', {
      method: 'POST',
      body: JSON.stringify({
        title: this.newRoleTitle,
        department: this.newRoleDept,
        location: this.newRoleLoc,
        employmentType: 'Full-Time',
        summary: this.newRoleSummary,
        requirements: this.newRoleReqs,
      }),
    });
    if (res.ok) {
      this.showNewRoleForm.set(false);
      this.newRoleTitle = '';
      this.newRoleSummary = '';
      this.newRoleReqs = '';
      void this.loadCareers();
      this.cmsUpdated.emit();
    }
  }

  async handleToggleRole(role: CareerRole): Promise<void> {
    const res = await apiFetch(`/api/admin/careers/roles/${encodeURIComponent(role.id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ isOpen: role.is_open !== 1 }),
    });
    if (res.ok) {
      void this.loadCareers();
      this.cmsUpdated.emit();
    }
  }

  handleSelectCmsSlug(slug: 'about' | 'privacy' | 'terms' | 'cookies'): void {
    this.editingSlug.set(slug);
    this.cmsNotice.set(null);
    const found = this.cmsPages().find((p) => p.slug === slug);
    if (found) {
      this.pageTitle = found.title;
      this.pageSubtitle = found.subtitle;
      this.pageHtml = found.content_html;
    }
  }

  async handleSaveCmsPage(): Promise<void> {
    this.cmsNotice.set(null);
    const res = await apiFetch<{ ok: boolean; sanitizedHtml: string }>(
      `/api/admin/cms/pages/${this.editingSlug()}`,
      {
        method: 'PUT',
        body: JSON.stringify({
          title: this.pageTitle,
          subtitle: this.pageSubtitle,
          contentHtml: this.pageHtml,
        }),
      }
    );
    if (res.ok && res.data) {
      this.pageHtml = res.data.sanitizedHtml;
      this.cmsNotice.set('Page saved and HTML sanitized against XSS.');
      void this.loadCms();
      this.cmsUpdated.emit();
    } else {
      this.cmsNotice.set(res.error || 'Could not save CMS page.');
    }
  }

  startEditPost(post: BlogPost | 'new'): void {
    this.cmsNotice.set(null);
    if (post === 'new') {
      this.editingPostId.set('new');
      this.postTitle = '';
      this.postSlug = '';
      this.postExcerpt = '';
      this.postCategory = 'Enterprise AI';
      this.postAuthor = 'Jigar Panchal';
      this.postReadTime = '5 min read';
      this.postCover = '/src/assets/images/blog_insight_cover_1795782942455.jpg';
      this.postHtml = '<h2>Overview</h2><p>Write your engineering note here.</p>';
      this.postPublished = true;
      return;
    }
    this.editingPostId.set(post.id);
    this.postTitle = post.title;
    this.postSlug = post.slug;
    this.postExcerpt = post.excerpt;
    this.postCategory = post.category;
    this.postAuthor = post.author;
    this.postReadTime = post.read_time;
    this.postCover = post.cover_image;
    this.postHtml = post.content_html;
    this.postPublished = post.published === 1;
  }

  async handleSavePost(): Promise<void> {
    this.cmsNotice.set(null);
    const id = this.editingPostId();
    const isNew = id === 'new';
    const url = isNew ? '/api/admin/blog' : `/api/admin/blog/${encodeURIComponent(id || '')}`;
    const res = await apiFetch<{ ok: boolean; sanitizedHtml: string }>(url, {
      method: isNew ? 'POST' : 'PUT',
      body: JSON.stringify({
        title: this.postTitle,
        slug: this.postSlug,
        excerpt: this.postExcerpt,
        category: this.postCategory,
        author: this.postAuthor,
        readTime: this.postReadTime,
        coverImage: this.postCover,
        contentHtml: this.postHtml,
        published: this.postPublished,
      }),
    });
    if (res.ok && res.data) {
      this.postHtml = res.data.sanitizedHtml;
      this.cmsNotice.set('Article saved and sanitized on server & client.');
      this.editingPostId.set(null);
      void this.loadCms();
      this.cmsUpdated.emit();
    } else {
      this.cmsNotice.set(res.error || 'Failed to save article.');
    }
  }

  async handleDeletePost(id: string): Promise<void> {
    const res = await apiFetch(`/api/admin/blog/${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (res.ok) {
      if (this.editingPostId() === id) this.editingPostId.set(null);
      void this.loadCms();
      this.cmsUpdated.emit();
    }
  }

  startEditTestimonial(item: Testimonial | 'new'): void {
    this.cmsNotice.set(null);
    if (item === 'new') {
      this.editingTestId.set('new');
      this.testClientName = '';
      this.testRole = '';
      this.testCompany = '';
      this.testQuote = '';
      this.testMetric = '';
      this.testTag = 'Enterprise RAG';
      this.testOrder = String(this.testimonials().length + 1);
      this.testPublished = true;
      return;
    }
    this.editingTestId.set(item.id);
    this.testClientName = item.client_name;
    this.testRole = item.role;
    this.testCompany = item.company;
    this.testQuote = item.quote;
    this.testMetric = item.metric_outcome;
    this.testTag = item.service_tag;
    this.testOrder = String(item.sort_order);
    this.testPublished = item.published === 1;
  }

  async handleSaveTestimonial(): Promise<void> {
    this.cmsNotice.set(null);
    const id = this.editingTestId();
    const isNew = id === 'new';
    const url = isNew
      ? '/api/admin/testimonials'
      : `/api/admin/testimonials/${encodeURIComponent(id || '')}`;
    const res = await apiFetch(url, {
      method: isNew ? 'POST' : 'PUT',
      body: JSON.stringify({
        clientName: this.testClientName,
        role: this.testRole,
        company: this.testCompany,
        quote: this.testQuote,
        metricOutcome: this.testMetric,
        serviceTag: this.testTag,
        published: this.testPublished,
        sortOrder: Math.max(0, Number.parseInt(this.testOrder, 10) || 0),
      }),
    });
    if (res.ok) {
      this.editingTestId.set(null);
      this.cmsNotice.set('Client testimonial saved.');
      void this.loadCms();
      this.cmsUpdated.emit();
    } else {
      this.cmsNotice.set(res.error || 'Could not save testimonial.');
    }
  }

  async handleDeleteTestimonial(id: string): Promise<void> {
    const res = await apiFetch(`/api/admin/testimonials/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      if (this.editingTestId() === id) this.editingTestId.set(null);
      void this.loadCms();
      this.cmsUpdated.emit();
    }
  }

  startEditFaq(item: FaqItem | 'new'): void {
    this.cmsNotice.set(null);
    if (item === 'new') {
      this.editingFaqId.set('new');
      this.faqQuestion = '';
      this.faqAnswer = '';
      this.faqCategory = 'AI & RAG';
      this.faqOrder = String(this.faqs().length + 1);
      this.faqPublished = true;
      return;
    }
    this.editingFaqId.set(item.id);
    this.faqQuestion = item.question;
    this.faqAnswer = item.answer;
    this.faqCategory = item.category;
    this.faqOrder = String(item.sort_order);
    this.faqPublished = item.published === 1;
  }

  async handleSaveFaq(): Promise<void> {
    this.cmsNotice.set(null);
    const id = this.editingFaqId();
    const isNew = id === 'new';
    const url = isNew ? '/api/admin/faqs' : `/api/admin/faqs/${encodeURIComponent(id || '')}`;
    const res = await apiFetch(url, {
      method: isNew ? 'POST' : 'PUT',
      body: JSON.stringify({
        question: this.faqQuestion,
        answer: this.faqAnswer,
        category: this.faqCategory,
        published: this.faqPublished,
        sortOrder: Math.max(0, Number.parseInt(this.faqOrder, 10) || 0),
      }),
    });
    if (res.ok) {
      this.editingFaqId.set(null);
      this.cmsNotice.set('FAQ item saved.');
      void this.loadCms();
      this.cmsUpdated.emit();
    } else {
      this.cmsNotice.set(res.error || 'Could not save FAQ.');
    }
  }

  async handleDeleteFaq(id: string): Promise<void> {
    const res = await apiFetch(`/api/admin/faqs/${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (res.ok) {
      if (this.editingFaqId() === id) this.editingFaqId.set(null);
      void this.loadCms();
      this.cmsUpdated.emit();
    }
  }

  safeHref(url: string): string | null {
    return safeExternalHref(url);
  }

  formatDate(iso: string): string {
    return new Date(iso).toLocaleDateString();
  }
}
