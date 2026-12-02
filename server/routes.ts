import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { Router } from 'express';
import { z } from 'zod';
import { db, generateRecordId, parseUiConfig, recordSecurityAudit } from './db.ts';
import {
  BCRYPT_SALT_ROUNDS,
  SafeOptionalUrlSchema,
  SESSION_COOKIE_NAME,
  SESSION_TTL_SECONDS,
  StrongPasswordSchema,
  analyticsTrackRateLimiter,
  clearSessionCookie,
  generateCsrfToken,
  getClientIp,
  hashPassword,
  isRequestOriginAllowed,
  loginRateLimiter,
  publicFormRateLimiter,
  sanitizeCsvCell,
  sanitizeRichHtml,
  setSessionCookie,
  signAdminJwt,
  verifyAdminJwt,
  verifyCsrfToken,
  verifyPassword,
} from './security.ts';

interface AuthenticatedRequest extends Request {
  admin?: {
    userId: string;
    email: string;
    jti: string;
  };
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function getEnvAdminPassword(): string | null {
  const val = process.env.ADMIN_PASSWORD;
  return val && val.trim().length > 0 ? val.trim() : null;
}

function timingSafeStringMatch(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function extractSessionToken(req: Request): string | null {
  const cookieToken = req.cookies?.[SESSION_COOKIE_NAME];
  if (cookieToken && typeof cookieToken === 'string') {
    return cookieToken;
  }
  const authHeader = req.get('authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const bearer = authHeader.slice(7).trim();
    if (bearer.length > 0) {
      return bearer;
    }
  }
  return null;
}

function requireAdminAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const token = extractSessionToken(req);
  if (!token) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const payload = verifyAdminJwt(token);
  if (!payload) {
    res.status(401).json({ error: 'Session expired or invalid.' });
    return;
  }

  const nowIso = new Date().toISOString();
  const sessionRow = db
    .prepare(
      `SELECT id, user_id, email FROM admin_sessions
       WHERE id = ? AND revoked_at IS NULL AND expires_at > ?`
    )
    .get(payload.jti, nowIso) as { id: string; user_id: string; email: string } | undefined;

  if (!sessionRow) {
    res.status(401).json({ error: 'Session has been revoked or expired.' });
    return;
  }

  req.admin = {
    userId: sessionRow.user_id,
    email: sessionRow.email,
    jti: sessionRow.id,
  };
  next();
}

function requireCsrf(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  if (!req.admin) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const ip = getClientIp(req);
  const ua = req.get('user-agent') || 'unknown';

  if (!isRequestOriginAllowed(req)) {
    recordSecurityAudit({
      eventType: 'CSRF_BLOCKED',
      actorEmail: req.admin.email,
      ipAddress: ip,
      userAgent: ua,
      detail: `Blocked cross-origin state change to ${req.path}`,
    });
    res.status(403).json({ error: 'Request origin is not permitted.' });
    return;
  }

  const csrfToken = req.get('x-csrf-token');
  if (!verifyCsrfToken(req.admin.jti, csrfToken)) {
    recordSecurityAudit({
      eventType: 'CSRF_BLOCKED',
      actorEmail: req.admin.email,
      ipAddress: ip,
      userAgent: ua,
      detail: `Invalid or missing CSRF token on ${req.method} ${req.path}`,
    });
    res.status(403).json({ error: 'Invalid security token. Please refresh and retry.' });
    return;
  }

  next();
}

export function createApiRouter(): Router {
  const router = Router();

  // Health probe (no internal metadata leaked)
  router.get('/health', (_req, res) => {
    res.json({ ok: true });
  });

  // =========================================================================
  // PUBLIC CMS, BLOG & CAREERS READ ENDPOINTS
  // =========================================================================

  router.get('/cms/pages', (_req, res) => {
    const rows = db
      .prepare('SELECT slug, title, subtitle, content_html, updated_at FROM cms_pages ORDER BY slug ASC')
      .all() as Array<{
      slug: string;
      title: string;
      subtitle: string;
      content_html: string;
      updated_at: string;
    }>;

    res.json({
      pages: rows.map((row) => ({
        ...row,
        content_html: sanitizeRichHtml(row.content_html),
      })),
    });
  });

  router.get('/cms/pages/:slug', (req, res) => {
    const slugSchema = z.enum(['about', 'privacy', 'terms', 'cookies']);
    const parsed = slugSchema.safeParse(req.params.slug);
    if (!parsed.success) {
      res.status(404).json({ error: 'Page not found.' });
      return;
    }

    const row = db
      .prepare('SELECT slug, title, subtitle, content_html, updated_at FROM cms_pages WHERE slug = ?')
      .get(parsed.data) as
      | { slug: string; title: string; subtitle: string; content_html: string; updated_at: string }
      | undefined;

    if (!row) {
      res.status(404).json({ error: 'Page not found.' });
      return;
    }

    res.json({
      page: {
        ...row,
        content_html: sanitizeRichHtml(row.content_html),
      },
    });
  });

  router.get('/blog', (_req, res) => {
    const rows = db
      .prepare(
        `SELECT id, slug, title, excerpt, category, author, read_time, cover_image, content_html, created_at, updated_at
         FROM blog_posts WHERE published = 1 ORDER BY created_at DESC`
      )
      .all() as Array<Record<string, string>>;

    res.json({
      posts: rows.map((row) => ({
        ...row,
        content_html: sanitizeRichHtml(row.content_html),
      })),
    });
  });

  router.get('/careers', (_req, res) => {
    const roles = db
      .prepare(
        `SELECT id, title, department, location, employment_type, summary, requirements, created_at
         FROM career_roles WHERE is_open = 1 ORDER BY created_at DESC`
      )
      .all();
    res.json({ roles });
  });

  router.get('/assets/logo/:id', (req, res) => {
    const id = String(req.params.id || '').trim();
    if (!/^[a-zA-Z0-9_-]{4,64}$/.test(id)) {
      res.status(404).json({ error: 'Logo asset not found.' });
      return;
    }

    const row = db
      .prepare('SELECT mime_type, data_blob FROM uploaded_assets WHERE id = ?')
      .get(id) as { mime_type: string; data_blob: Buffer } | undefined;

    if (!row || !['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(row.mime_type)) {
      res.status(404).json({ error: 'Logo asset not found.' });
      return;
    }

    res.setHeader('Content-Type', row.mime_type);
    res.setHeader('Content-Disposition', 'inline');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.send(row.data_blob);
  });

  router.get('/site/bootstrap', (_req, res) => {
    const rawSettings = db.prepare('SELECT * FROM site_settings WHERE id = ?').get('default') as
      | (Record<string, unknown> & {
          nav_items_json: string;
          social_links_json: string;
          ui_config_json?: string;
          logo_url?: string;
        })
      | undefined;

    let navItems = [];
    let socialLinks = [];
    try {
      navItems = rawSettings ? JSON.parse(rawSettings.nav_items_json) : [];
    } catch {
      navItems = [];
    }
    try {
      socialLinks = rawSettings ? JSON.parse(rawSettings.social_links_json) : [];
    } catch {
      socialLinks = [];
    }

    const uiConfig = parseUiConfig(rawSettings?.ui_config_json, String(rawSettings?.logo_url || ''));

    const seo = db.prepare('SELECT * FROM seo_configs ORDER BY route_key ASC').all();
    const testimonials = db
      .prepare('SELECT * FROM testimonials WHERE published = 1 ORDER BY sort_order ASC, created_at DESC')
      .all();
    const faqs = db
      .prepare('SELECT * FROM faqs WHERE published = 1 ORDER BY sort_order ASC, created_at DESC')
      .all();
    const pages = db
      .prepare('SELECT slug, title, subtitle, content_html, updated_at FROM cms_pages ORDER BY slug ASC')
      .all() as Array<{ slug: string; title: string; subtitle: string; content_html: string; updated_at: string }>;
    const posts = db
      .prepare(
        `SELECT id, slug, title, excerpt, category, author, read_time, cover_image, content_html, created_at, updated_at
         FROM blog_posts WHERE published = 1 ORDER BY created_at DESC`
      )
      .all() as Array<Record<string, string>>;
    const roles = db
      .prepare(
        `SELECT id, title, department, location, employment_type, summary, requirements, created_at
         FROM career_roles WHERE is_open = 1 ORDER BY created_at DESC`
      )
      .all();

    res.json({
      settings: rawSettings
        ? {
            brand_name: rawSettings.brand_name,
            logo_text: rawSettings.logo_text,
            logo_url: uiConfig.header_logo.url || rawSettings.logo_url,
            header_cta_label: rawSettings.header_cta_label,
            footer_summary: rawSettings.footer_summary,
            contact_email: rawSettings.contact_email,
            website_url: rawSettings.website_url,
            office_address: rawSettings.office_address,
            latitude: rawSettings.latitude,
            longitude: rawSettings.longitude,
            calendly_url: rawSettings.calendly_url,
            calendly_enabled: uiConfig.calendly_enabled,
            header_logo: uiConfig.header_logo,
            footer_logo: uiConfig.footer_logo,
            home_sections: uiConfig.home_sections,
            hire_us: uiConfig.hire_us,
            nav_items: navItems,
            social_links: socialLinks,
            updated_at: rawSettings.updated_at,
          }
        : null,
      seo,
      testimonials,
      faqs,
      pages: pages.map((row) => ({ ...row, content_html: sanitizeRichHtml(row.content_html) })),
      posts: posts.map((row) => ({ ...row, content_html: sanitizeRichHtml(row.content_html) })),
      roles,
    });
  });

  // =========================================================================
  // PUBLIC INQUIRIES, CAREER APPLICATIONS & PRIVACY-FRIENDLY ANALYTICS
  // =========================================================================

  const InquiryCreateSchema = z.object({
    name: z.string().trim().min(2, 'Please provide your name.').max(120),
    email: z.string().trim().email('Please provide a valid email address.').max(160),
    company: z.string().trim().max(120).optional().default(''),
    serviceInterest: z.enum([
      'AI Agents',
      'Enterprise RAG',
      'Gen AI & LLMs',
      'Custom AI Chatbot',
      'Geek+ Robotics',
      'Magento 1 / 2',
      'Shopify',
      'Laravel',
      'WordPress',
      'Python',
      'Angular / React / Node.js',
      'Magento / Shopify / Laravel',
      'Custom Engineering',
      'General Inquiry',
    ]),
    budgetRange: z.enum(['<$15k', '$15k–$25k', '$25k–$40k', '$40k–$80k', '$80k+', 'Exploring']).default('Exploring'),
    message: z.string().trim().min(10, 'Please include a brief project summary (min 10 chars).').max(2500),
    source: z.enum(['Contact', 'Hire Us', 'Service Inquiry']).default('Contact'),
  });

  router.post('/inquiries', publicFormRateLimiter, (req, res) => {
    const parsed = InquiryCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid inquiry submission.' });
      return;
    }

    const d = parsed.data;
    const id = generateRecordId('inq');
    const createdAt = new Date().toISOString();

    db.prepare(
      `INSERT INTO inquiries (id, name, email, company, service_interest, budget_range, message, source, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'New', ?)`
    ).run(id, d.name, normalizeEmail(d.email), d.company, d.serviceInterest, d.budgetRange, d.message, d.source, createdAt);

    res.status(201).json({ ok: true, id, createdAt });
  });

  const CareerApplySchema = z.object({
    roleId: z.string().trim().min(3).max(80),
    applicantName: z.string().trim().min(2, 'Please enter your full name.').max(120),
    applicantEmail: z.string().trim().email('Please enter a valid email address.').max(160),
    phone: z.string().trim().min(6, 'Please enter a valid contact phone.').max(40),
    portfolioUrl: SafeOptionalUrlSchema.optional().default(''),
    resumeUrl: SafeOptionalUrlSchema.refine((v) => v.length > 0, {
      message: 'Please provide a valid http(s) link to your resume or LinkedIn profile.',
    }),
    coverNote: z.string().trim().min(10, 'Please include a short note on your relevant experience.').max(2000),
  });

  router.post('/careers/apply', publicFormRateLimiter, (req, res) => {
    const parsed = CareerApplySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid application fields.' });
      return;
    }

    const d = parsed.data;
    const role = db
      .prepare('SELECT id, title, is_open FROM career_roles WHERE id = ?')
      .get(d.roleId) as { id: string; title: string; is_open: number } | undefined;

    if (!role || role.is_open !== 1) {
      res.status(404).json({ error: 'This role is no longer accepting applications.' });
      return;
    }

    const id = generateRecordId('app');
    const createdAt = new Date().toISOString();

    db.prepare(
      `INSERT INTO career_applications
       (id, role_id, role_title, applicant_name, applicant_email, phone, portfolio_url, resume_url, cover_note, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Applied', ?)`
    ).run(
      id,
      role.id,
      role.title,
      d.applicantName,
      normalizeEmail(d.applicantEmail),
      d.phone,
      d.portfolioUrl || '',
      d.resumeUrl,
      d.coverNote,
      createdAt
    );

    res.status(201).json({ ok: true, id, roleTitle: role.title });
  });

