import Database from 'better-sqlite3';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { sanitizeRichHtml } from './security.ts';

const DB_MODULE_DIR = path.dirname(fileURLToPath(import.meta.url));

function isDirWritable(dir: string): boolean {
  try {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const probe = path.join(dir, `.probe-${process.pid}-${Date.now()}`);
    fs.writeFileSync(probe, 'ok');
    fs.rmSync(probe, { force: true });
    return true;
  } catch {
    return false;
  }
}

function resolveDbPath(): string {
  const primaryDir = path.resolve(DB_MODULE_DIR, '..', 'data');
  const primaryDb = path.join(primaryDir, 'dhingal_nexus.db');

  const dirOk = isDirWritable(primaryDir);
  let dbFileWritable = true;
  if (dirOk && fs.existsSync(primaryDb)) {
    try {
      fs.accessSync(primaryDb, fs.constants.R_OK | fs.constants.W_OK);
    } catch {
      dbFileWritable = false;
    }
  }

  if (dirOk && dbFileWritable) {
    return primaryDb;
  }

  // Fallback for read-only container layers or non-root Cloud Run runtime users
  const fallbackDir = path.join(os.tmpdir(), 'dhingal-nexus-data');
  if (!fs.existsSync(fallbackDir)) {
    fs.mkdirSync(fallbackDir, { recursive: true });
  }
  const fallbackDb = path.join(fallbackDir, 'dhingal_nexus.db');
  if (!fs.existsSync(fallbackDb) && fs.existsSync(primaryDb)) {
    try {
      fs.copyFileSync(primaryDb, fallbackDb);
    } catch {
      // Fresh DB will be initialized if primary is unreadable
    }
  }
  console.warn(`[DB] Using writable fallback directory: ${fallbackDir}`);
  return fallbackDb;
}

const DB_PATH = resolveDbPath();

function openDatabaseAt(targetPath: string): InstanceType<typeof Database> {
  try {
    const instance = new Database(targetPath);
    instance.pragma('journal_mode = WAL');
    instance.pragma('foreign_keys = ON');
    return instance;
  } catch (err) {
    console.warn('[DB] Recovering SQLite database after startup error:', err);
    for (const suffix of ['-wal', '-shm']) {
      const sidecar = `${targetPath}${suffix}`;
      if (fs.existsSync(sidecar)) {
        fs.rmSync(sidecar, { force: true });
      }
    }
    try {
      const instance = new Database(targetPath);
      instance.pragma('journal_mode = WAL');
      instance.pragma('foreign_keys = ON');
      return instance;
    } catch {
      if (fs.existsSync(targetPath)) {
        fs.renameSync(targetPath, `${targetPath}.corrupt.${Date.now()}`);
      }
      const instance = new Database(targetPath);
      instance.pragma('journal_mode = WAL');
      instance.pragma('foreign_keys = ON');
      return instance;
    }
  }
}

export const db = openDatabaseAt(DB_PATH);

function handleShutdown(): void {
  try {
    db.pragma('wal_checkpoint(TRUNCATE)');
  } catch {
    // Ignore on shutdown
  }
  process.exit(0);
}

process.once('SIGTERM', handleShutdown);
process.once('SIGINT', handleShutdown);

