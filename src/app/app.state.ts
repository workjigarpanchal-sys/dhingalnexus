import { Injectable, signal } from '@angular/core';
import {
  apiFetch,
  getCookieConsent,
  saveCookieConsent,
  trackPageView,
} from '../lib/security.ts';
import type {
  AnchorTarget,
  BlogPost,
  CareerRole,
  CmsPage,
  CookieConsentState,
  FaqItem,
  PublicRoute,
  SeoConfig,
  SiteSettings,
  Testimonial,
} from '../types.ts';

interface BootstrapResponse {
  settings: SiteSettings | null;
  seo: SeoConfig[];
  testimonials: Testimonial[];
  faqs: FaqItem[];
  pages: CmsPage[];
  posts: BlogPost[];
  roles: CareerRole[];
}

const VALID_ROUTES: PublicRoute[] = [
  'home',
  'services',
  'about',
  'insights',
  'careers',
  'hire-us',
  'contact',
  'privacy',
  'terms',
  'cookies',
  'admin',
];

function resolveRouteFromLocation(): PublicRoute {
  if (typeof window === 'undefined') return 'home';

  const rawHash = window.location.hash.replace(/^#\/?/, '').split('?')[0].trim().toLowerCase();
  if (rawHash) {
    const hashBase = rawHash.split('/')[0];
    if (VALID_ROUTES.includes(hashBase as PublicRoute)) {
      return hashBase as PublicRoute;
    }
  }

  const rawPath = window.location.pathname
    .replace(/^\/+|\/+$/g, '')
    .trim()
    .toLowerCase();
  if (rawPath) {
    const pathBase = rawPath.split('/')[0];
    if (VALID_ROUTES.includes(pathBase as PublicRoute)) {
      return pathBase as PublicRoute;
    }
  }

  return 'home';
}

@Injectable({ providedIn: 'root' })
export class AppStateService {
  readonly route = signal<PublicRoute>(resolveRouteFromLocation());
  readonly prefillService = signal<string | undefined>(undefined);
  readonly selectedPost = signal<BlogPost | null>(null);

  readonly settings = signal<SiteSettings | null>(null);
  readonly seoConfigs = signal<SeoConfig[]>([]);
  readonly testimonials = signal<Testimonial[]>([]);
  readonly faqs = signal<FaqItem[]>([]);
  readonly pages = signal<CmsPage[]>([]);
  readonly posts = signal<BlogPost[]>([]);
  readonly roles = signal<CareerRole[]>([]);

  readonly contentLoading = signal<boolean>(true);
  readonly contentError = signal<string | null>(null);

  readonly cookieConsent = signal<CookieConsentState>(getCookieConsent());
  readonly cookieModalOpen = signal<boolean>(false);

  private listenersBound = false;

  init(): void {
    if (!this.listenersBound && typeof window !== 'undefined') {
      this.listenersBound = true;
      const syncFromLocation = () => {
        this.route.set(resolveRouteFromLocation());
        this.syncSeoTags();
        this.trackCurrentRoute();
      };
      window.addEventListener('hashchange', syncFromLocation);
      window.addEventListener('popstate', syncFromLocation);
    }
    void this.loadPublicContent();
    this.syncSeoTags();
    this.trackCurrentRoute();
  }

  async loadPublicContent(): Promise<void> {
    this.contentLoading.set(true);
    this.contentError.set(null);

    let res = await apiFetch<BootstrapResponse>('/api/site/bootstrap');
    if (!res.ok) {
      await new Promise((resolve) => setTimeout(resolve, 450));
      res = await apiFetch<BootstrapResponse>('/api/site/bootstrap');
    }

    if (res.ok && res.data) {
      this.settings.set(res.data.settings);
      this.seoConfigs.set(res.data.seo || []);
      this.testimonials.set(res.data.testimonials || []);
      this.faqs.set(res.data.faqs || []);
      this.pages.set(res.data.pages || []);
      this.posts.set(res.data.posts || []);
      this.roles.set(res.data.roles || []);
    }

    // Defensive fallback if bootstrap failed or omitted any CMS/blog/career collections
    if (!res.ok || this.pages().length === 0 || this.posts().length === 0 || this.roles().length === 0) {
      const [pagesRes, postsRes, rolesRes] = await Promise.all([
        this.pages().length === 0 ? apiFetch<{ pages: CmsPage[] }>('/api/cms/pages') : Promise.resolve(null),
        this.posts().length === 0 ? apiFetch<{ posts: BlogPost[] }>('/api/blog') : Promise.resolve(null),
        this.roles().length === 0 ? apiFetch<{ roles: CareerRole[] }>('/api/careers') : Promise.resolve(null),
      ]);

      if (pagesRes?.ok && pagesRes.data?.pages) {
        this.pages.set(pagesRes.data.pages);
      }
      if (postsRes?.ok && postsRes.data?.posts) {
        this.posts.set(postsRes.data.posts);
      }
      if (rolesRes?.ok && rolesRes.data?.roles) {
        this.roles.set(rolesRes.data.roles);
      }

      if (!res.ok && !pagesRes?.ok && !postsRes?.ok && !rolesRes?.ok) {
        this.contentError.set(
          res.error || 'Unable to load site content from the server. Ensure the backend server is running.'
        );
      }
    }

    this.contentLoading.set(false);
    this.syncSeoTags();
  }

  navigate(nextRoute: PublicRoute, service?: string): void {
    this.prefillService.set(service);
    if (nextRoute !== 'insights') {
      this.selectedPost.set(null);
    }
    this.route.set(nextRoute);
    if (typeof window !== 'undefined') {
      const targetPath = nextRoute === 'home' ? '/' : `/${nextRoute}`;
      try {
        window.history.pushState({ route: nextRoute }, '', targetPath);
      } catch {
        window.location.hash = nextRoute === 'home' ? '' : `#/${nextRoute}`;
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    this.syncSeoTags();
    this.trackCurrentRoute();
  }

  navigateToAnchor(anchorId: AnchorTarget): void {
    const scrollToTarget = () => {
      if (anchorId === 'top') {
        if (typeof window !== 'undefined') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        return;
      }
      if (typeof document === 'undefined') return;
      const el = document.getElementById(anchorId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      if (anchorId === 'services') {
        this.navigate('services');
      } else if (anchorId === 'blog') {
        this.navigate('insights');
      } else if (anchorId === 'contact') {
        this.navigate('contact');
      }
    };

    const nextUrl = anchorId === 'top' ? '/' : `/#${anchorId}`;
    if (this.route() !== 'home') {
      this.selectedPost.set(null);
      this.route.set('home');
      if (typeof window !== 'undefined') {
        try {
          window.history.pushState({ route: 'home' }, '', nextUrl);
        } catch {
          window.location.hash = anchorId === 'top' ? '' : `#${anchorId}`;
        }
      }
      this.syncSeoTags();
      this.trackCurrentRoute();
      setTimeout(scrollToTarget, 60);
    } else {
      if (typeof window !== 'undefined') {
        try {
          window.history.replaceState({ route: 'home' }, '', nextUrl);
        } catch {
          // Ignore history restriction
        }
      }
      scrollToTarget();
    }
  }

  selectPost(post: BlogPost | null): void {
    this.selectedPost.set(post);
    this.syncSeoTags();
    this.trackCurrentRoute();
  }

  openPostFromHome(post: BlogPost): void {
    this.selectedPost.set(post);
    this.navigate('insights');
  }

  saveConsent(choice: 'analytics' | 'essential'): void {
    saveCookieConsent(choice);
    this.cookieConsent.set(choice);
    this.trackCurrentRoute();
  }

  getCmsPage(slug: CmsPage['slug']): CmsPage | undefined {
    return this.pages().find((p) => p.slug === slug);
  }

  private syncSeoTags(): void {
    if (typeof document === 'undefined') return;
    const currentRoute = this.route();
    if (currentRoute === 'admin') {
      document.title = 'Admin Console | Dhingal Nexus';
      return;
    }

    const post = this.selectedPost();
    const s = this.settings();
    const activeSeo = this.seoConfigs().find((c) => c.route_key === currentRoute);
    const brandName = s?.brand_name || 'Dhingal Nexus';

    const title =
      currentRoute === 'insights' && post
        ? `${post.title} | ${brandName}`
        : activeSeo?.meta_title || `${brandName} — Enterprise AI & Engineering`;
    const description =
      currentRoute === 'insights' && post
        ? post.excerpt
        : activeSeo?.meta_description ||
          'Autonomous AI agents, RAG pipelines, Geek+ robotics integration, and full-stack commerce engineering.';
    const ogTitle =
      currentRoute === 'insights' && post ? post.title : activeSeo?.og_title || title;
    const ogDesc =
      currentRoute === 'insights' && post
        ? post.excerpt
        : activeSeo?.og_description || description;

    document.title = title;

    const setMetaTag = (attr: 'name' | 'property', key: string, content: string) => {
      let el = document.querySelector(`meta[${attr}="${key}"]`);
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, key);
        document.head.appendChild(el);
      }
      el.setAttribute('content', content);
    };

    setMetaTag('name', 'description', description);
    setMetaTag('property', 'og:title', ogTitle);
    setMetaTag('property', 'og:description', ogDesc);
  }

  private trackCurrentRoute(): void {
    const currentRoute = this.route();
    if (currentRoute === 'admin') return;
    const post = this.selectedPost();

    const mapMeta: Record<
      Exclude<PublicRoute, 'admin'>,
      { path: string; title: string; type: 'pageview' | 'career_view' | 'service_view' | 'blog_view' }
    > = {
      home: { path: '/', title: 'Home', type: 'pageview' },
      services: { path: '/services', title: 'What We Do & Industries', type: 'service_view' },
      about: { path: '/about', title: 'About Dhingal Nexus', type: 'pageview' },
      insights: {
        path: post ? `/insights/${post.slug}` : '/insights',
        title: post ? post.title : 'Engineering Blog',
        type: 'blog_view',
      },
      careers: { path: '/careers', title: 'Careers at Dhingal Nexus', type: 'career_view' },
      'hire-us': { path: '/hire-us', title: 'Hire Us | Dhingal Nexus', type: 'pageview' },
      contact: { path: '/contact', title: 'Contact & Office Map', type: 'pageview' },
      privacy: { path: '/privacy', title: 'Legal & Privacy Policy', type: 'pageview' },
      terms: { path: '/terms', title: 'Terms & Conditions', type: 'pageview' },
      cookies: { path: '/cookies', title: 'Cookie Policy', type: 'pageview' },
    };

    const meta = mapMeta[currentRoute];
    void trackPageView({
      path: meta.path,
      pageTitle: meta.title,
      eventType: meta.type,
      consent: this.cookieConsent(),
    });
  }
}