  const TrackEventSchema = z.object({
    sessionId: z.string().trim().min(6).max(64).regex(/^[a-zA-Z0-9_-]+$/),
    path: z.string().trim().min(1).max(200),
    pageTitle: z.string().trim().min(1).max(160),
    referrer: z.string().trim().max(200).optional().default('Direct'),
    eventType: z.enum(['pageview', 'career_view', 'service_view', 'blog_view']).default('pageview'),
    consentGranted: z.boolean(),
  });

  router.post('/analytics/track', analyticsTrackRateLimiter, (req, res) => {
    const parsed = TrackEventSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid telemetry payload.' });
      return;
    }

    // Respect user's Cookie Settings consent strictly
    if (!parsed.data.consentGranted) {
      res.status(204).end();
      return;
    }

    const ua = req.get('user-agent') || '';
    const isMobile = /Mobile|Android|iPhone/i.test(ua);
    const browser = /Firefox/i.test(ua)
      ? 'Firefox'
      : /Edg/i.test(ua)
        ? 'Edge'
        : /Chrome/i.test(ua)
          ? 'Chrome'
          : /Safari/i.test(ua)
            ? 'Safari'
            : 'Other';
    const uaGroup = `${isMobile ? 'Mobile' : 'Desktop'} · ${browser}`;

    // Normalize referrer to clean channel name (avoid storing full query-string URLs)
    let cleanRef = 'Direct';
    if (parsed.data.referrer && parsed.data.referrer !== 'Direct') {
      try {
        const refUrl = new URL(parsed.data.referrer);
        const host = refUrl.hostname.toLowerCase();
        if (host.includes('google')) cleanRef = 'Google Search';
        else if (host.includes('linkedin')) cleanRef = 'LinkedIn';
        else if (host.includes('github')) cleanRef = 'GitHub';
        else if (host.includes('dhingalnexus')) cleanRef = 'Direct';
        else cleanRef = host.slice(0, 60);
      } catch {
        cleanRef = parsed.data.referrer.slice(0, 60);
      }
    }

    db.prepare(
      `INSERT INTO visitor_events (session_id, path, page_title, referrer, event_type, consent_granted, user_agent_group, created_at)
       VALUES (?, ?, ?, ?, ?, 1, ?, ?)`
    ).run(
      parsed.data.sessionId,
      parsed.data.path,
      parsed.data.pageTitle,
      cleanRef,
      parsed.data.eventType,
      uaGroup,
      new Date().toISOString()
    );

    res.status(201).json({ tracked: true });
  });

  // =========================================================================
  // ADMIN AUTHENTICATION, FIRST-RUN CLAIM & SESSION MANAGEMENT
  // =========================================================================

  router.get('/admin/auth/status', (req: AuthenticatedRequest, res) => {
    const envPwd = getEnvAdminPassword();
    const adminRow = db.prepare('SELECT id, email FROM admin_users LIMIT 1').get() as
      | { id: string; email: string }
      | undefined;

    const needsInitialSetup = !envPwd && !adminRow;
    const token = extractSessionToken(req);
    let authenticated = false;
    let adminEmail: string | null = null;
    let csrfToken: string | null = null;

    if (token) {
      const payload = verifyAdminJwt(token);
      if (payload) {
        const nowIso = new Date().toISOString();
        const activeSession = db
          .prepare(
            'SELECT id, email FROM admin_sessions WHERE id = ? AND revoked_at IS NULL AND expires_at > ?'
          )
          .get(payload.jti, nowIso) as { id: string; email: string } | undefined;

        if (activeSession) {
          authenticated = true;
          adminEmail = activeSession.email;
          csrfToken = generateCsrfToken(activeSession.id);
        }
      }
    }

    res.json({
      authenticated,
      needsInitialSetup,
      envManaged: Boolean(envPwd),
      adminEmail: adminEmail || adminRow?.email || null,
      csrfToken,
    });
  });

  const ClaimAdminSchema = z.object({
    email: z.string().trim().email('Please enter a valid admin email.').max(160),
    password: StrongPasswordSchema,
  });

  router.post('/admin/auth/claim', loginRateLimiter, async (req, res, next) => {
    try {
      if (getEnvAdminPassword()) {
        res.status(403).json({ error: 'Admin password is managed by server environment configuration.' });
        return;
      }

      const existing = db.prepare('SELECT id FROM admin_users LIMIT 1').get();
      if (existing) {
        res.status(409).json({ error: 'Admin account has already been claimed. Please sign in.' });
        return;
      }

      const parsed = ClaimAdminSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid credentials.' });
        return;
      }

      const ip = getClientIp(req);
      const ua = req.get('user-agent') || 'unknown';
      const userId = generateRecordId('adm');
      const email = normalizeEmail(parsed.data.email);
      const passwordHash = await hashPassword(parsed.data.password);
      const nowIso = new Date().toISOString();

      db.prepare(
        `INSERT INTO admin_users (id, email, password_hash, role, created_at, updated_at)
         VALUES (?, ?, ?, 'admin', ?, ?)`
      ).run(userId, email, passwordHash, nowIso, nowIso);

      const jti = crypto.randomUUID();
      const expiresAt = new Date(Date.now() + SESSION_TTL_SECONDS * 1000).toISOString();

      db.prepare(
        `INSERT INTO admin_sessions (id, user_id, email, ip_address, user_agent, created_at, expires_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      ).run(jti, userId, email, ip, ua.slice(0, 240), nowIso, expiresAt);

      recordSecurityAudit({
        eventType: 'ADMIN_CLAIMED',
        actorEmail: email,
        ipAddress: ip,
        userAgent: ua,
        detail: 'Initial administrator account claimed and hashed with bcrypt (12 rounds).',
      });

      const jwtToken = signAdminJwt({ sub: userId, email, role: 'admin', jti });
      setSessionCookie(req, res, jwtToken);

      res.status(201).json({
        authenticated: true,
        adminEmail: email,
        csrfToken: generateCsrfToken(jti),
        sessionToken: jwtToken,
      });
    } catch (err) {
      next(err);
    }
  });

  const LoginSchema = z.object({
    email: z.string().trim().email('Valid email required.').max(160),
    password: z.string().min(1, 'Password is required.').max(128),
  });

  router.post('/admin/login', loginRateLimiter, async (req, res, next) => {
    try {
      const ip = getClientIp(req);
      const ua = req.get('user-agent') || 'unknown';
      const now = Date.now();
      const nowIso = new Date(now).toISOString();

      // Check progressive IP lockout
      const attempt = db
        .prepare('SELECT failed_count, locked_until FROM login_attempts WHERE ip_address = ?')
        .get(ip) as { failed_count: number; locked_until: string | null } | undefined;

      if (attempt?.locked_until && new Date(attempt.locked_until).getTime() > now) {
        const remainingSec = Math.ceil((new Date(attempt.locked_until).getTime() - now) / 1000);
        res.status(429).json({
          error: `Account sign-in temporarily locked due to repeated failed attempts. Retry in ${remainingSec} seconds.`,
          retryAfterSeconds: remainingSec,
        });
        return;
      }

      const parsed = LoginSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid login request.' });
        return;
      }

      const emailInput = normalizeEmail(parsed.data.email);
      const envPassword = getEnvAdminPassword();
      let adminUser = db.prepare('SELECT id, email, password_hash FROM admin_users WHERE email = ?').get(emailInput) as
        | { id: string; email: string; password_hash: string }
        | undefined;

      let verified = false;

      if (envPassword) {
        // Environment variable override always takes precedence
        if (timingSafeStringMatch(parsed.data.password, envPassword)) {
          verified = true;
          if (!adminUser) {
            const firstAdmin = db.prepare('SELECT id, email, password_hash FROM admin_users LIMIT 1').get() as
              | { id: string; email: string; password_hash: string }
              | undefined;
            if (firstAdmin) {
              adminUser = firstAdmin;
            } else {
              const userId = generateRecordId('adm');
              const envHash = await hashPassword(envPassword);
              db.prepare(
                `INSERT INTO admin_users (id, email, password_hash, role, created_at, updated_at)
                 VALUES (?, ?, ?, 'admin', ?, ?)`
              ).run(userId, emailInput, envHash, nowIso, nowIso);
              adminUser = { id: userId, email: emailInput, password_hash: envHash };
            }
          }
        }
      } else if (adminUser) {
        verified = await verifyPassword(parsed.data.password, adminUser.password_hash);
      }

      if (!verified || !adminUser) {
        const nextCount = (attempt?.failed_count || 0) + 1;
        let lockUntil: string | null = null;
        if (nextCount >= 5) {
          const minutes = nextCount >= 10 ? 30 : nextCount >= 8 ? 15 : nextCount >= 6 ? 5 : 2;
          lockUntil = new Date(now + minutes * 60_000).toISOString();
          recordSecurityAudit({
            eventType: 'LOCKOUT_TRIGGERED',
            actorEmail: emailInput,
            ipAddress: ip,
            userAgent: ua,
            detail: `Progressive ${minutes}-minute lockout triggered after ${nextCount} failed login attempts.`,
          });
        } else {
          recordSecurityAudit({
            eventType: 'LOGIN_FAILED',
            actorEmail: emailInput,
            ipAddress: ip,
            userAgent: ua,
            detail: `Failed admin login attempt (${nextCount}/5 before cooldown).`,
          });
        }

        db.prepare(
          `INSERT INTO login_attempts (ip_address, failed_count, locked_until, last_attempt_at)
           VALUES (?, ?, ?, ?)
           ON CONFLICT(ip_address) DO UPDATE SET
             failed_count = excluded.failed_count,
             locked_until = excluded.locked_until,
             last_attempt_at = excluded.last_attempt_at`
        ).run(ip, nextCount, lockUntil, nowIso);

        res.status(401).json({
          error: lockUntil
            ? 'Too many failed attempts. Sign-in has been temporarily locked.'
            : 'Invalid administrator email or password.',
        });
        return;
      }

      // Reset failed attempts on success
      db.prepare('DELETE FROM login_attempts WHERE ip_address = ?').run(ip);

      const jti = crypto.randomUUID();
      const expiresAt = new Date(now + SESSION_TTL_SECONDS * 1000).toISOString();
      db.prepare(
        `INSERT INTO admin_sessions (id, user_id, email, ip_address, user_agent, created_at, expires_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      ).run(jti, adminUser.id, adminUser.email, ip, ua.slice(0, 240), nowIso, expiresAt);

      recordSecurityAudit({
        eventType: 'LOGIN_SUCCESS',
        actorEmail: adminUser.email,
        ipAddress: ip,
        userAgent: ua,
        detail: 'Administrator authenticated; short-lived HttpOnly JWT session issued.',
      });

      const jwtToken = signAdminJwt({
        sub: adminUser.id,
        email: adminUser.email,
        role: 'admin',
        jti,
      });
      setSessionCookie(req, res, jwtToken);

      res.json({
        authenticated: true,
        adminEmail: adminUser.email,
        csrfToken: generateCsrfToken(jti),
        sessionToken: jwtToken,
      });
    } catch (err) {
      next(err);
    }
  });

  router.post('/admin/logout', requireAdminAuth, requireCsrf, (req: AuthenticatedRequest, res) => {
    const admin = req.admin!;
    db.prepare('UPDATE admin_sessions SET revoked_at = ? WHERE id = ?').run(new Date().toISOString(), admin.jti);
    clearSessionCookie(req, res);

    recordSecurityAudit({
      eventType: 'SESSION_REVOKED',
      actorEmail: admin.email,
      ipAddress: getClientIp(req),
      userAgent: req.get('user-agent') || 'unknown',
      detail: 'Administrator signed out and revoked active session.',
    });

    res.json({ ok: true });
  });

  // =========================================================================
  // ADMIN SECURITY CONTROLS, PASSWORD ROTATION & AUDIT PANEL
  // =========================================================================

  router.get('/admin/security/overview', requireAdminAuth, (req: AuthenticatedRequest, res) => {
    const admin = req.admin!;
    const nowIso = new Date().toISOString();

    const activeSessions = db
      .prepare(
        `SELECT id, email, ip_address, user_agent, created_at, expires_at
         FROM admin_sessions WHERE revoked_at IS NULL AND expires_at > ?
         ORDER BY created_at DESC LIMIT 25`
      )
      .all(nowIso) as Array<{
      id: string;
      email: string;
      ip_address: string;
      user_agent: string;
      created_at: string;
      expires_at: string;
    }>;

    const auditLogs = db
      .prepare(
        `SELECT id, event_type, actor_email, ip_address, user_agent, detail, created_at
         FROM security_audit_logs ORDER BY id DESC LIMIT 40`
      )
      .all();

    const attemptStats = db
      .prepare(
        `SELECT COALESCE(SUM(failed_count), 0) as total_failed,
                COUNT(CASE WHEN locked_until > ? THEN 1 END) as active_lockouts
         FROM login_attempts`
      )
      .get(nowIso) as { total_failed: number; active_lockouts: number };

    const recentFailedCount = (
      db
        .prepare(
          `SELECT COUNT(*) as cnt FROM security_audit_logs
           WHERE event_type IN ('LOGIN_FAILED', 'LOCKOUT_TRIGGERED', 'CSRF_BLOCKED')
           AND created_at >= ?`
        )
        .get(new Date(Date.now() - 24 * 3600_000).toISOString()) as { cnt: number }
    ).cnt;

    res.json({
      currentSessionId: admin.jti,
      envManagedPassword: Boolean(getEnvAdminPassword()),
      activeSessions: activeSessions.map((s) => ({
        ...s,
        isCurrent: s.id === admin.jti,
      })),
      auditLogs,
      metrics: {
        activeSessionCount: activeSessions.length,
        recentSecurityAlerts24h: recentFailedCount,
        currentThrottledIps: attemptStats.active_lockouts,
      },
      protections: [
        {
          id: 'password_hashing',
          label: 'Password Hashing (Bcrypt)',
          status: 'active',
          detail: `Salt rounds: ${BCRYPT_SALT_ROUNDS} · Strong 12+ char complexity enforced`,
        },
        {
          id: 'session_cookies',
          label: 'HttpOnly & SameSite Session Cookies',
          status: 'active',
          detail: 'JWT stored in HttpOnly cookie (zero localStorage tokens) · 2h TTL',
        },
        {
          id: 'csrf_protection',
          label: 'CSRF Origin & HMAC Token Guard',
          status: 'active',
          detail: 'X-CSRF-Token + Origin check enforced on all admin mutations',
        },
        {
          id: 'rate_limiting',
          label: 'Rate Limiting & Brute-Force Lockout',
          status: 'active',
          detail: 'express-rate-limit + progressive 2m–30m IP cooldown after 5 failures',
        },
        {
          id: 'xss_sanitization',
          label: 'Dual-Layer XSS HTML Sanitization',
          status: 'active',
          detail: 'sanitize-html on Express save + DOMPurify on React render',
        },
        {
          id: 'parameterized_sql',
          label: 'Parameterized SQLite Statements',
          status: 'active',
          detail: '100% prepared bindings via better-sqlite3 + Zod schema validation',
        },
        {
          id: 'helmet_csp',
          label: 'Helmet CSP & Security Headers',
          status: 'active',
          detail: 'Content-Security-Policy, X-Content-Type-Options, Referrer-Policy, API X-Frame-Options',
        },
      ],
    });
  });

  const ChangePasswordSchema = z.object({
    currentPassword: z.string().min(1, 'Current password is required.').max(128),
    newPassword: StrongPasswordSchema,
  });

  router.post(
    '/admin/security/change-password',
    requireAdminAuth,
    requireCsrf,
    async (req: AuthenticatedRequest, res, next) => {
      try {
        if (getEnvAdminPassword()) {
          res.status(400).json({
            error:
              'Admin password is currently overridden by the ADMIN_PASSWORD environment secret. Update it in Secrets to change.',
          });
          return;
        }

        const parsed = ChangePasswordSchema.safeParse(req.body);
        if (!parsed.success) {
          res.status(400).json({ error: parsed.error.issues[0]?.message || 'Password does not meet complexity rules.' });
          return;
        }

        const admin = req.admin!;
        const userRow = db
          .prepare('SELECT id, email, password_hash FROM admin_users WHERE id = ?')
          .get(admin.userId) as { id: string; email: string; password_hash: string } | undefined;

        if (!userRow) {
          res.status(404).json({ error: 'Administrator record not found.' });
          return;
        }

        const matchesCurrent = await verifyPassword(parsed.data.currentPassword, userRow.password_hash);
        if (!matchesCurrent) {
          recordSecurityAudit({
            eventType: 'PASSWORD_CHANGE_FAILED',
            actorEmail: admin.email,
            ipAddress: getClientIp(req),
            userAgent: req.get('user-agent') || 'unknown',
            detail: 'Current password verification failed during password rotation attempt.',
          });
          res.status(401).json({ error: 'Current password is incorrect.' });
          return;
        }

        if (parsed.data.currentPassword === parsed.data.newPassword) {
          res.status(400).json({ error: 'New password must be different from your current password.' });
          return;
        }

        const newHash = await hashPassword(parsed.data.newPassword);
        const nowIso = new Date().toISOString();

        db.prepare('UPDATE admin_users SET password_hash = ?, updated_at = ? WHERE id = ?').run(
          newHash,
          nowIso,
          userRow.id
        );

        // Revoke all other sessions on password change
        db.prepare('UPDATE admin_sessions SET revoked_at = ? WHERE user_id = ? AND id != ?').run(
          nowIso,
          userRow.id,
          admin.jti
        );

        recordSecurityAudit({
          eventType: 'PASSWORD_CHANGED',
          actorEmail: admin.email,
          ipAddress: getClientIp(req),
          userAgent: req.get('user-agent') || 'unknown',
          detail: 'Admin password rotated with bcrypt (12 rounds); other active sessions revoked.',
        });

        res.json({ ok: true, message: 'Password updated and other sessions revoked.' });
      } catch (err) {
        next(err);
      }
    }
  );

  router.delete('/admin/security/sessions/:id', requireAdminAuth, requireCsrf, (req: AuthenticatedRequest, res) => {
    const admin = req.admin!;
    const sessionId = String(req.params.id || '').trim();
    if (!sessionId || sessionId.length > 80) {
      res.status(400).json({ error: 'Invalid session ID.' });
      return;
    }

    const result = db
      .prepare('UPDATE admin_sessions SET revoked_at = ? WHERE id = ? AND revoked_at IS NULL')
      .run(new Date().toISOString(), sessionId);

    if (result.changes === 0) {
      res.status(404).json({ error: 'Active session not found.' });
      return;
    }

    if (sessionId === admin.jti) {
      clearSessionCookie(req, res);
    }

    recordSecurityAudit({
      eventType: 'SESSION_REVOKED',
      actorEmail: admin.email,
      ipAddress: getClientIp(req),
      userAgent: req.get('user-agent') || 'unknown',
      detail: `Revoked admin session ${sessionId.slice(0, 8)}...`,
    });

    res.json({ ok: true, revokedCurrent: sessionId === admin.jti });
  });

  // =========================================================================
  // ADMIN UNIFIED ANALYTICS & LEAD MONITORING
  // =========================================================================

  router.get('/admin/analytics', requireAdminAuth, (req, res) => {
    const rangeSchema = z.enum(['7d', '14d', '30d']).default('14d');
    const parsedRange = rangeSchema.safeParse(req.query.range || '14d');
    const range = parsedRange.success ? parsedRange.data : '14d';
    const days = range === '7d' ? 7 : range === '30d' ? 30 : 14;
    const sinceIso = new Date(Date.now() - (days - 1) * 86400_000).toISOString().slice(0, 10) + 'T00:00:00.000Z';

    const visitorSummary = db
      .prepare(
        `SELECT
           COUNT(*) as total_views,
           COUNT(DISTINCT session_id) as unique_sessions,
           COUNT(CASE WHEN path = '/careers' OR event_type = 'career_view' THEN 1 END) as career_views
         FROM visitor_events
         WHERE created_at >= ?`
      )
      .get(sinceIso) as { total_views: number; unique_sessions: number; career_views: number };

    const totalInquiries = (
      db.prepare('SELECT COUNT(*) as cnt FROM inquiries WHERE created_at >= ?').get(sinceIso) as { cnt: number }
    ).cnt;

    const allTimeInquiries = (db.prepare('SELECT COUNT(*) as cnt FROM inquiries').get() as { cnt: number }).cnt;
    const allTimeApplications = (
      db.prepare('SELECT COUNT(*) as cnt FROM career_applications').get() as { cnt: number }
    ).cnt;

    const rangeApplications = (
      db.prepare('SELECT COUNT(*) as cnt FROM career_applications WHERE created_at >= ?').get(sinceIso) as {
        cnt: number;
      }
    ).cnt;

    // Daily trend buckets
    const dailyVisitors = db
      .prepare(
        `SELECT substr(created_at, 1, 10) as day,
                COUNT(*) as views,
                COUNT(DISTINCT session_id) as sessions
         FROM visitor_events
         WHERE created_at >= ?
         GROUP BY substr(created_at, 1, 10)`
      )
      .all(sinceIso) as Array<{ day: string; views: number; sessions: number }>;

    const dailyInquiries = db
      .prepare(
        `SELECT substr(created_at, 1, 10) as day, COUNT(*) as cnt
         FROM inquiries WHERE created_at >= ?
         GROUP BY substr(created_at, 1, 10)`
      )
      .all(sinceIso) as Array<{ day: string; cnt: number }>;

    const dailyApps = db
      .prepare(
        `SELECT substr(created_at, 1, 10) as day, COUNT(*) as cnt
         FROM career_applications WHERE created_at >= ?
         GROUP BY substr(created_at, 1, 10)`
      )
      .all(sinceIso) as Array<{ day: string; cnt: number }>;

    const vMap = new Map(dailyVisitors.map((r) => [r.day, r]));
    const iMap = new Map(dailyInquiries.map((r) => [r.day, r.cnt]));
    const aMap = new Map(dailyApps.map((r) => [r.day, r.cnt]));

    const dailyTrend = [];
    for (let i = days - 1; i >= 0; i--) {
      const dateStr = new Date(Date.now() - i * 86400_000).toISOString().slice(0, 10);
      const v = vMap.get(dateStr);
      dailyTrend.push({
        date: dateStr,
        views: v?.views || 0,
        sessions: v?.sessions || 0,
        inquiries: iMap.get(dateStr) || 0,
        applications: aMap.get(dateStr) || 0,
      });
    }

    const topPages = db
      .prepare(
        `SELECT path, MAX(page_title) as page_title, COUNT(*) as views, COUNT(DISTINCT session_id) as unique_sessions
         FROM visitor_events
         WHERE created_at >= ?
         GROUP BY path
         ORDER BY views DESC
         LIMIT 8`
      )
      .all(sinceIso);

    const referrers = db
      .prepare(
        `SELECT referrer as source, COUNT(*) as count
         FROM visitor_events
         WHERE created_at >= ?
         GROUP BY referrer
         ORDER BY count DESC
         LIMIT 6`
      )
      .all(sinceIso) as Array<{ source: string; count: number }>;

    const inquiryPipeline = db
      .prepare(
        `SELECT status, COUNT(*) as count
         FROM inquiries
         GROUP BY status`
      )
      .all() as Array<{ status: string; count: number }>;

    const serviceBreakdown = db
      .prepare(
        `SELECT service_interest as service, COUNT(*) as count
         FROM inquiries
         GROUP BY service_interest
         ORDER BY count DESC`
      )
      .all() as Array<{ service: string; count: number }>;

    const careerByRole = db
      .prepare(
        `SELECT r.id as role_id, r.title as role_title, r.department, r.is_open,
                COUNT(a.id) as applicant_count,
                COUNT(CASE WHEN a.status = 'Applied' THEN 1 END) as applied_count,
                COUNT(CASE WHEN a.status = 'Shortlisted' THEN 1 END) as shortlisted_count,
                COUNT(CASE WHEN a.status = 'Interview' THEN 1 END) as interview_count,
                COUNT(CASE WHEN a.status = 'Rejected' THEN 1 END) as rejected_count
         FROM career_roles r
         LEFT JOIN career_applications a ON a.role_id = r.id
         GROUP BY r.id
         ORDER BY applicant_count DESC, r.created_at DESC`
      )
      .all();

    const careerByStatus = db
      .prepare(
        `SELECT status, COUNT(*) as count
         FROM career_applications
         GROUP BY status`
      )
      .all() as Array<{ status: string; count: number }>;

    const conversionRate =
      visitorSummary.unique_sessions > 0
        ? Number((((totalInquiries + rangeApplications) / visitorSummary.unique_sessions) * 100).toFixed(1))
        : 0;

    res.json({
      range,
      summary: {
        totalViews: visitorSummary.total_views,
        uniqueSessions: visitorSummary.unique_sessions,
        careerViews: visitorSummary.career_views,
        rangeInquiries: totalInquiries,
        allTimeInquiries,
        rangeApplications,
        allTimeApplications,
        leadConversionRate: conversionRate,
      },
      dailyTrend,
      topPages,
      referrers,
      inquiryPipeline,
      serviceBreakdown,
      careerByRole,
      careerByStatus,
    });
  });

  // =========================================================================
  // ADMIN INQUIRIES PIPELINE & CSV EXPORT
  // =========================================================================

  router.get('/admin/inquiries', requireAdminAuth, (req, res) => {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const status = typeof req.query.status === 'string' ? req.query.status.trim() : 'All';
    const service = typeof req.query.service === 'string' ? req.query.service.trim() : 'All';

    const conditions: string[] = [];
    const params: string[] = [];

    if (status && status !== 'All') {
      conditions.push('status = ?');
      params.push(status);
    }
    if (service && service !== 'All') {
      conditions.push('service_interest = ?');
      params.push(service);
    }
    if (search) {
      const likeTerm = `%${search}%`;
      conditions.push('(name LIKE ? OR email LIKE ? OR company LIKE ? OR message LIKE ?)');
      params.push(likeTerm, likeTerm, likeTerm, likeTerm);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const rows = db
      .prepare(`SELECT * FROM inquiries ${whereClause} ORDER BY created_at DESC LIMIT 200`)
      .all(...params);

    res.json({ inquiries: rows });
  });

  const InquiryStatusSchema = z.object({
    status: z.enum(['New', 'In Review', 'Contacted', 'Closed']),
  });

  router.patch('/admin/inquiries/:id', requireAdminAuth, requireCsrf, (req, res) => {
    const id = String(req.params.id || '').trim();
    const parsed = InquiryStatusSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid inquiry status.' });
      return;
    }

    const result = db.prepare('UPDATE inquiries SET status = ? WHERE id = ?').run(parsed.data.status, id);
    if (result.changes === 0) {
      res.status(404).json({ error: 'Inquiry not found.' });
      return;
    }

    res.json({ ok: true, id, status: parsed.data.status });
  });

  router.get('/admin/inquiries/export', requireAdminAuth, (_req, res) => {
    const rows = db.prepare('SELECT * FROM inquiries ORDER BY created_at DESC').all() as Array<{
      id: string;
      name: string;
      email: string;
      company: string;
      service_interest: string;
      budget_range: string;
      source: string;
      status: string;
      message: string;
      created_at: string;
    }>;

    const header = [
      'ID',
      'Name',
      'Email',
      'Company',
      'Service Interest',
      'Budget Range',
      'Source',
      'Status',
      'Message',
      'Created At',
    ].join(',');

    const lines = rows.map((r) =>
      [
        sanitizeCsvCell(r.id),
        sanitizeCsvCell(r.name),
        sanitizeCsvCell(r.email),
        sanitizeCsvCell(r.company),
        sanitizeCsvCell(r.service_interest),
        sanitizeCsvCell(r.budget_range),
        sanitizeCsvCell(r.source),
        sanitizeCsvCell(r.status),
        sanitizeCsvCell(r.message),
        sanitizeCsvCell(r.created_at),
      ].join(',')
    );

    const csv = [header, ...lines].join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="dhingal-nexus-inquiries.csv"');
    res.send(csv);
  });

  // =========================================================================
  // ADMIN CAREERS & APPLICANTS
  // =========================================================================

  router.get('/admin/careers/applications', requireAdminAuth, (req, res) => {
    const status = typeof req.query.status === 'string' ? req.query.status.trim() : 'All';
    const roleId = typeof req.query.roleId === 'string' ? req.query.roleId.trim() : 'All';
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';

    const conditions: string[] = [];
    const params: string[] = [];

    if (status && status !== 'All') {
      conditions.push('status = ?');
      params.push(status);
    }
    if (roleId && roleId !== 'All') {
      conditions.push('role_id = ?');
      params.push(roleId);
    }
    if (search) {
      const like = `%${search}%`;
      conditions.push('(applicant_name LIKE ? OR applicant_email LIKE ? OR role_title LIKE ?)');
      params.push(like, like, like);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const applications = db
      .prepare(`SELECT * FROM career_applications ${where} ORDER BY created_at DESC LIMIT 200`)
      .all(...params);

    const roles = db.prepare('SELECT * FROM career_roles ORDER BY created_at DESC').all();

    res.json({ applications, roles });
  });

  const AppStatusSchema = z.object({
    status: z.enum(['Applied', 'Shortlisted', 'Interview', 'Rejected']),
  });

  router.patch('/admin/careers/applications/:id', requireAdminAuth, requireCsrf, (req, res) => {
    const id = String(req.params.id || '').trim();
    const parsed = AppStatusSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid applicant status.' });
      return;
    }

    const result = db
      .prepare('UPDATE career_applications SET status = ? WHERE id = ?')
      .run(parsed.data.status, id);
    if (result.changes === 0) {
      res.status(404).json({ error: 'Application not found.' });
      return;
    }

    res.json({ ok: true, id, status: parsed.data.status });
  });

  const CreateRoleSchema = z.object({
    title: z.string().trim().min(3).max(120),
    department: z.string().trim().min(2).max(80),
    location: z.string().trim().min(2).max(120),
    employmentType: z.enum(['Full-Time', 'Contract', 'Internship']).default('Full-Time'),
    summary: z.string().trim().min(10).max(600),
    requirements: z.string().trim().min(10).max(1000),
  });

  router.post('/admin/careers/roles', requireAdminAuth, requireCsrf, (req, res) => {
    const parsed = CreateRoleSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid career role data.' });
      return;
    }

    const d = parsed.data;
    const id = generateRecordId('role');
    const createdAt = new Date().toISOString();

    db.prepare(
      `INSERT INTO career_roles (id, title, department, location, employment_type, summary, requirements, is_open, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)`
    ).run(id, d.title, d.department, d.location, d.employmentType, d.summary, d.requirements, createdAt);

    res.status(201).json({ ok: true, id });
  });

  router.patch('/admin/careers/roles/:id', requireAdminAuth, requireCsrf, (req, res) => {
    const id = String(req.params.id || '').trim();
    const schema = z.object({ isOpen: z.boolean() });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid role toggle payload.' });
      return;
    }

    const result = db
      .prepare('UPDATE career_roles SET is_open = ? WHERE id = ?')
      .run(parsed.data.isOpen ? 1 : 0, id);

    if (result.changes === 0) {
      res.status(404).json({ error: 'Career role not found.' });
      return;
    }
    res.json({ ok: true, id, isOpen: parsed.data.isOpen });
  });

  // =========================================================================
  // ADMIN CMS PAGES & BLOG EDITOR (SANITIZED ON SAVE & RENDER)
  // =========================================================================

  router.get('/admin/cms/pages', requireAdminAuth, (_req, res) => {
    const pages = db.prepare('SELECT * FROM cms_pages ORDER BY slug ASC').all();
    res.json({ pages });
  });

  const UpdateCmsPageSchema = z.object({
    title: z.string().trim().min(3).max(180),
    subtitle: z.string().trim().min(5).max(400),
    contentHtml: z.string().min(10).max(50000),
  });

  router.put('/admin/cms/pages/:slug', requireAdminAuth, requireCsrf, (req: AuthenticatedRequest, res) => {
    const slugSchema = z.enum(['about', 'privacy', 'terms', 'cookies']);
    const parsedSlug = slugSchema.safeParse(req.params.slug);
    if (!parsedSlug.success) {
      res.status(404).json({ error: 'CMS page slug not found.' });
      return;
    }

    const parsedBody = UpdateCmsPageSchema.safeParse(req.body);
    if (!parsedBody.success) {
      res.status(400).json({ error: parsedBody.error.issues[0]?.message || 'Invalid CMS content.' });
      return;
    }

    const cleanHtml = sanitizeRichHtml(parsedBody.data.contentHtml);
    const nowIso = new Date().toISOString();
    const admin = req.admin!;

    db.prepare(
      `UPDATE cms_pages SET title = ?, subtitle = ?, content_html = ?, updated_at = ?, updated_by = ?
       WHERE slug = ?`
    ).run(parsedBody.data.title, parsedBody.data.subtitle, cleanHtml, nowIso, admin.email, parsedSlug.data);

    recordSecurityAudit({
      eventType: 'CMS_UPDATED',
      actorEmail: admin.email,
      ipAddress: getClientIp(req),
      userAgent: req.get('user-agent') || 'unknown',
      detail: `Updated & HTML-sanitized CMS page "${parsedSlug.data}".`,
    });

    res.json({ ok: true, slug: parsedSlug.data, sanitizedHtml: cleanHtml, updatedAt: nowIso });
  });

  router.get('/admin/blog', requireAdminAuth, (_req, res) => {
    const posts = db.prepare('SELECT * FROM blog_posts ORDER BY created_at DESC').all();
    res.json({ posts });
  });

  const BlogPostSchema = z.object({
    title: z.string().trim().min(4).max(180),
    slug: z
      .string()
      .trim()
      .min(3)
      .max(120)
      .regex(/^[a-z0-9-]+$/, 'Slug may only contain lowercase letters, numbers, and hyphens.'),
    excerpt: z.string().trim().min(10).max(400),
    category: z.enum(['AI Agents', 'Enterprise AI', 'Robotics', 'Commerce', 'Security']),
    author: z.string().trim().min(2).max(80),
    readTime: z.string().trim().min(2).max(30),
    coverImage: SafeOptionalUrlSchema.refine((v) => v.length > 0, {
      message: 'Valid cover image path or http(s) URL is required.',
    }),
    contentHtml: z.string().min(10).max(50000),
    published: z.boolean().default(true),
  });

  router.post('/admin/blog', requireAdminAuth, requireCsrf, (req: AuthenticatedRequest, res) => {
    const parsed = BlogPostSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid blog article payload.' });
      return;
    }

    const d = parsed.data;
    const cleanHtml = sanitizeRichHtml(d.contentHtml);
    const id = generateRecordId('post');
    const nowIso = new Date().toISOString();

    const dup = db.prepare('SELECT id FROM blog_posts WHERE slug = ?').get(d.slug);
    if (dup) {
      res.status(409).json({ error: 'An article with this slug already exists.' });
      return;
    }

    db.prepare(
      `INSERT INTO blog_posts (id, slug, title, excerpt, category, author, read_time, cover_image, content_html, published, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      d.slug,
      d.title,
      d.excerpt,
      d.category,
      d.author,
      d.readTime,
      d.coverImage,
      cleanHtml,
      d.published ? 1 : 0,
      nowIso,
      nowIso
    );

    recordSecurityAudit({
      eventType: 'CMS_UPDATED',
      actorEmail: req.admin!.email,
      ipAddress: getClientIp(req),
      userAgent: req.get('user-agent') || 'unknown',
      detail: `Created & sanitized blog article "${d.slug}".`,
    });

    res.status(201).json({ ok: true, id, sanitizedHtml: cleanHtml });
  });

  router.put('/admin/blog/:id', requireAdminAuth, requireCsrf, (req: AuthenticatedRequest, res) => {
    const id = String(req.params.id || '').trim();
    const parsed = BlogPostSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid blog article payload.' });
      return;
    }

    const d = parsed.data;
    const cleanHtml = sanitizeRichHtml(d.contentHtml);
    const nowIso = new Date().toISOString();

    const dup = db.prepare('SELECT id FROM blog_posts WHERE slug = ? AND id != ?').get(d.slug, id);
    if (dup) {
      res.status(409).json({ error: 'Another article already uses this slug.' });
      return;
    }

    const result = db
      .prepare(
        `UPDATE blog_posts
         SET slug = ?, title = ?, excerpt = ?, category = ?, author = ?, read_time = ?, cover_image = ?, content_html = ?, published = ?, updated_at = ?
         WHERE id = ?`
      )
      .run(
        d.slug,
        d.title,
        d.excerpt,
        d.category,
        d.author,
        d.readTime,
        d.coverImage,
        cleanHtml,
        d.published ? 1 : 0,
        nowIso,
        id
      );

    if (result.changes === 0) {
      res.status(404).json({ error: 'Blog post not found.' });
      return;
    }

    recordSecurityAudit({
      eventType: 'CMS_UPDATED',
      actorEmail: req.admin!.email,
      ipAddress: getClientIp(req),
      userAgent: req.get('user-agent') || 'unknown',
      detail: `Updated & sanitized blog article "${d.slug}".`,
    });

    res.json({ ok: true, id, sanitizedHtml: cleanHtml });
  });

  router.delete('/admin/blog/:id', requireAdminAuth, requireCsrf, (req: AuthenticatedRequest, res) => {
    const id = String(req.params.id || '').trim();
    const result = db.prepare('DELETE FROM blog_posts WHERE id = ?').run(id);
    if (result.changes === 0) {
      res.status(404).json({ error: 'Blog post not found.' });
      return;
    }

    recordSecurityAudit({
      eventType: 'CMS_UPDATED',
      actorEmail: req.admin!.email,
      ipAddress: getClientIp(req),
      userAgent: req.get('user-agent') || 'unknown',
      detail: `Deleted blog article ${id}.`,
    });

    res.json({ ok: true });
  });

  // =========================================================================
  // ADMIN SITE SETTINGS, SEO, TESTIMONIALS & FAQS
  // =========================================================================

  const UploadLogoSchema = z.object({
    target: z.enum(['header', 'footer']),
    dataUrl: z.string().min(30).max(1_500_000),
  });

  function hasValidRasterMagicBytes(mime: string, buf: Buffer): boolean {
    if (buf.length < 12) return false;
    if (mime === 'image/png') {
      return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
    }
    if (mime === 'image/jpeg') {
      return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
    }
    if (mime === 'image/gif') {
      return (
        buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x38
      );
    }
    if (mime === 'image/webp') {
      return (
        buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
        buf.subarray(8, 12).toString('ascii') === 'WEBP'
      );
    }
    return false;
  }

  router.post('/admin/upload-logo', requireAdminAuth, requireCsrf, (req: AuthenticatedRequest, res) => {
    const parsed = UploadLogoSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid logo image payload.' });
      return;
    }

    const match = /^data:(image\/(?:png|jpeg|webp|gif));base64,([A-Za-z0-9+/=]+)$/.exec(
      parsed.data.dataUrl.trim()
    );
    if (!match) {
      res.status(400).json({
        error: 'Only PNG, JPG, WebP, or GIF image uploads are permitted.',
      });
      return;
    }

    const mimeType = match[1];
    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.length === 0 || buffer.length > 1_048_576) {
      res.status(400).json({ error: 'Logo file size must be under 1 MB.' });
      return;
    }
    if (!hasValidRasterMagicBytes(mimeType, buffer)) {
      res.status(400).json({ error: 'Uploaded file does not match a valid raster image format.' });
      return;
    }

    const id = generateRecordId(`logo_${parsed.data.target}`);
    db.prepare(
      'INSERT INTO uploaded_assets (id, mime_type, data_blob, created_at) VALUES (?, ?, ?, ?)'
    ).run(id, mimeType, buffer, new Date().toISOString());

    recordSecurityAudit({
      eventType: 'CMS_UPDATED',
      actorEmail: req.admin!.email,
      ipAddress: getClientIp(req),
      userAgent: req.get('user-agent') || 'unknown',
      detail: `Uploaded ${parsed.data.target} logo asset (${mimeType}, ${buffer.length} bytes).`,
    });

    res.status(201).json({ ok: true, url: `/api/assets/logo/${id}` });
  });

  const NavRouteSchema = z.enum([
    'home',
    'services',
    'insights',
    'about',
    'careers',
    'hire-us',
    'contact',
    'privacy',
    'terms',
    'cookies',
  ]);

  const NavSubMenuSchema = z.object({
    id: z.string().trim().min(1).max(40),
    label: z.string().trim().min(1).max(40),
    route: NavRouteSchema,
    service: z.string().trim().max(60).optional().default(''),
    enabled: z.boolean(),
  });

  const LogoConfigSchema = z.object({
    url: SafeOptionalUrlSchema.optional().default(''),
    width: z.number().int().min(16).max(320),
    height: z.number().int().min(16).max(120),
    position: z.enum(['left', 'center', 'right']),
  });

  const HomeSectionsSchema = z.object({
    hero: z.boolean(),
    metrics: z.boolean(),
    services: z.boolean(),
    testimonials: z.boolean(),
    faqs: z.boolean(),
    blog: z.boolean(),
  });

  const HireUsModelSchema = z.object({
    id: z.string().trim().min(1).max(40),
    title: z.string().trim().min(2).max(80),
    badge: z.string().trim().min(1).max(80),
    description: z.string().trim().min(5).max(400),
    deliverables: z.array(z.string().trim().min(1).max(120)).max(8),
  });

  const HireUsSchema = z.object({
    eyebrow: z.string().trim().min(2).max(80),
    title: z.string().trim().min(4).max(160),
    subtitle: z.string().trim().min(10).max(500),
    show_models: z.boolean(),
    models: z.array(HireUsModelSchema).max(6),
    highlights: z.array(z.string().trim().min(2).max(140)).max(8),
    show_calendly: z.boolean(),
    show_form: z.boolean(),
    form_title: z.string().trim().min(2).max(100),
    form_submit_label: z.string().trim().min(2).max(60),
  });

  const UpdateSettingsSchema = z.object({
    brandName: z.string().trim().min(2).max(80),
    logoText: z.string().trim().min(2).max(80),
    logoUrl: SafeOptionalUrlSchema.optional().default(''),
    headerCtaLabel: z.string().trim().min(2).max(30),
    footerSummary: z.string().trim().min(10).max(500),
    contactEmail: z.string().trim().email().max(160),
    websiteUrl: SafeOptionalUrlSchema.refine((v) => v.length > 0, { message: 'Valid website URL required.' }),
    officeAddress: z.string().trim().min(10).max(350),
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
    calendlyUrl: SafeOptionalUrlSchema.optional().default(''),
    calendlyEnabled: z.boolean().optional().default(true),
    headerLogo: LogoConfigSchema.optional(),
    footerLogo: LogoConfigSchema.optional(),
    homeSections: HomeSectionsSchema.optional(),
    hireUs: HireUsSchema.optional(),
    navItems: z
      .array(
        z.object({
          id: z.string().trim().min(1).max(40),
          label: z.string().trim().min(1).max(40),
          route: NavRouteSchema,
          enabled: z.boolean(),
          children: z.array(NavSubMenuSchema).max(12).optional().default([]),
        })
      )
      .min(1)
      .max(12),
    socialLinks: z
      .array(
        z.object({
          platform: z.enum(['LinkedIn', 'GitHub', 'X', 'YouTube', 'Instagram']),
          url: SafeOptionalUrlSchema,
          enabled: z.boolean(),
        })
      )
      .max(6),
  });

  router.put('/admin/settings', requireAdminAuth, requireCsrf, (req: AuthenticatedRequest, res) => {
    const parsed = UpdateSettingsSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid site settings payload.' });
      return;
    }

    const d = parsed.data;
    const nowIso = new Date().toISOString();

    const currentRow = db
      .prepare('SELECT ui_config_json, logo_url FROM site_settings WHERE id = ?')
      .get('default') as { ui_config_json?: string; logo_url?: string } | undefined;
    const existingUi = parseUiConfig(currentRow?.ui_config_json, currentRow?.logo_url || '');

    const nextHeaderLogo = d.headerLogo
      ? d.headerLogo
      : { ...existingUi.header_logo, url: d.logoUrl || existingUi.header_logo.url };

    const nextUiConfig = {
      calendly_enabled: typeof d.calendlyEnabled === 'boolean' ? d.calendlyEnabled : existingUi.calendly_enabled,
      header_logo: nextHeaderLogo,
      footer_logo: d.footerLogo || existingUi.footer_logo,
      home_sections: d.homeSections || existingUi.home_sections,
      hire_us: d.hireUs || existingUi.hire_us,
    };

    db.prepare(
      `UPDATE site_settings
       SET brand_name = ?, logo_text = ?, logo_url = ?, header_cta_label = ?, footer_summary = ?,
           contact_email = ?, website_url = ?, office_address = ?, latitude = ?, longitude = ?,
           calendly_url = ?, nav_items_json = ?, social_links_json = ?, ui_config_json = ?, updated_at = ?
       WHERE id = 'default'`
    ).run(
      d.brandName,
      d.logoText,
      nextHeaderLogo.url || d.logoUrl || '',
      d.headerCtaLabel,
      d.footerSummary,
      normalizeEmail(d.contactEmail),
      d.websiteUrl,
      d.officeAddress,
      d.latitude,
      d.longitude,
      d.calendlyUrl || '',
      JSON.stringify(d.navItems),
      JSON.stringify(d.socialLinks),
      JSON.stringify(nextUiConfig),
      nowIso
    );

    recordSecurityAudit({
      eventType: 'CMS_UPDATED',
      actorEmail: req.admin!.email,
      ipAddress: getClientIp(req),
      userAgent: req.get('user-agent') || 'unknown',
      detail: 'Updated site branding, logos, menus, Calendly toggle, homepage sections, Hire Us page, and map coordinates.',
    });

    res.json({ ok: true, updatedAt: nowIso });
  });

  router.get('/admin/seo', requireAdminAuth, (_req, res) => {
    const seo = db.prepare('SELECT * FROM seo_configs ORDER BY route_key ASC').all();
    res.json({ seo });
  });

  const UpdateSeoSchema = z.object({
    metaTitle: z.string().trim().min(10).max(120),
    metaDescription: z.string().trim().min(30).max(260),
    ogTitle: z.string().trim().min(10).max(120),
    ogDescription: z.string().trim().min(20).max(260),
    canonicalPath: z.string().trim().min(1).max(100).startsWith('/'),
  });

  router.put('/admin/seo/:routeKey', requireAdminAuth, requireCsrf, (req: AuthenticatedRequest, res) => {
    const keySchema = z.enum(['home', 'services', 'insights', 'about', 'careers', 'hire-us', 'contact', 'privacy', 'terms', 'cookies']);
    const parsedKey = keySchema.safeParse(req.params.routeKey);
    if (!parsedKey.success) {
      res.status(404).json({ error: 'SEO route key not found.' });
      return;
    }

    const parsedBody = UpdateSeoSchema.safeParse(req.body);
    if (!parsedBody.success) {
      res.status(400).json({ error: parsedBody.error.issues[0]?.message || 'Invalid SEO metadata.' });
      return;
    }

    const d = parsedBody.data;
    const nowIso = new Date().toISOString();
    db.prepare(
      `UPDATE seo_configs
       SET meta_title = ?, meta_description = ?, og_title = ?, og_description = ?, canonical_path = ?, updated_at = ?
       WHERE route_key = ?`
    ).run(d.metaTitle, d.metaDescription, d.ogTitle, d.ogDescription, d.canonicalPath, nowIso, parsedKey.data);

    recordSecurityAudit({
      eventType: 'CMS_UPDATED',
      actorEmail: req.admin!.email,
      ipAddress: getClientIp(req),
      userAgent: req.get('user-agent') || 'unknown',
      detail: `Updated SEO metadata for route "${parsedKey.data}".`,
    });

    res.json({ ok: true, updatedAt: nowIso });
  });

  router.get('/admin/testimonials', requireAdminAuth, (_req, res) => {
    const testimonials = db.prepare('SELECT * FROM testimonials ORDER BY sort_order ASC, created_at DESC').all();
    res.json({ testimonials });
  });

  const TestimonialSchema = z.object({
    clientName: z.string().trim().min(2).max(100),
    role: z.string().trim().min(2).max(100),
    company: z.string().trim().min(2).max(100),
    quote: z.string().trim().min(15).max(800),
    metricOutcome: z.string().trim().min(3).max(120),
    serviceTag: z.string().trim().min(2).max(60),
    published: z.boolean().default(true),
    sortOrder: z.number().int().min(0).max(999).default(0),
  });

  router.post('/admin/testimonials', requireAdminAuth, requireCsrf, (req: AuthenticatedRequest, res) => {
    const parsed = TestimonialSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid testimonial.' });
      return;
    }
    const d = parsed.data;
    const id = generateRecordId('test');
    db.prepare(
      `INSERT INTO testimonials (id, client_name, role, company, quote, metric_outcome, service_tag, published, sort_order, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(id, d.clientName, d.role, d.company, d.quote, d.metricOutcome, d.serviceTag, d.published ? 1 : 0, d.sortOrder, new Date().toISOString());

    res.status(201).json({ ok: true, id });
  });

  router.put('/admin/testimonials/:id', requireAdminAuth, requireCsrf, (req, res) => {
    const id = String(req.params.id || '').trim();
    const parsed = TestimonialSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid testimonial.' });
      return;
    }
    const d = parsed.data;
    const result = db
      .prepare(
        `UPDATE testimonials
         SET client_name = ?, role = ?, company = ?, quote = ?, metric_outcome = ?, service_tag = ?, published = ?, sort_order = ?
         WHERE id = ?`
      )
      .run(d.clientName, d.role, d.company, d.quote, d.metricOutcome, d.serviceTag, d.published ? 1 : 0, d.sortOrder, id);

    if (result.changes === 0) {
      res.status(404).json({ error: 'Testimonial not found.' });
      return;
    }
    res.json({ ok: true });
  });

  router.delete('/admin/testimonials/:id', requireAdminAuth, requireCsrf, (req, res) => {
    const id = String(req.params.id || '').trim();
    const result = db.prepare('DELETE FROM testimonials WHERE id = ?').run(id);
    if (result.changes === 0) {
      res.status(404).json({ error: 'Testimonial not found.' });
      return;
    }
    res.json({ ok: true });
  });

  router.get('/admin/faqs', requireAdminAuth, (_req, res) => {
    const faqs = db.prepare('SELECT * FROM faqs ORDER BY sort_order ASC, created_at DESC').all();
    res.json({ faqs });
  });

  const FaqSchema = z.object({
    question: z.string().trim().min(8).max(240),
    answer: z.string().trim().min(15).max(1500),
    category: z.string().trim().min(2).max(60),
    published: z.boolean().default(true),
    sortOrder: z.number().int().min(0).max(999).default(0),
  });

  router.post('/admin/faqs', requireAdminAuth, requireCsrf, (req, res) => {
    const parsed = FaqSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid FAQ.' });
      return;
    }
    const d = parsed.data;
    const id = generateRecordId('faq');
    db.prepare(
      `INSERT INTO faqs (id, question, answer, category, published, sort_order, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(id, d.question, d.answer, d.category, d.published ? 1 : 0, d.sortOrder, new Date().toISOString());
    res.status(201).json({ ok: true, id });
  });

  router.put('/admin/faqs/:id', requireAdminAuth, requireCsrf, (req, res) => {
    const id = String(req.params.id || '').trim();
    const parsed = FaqSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid FAQ.' });
      return;
    }
    const d = parsed.data;
    const result = db
      .prepare(
        `UPDATE faqs SET question = ?, answer = ?, category = ?, published = ?, sort_order = ? WHERE id = ?`
      )
      .run(d.question, d.answer, d.category, d.published ? 1 : 0, d.sortOrder, id);
    if (result.changes === 0) {
      res.status(404).json({ error: 'FAQ not found.' });
      return;
    }
    res.json({ ok: true });
  });

  router.delete('/admin/faqs/:id', requireAdminAuth, requireCsrf, (req, res) => {
    const id = String(req.params.id || '').trim();
    const result = db.prepare('DELETE FROM faqs WHERE id = ?').run(id);
    if (result.changes === 0) {
      res.status(404).json({ error: 'FAQ not found.' });
      return;
    }
    res.json({ ok: true });
  });

  return router;
}