export function initializeDatabase(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS admin_users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'admin',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS admin_sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      email TEXT NOT NULL,
      ip_address TEXT NOT NULL,
      user_agent TEXT NOT NULL,
      created_at TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      revoked_at TEXT,
      FOREIGN KEY (user_id) REFERENCES admin_users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS login_attempts (
      ip_address TEXT PRIMARY KEY,
      failed_count INTEGER NOT NULL DEFAULT 0,
      locked_until TEXT,
      last_attempt_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS security_audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event_type TEXT NOT NULL,
      actor_email TEXT,
      ip_address TEXT NOT NULL,
      user_agent TEXT NOT NULL,
      detail TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS cms_pages (
      slug TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      subtitle TEXT NOT NULL,
      content_html TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      updated_by TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS blog_posts (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      excerpt TEXT NOT NULL,
      category TEXT NOT NULL,
      author TEXT NOT NULL,
      read_time TEXT NOT NULL,
      cover_image TEXT NOT NULL,
      content_html TEXT NOT NULL,
      published INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS career_roles (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      department TEXT NOT NULL,
      location TEXT NOT NULL,
      employment_type TEXT NOT NULL,
      summary TEXT NOT NULL,
      requirements TEXT NOT NULL,
      is_open INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS career_applications (
      id TEXT PRIMARY KEY,
      role_id TEXT NOT NULL,
      role_title TEXT NOT NULL,
      applicant_name TEXT NOT NULL,
      applicant_email TEXT NOT NULL,
      phone TEXT NOT NULL,
      portfolio_url TEXT NOT NULL,
      resume_url TEXT NOT NULL,
      cover_note TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Applied',
      created_at TEXT NOT NULL,
      FOREIGN KEY (role_id) REFERENCES career_roles(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS inquiries (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      company TEXT NOT NULL,
      service_interest TEXT NOT NULL,
      budget_range TEXT NOT NULL,
      message TEXT NOT NULL,
      source TEXT NOT NULL DEFAULT 'Contact',
      status TEXT NOT NULL DEFAULT 'New',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS visitor_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id TEXT NOT NULL,
      path TEXT NOT NULL,
      page_title TEXT NOT NULL,
      referrer TEXT NOT NULL,
      event_type TEXT NOT NULL,
      consent_granted INTEGER NOT NULL DEFAULT 1,
      user_agent_group TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS site_settings (
      id TEXT PRIMARY KEY,
      brand_name TEXT NOT NULL,
      logo_text TEXT NOT NULL,
      logo_url TEXT NOT NULL,
      header_cta_label TEXT NOT NULL,
      footer_summary TEXT NOT NULL,
      contact_email TEXT NOT NULL,
      website_url TEXT NOT NULL,
      office_address TEXT NOT NULL,
      latitude REAL NOT NULL,
      longitude REAL NOT NULL,
      calendly_url TEXT NOT NULL,
      nav_items_json TEXT NOT NULL,
      social_links_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS seo_configs (
      route_key TEXT PRIMARY KEY,
      route_label TEXT NOT NULL,
      meta_title TEXT NOT NULL,
      meta_description TEXT NOT NULL,
      og_title TEXT NOT NULL,
      og_description TEXT NOT NULL,
      canonical_path TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS testimonials (
      id TEXT PRIMARY KEY,
      client_name TEXT NOT NULL,
      role TEXT NOT NULL,
      company TEXT NOT NULL,
      quote TEXT NOT NULL,
      metric_outcome TEXT NOT NULL,
      service_tag TEXT NOT NULL,
      published INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS faqs (
      id TEXT PRIMARY KEY,
      question TEXT NOT NULL,
      answer TEXT NOT NULL,
      category TEXT NOT NULL,
      published INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS uploaded_assets (
      id TEXT PRIMARY KEY,
      mime_type TEXT NOT NULL,
      data_blob BLOB NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_visitor_created ON visitor_events(created_at);
    CREATE INDEX IF NOT EXISTS idx_visitor_path ON visitor_events(path);
    CREATE INDEX IF NOT EXISTS idx_inquiries_status ON inquiries(status);
    CREATE INDEX IF NOT EXISTS idx_applications_role ON career_applications(role_id);
  `);

  // Idempotent migration: add ui_config_json to site_settings if absent
  const siteColumns = db.prepare('PRAGMA table_info(site_settings)').all() as Array<{ name: string }>;
  if (!siteColumns.some((col) => col.name === 'ui_config_json')) {
    db.exec("ALTER TABLE site_settings ADD COLUMN ui_config_json TEXT NOT NULL DEFAULT '{}'");
  }

  seedInitialData();
}

export const DEFAULT_UI_CONFIG = {
  calendly_enabled: true,
  header_logo: {
    url: '',
    width: 32,
    height: 32,
    position: 'left' as 'left' | 'center' | 'right',
  },
  footer_logo: {
    url: '',
    width: 36,
    height: 36,
    position: 'left' as 'left' | 'center' | 'right',
  },
  home_sections: {
    hero: true,
    metrics: true,
    services: true,
    testimonials: true,
    faqs: true,
    blog: true,
  },
  hire_us: {
    eyebrow: 'Dedicated Teams & Turnkey Delivery',
    title: 'Hire Dhingal Nexus Principal Engineers',
    subtitle:
      'Partner directly with our Ahmedabad & global engineering pods for autonomous AI agents, private RAG pipelines, Geek+ warehouse robotics, and enterprise Magento, Shopify, Laravel, React, and Python builds.',
    show_models: true,
    models: [
      {
        id: 'model-pod',
        title: 'Dedicated Engineering Pod',
        badge: 'Monthly Retainer · 2–6 Engineers',
        description:
          'Embedded senior engineers integrating directly into your Slack, Jira, and GitHub workflows with weekly sprint demos.',
        deliverables: [
          'Principal architect oversight included',
          'Full CI/CD, automated tests & OWASP checks',
          'Predictable bi-weekly velocity reporting',
        ],
      },
      {
        id: 'model-turnkey',
        title: 'Fixed-Scope Architecture Build',
        badge: 'Milestone Delivery · 4–12 Weeks',
        description:
          'End-to-end delivery of custom RAG pipelines, Geek+ RCS/WMS connectors, or Magento 2 / Shopify / Laravel migrations.',
        deliverables: [
          'Signed technical blueprint & milestone SLAs',
          'Load & security verification prior to handoff',
          'Comprehensive runbooks & team training',
        ],
      },
      {
        id: 'model-advisory',
        title: 'Fractional AI & Robotics Advisory',
        badge: 'Architecture Review · Sprint Audits',
        description:
          'Deep technical audits for LLM hallucination reduction, warehouse wave latency bottlenecks, and checkout scaling.',
        deliverables: [
          'Root-cause latency & cost diagnostics',
          'Vendor-neutral stack recommendations',
          'Production hardening checklist',
        ],
      },
    ],
    highlights: [
      'Direct principal engineer review within 1 business day',
      'Clean IP ownership & repository handoff from day one',
      'Zero-vulnerability OWASP Top 10 & strict SQL/XSS hardening',
      'Proven across AI Agents, Geek+ Robotics & High-Traffic Commerce',
    ],
    show_calendly: true,
    show_form: true,
    form_title: 'Tell Us About Your Build',
    form_submit_label: 'Request Engineering Proposal',
  },
};

export function parseUiConfig(rawJson: string | undefined, fallbackHeaderLogoUrl = '') {
  let parsed: Record<string, unknown> = {};
  try {
    if (rawJson) {
      parsed = JSON.parse(rawJson) as Record<string, unknown>;
    }
  } catch {
    parsed = {};
  }

  const hl = (parsed.header_logo as Record<string, unknown> | undefined) || {};
  const fl = (parsed.footer_logo as Record<string, unknown> | undefined) || {};
  const hs = (parsed.home_sections as Record<string, unknown> | undefined) || {};
  const hu = (parsed.hire_us as Record<string, unknown> | undefined) || {};

  const clampDim = (val: unknown, fallback: number, min: number, max: number) => {
    const n = Number(val);
    return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : fallback;
  };
  const safePos = (val: unknown): 'left' | 'center' | 'right' =>
    val === 'center' || val === 'right' ? val : 'left';

  return {
    calendly_enabled:
      typeof parsed.calendly_enabled === 'boolean'
        ? parsed.calendly_enabled
        : DEFAULT_UI_CONFIG.calendly_enabled,
    header_logo: {
      url: typeof hl.url === 'string' ? hl.url : fallbackHeaderLogoUrl || '',
      width: clampDim(hl.width, DEFAULT_UI_CONFIG.header_logo.width, 16, 320),
      height: clampDim(hl.height, DEFAULT_UI_CONFIG.header_logo.height, 16, 120),
      position: safePos(hl.position),
    },
    footer_logo: {
      url: typeof fl.url === 'string' ? fl.url : '',
      width: clampDim(fl.width, DEFAULT_UI_CONFIG.footer_logo.width, 16, 320),
      height: clampDim(fl.height, DEFAULT_UI_CONFIG.footer_logo.height, 16, 120),
      position: safePos(fl.position),
    },
    home_sections: {
      hero: typeof hs.hero === 'boolean' ? hs.hero : true,
      metrics: typeof hs.metrics === 'boolean' ? hs.metrics : true,
      services: typeof hs.services === 'boolean' ? hs.services : true,
      testimonials: typeof hs.testimonials === 'boolean' ? hs.testimonials : true,
      faqs: typeof hs.faqs === 'boolean' ? hs.faqs : true,
      blog: typeof hs.blog === 'boolean' ? hs.blog : true,
    },
    hire_us: {
      eyebrow:
        typeof hu.eyebrow === 'string' && hu.eyebrow.trim()
          ? hu.eyebrow
          : DEFAULT_UI_CONFIG.hire_us.eyebrow,
      title:
        typeof hu.title === 'string' && hu.title.trim() ? hu.title : DEFAULT_UI_CONFIG.hire_us.title,
      subtitle:
        typeof hu.subtitle === 'string' && hu.subtitle.trim()
          ? hu.subtitle
          : DEFAULT_UI_CONFIG.hire_us.subtitle,
      show_models:
        typeof hu.show_models === 'boolean' ? hu.show_models : DEFAULT_UI_CONFIG.hire_us.show_models,
      models: Array.isArray(hu.models) && hu.models.length > 0 ? hu.models : DEFAULT_UI_CONFIG.hire_us.models,
      highlights:
        Array.isArray(hu.highlights) ? hu.highlights : DEFAULT_UI_CONFIG.hire_us.highlights,
      show_calendly:
        typeof hu.show_calendly === 'boolean'
          ? hu.show_calendly
          : DEFAULT_UI_CONFIG.hire_us.show_calendly,
      show_form:
        typeof hu.show_form === 'boolean' ? hu.show_form : DEFAULT_UI_CONFIG.hire_us.show_form,
      form_title:
        typeof hu.form_title === 'string' && hu.form_title.trim()
          ? hu.form_title
          : DEFAULT_UI_CONFIG.hire_us.form_title,
      form_submit_label:
        typeof hu.form_submit_label === 'string' && hu.form_submit_label.trim()
          ? hu.form_submit_label
          : DEFAULT_UI_CONFIG.hire_us.form_submit_label,
    },
  };
}

function seedInitialData(): void {
  const nowIso = new Date().toISOString();

  // 1. Seed CMS Pages idempotently (guarantees about, privacy, terms, cookies always exist)
  const pageCount = (db.prepare('SELECT COUNT(*) as cnt FROM cms_pages').get() as { cnt: number }).cnt;
  if (pageCount < 4) {
    const insertPage = db.prepare(`
      INSERT OR IGNORE INTO cms_pages (slug, title, subtitle, content_html, updated_at, updated_by)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    const pages = [
      {
        slug: 'about',
        title: 'Engineering Intelligent Systems from Ahmedabad to Global Warehouses',
        subtitle: 'Dhingal Nexus builds production AI agents, private RAG infrastructure, Geek+ robotics orchestration, and high-throughput e-commerce platforms.',
        content_html: sanitizeRichHtml(`
          <h2>Who We Are</h2>
          <p>Dhingal Nexus is a specialized systems engineering studio headquartered at <strong>TNTC, Nikol, Ahmedabad (23.0330° N, 72.6681° E)</strong>. We bridge enterprise software engineering with physical warehouse automation and applied AI—delivering systems measured by throughput, accuracy, and operational uptime.</p>
          <h2>Core Engineering Disciplines</h2>
          <ul>
            <li><strong>Autonomous AI Agents:</strong> Deterministic tool-calling workflows with strict schema validation, human-in-the-loop approvals, and auditable execution traces.</li>
            <li><strong>Enterprise RAG Pipelines:</strong> Hybrid vector + BM25 retrieval grounded in private enterprise documentation with zero data leakage to public training pools.</li>
            <li><strong>Geek+ Warehouse Robotics:</strong> Direct WMS-to-RCS integration for P800, RS, and PopPick fleets—optimizing wave planning, pick accuracy, and slotting velocity.</li>
            <li><strong>Enterprise Commerce Platforms:</strong> High-availability Magento 2, Shopify Plus, and Laravel architectures built for multi-warehouse inventory sync and sub-second checkout.</li>
          </ul>
          <blockquote>Every line of code we ship is built for real-world auditability: zero black-box shortcuts, parameterized data layers, and verifiable SLA metrics.</blockquote>
        `),
      },
      {
        slug: 'privacy',
        title: 'Privacy Policy',
        subtitle: 'How Dhingal Nexus collects, processes, and protects inquiry, career, and analytics records.',
        content_html: sanitizeRichHtml(`
          <h2>1. Information We Collect</h2>
          <p>When you submit a project inquiry or career application on <strong>dhingalnexus.com</strong>, we collect only the contact details, project context, or professional links you explicitly provide. We never sell or broker personal data.</p>
          <h2>2. First-Party Visitor Analytics</h2>
          <p>Our website operates privacy-friendly first-party telemetry that activates <strong>only after you grant analytics consent</strong> in Cookie Settings. Visitor IP addresses are never stored in raw form in analytics logs; sessions use ephemeral cryptographic identifiers.</p>
          <h2>3. Security & Data Retention</h2>
          <p>All submissions are validated via strict server-side schemas and stored using parameterized database queries. For deletion or data access requests, contact <a href="mailto:contact@dhingalnexus.com">contact@dhingalnexus.com</a>.</p>
        `),
      },
      {
        slug: 'terms',
        title: 'Terms of Service',
        subtitle: 'Governing access to dhingalnexus.com and commercial engineering engagements.',
        content_html: sanitizeRichHtml(`
          <h2>1. Acceptance of Terms</h2>
          <p>By accessing <strong>dhingalnexus.com</strong>, you agree to comply with these terms and applicable laws. Commercial software, AI, and robotics integration services are governed by mutually executed Statements of Work (SOW).</p>
          <h2>2. Intellectual Property</h2>
          <p>All architectural blueprints, case studies, and published technical articles remain the intellectual property of Dhingal Nexus unless explicitly assigned in a client Master Services Agreement.</p>
          <h2>3. Jurisdiction</h2>
          <p>These terms are governed by the laws of India, with exclusive jurisdiction in Ahmedabad, Gujarat.</p>
        `),
      },
      {
        slug: 'cookies',
        title: 'Cookie Policy',
        subtitle: 'Transparent control over essential security cookies and optional analytics preferences.',
        content_html: sanitizeRichHtml(`
          <h2>1. Strictly Necessary Cookies</h2>
          <p>Our Admin Console uses short-lived, <code>HttpOnly</code>, <code>Secure</code>, and <code>SameSite</code> session cookies strictly for authenticated administrative access and CSRF defense. Public visitors do not receive authentication cookies.</p>
          <h2>2. Optional First-Party Analytics</h2>
          <p>When you opt in via Cookie Settings, Dhingal Nexus records anonymous page view counts, referral channels, and service page interest to improve our engineering content. You may revoke analytics consent at any time using the Cookie Settings control in the footer.</p>
        `),
      },
    ];

    for (const p of pages) {
      insertPage.run(p.slug, p.title, p.subtitle, p.content_html, nowIso, 'system-seed');
    }
  }

  // 2. Seed Blog Posts if empty
  const blogCount = (db.prepare('SELECT COUNT(*) as cnt FROM blog_posts').get() as { cnt: number }).cnt;
  if (blogCount === 0) {
    const insertPost = db.prepare(`
      INSERT INTO blog_posts (id, slug, title, excerpt, category, author, read_time, cover_image, content_html, published, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
    `);

    const posts = [
      {
        id: 'post-geek-plus-wms',
        slug: 'integrating-geek-plus-amr-fleets-with-enterprise-wms',
        title: 'Integrating Geek+ AMR Fleets with Enterprise WMS Under 120ms Dispatch Latency',
        excerpt: 'Lessons from synchronizing high-density goods-to-person robotic picking waves with Magento and SAP inventory ledgers.',
        category: 'Robotics',
        author: 'Jigar Panchal',
        read_time: '6 min read',
        cover_image: '/src/assets/images/service_geek_robotics_1795782941774.jpg',
        content_html: sanitizeRichHtml(`
          <h2>Why Warehouse Middleware Fails Under Peak Wave Load</h2>
          <p>Deploying Geek+ autonomous mobile robots (AMRs) transforms warehouse pick density, but most bottlenecks appear in the middleware translating ERP order waves into Robot Control System (RCS) tasks.</p>
          <h3>Idempotent Order State Machines</h3>
          <p>At Dhingal Nexus, we implement strict idempotency keys on every bin-presentation callback and inventory adjustment webhook. When a tote reaches a pick station, Magento/Laravel stock reservations reconcile atomically before the next AMR route dispatches.</p>
          <ul>
            <li><strong>99.4% Pick Accuracy:</strong> Light-directed put-wall validation paired with barcode reconciliation.</li>
            <li><strong>Sub-120ms API Ack:</strong> Asynchronous worker queues decouple ERP lock contention from robot motion loops.</li>
          </ul>
        `),
      },
      {
        id: 'post-enterprise-rag',
        slug: 'zero-hallucination-enterprise-rag-architecture',
        title: 'Designing Citation-Grounded Enterprise RAG Pipelines Without Data Leakage',
        excerpt: 'How hybrid BM25 + semantic reranking and tenant-isolated vector indexes eliminate fabricated answers in technical support.',
        category: 'Enterprise AI',
        author: 'Aarav Mehta',
        read_time: '5 min read',
        cover_image: '/src/assets/images/service_ai_rag_1795782940990.jpg',
        content_html: sanitizeRichHtml(`
          <h2>Beyond Naive Vector Chunking</h2>
          <p>Standard fixed-token chunking breaks SKU specifications, compliance tables, and engineering schematics. Our production RAG pipelines use layout-aware document parsing and parent-document retrieval.</p>
          <h3>Strict Guardrails at Inference Time</h3>
          <p>Every retrieved passage carries document ACL metadata. Before the LLM synthesizes an answer, permission filters verify caller scope—ensuring zero cross-tenant leakage.</p>
        `),
      },
      {
        id: 'post-ai-agents-ops',
        slug: 'deterministic-ai-agents-for-order-exception-handling',
        title: 'Deterministic AI Agents for B2B Order Exception & Supplier Reconciliation',
        excerpt: 'Using typed tool schemas and audit logs to automate 68% of supply-chain exception tickets safely.',
        category: 'AI Agents',
        author: 'Neha Desai',
        read_time: '4 min read',
        cover_image: '/src/assets/images/blog_insight_cover_1795782942455.jpg',
        content_html: sanitizeRichHtml(`
          <h2>Bounded Autonomy Over Unchecked Prompts</h2>
          <p>Enterprise operations teams cannot afford unpredictable agent loops. We structure every AI agent around explicit state transitions, Zod-validated tool arguments, and mandatory human approval thresholds for financial refunds or PO modifications.</p>
        `),
      },
      {
        id: 'post-magento-laravel-scale',
        slug: 'scaling-magento-shopify-laravel-headless-commerce',
        title: 'High-Throughput Magento 2, Shopify Plus & Laravel Headless Architectures',
        excerpt: 'Eliminating checkout lockups during flash drops via Redis stock locks, edge caching, and asynchronous ERP sync.',
        category: 'Commerce',
        author: 'Rohan Patel',
        read_time: '5 min read',
        cover_image: '/src/assets/images/service_ecommerce_web_1795782942041.jpg',
        content_html: sanitizeRichHtml(`
          <h2>Decoupling Storefront Speed from ERP Latency</h2>
          <p>Slow ERP calls during checkout kill conversion. By isolating storefront catalog reads behind Varnish/edge caches and running order fulfillment over resilient Laravel queues, we keep checkout p95 latency below 340ms even during 10x traffic spikes.</p>
        `),
      },
    ];

    for (const post of posts) {
      insertPost.run(
        post.id,
        post.slug,
        post.title,
        post.excerpt,
        post.category,
        post.author,
        post.read_time,
        post.cover_image,
        post.content_html,
        nowIso,
        nowIso
      );
    }
  }

  // 3. Seed Career Roles if empty
  const roleCount = (db.prepare('SELECT COUNT(*) as cnt FROM career_roles').get() as { cnt: number }).cnt;
  if (roleCount === 0) {
    const insertRole = db.prepare(`
      INSERT INTO career_roles (id, title, department, location, employment_type, summary, requirements, is_open, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)
    `);

    const roles = [
      {
        id: 'role-ai-systems',
        title: 'Senior AI Systems & RAG Engineer',
        department: 'Applied AI',
        location: 'Ahmedabad (TNTC Nikol) / Hybrid',
        employment_type: 'Full-Time',
        summary: 'Architect multi-step autonomous AI agents, hybrid retrieval pipelines, and evaluation harnesses for enterprise clients.',
        requirements: '3+ years Python/TypeScript, production RAG indexing, structured tool-calling, latency optimization.',
      },
      {
        id: 'role-robotics-wms',
        title: 'Robotics & WMS Integration Engineer (Geek+)',
        department: 'Warehouse Automation',
        location: 'Ahmedabad / On-Site Deployments',
        employment_type: 'Full-Time',
        summary: 'Build real-time middleware connecting Geek+ RCS fleet controllers with enterprise WMS, SAP, and Magento fulfillment flows.',
        requirements: 'Strong Node.js/Go/PHP backend skills, message queues (RabbitMQ/Redis), REST/WebSocket telemetry, SQL optimization.',
      },
      {
        id: 'role-commerce-lead',
        title: 'Magento 2 & Laravel Solutions Architect',
        department: 'Enterprise Commerce',
        location: 'Ahmedabad (TNTC Nikol)',
        employment_type: 'Full-Time',
        summary: 'Lead high-volume e-commerce builds across Magento 2, Shopify Plus, and Laravel custom middleware.',
        requirements: '4+ years PHP/Laravel/Magento 2, MySQL query tuning, Varnish/Redis caching, CI/CD automation.',
      },
      {
        id: 'role-fullstack-ts',
        title: 'Full-Stack TypeScript & Security Engineer',
        department: 'Platform Engineering',
        location: 'Ahmedabad / Remote India',
        employment_type: 'Full-Time',
        summary: 'Develop hardened React + Express operational consoles, telemetry dashboards, and zero-trust API gateways.',
        requirements: 'TypeScript, React, Express, OWASP Top 10 remediation, SQLite/PostgreSQL parameterized schema design.',
      },
    ];

    for (const role of roles) {
      insertRole.run(
        role.id,
        role.title,
        role.department,
        role.location,
        role.employment_type,
        role.summary,
        role.requirements,
        nowIso
      );
    }
  }

  // 4. Seed Sample Inquiries if empty
  const inqCount = (db.prepare('SELECT COUNT(*) as cnt FROM inquiries').get() as { cnt: number }).cnt;
  if (inqCount === 0) {
    const insertInq = db.prepare(`
      INSERT INTO inquiries (id, name, email, company, service_interest, budget_range, message, source, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const daysAgo = (d: number) => new Date(Date.now() - d * 86400_000).toISOString();

    const samples = [
      ['inq-101', 'Vikram Shah', 'vikram@meridianlogistics.in', 'Meridian 3PL', 'Geek+ Robotics', '$40k–$80k', 'Planning a 42-robot Geek+ P800 deployment in our Bhiwandi hub and need Magento WMS synchronization.', 'Hire Us', 'In Review', daysAgo(1)],
      ['inq-102', 'Elena Rostova', 'elena@nordickart.eu', 'NordicKart Group', 'Enterprise RAG', '$25k–$40k', 'Looking to deploy a private technical manual RAG assistant for 450 support engineers with strict SSO ACLs.', 'Service Inquiry', 'Contacted', daysAgo(2)],
      ['inq-103', 'Karan Malhotra', 'karan@kinetixretail.com', 'Kinetix Retail', 'Magento / Shopify / Laravel', '$15k–$25k', 'Need Magento 2 checkout optimization and ERP inventory bridge before Q1 peak traffic.', 'Contact', 'New', daysAgo(0)],
      ['inq-104', 'Priya Nair', 'priya@vervehealth.co', 'Verve HealthTech', 'AI Agents', '$40k–$80k', 'Automating vendor invoice reconciliation and PO exception routing using deterministic AI agents.', 'Hire Us', 'New', daysAgo(0)],
      ['inq-105', 'Marcus Chen', 'm.chen@pacificfreight.sg', 'Pacific Freight', 'Geek+ Robotics', '$80k+', 'RFP inquiry for dual-site Geek+ PopPick integration and telemetry dashboard.', 'Hire Us', 'Closed', daysAgo(6)],
      ['inq-106', 'Devika Joshi', 'devika@craftloom.in', 'CraftLoom Commerce', 'Magento / Shopify / Laravel', '$25k–$40k', 'Migrating custom Laravel B2B wholesale portal onto Shopify Plus headless storefront.', 'Contact', 'Contacted', daysAgo(4)],
    ];

    for (const row of samples) {
      insertInq.run(...row);
    }
  }

  // 5. Seed Sample Career Applications if empty
  const appCount = (db.prepare('SELECT COUNT(*) as cnt FROM career_applications').get() as { cnt: number }).cnt;
  if (appCount === 0) {
    const insertApp = db.prepare(`
      INSERT INTO career_applications (id, role_id, role_title, applicant_name, applicant_email, phone, portfolio_url, resume_url, cover_note, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const daysAgo = (d: number) => new Date(Date.now() - d * 86400_000).toISOString();

    const apps = [
      ['app-201', 'role-ai-systems', 'Senior AI Systems & RAG Engineer', 'Siddharth Trivedi', 'siddharth.t@example.com', '+91 98250 11223', 'https://github.com/siddhartht', 'https://dhingalnexus.com/sample-cv/siddharth', 'Built hybrid Qdrant + BM25 enterprise retrieval pipelines serving 1.2M docs with citation verification.', 'Shortlisted', daysAgo(1)],
      ['app-202', 'role-robotics-wms', 'Robotics & WMS Integration Engineer (Geek+)', 'Harshvardhan Jadeja', 'harsh.j@example.com', '+91 98980 44556', 'https://linkedin.com/in/harshjadeja', 'https://dhingalnexus.com/sample-cv/harsh', '3 years writing warehouse RCS/WMS connectors in Node.js and Redis for automated sortation centers.', 'Interview', daysAgo(2)],
      ['app-203', 'role-commerce-lead', 'Magento 2 & Laravel Solutions Architect', 'Meera Solanki', 'meera.solanki@example.com', '+91 97240 77889', 'https://github.com/meerasolanki', 'https://dhingalnexus.com/sample-cv/meera', 'Led Magento 2.4 multi-store migration and Laravel ERP queue architecture for D2C apparel brand.', 'Applied', daysAgo(0)],
      ['app-204', 'role-fullstack-ts', 'Full-Stack TypeScript & Security Engineer', 'Aniket Kulkarni', 'aniket.k@example.com', '+91 99090 33112', 'https://github.com/aniketk', 'https://dhingalnexus.com/sample-cv/aniket', 'Focused on TypeScript, Express API hardening, and high-density operational analytics UIs.', 'Shortlisted', daysAgo(3)],
    ];

    for (const app of apps) {
      insertApp.run(...app);
    }
  }

  // 6. Seed 14-day realistic visitor telemetry if empty
  const visitCount = (db.prepare('SELECT COUNT(*) as cnt FROM visitor_events').get() as { cnt: number }).cnt;
  if (visitCount === 0) {
    const insertVisit = db.prepare(`
      INSERT INTO visitor_events (session_id, path, page_title, referrer, event_type, consent_granted, user_agent_group, created_at)
      VALUES (?, ?, ?, ?, ?, 1, ?, ?)
    `);

    const paths = [
      { path: '/', title: 'Home', type: 'pageview', weight: 32 },
      { path: '/services', title: 'Services & Capabilities', type: 'service_view', weight: 22 },
      { path: '/careers', title: 'Careers at Dhingal Nexus', type: 'career_view', weight: 16 },
      { path: '/insights', title: 'Engineering Insights', type: 'blog_view', weight: 14 },
      { path: '/about', title: 'About Dhingal Nexus', type: 'pageview', weight: 9 },
      { path: '/contact', title: 'Hire Us / Contact', type: 'pageview', weight: 7 },
    ];
    const referrers = ['Direct', 'Google Search', 'LinkedIn', 'GitHub', 'Partner Referral'];
    const browsers = ['Desktop · Chrome', 'Desktop · Safari', 'Mobile · Chrome', 'Desktop · Firefox'];

    const insertMany = db.transaction(() => {
      for (let dayOffset = 13; dayOffset >= 0; dayOffset--) {
        const dailyBase = 18 + ((13 - dayOffset) % 5) * 4 + (dayOffset < 3 ? 8 : 0);
        for (let i = 0; i < dailyBase; i++) {
          const p = paths[(dayOffset * 7 + i * 3) % paths.length];
          const ref = referrers[(dayOffset + i * 2) % referrers.length];
          const ua = browsers[(dayOffset + i) % browsers.length];
          const session = `seed-${dayOffset}-${Math.floor(i / 2)}`;
          const ts = new Date(Date.now() - dayOffset * 86400_000 - (i * 1900_000) % 72000_000).toISOString();
          insertVisit.run(session, p.path, p.title, ref, p.type, ua, ts);
        }
      }
    });
    insertMany();
  }

  // 7. Seed Site Settings if empty (and upgrade missing Contact nav / Instagram entry idempotently)
  const settingsRow = db
    .prepare('SELECT id, nav_items_json, social_links_json FROM site_settings WHERE id = ?')
    .get('default') as { id: string; nav_items_json: string; social_links_json: string } | undefined;

  if (!settingsRow) {
    const defaultNav = JSON.stringify([
      {
        id: 'nav-services',
        label: 'What We Do',
        route: 'services',
        enabled: true,
        children: [
          { id: 'sub-ai-agents', label: 'AI Agents & RAG', route: 'services', enabled: true },
          { id: 'sub-robotics', label: 'Geek+ Warehouse Robotics', route: 'services', enabled: true },
          { id: 'sub-commerce', label: 'Magento, Shopify & Laravel', route: 'services', enabled: true },
        ],
      },
      { id: 'nav-blog', label: 'Blog', route: 'insights', enabled: true, children: [] },
      { id: 'nav-about', label: 'About Us', route: 'about', enabled: true, children: [] },
      { id: 'nav-careers', label: 'Careers', route: 'careers', enabled: true, children: [] },
      { id: 'nav-contact', label: 'Contact', route: 'contact', enabled: true, children: [] },
    ]);
    const defaultSocials = JSON.stringify([
      { platform: 'LinkedIn', url: 'https://linkedin.com/company/dhingal-nexus', enabled: true },
      { platform: 'GitHub', url: 'https://github.com/dhingalnexus', enabled: true },
      { platform: 'X', url: 'https://x.com/dhingalnexus', enabled: true },
      { platform: 'YouTube', url: 'https://youtube.com/@dhingalnexus', enabled: false },
      { platform: 'Instagram', url: 'https://instagram.com/dhingalnexus', enabled: false },
    ]);

    db.prepare(
      `INSERT INTO site_settings (
        id, brand_name, logo_text, logo_url, header_cta_label, footer_summary,
        contact_email, website_url, office_address, latitude, longitude, calendly_url,
        nav_items_json, social_links_json, ui_config_json, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      'default',
      'Dhingal Nexus',
      'Dhingal Nexus',
      '',
      'Hire Us',
      'Engineering autonomous AI agents, private RAG & LLM pipelines, Geek+ warehouse robotics integrations, and scalable commerce platforms.',
      'contact@dhingalnexus.com',
      'https://dhingalnexus.com',
      'TNTC (The Nikol Trade Center), Virat Nagar Rd, near Kanba Hospital, Nikol, Ahmedabad, Gujarat 380049, India',
      23.0330,
      72.6681,
      'https://calendly.com/dhingalnexus/architecture-discovery',
      defaultNav,
      defaultSocials,
      JSON.stringify(DEFAULT_UI_CONFIG),
      nowIso
    );
  } else {
    try {
      const existingNav = JSON.parse(settingsRow.nav_items_json || '[]') as Array<{
        id?: string;
        route?: string;
        children?: unknown[];
      }>;
      let navChanged = false;
      const normalizedNav = existingNav.map((item) => {
        if (!Array.isArray(item.children)) {
          navChanged = true;
          return { ...item, children: [] };
        }
        return item;
      });
      if (!normalizedNav.some((item) => item.route === 'contact' || item.id === 'nav-contact')) {
        normalizedNav.push({ id: 'nav-contact', label: 'Contact', route: 'contact', enabled: true, children: [] } as {
          id: string;
          label: string;
          route: string;
          enabled: boolean;
          children: unknown[];
        });
        navChanged = true;
      }

      const existingSocials = JSON.parse(settingsRow.social_links_json || '[]') as Array<{
        platform?: string;
      }>;
      let socialsChanged = false;
      if (!existingSocials.some((s) => s.platform === 'Instagram')) {
        existingSocials.push({
          platform: 'Instagram',
          url: 'https://instagram.com/dhingalnexus',
          enabled: false,
        } as { platform: string; url: string; enabled: boolean });
        socialsChanged = true;
      }

      if (navChanged || socialsChanged) {
        db.prepare(
          'UPDATE site_settings SET nav_items_json = ?, social_links_json = ?, updated_at = ? WHERE id = ?'
        ).run(
          JSON.stringify(normalizedNav),
          JSON.stringify(existingSocials),
          nowIso,
          'default'
        );
      }
    } catch {
      // Ignore parse errors on customized settings rows
    }
  }

  // 8. Seed SEO Configs if empty (and backfill hire-us SEO row idempotently)
  const seoCount = (db.prepare('SELECT COUNT(*) as cnt FROM seo_configs').get() as { cnt: number }).cnt;
  const insertSeo = db.prepare(`
    INSERT OR IGNORE INTO seo_configs (route_key, route_label, meta_title, meta_description, og_title, og_description, canonical_path, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  if (seoCount === 0) {
    const seoRows = [
      ['home', 'Home', 'Dhingal Nexus — AI Agents, RAG, Geek+ Robotics & Enterprise Web', 'Dhingal Nexus builds autonomous AI agents, RAG pipelines, Geek+ warehouse robotics integrations, and Magento, Shopify, Laravel, React, and Python systems.', 'Dhingal Nexus — AI, Robotics & Enterprise Commerce', 'Production AI agents, private RAG, Geek+ warehouse automation, and scalable web platforms from Ahmedabad.', '/'],
      ['services', 'What We Do & Industries', 'What We Do & Industries We Serve | Dhingal Nexus', 'Explore AI Agents, RAG, GenAI, Custom AI Chatbots, Geek+ robotics, Magento 1/2, Shopify, Laravel, WordPress, Python, Angular, React & Node.js services.', 'Services & Industries | Dhingal Nexus', 'Specialized engineering across Applied AI, Geek+ Robotics, and full-stack commerce.', '/services'],
      ['insights', 'Blog & Technical Articles', 'Engineering Blog & Technical Insights | Dhingal Nexus', 'Production engineering articles on Geek+ AMR orchestration, enterprise RAG, AI agents, and high-throughput e-commerce scaling.', 'Dhingal Nexus Engineering Blog', 'Field notes on warehouse robotics, enterprise RAG, and full-stack commerce.', '/insights'],
      ['about', 'About Us', 'About Dhingal Nexus | TNTC Nikol, Ahmedabad', 'Headquartered at TNTC Nikol, Ahmedabad, Dhingal Nexus delivers audited AI, robotics, and commerce engineering.', 'About Dhingal Nexus', 'Meet the engineering studio bridging AI, warehouse robotics, and enterprise web platforms.', '/about'],
      ['careers', 'Careers', 'Careers at Dhingal Nexus | AI, Robotics & Full-Stack Roles', 'Join Dhingal Nexus in Ahmedabad or hybrid across AI/RAG, Geek+ robotics integration, Magento/Laravel, Python, and React/Node.js roles.', 'Careers at Dhingal Nexus', 'Open engineering roles in Applied AI, Geek+ Robotics, and Enterprise Commerce.', '/careers'],
      ['hire-us', 'Hire Us', 'Hire Dhingal Nexus Principal Engineers | Dedicated Pods & Turnkey Builds', 'Hire dedicated engineering pods or scope turnkey AI, RAG, Geek+ warehouse robotics, and commerce platform builds with Dhingal Nexus.', 'Hire Dhingal Nexus', 'Dedicated engineering pods and milestone-governed builds for enterprise AI and commerce.', '/hire-us'],
      ['contact', 'Contact & Map', 'Contact Dhingal Nexus | Office Map & Discovery', 'Contact Dhingal Nexus at contact@dhingalnexus.com, view our interactive office map, or send a technical inquiry.', 'Contact Dhingal Nexus', 'Reach our engineering desk or explore our office location map.', '/contact'],
      ['privacy', 'Privacy Policy', 'Legal & Privacy Policy | Dhingal Nexus', 'How Dhingal Nexus protects inquiry, career application, and consent-gated visitor analytics records.', 'Privacy Policy | Dhingal Nexus', 'Privacy commitments and first-party data governance at Dhingal Nexus.', '/privacy'],
      ['terms', 'Terms & Conditions', 'Terms & Conditions | Dhingal Nexus', 'Terms governing usage of dhingalnexus.com and commercial software engineering engagements.', 'Terms & Conditions | Dhingal Nexus', 'Service terms and intellectual property governance for Dhingal Nexus.', '/terms'],
      ['cookies', 'Cookie Policy', 'Cookie Policy & Preferences | Dhingal Nexus', 'Manage strictly necessary security cookies and optional first-party analytics preferences.', 'Cookie Policy | Dhingal Nexus', 'Transparent cookie controls on dhingalnexus.com.', '/cookies'],
    ];
    for (const r of seoRows) {
      insertSeo.run(...r, nowIso);
    }
  } else {
    insertSeo.run(
      'hire-us',
      'Hire Us',
      'Hire Dhingal Nexus Principal Engineers | Dedicated Pods & Turnkey Builds',
      'Hire dedicated engineering pods or scope turnkey AI, RAG, Geek+ warehouse robotics, and commerce platform builds with Dhingal Nexus.',
      'Hire Dhingal Nexus',
      'Dedicated engineering pods and milestone-governed builds for enterprise AI and commerce.',
      '/hire-us',
      nowIso
    );
  }

  // 9. Seed Testimonials if empty
  const testCount = (db.prepare('SELECT COUNT(*) as cnt FROM testimonials').get() as { cnt: number }).cnt;
  if (testCount === 0) {
    const insertTest = db.prepare(`
      INSERT INTO testimonials (id, client_name, role, company, quote, metric_outcome, service_tag, published, sort_order, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
    `);
    const rows = [
      ['test-1', 'Vikramaditya Deshmukh', 'VP of Fulfillment Operations', 'Meridian 3PL Logistics', 'Before Dhingal Nexus rebuilt our RCS bridge, peak-hour Geek+ wave dispatches lagged behind Magento inventory updates. Their idempotent queue middleware eliminated stock drift completely.', '99.4% Pick Accuracy · <120ms Dispatch', 'Geek+ Robotics', 1],
      ['test-2', 'Elena Lindqvist', 'Head of Support Engineering', 'NordicKart Group', 'Our support staff spent 18 minutes per ticket searching legacy PDFs. Dhingal Nexus shipped a tenant-isolated RAG assistant with inline citations that cut triage time by more than half.', '3.2x Faster Resolution · Zero Data Leakage', 'Enterprise RAG', 2],
      ['test-3', 'Karanveer Malhotra', 'Chief Technology Officer', 'Kinetix Retail India', 'Migrating from legacy Magento 1 to a hardened Magento 2 + Laravel ERP bridge with Redis locks let us handle 10x flash-sale concurrency without checkout timeouts.', '<340ms Checkout p95 · 99.98% Uptime', 'Magento / Laravel', 3],
    ];
    for (const r of rows) {
      insertTest.run(...r, nowIso);
    }
  }

  // 10. Seed FAQs if empty
  const faqCount = (db.prepare('SELECT COUNT(*) as cnt FROM faqs').get() as { cnt: number }).cnt;
  if (faqCount === 0) {
    const insertFaq = db.prepare(`
      INSERT INTO faqs (id, question, answer, category, published, sort_order, created_at)
      VALUES (?, ?, ?, ?, 1, ?, ?)
    `);
    const faqs = [
      ['faq-1', 'How do you keep proprietary enterprise data private in RAG and GenAI deployments?', 'Every RAG and custom AI chatbot pipeline we build enforces document-level ACLs prior to retrieval and routes inference through isolated enterprise endpoints so your private data is never used to train public foundation models.', 'AI & RAG', 1],
      ['faq-2', 'Which Geek+ warehouse robotics systems do you integrate with?', 'We integrate Geek+ P800, RS, and PopPick RCS controllers with Magento 2, Shopify Plus, Laravel, SAP, and NetSuite—handling wave planning, bin-presentation callbacks, put-wall light verification, and cycle-count reconciliation.', 'Geek+ Robotics', 2],
      ['faq-3', 'Can you upgrade legacy Magento 1 stores or stabilize existing Laravel / WordPress / Shopify stacks?', 'Yes. We execute zero-downtime Magento 1 to Magento 2 migrations, custom Shopify Plus Functions, Laravel queue optimization, and security-hardened WordPress and Python/Node.js backend modernization.', 'Web & Commerce', 3],
      ['faq-4', 'How do engagements typically start and how fast can we book a discovery call?', 'You can schedule a 30-minute technical discovery directly via our Calendly booking link or submit your scope on the Hire Us page. We deliver an architecture blueprint and milestone plan within 3–5 business days.', 'Engagement', 4],
      ['faq-5', 'What security standards are baked into Dhingal Nexus software deliveries?', 'All web platforms and admin portals follow OWASP Top 10 hardening: parameterized SQL queries, Zod schema validation, dual-layer XSS sanitization, CSRF protection, rate limiting, and strong bcrypt/argon2 password hashing.', 'Security', 5],
    ];
    for (const f of faqs) {
      insertFaq.run(...f, nowIso);
    }
  }
}

export function recordSecurityAudit(params: {
  eventType: string;
  actorEmail?: string | null;
  ipAddress: string;
  userAgent: string;
  detail: string;
}): void {
  db.prepare(`
    INSERT INTO security_audit_logs (event_type, actor_email, ip_address, user_agent, detail, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(
    params.eventType,
    params.actorEmail || null,
    params.ipAddress,
    params.userAgent.slice(0, 240),
    params.detail.slice(0, 500),
    new Date().toISOString()
  );
}

export function generateRecordId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}
