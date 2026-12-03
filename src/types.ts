export type PublicRoute =
  | 'home'
  | 'services'
  | 'about'
  | 'insights'
  | 'careers'
  | 'hire-us'
  | 'contact'
  | 'privacy'
  | 'terms'
  | 'cookies'
  | 'admin';

export type AnchorTarget = 'top' | 'services' | 'expertise' | 'faqs' | 'blog' | 'contact';

export type CookieConsentState = 'undecided' | 'essential' | 'analytics';

export interface CmsPage {
  slug: 'about' | 'privacy' | 'terms' | 'cookies';
  title: string;
  subtitle: string;
  content_html: string;
  updated_at: string;
  updated_by?: string;
}

export interface BlogPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  category: 'AI Agents' | 'Enterprise AI' | 'Robotics' | 'Commerce' | 'Security';
  author: string;
  read_time: string;
  cover_image: string;
  content_html: string;
  published: number;
  created_at: string;
  updated_at: string;
}

export interface CareerRole {
  id: string;
  title: string;
  department: string;
  location: string;
  employment_type: string;
  summary: string;
  requirements: string;
  is_open: number;
  created_at: string;
}

export type InquiryStatus = 'New' | 'In Review' | 'Contacted' | 'Closed';

export interface InquiryRecord {
  id: string;
  name: string;
  email: string;
  company: string;
  service_interest: string;
  budget_range: string;
  message: string;
  source: string;
  status: InquiryStatus;
  created_at: string;
}

export type ApplicationStatus = 'Applied' | 'Shortlisted' | 'Interview' | 'Rejected';

export interface CareerApplicationRecord {
  id: string;
  role_id: string;
  role_title: string;
  applicant_name: string;
  applicant_email: string;
  phone: string;
  portfolio_url: string;
  resume_url: string;
  cover_note: string;
  status: ApplicationStatus;
  created_at: string;
}

export interface AnalyticsOverview {
  range: '7d' | '14d' | '30d';
  summary: {
    totalViews: number;
    uniqueSessions: number;
    careerViews: number;
    rangeInquiries: number;
    allTimeInquiries: number;
    rangeApplications: number;
    allTimeApplications: number;
    leadConversionRate: number;
  };
  dailyTrend: Array<{
    date: string;
    views: number;
    sessions: number;
    inquiries: number;
    applications: number;
  }>;
  topPages: Array<{
    path: string;
    page_title: string;
    views: number;
    unique_sessions: number;
  }>;
  referrers: Array<{
    source: string;
    count: number;
  }>;
  inquiryPipeline: Array<{
    status: InquiryStatus;
    count: number;
  }>;
  serviceBreakdown: Array<{
    service: string;
    count: number;
  }>;
  careerByRole: Array<{
    role_id: string;
    role_title: string;
    department: string;
    is_open: number;
    applicant_count: number;
    applied_count: number;
    shortlisted_count: number;
    interview_count: number;
    rejected_count: number;
  }>;
  careerByStatus: Array<{
    status: ApplicationStatus;
    count: number;
  }>;
}

export interface SecurityOverview {
  currentSessionId: string;
  envManagedPassword: boolean;
  activeSessions: Array<{
    id: string;
    email: string;
    ip_address: string;
    user_agent: string;
    created_at: string;
    expires_at: string;
    isCurrent: boolean;
  }>;
  auditLogs: Array<{
    id: number;
    event_type: string;
    actor_email: string | null;
    ip_address: string;
    user_agent: string;
    detail: string;
    created_at: string;
  }>;
  metrics: {
    activeSessionCount: number;
    recentSecurityAlerts24h: number;
    currentThrottledIps: number;
  };
  protections: Array<{
    id: string;
    label: string;
    status: string;
    detail: string;
  }>;
}

export interface AdminAuthStatus {
  authenticated: boolean;
  needsInitialSetup: boolean;
  envManaged: boolean;
  adminEmail: string | null;
  csrfToken: string | null;
}

export type NavRoute =
  | 'home'
  | 'services'
  | 'insights'
  | 'about'
  | 'careers'
  | 'hire-us'
  | 'contact'
  | 'privacy'
  | 'terms'
  | 'cookies';

export interface NavSubMenuItem {
  id: string;
  label: string;
  route: NavRoute;
  service?: string;
  enabled: boolean;
}

export interface NavMenuItem {
  id: string;
  label: string;
  route: NavRoute;
  enabled: boolean;
  children?: NavSubMenuItem[];
}

export interface SocialLink {
  platform: 'LinkedIn' | 'GitHub' | 'X' | 'YouTube' | 'Instagram';
  url: string;
  enabled: boolean;
}

export type LogoPosition = 'left' | 'center' | 'right';

export interface LogoConfig {
  url: string;
  width: number;
  height: number;
  position: LogoPosition;
}

export interface HomeSectionsVisibility {
  hero: boolean;
  metrics: boolean;
  services: boolean;
  testimonials: boolean;
  faqs: boolean;
  blog: boolean;
}

export interface HireUsModel {
  id: string;
  title: string;
  badge: string;
  description: string;
  deliverables: string[];
}

export interface HireUsConfig {
  eyebrow: string;
  title: string;
  subtitle: string;
  show_models: boolean;
  models: HireUsModel[];
  highlights: string[];
  show_calendly: boolean;
  show_form: boolean;
  form_title: string;
  form_submit_label: string;
}

export interface SiteSettings {
  brand_name: string;
  logo_text: string;
  logo_url: string;
  header_cta_label: string;
  footer_summary: string;
  contact_email: string;
  website_url: string;
  office_address: string;
  latitude: number;
  longitude: number;
  calendly_url: string;
  calendly_enabled: boolean;
  header_logo: LogoConfig;
  footer_logo: LogoConfig;
  home_sections: HomeSectionsVisibility;
  hire_us: HireUsConfig;
  nav_items: NavMenuItem[];
  social_links: SocialLink[];
  updated_at: string;
}

export interface SeoConfig {
  route_key:
    | 'home'
    | 'services'
    | 'insights'
    | 'about'
    | 'careers'
    | 'hire-us'
    | 'contact'
    | 'privacy'
    | 'terms'
    | 'cookies';
  route_label: string;
  meta_title: string;
  meta_description: string;
  og_title: string;
  og_description: string;
  canonical_path: string;
  updated_at: string;
}

export interface Testimonial {
  id: string;
  client_name: string;
  role: string;
  company: string;
  quote: string;
  metric_outcome: string;
  service_tag: string;
  published: number;
  sort_order: number;
  created_at: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  category: string;
  published: number;
  sort_order: number;
  created_at: string;
}
