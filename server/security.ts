import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import rateLimit from 'express-rate-limit';
import jwt from 'jsonwebtoken';
import sanitizeHtml from 'sanitize-html';
import { z } from 'zod';

export const BCRYPT_SALT_ROUNDS = 12;
export const SESSION_COOKIE_NAME = 'dn_admin_session';
export const CSRF_COOKIE_NAME = 'dn_csrf_token';
export const SESSION_TTL_SECONDS = 2 * 60 * 60; // 2 hours short-lived session

// Read JWT signing key from env, or generate a cryptographically secure ephemeral secret in memory
const RUNTIME_JWT_SECRET =
  process.env.JWT_SECRET && process.env.JWT_SECRET.trim().length >= 32
    ? process.env.JWT_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

const RUNTIME_CSRF_SECRET = crypto.randomBytes(32).toString('hex');

export interface AdminTokenPayload {
  sub: string; // admin user id
  email: string;
  role: 'admin';
  jti: string;
  iat?: number;
  exp?: number;
}

export const StrongPasswordSchema = z
  .string()
  .min(12, 'Password must be at least 12 characters long.')
  .max(128, 'Password cannot exceed 128 characters.')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter.')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter.')
  .regex(/[0-9]/, 'Password must contain at least one number.')
  .regex(/[^A-Za-z0-9]/, 'Password must contain at least one special character.');

export function isStrongPassword(password: string): { valid: boolean; errors: string[] } {
  const parsed = StrongPasswordSchema.safeParse(password);
  if (parsed.success) {
    return { valid: true, errors: [] };
  }
  return {
    valid: false,
    errors: parsed.error.issues.map((issue) => issue.message),
  };
}

export async function hashPassword(plainText: string): Promise<string> {
  return bcrypt.hash(plainText, BCRYPT_SALT_ROUNDS);
}

export async function verifyPassword(plainText: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plainText, hash);
}

export function signAdminJwt(payload: Omit<AdminTokenPayload, 'iat' | 'exp'>): string {
  return jwt.sign(payload, RUNTIME_JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: SESSION_TTL_SECONDS,
  });
}

export function verifyAdminJwt(token: string): AdminTokenPayload | null {
  try {
    const decoded = jwt.verify(token, RUNTIME_JWT_SECRET, {
      algorithms: ['HS256'],
    });
    if (typeof decoded === 'string' || !decoded.sub || !decoded.jti || !decoded.email) {
      return null;
    }
    return decoded as AdminTokenPayload;
  } catch {
    return null;
  }
}

export function isHttpsRequest(req: Request): boolean {
  if (req.secure) return true;
  const proto = req.headers['x-forwarded-proto'];
  if (typeof proto === 'string' && proto.split(',')[0].trim() === 'https') {
    return true;
  }
  const isLocalHost =
    req.hostname === 'localhost' || req.hostname === '127.0.0.1' || req.hostname === '::1';
  return (
    process.env.NODE_ENV === 'production' &&
    !isLocalHost &&
    Boolean(process.env.APP_URL?.trim().startsWith('https://'))
  );
}

export function isEmbeddedPreview(req: Request): boolean {
  const contextHeader = req.get('x-frame-context');
  if (contextHeader === 'embedded') {
    return true;
  }
  const secFetchDest = req.get('sec-fetch-dest');
  if (secFetchDest === 'iframe') {
    return true;
  }
  return false;
}

export function setSessionCookie(req: Request, res: Response, token: string): void {
  const secure = isHttpsRequest(req);
  const embedded = isEmbeddedPreview(req) && secure;

  res.cookie(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure,
    sameSite: embedded ? 'none' : 'strict',
    ...(embedded ? { partitioned: true } : {}),
    path: '/',
    maxAge: SESSION_TTL_SECONDS * 1000,
  });
}

export function clearSessionCookie(req: Request, res: Response): void {
  const secure = isHttpsRequest(req);
  const embedded = isEmbeddedPreview(req) && secure;

  res.clearCookie(SESSION_COOKIE_NAME, {
    httpOnly: true,
    secure,
    sameSite: embedded ? 'none' : 'strict',
    ...(embedded ? { partitioned: true } : {}),
    path: '/',
  });
}

export function generateCsrfToken(sessionJti: string): string {
  const nonce = crypto.randomBytes(16).toString('hex');
  const hmac = crypto
    .createHmac('sha256', RUNTIME_CSRF_SECRET)
    .update(`${sessionJti}:${nonce}`)
    .digest('hex');
  return `${nonce}.${hmac}`;
}

