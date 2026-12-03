import { Component, inject, OnInit } from '@angular/core';
import { AdminDashboardComponent } from './admin/admin-dashboard.component.ts';
import { AppStateService } from './app.state.ts';
import { CookieBannerComponent } from './components/cookie-banner.component.ts';
import { FooterComponent } from './components/footer.component.ts';
import { NavbarComponent } from './components/navbar.component.ts';
import { AboutPageComponent } from './pages/about-page.component.ts';
import { CareersPageComponent } from './pages/careers-page.component.ts';
import { ContactPageComponent } from './pages/contact-page.component.ts';
import { HireUsPageComponent } from './pages/hire-us-page.component.ts';
import { HomePageComponent } from './pages/home-page.component.ts';
import { InsightsPageComponent } from './pages/insights-page.component.ts';
import { LegalPageComponent } from './pages/legal-page.component.ts';
import { ServicesPageComponent } from './pages/services-page.component.ts';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    AdminDashboardComponent,
    CookieBannerComponent,
    FooterComponent,
    NavbarComponent,
    HomePageComponent,
    ServicesPageComponent,
    AboutPageComponent,
    InsightsPageComponent,
    CareersPageComponent,
    HireUsPageComponent,
    ContactPageComponent,
    LegalPageComponent,
  ],
  template: `
    @if (state.route() === 'admin') {
      <app-admin-dashboard
        (exitToSite)="state.navigate('home')"
        (cmsUpdated)="state.loadPublicContent()"
      ></app-admin-dashboard>
    } @else {
      <div class="flex min-h-screen flex-col bg-[#F8FAFC] text-[#0B1120]">
        <app-navbar
          [currentRoute]="state.route()"
          [settings]="state.settings()"
          (navigate)="state.navigate($event.route, $event.service)"
          (anchorNavigate)="state.navigateToAnchor($event)"
        ></app-navbar>

        <main class="flex-1 pt-16">
          @switch (state.route()) {
            @case ('home') {
              <app-home-page
                [posts]="state.posts()"
                [testimonials]="state.testimonials()"
                [faqs]="state.faqs()"
                [settings]="state.settings()"
                (navigate)="state.navigate($event.route, $event.service)"
                (openPost)="state.openPostFromHome($event)"
              ></app-home-page>
            }
            @case ('services') {
              <app-services-page
                (navigate)="state.navigate($event.route, $event.service)"
              ></app-services-page>
            }
            @case ('about') {
              <app-about-page
                [page]="state.getCmsPage('about')"
                [settings]="state.settings()"
                [loading]="state.contentLoading()"
                [error]="state.contentError()"
                (retry)="state.loadPublicContent()"
                (navigate)="state.navigate($event)"
              ></app-about-page>
            }
            @case ('insights') {
              <app-insights-page
                [posts]="state.posts()"
                [selectedPost]="state.selectedPost()"
                [loading]="state.contentLoading()"
                [error]="state.contentError()"
                (retry)="state.loadPublicContent()"
                (selectPost)="state.selectPost($event)"
              ></app-insights-page>
            }
            @case ('careers') {
              <app-careers-page
                [roles]="state.roles()"
                [loading]="state.contentLoading()"
                [loadError]="state.contentError()"
                (retry)="state.loadPublicContent()"
              ></app-careers-page>
            }
            @case ('hire-us') {
              <app-hire-us-page
                [initialService]="state.prefillService()"
                [settings]="state.settings()"
                (navigate)="state.navigate($event.route, $event.service)"
              ></app-hire-us-page>
            }
            @case ('contact') {
              <app-contact-page
                [initialService]="state.prefillService()"
                [settings]="state.settings()"
              ></app-contact-page>
            }
            @case ('privacy') {
              <app-legal-page
                [page]="state.getCmsPage('privacy')"
                [loading]="state.contentLoading()"
                [error]="state.contentError()"
                (retry)="state.loadPublicContent()"
              ></app-legal-page>
            }
            @case ('terms') {
              <app-legal-page
                [page]="state.getCmsPage('terms')"
                [loading]="state.contentLoading()"
                [error]="state.contentError()"
                (retry)="state.loadPublicContent()"
              ></app-legal-page>
            }
            @case ('cookies') {
              <app-legal-page
                [page]="state.getCmsPage('cookies')"
                [loading]="state.contentLoading()"
                [error]="state.contentError()"
                (retry)="state.loadPublicContent()"
              ></app-legal-page>
            }
          }
        </main>

        <app-footer
          [settings]="state.settings()"
          (navigate)="state.navigate($event)"
          (anchorNavigate)="state.navigateToAnchor($event)"
          (openCookieSettings)="state.cookieModalOpen.set(true)"
        ></app-footer>

        <app-cookie-banner
          [consent]="state.cookieConsent()"
          [modalOpen]="state.cookieModalOpen()"
          (openModal)="state.cookieModalOpen.set(true)"
          (closeModal)="state.cookieModalOpen.set(false)"
          (saveConsent)="state.saveConsent($event)"
          (navigate)="state.navigate($event)"
        ></app-cookie-banner>
      </div>
    }
  `,
})
export class AppComponent implements OnInit {
  readonly state = inject(AppStateService);

  ngOnInit(): void {
    this.state.init();
  }
}
