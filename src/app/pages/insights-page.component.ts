import { Component, computed, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ArrowRight, LucideAngularModule, Search } from 'lucide-angular';
import type { BlogPost } from '../../types.ts';
import { ResilientImageComponent } from '../components/resilient-image.component.ts';
import { SanitizedHtmlComponent } from '../components/sanitized-html.component.ts';

@Component({
  selector: 'app-insights-page',
  standalone: true,
  imports: [FormsModule, LucideAngularModule, ResilientImageComponent, SanitizedHtmlComponent],
  template: `
    @if (selectedPost()) {
      <article class="mx-auto max-w-4xl px-6 py-16">
        <button
          type="button"
          (click)="selectPost.emit(null)"
          class="cursor-pointer text-xs font-semibold text-[#1D4ED8] hover:underline"
        >
          ← Back to all blog articles
        </button>

        <div class="mt-6 flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <span class="font-semibold text-[#0B1120]">{{ selectedPost()!.category }}</span>
          <span aria-hidden="true">·</span>
          <span>{{ selectedPost()!.read_time }}</span>
          <span aria-hidden="true">·</span>
          <span>By {{ selectedPost()!.author }}</span>
          <span aria-hidden="true">·</span>
          <span class="tabular-nums">{{ formatDate(selectedPost()!.created_at) }}</span>
        </div>

        <h1 class="mt-3 font-display text-3xl font-bold tracking-tight text-[#0B1120] sm:text-4xl [text-wrap:balance]">
          {{ selectedPost()!.title }}
        </h1>
        <p class="mt-4 text-base leading-relaxed text-slate-600">{{ selectedPost()!.excerpt }}</p>

        <div class="mt-8 h-64 overflow-hidden rounded-xl border border-slate-200 sm:h-80">
          <app-resilient-image
            [src]="selectedPost()!.cover_image"
            [alt]="selectedPost()!.title"
            imgClass="h-full w-full object-cover"
          ></app-resilient-image>
        </div>

        <div class="mt-10 rounded-xl border border-slate-200 bg-white p-8 sm:p-10">
          <app-sanitized-html [html]="selectedPost()!.content_html"></app-sanitized-html>
        </div>
      </article>
    } @else {
      <div class="mx-auto max-w-6xl px-6 py-16">
        <div class="flex flex-col justify-between gap-6 border-b border-slate-200 pb-8 md:flex-row md:items-end">
          <div>
            <p class="text-xs font-semibold tracking-wide text-[#1D4ED8]">Engineering Blog</p>
            <h1 class="mt-2 font-display text-4xl font-bold tracking-tight text-[#0B1120]">
              Technical Articles &amp; Architecture Notes
            </h1>
          </div>

          <div class="relative w-full md:w-72">
            <lucide-icon
              [img]="SearchIcon"
              class="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
              [size]="16"
            ></lucide-icon>
            <input
              type="search"
              [ngModel]="query()"
              (ngModelChange)="query.set($event)"
              placeholder="Search articles..."
              class="w-full rounded-lg border border-slate-200 bg-white py-2 pr-3 pl-9 text-sm text-[#0B1120] placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none"
            />
          </div>
        </div>

        <div class="mt-6 flex w-fit flex-wrap items-center gap-1.5 rounded-lg bg-slate-100 p-1">
          @for (cat of categories; track cat) {
            <button
              type="button"
              (click)="category.set(cat)"
              [class]="
                'cursor-pointer whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ' +
                (category() === cat
                  ? 'bg-white text-[#0B1120] shadow-sm'
                  : 'text-slate-600 hover:text-[#0B1120]')
              "
            >
              {{ cat }}
            </button>
          }
        </div>

        @if (error() && posts().length === 0) {
          <div class="mt-12 rounded-xl border border-red-200 bg-red-50 p-10 text-center">
            <p class="text-sm font-medium text-red-800">{{ error() }}</p>
            <button
              type="button"
              (click)="retry.emit()"
              class="mt-3 cursor-pointer rounded-lg bg-[#0B1120] px-4 py-2 text-xs font-medium text-white hover:bg-[#1D4ED8]"
            >
              Retry Loading Articles
            </button>
          </div>
        } @else if (loading() && posts().length === 0) {
          <div class="mt-12 rounded-xl border border-slate-200 bg-white p-12 text-center">
            <p class="text-sm text-slate-500">Loading engineering articles...</p>
          </div>
        } @else if (filtered().length === 0) {
          <div class="mt-12 rounded-xl border border-slate-200 bg-white p-12 text-center">
            <p class="text-sm font-medium text-[#0B1120]">No matching articles found.</p>
            <button
              type="button"
              (click)="resetFilters()"
              class="mt-3 cursor-pointer text-xs font-semibold text-[#1D4ED8] hover:underline"
            >
              Reset filters
            </button>
          </div>
        } @else {
          <div class="mt-10 grid grid-cols-1 gap-8 md:grid-cols-2">
            @for (post of filtered(); track post.id) {
              <article class="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white">
                <div class="h-48 border-b border-slate-200">
                  <app-resilient-image
                    [src]="post.cover_image"
                    [alt]="post.title"
                    imgClass="h-full w-full object-cover"
                  ></app-resilient-image>
                </div>
                <div class="flex flex-1 flex-col justify-between p-6">
                  <div>
                    <div class="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span class="font-semibold text-[#0B1120]">{{ post.category }}</span>
                      <span aria-hidden="true">·</span>
                      <span>{{ post.read_time }}</span>
                      <span aria-hidden="true">·</span>
                      <span>{{ post.author }}</span>
                    </div>
                    <h2 class="mt-2.5 font-display text-xl font-bold text-[#0B1120]">
                      {{ post.title }}
                    </h2>
                    <p class="mt-2 text-sm leading-relaxed text-slate-600">{{ post.excerpt }}</p>
                  </div>
                  <div class="mt-6 border-t border-slate-100 pt-4">
                    <button
                      type="button"
                      (click)="selectPost.emit(post)"
                      class="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] hover:underline"
                    >
                      Read article
                      <lucide-icon [img]="ArrowRightIcon" class="h-3.5 w-3.5" [size]="14"></lucide-icon>
                    </button>
                  </div>
                </div>
              </article>
            }
          </div>
        }
      </div>
    }
  `,
})
export class InsightsPageComponent {
  readonly ArrowRightIcon = ArrowRight;
  readonly SearchIcon = Search;

  readonly posts = input.required<BlogPost[]>();
  readonly selectedPost = input<BlogPost | null>(null);
  readonly loading = input<boolean>(false);
  readonly error = input<string | null>(null);
  readonly selectPost = output<BlogPost | null>();
  readonly retry = output<void>();

  readonly categories = ['All', 'Robotics', 'Enterprise AI', 'AI Agents', 'Commerce', 'Security'];
  readonly category = signal('All');
  readonly query = signal('');

  readonly filtered = computed(() => {
    const cat = this.category();
    const q = this.query().trim().toLowerCase();
    return this.posts().filter((p) => {
      const catOk = cat === 'All' || p.category === cat;
      const qOk =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.excerpt.toLowerCase().includes(q) ||
        p.author.toLowerCase().includes(q);
      return catOk && qOk;
    });
  });

  resetFilters(): void {
    this.category.set('All');
    this.query.set('');
  }

  formatDate(iso: string): string {
    return new Date(iso).toLocaleDateString();
  }
}
