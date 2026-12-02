import { Component, computed, input, output } from '@angular/core';
import { LucideAngularModule, Mail } from 'lucide-angular';
import type { CmsPage, PublicRoute, SiteSettings } from '../../types.ts';
import { SanitizedHtmlComponent } from '../components/sanitized-html.component.ts';

@Component({
  selector: 'app-about-page',
  standalone: true,
  imports: [LucideAngularModule, SanitizedHtmlComponent],
  template: `
    <div class="mx-auto max-w-5xl px-6 py-16">
      <p class="text-xs font-semibold tracking-wide text-[#1D4ED8]">About Dhingal Nexus</p>
      <h1 class="mt-2 font-display text-4xl font-bold tracking-tight text-[#0B1120] [text-wrap:balance]">
        {{ page()?.title || 'Engineering Intelligent Systems from Ahmedabad to Global Warehouses' }}
      </h1>
      <p class="mt-4 max-w-3xl text-base leading-relaxed text-slate-600">
        {{
          page()?.subtitle ||
            'Dhingal Nexus builds production AI agents, private RAG infrastructure, Geek+ robotics orchestration, and high-throughput e-commerce platforms.'
        }}
      </p>

      <div class="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div class="rounded-xl border border-slate-200 bg-white p-8 lg:col-span-8">
          @if (page()) {
            <app-sanitized-html [html]="page()!.content_html"></app-sanitized-html>
          } @else if (error()) {
            <div class="space-y-3">
              <p class="text-sm font-medium text-red-700">{{ error() }}</p>
              <button
                type="button"
                (click)="retry.emit()"
                class="cursor-pointer rounded-lg bg-[#0B1120] px-4 py-2 text-xs font-medium text-white hover:bg-[#1D4ED8]"
              >
                Retry Loading Content
              </button>
            </div>
          } @else if (loading()) {
            <p class="text-sm text-slate-500">Loading company profile...</p>
          } @else {
            <p class="text-sm text-slate-500">Company profile content is currently unavailable.</p>
          }
        </div>

        <aside class="space-y-6 lg:col-span-4">
          <div class="rounded-xl border border-slate-200 bg-white p-6">
            <div class="flex items-center gap-2 text-sm font-semibold text-[#0B1120]">
              <lucide-icon [img]="MailIcon" class="h-4 w-4 text-[#1D4ED8]" [size]="16"></lucide-icon>
              <span>Engineering Desk</span>
            </div>
            <p class="mt-3 text-xs leading-relaxed text-slate-600">
              Reach our principal engineering team directly for architecture reviews, robotics
              integrations, or enterprise AI builds.
            </p>
            <div class="mt-4 border-t border-slate-100 pt-4 text-xs text-slate-600">
              <span class="block text-[11px] font-semibold text-slate-400">Email</span>
              <a
                [href]="'mailto:' + email()"
                class="mt-1 inline-block font-medium text-[#0B1120] hover:text-[#1D4ED8] hover:underline"
              >
                {{ email() }}
              </a>
            </div>
          </div>

          <div class="rounded-xl border border-slate-200 bg-[#0B1120] p-6 text-white">
            <p class="font-display text-lg font-bold">Work With Our Team</p>
            <p class="mt-2 text-xs leading-relaxed text-slate-300">
              Explore open engineering positions or visit our Contact page for our interactive office
              map and discovery booking.
            </p>
            <div class="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                (click)="navigate.emit('hire-us')"
                class="cursor-pointer rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-medium text-white hover:bg-blue-600"
              >
                Hire Our Team
              </button>
              <button
                type="button"
                (click)="navigate.emit('careers')"
                class="cursor-pointer rounded-lg border border-slate-700 px-4 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800"
              >
                View Open Roles
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  `,
})
export class AboutPageComponent {
  readonly MailIcon = Mail;

  readonly page = input<CmsPage | undefined>(undefined);
  readonly settings = input<SiteSettings | null>(null);
  readonly loading = input<boolean>(false);
  readonly error = input<string | null>(null);
  readonly navigate = output<PublicRoute>();
  readonly retry = output<void>();

  readonly email = computed(() => this.settings()?.contact_email || 'contact@dhingalnexus.com');
}
