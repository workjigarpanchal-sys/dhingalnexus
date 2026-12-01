import { Component, computed, input, output } from '@angular/core';
import { LucideAngularModule, MapPin } from 'lucide-angular';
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
          } @else {
            <p class="text-sm text-slate-500">Loading company profile...</p>
          }
        </div>

        <aside class="space-y-6 lg:col-span-4">
          <div class="rounded-xl border border-slate-200 bg-white p-6">
            <div class="flex items-center gap-2 text-sm font-semibold text-[#0B1120]">
              <lucide-icon [img]="MapPinIcon" class="h-4 w-4 text-[#1D4ED8]" [size]="16"></lucide-icon>
              <span>Ahmedabad Engineering Hub</span>
            </div>
            <p class="mt-3 text-sm leading-relaxed text-slate-600">{{ address() }}</p>
            <div class="mt-4 space-y-2 border-t border-slate-100 pt-4 font-mono text-xs text-slate-600 tabular-nums">
              <div class="flex justify-between">
                <span class="text-slate-400">Latitude</span>
                <span>{{ latFormatted() }}° N</span>
              </div>
              <div class="flex justify-between">
                <span class="text-slate-400">Longitude</span>
                <span>{{ lngFormatted() }}° E</span>
              </div>
              <div class="flex justify-between">
                <span class="text-slate-400">Contact</span>
                <span>{{ email() }}</span>
              </div>
            </div>
          </div>

          <div class="rounded-xl border border-slate-200 bg-[#0B1120] p-6 text-white">
            <p class="font-display text-lg font-bold">Work With Our Team</p>
            <p class="mt-2 text-xs leading-relaxed text-slate-300">
              Explore open engineering positions in Ahmedabad or start a technical discovery engagement.
            </p>
            <div class="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                (click)="navigate.emit('contact')"
                class="cursor-pointer rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-medium text-white hover:bg-blue-600"
              >
                Hire Dhingal Nexus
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
  readonly MapPinIcon = MapPin;

  readonly page = input<CmsPage | undefined>(undefined);
  readonly settings = input<SiteSettings | null>(null);
  readonly navigate = output<PublicRoute>();

  readonly address = computed(
    () =>
      this.settings()?.office_address ||
      'TNTC (The Nikol Trade Center), Virat Nagar Rd, near Kanba Hospital, Nikol, Ahmedabad, Gujarat 380049, India'
  );
  readonly latFormatted = computed(() => (this.settings()?.latitude ?? 23.033).toFixed(4));
  readonly lngFormatted = computed(() => (this.settings()?.longitude ?? 72.6681).toFixed(4));
  readonly email = computed(() => this.settings()?.contact_email || 'contact@dhingalnexus.com');
}