export function verifyCsrfToken(sessionJti: string, token: string | undefined): boolean {
  if (!token || typeof token !== 'string') return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [nonce, providedHmac] = parts;
  if (!nonce || !providedHmac) return false;

  const expectedHmac = crypto
    .createHmac('sha256', RUNTIME_CSRF_SECRET)
    .update(`${sessionJti}:${nonce}`)
    .digest('hex');

  const a = Buffer.from(providedHmac, 'utf8');
  const b = Buffer.from(expectedHmac, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function getAllowedOrigins(): string[] {
  const defaults = [
    'https://dhingalnexus.com',
    'https://www.dhingalnexus.com',
    'http://localhost:3000',
    'http://127.0.0.1:3000',
  ];
  const envOrigins = [process.env.APP_URL, process.env.ALLOWED_ORIGIN]
    .filter((v): v is string => Boolean(v && v.trim()))
    .map((v) => v.trim().replace(/\/$/, ''));
  return Array.from(new Set([...defaults, ...envOrigins]));
}

export function isRequestOriginAllowed(req: Request): boolean {
  const origin = req.get('origin');
  const host = req.get('x-forwarded-host') || req.get('host');

  if (!origin) {
    // Allow non-browser or same-origin calls with explicit custom header when Origin is absent
    return req.get('x-requested-with') === 'XMLHttpRequest';
  }

  try {
    const parsed = new URL(origin);
    if (host && parsed.host === host) {
      return true;
    }
    const allowed = getAllowedOrigins();
    return allowed.includes(parsed.origin);
  } catch {
    return false;
  }
}

export function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || req.socket.remoteAddress || 'unknown';
}

export function hashVisitorFingerprint(input: string): string {
  return crypto.createHash('sha256').update(input).digest('hex').slice(0, 16);
}

/**
 * Defense-in-depth server-side HTML sanitization for CMS articles & policy pages.
 * Eliminates scripts, event handlers, javascript:/data: URLs, and unsafe embeds.
 */
export function sanitizeRichHtml(dirtyHtml: string): string {
  return sanitizeHtml(dirtyHtml, {
    allowedTags: [
      'h1',
      'h2',
      'h3',
      'h4',
      'h5',
      'h6',
      'p',
      'br',
      'hr',
      'ul',
      'ol',
      'li',
      'strong',
      'b',
      'em',
      'i',
      'blockquote',
      'code',
      'pre',
      'a',
      'table',
      'thead',
      'tbody',
      'tr',
      'th',
      'td',
    ],
    allowedAttributes: {
      a: ['href', 'title', 'target', 'rel'],
    },
    allowedSchemes: ['http', 'https', 'mailto'],
    allowedSchemesByTag: {
      a: ['http', 'https', 'mailto'],
    },
    allowProtocolRelative: false,
    transformTags: {
      a: (tagName, attribs) => {
        const href = attribs.href || '';
        const isSafe =
          href.startsWith('https://') ||
          href.startsWith('http://') ||
          href.startsWith('mailto:') ||
          href.startsWith('/');
        return {
          tagName,
          attribs: {
            href: isSafe ? href : '#',
            ...(attribs.title ? { title: attribs.title } : {}),
            target: '_blank',
            rel: 'noopener noreferrer nofollow',
          },
        };
      },
    },
    disallowedTagsMode: 'discard',
  });
}

export function isSafeHttpUrl(url: string): boolean {
  if (!url) return true;
  if (url.startsWith('/src/assets/images/')) return true;
  if (/^\/api\/assets\/logo\/[a-zA-Z0-9_-]{4,64}$/.test(url)) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export const SafeOptionalUrlSchema = z
  .string()
  .trim()
  .max(500, 'URL is too long.')
  .refine((val) => val === '' || isSafeHttpUrl(val), {
    message: 'Only valid http://, https://, or uploaded logo URLs are permitted.',
  });

/**
 * Neutralize spreadsheet formula injection (=, +, -, @, tab, CR) on CSV export.
 */
export function sanitizeCsvCell(value: string | number | null | undefined): string {
  const str = String(value ?? '');
  const trimmed = str.replace(/\r?\n/g, ' ');
  const neutralized = /^[=+\-@\t\r]/.test(trimmed) ? `'${trimmed}` : trimmed;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

export const loginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 12,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too many authentication attempts from this address. Please try again later.',
  },
});

export const publicFormRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Submission rate limit reached. Please wait a few minutes before submitting again.',
  },
});

export const analyticsTrackRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Tracking rate limit exceeded.' },
});

export function apiSecurityHeaders(_req: Request, res: Response, next: NextFunction): void {
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  next();
}
