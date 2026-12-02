import 'dotenv/config';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import helmet from 'helmet';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { initializeDatabase } from './server/db.ts';
import { createApiRouter } from './server/routes.ts';
import { apiSecurityHeaders, getAllowedOrigins, isHttpsRequest } from './server/security.ts';

const ROOT_DIR = path.dirname(fileURLToPath(import.meta.url));

function resolveServerPort(): number {
  const portArgIdx = process.argv.indexOf('--port');
  if (portArgIdx !== -1 && process.argv[portArgIdx + 1]) {
    const cliPort = Number(process.argv[portArgIdx + 1]);
    if (Number.isFinite(cliPort) && cliPort > 0) return cliPort;
  }
  const envPort = Number(process.env.PORT || 3000);
  return Number.isFinite(envPort) && envPort > 0 ? envPort : 3000;
}

async function startServer() {
  initializeDatabase();

  const app = express();
  const distDir = fs.existsSync(path.resolve(ROOT_DIR, 'dist', 'index.html'))
    ? path.resolve(ROOT_DIR, 'dist')
    : path.resolve(process.cwd(), 'dist');
  const explicitDev =
    process.env.NODE_ENV === 'development' || process.env.npm_lifecycle_event === 'dev';
  const isProd =
    !explicitDev &&
    (process.env.NODE_ENV === 'production' ||
      process.env.npm_lifecycle_event === 'start' ||
      process.env.npm_lifecycle_event === 'start:local' ||
      process.env.npm_lifecycle_event === 'preview' ||
      Boolean(process.env.K_SERVICE) ||
      fs.existsSync(path.join(distDir, 'index.html')));
  const port = resolveServerPort();

  // Required for accurate req.ip / req.secure behind Cloud Run or reverse proxy
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  // Strict Helmet CSP & security headers
  const frameAncestors =
    process.env.STRICT_FRAMEGUARD === 'true'
      ? ["'self'"]
      : ["'self'", 'https://aistudio.google.com', 'https://*.usercontent.goog', 'https://*.cloud.google.com'];

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: isProd ? ["'self'"] : ["'self'", "'unsafe-inline'"],
          styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          fontSrc: ["'self'", 'https://fonts.gstatic.com'],
          imgSrc: ["'self'", 'data:', 'https:'],
          connectSrc: isProd ? ["'self'"] : ["'self'", 'ws:', 'wss:'],
          frameSrc: ["'self'", 'https://www.openstreetmap.org', 'https://calendly.com'],
          objectSrc: ["'none'"],
          baseUri: ["'self'"],
          formAction: ["'self'"],
          frameAncestors,
          upgradeInsecureRequests: null,
        },
      },
      hsts: false,
      // Enforce X-Frame-Options: DENY on API responses (via apiSecurityHeaders) and in strict standalone mode
      frameguard: process.env.STRICT_FRAMEGUARD === 'true' ? { action: 'deny' } : false,
      xContentTypeOptions: true,
      referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    })
  );

  // Only send HSTS on genuine non-localhost HTTPS requests so local http://localhost never upgrades unexpectedly
  app.use((req, res, next) => {
    const isLocalHost =
      req.hostname === 'localhost' || req.hostname === '127.0.0.1' || req.hostname === '::1';
    if (!isLocalHost && isHttpsRequest(req)) {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    next();
  });

  // Strict CORS locked down to same-host requests, configured frontend origins, and local dev loopback
  const allowedOrigins = getAllowedOrigins();
  app.use(
    cors((req, callback) => {
      const origin = req.get('origin');
      if (!origin) {
        callback(null, { origin: true, credentials: true });
        return;
      }

      const normalized = origin.replace(/\/$/, '');
      const requestHost = (req.get('x-forwarded-host') || req.get('host') || '').split(',')[0].trim();

      let isAllowed = allowedOrigins.includes(normalized);
      if (!isAllowed) {
        try {
          const parsed = new URL(origin);
          if (requestHost && parsed.host === requestHost) {
            isAllowed = true;
          } else if (
            !isProd &&
            (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
          ) {
            isAllowed = true;
          }
        } catch {
          isAllowed = false;
        }
      }

      if (isAllowed) {
        callback(null, {
          origin: true,
          credentials: true,
          methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
          allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token', 'X-Requested-With', 'X-Frame-Context'],
        });
        return;
      }

      callback(new Error('Origin not allowed by CORS policy.'));
    })
  );

  app.use(cookieParser());
  app.use(express.json({ limit: '2mb' }));

  // Mount hardened API routes
  app.use('/api', apiSecurityHeaders, createApiRouter());

  // Unmatched API endpoints return clean 404 JSON
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Serve frontend (Vite middleware initialized asynchronously in dev so port binds immediately; static dist/ in production)
  if (!isProd) {
    const vitePromise = import('vite').then(({ createServer: createViteServer }) =>
      createViteServer({
        server: {
          middlewareMode: true,
          hmr: false,
          ws: false,
        },
        appType: 'spa',
      })
    );
    vitePromise.catch((err) => {
      console.error('Vite dev server initialization error:', err);
    });

    app.get('/@vite/client', (_req: Request, res: Response) => {
      res.type('application/javascript').send(`
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
  } else {
    style.textContent = content;
  }
  sheetsMap.set(id, style);
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    document.head.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url, queryToInject) {
  if (url[0] !== '.' && url[0] !== '/') return url;
  const pathname = url.replace(/[?#].*$/, '');
  const { search, hash } = new URL(url, 'http://vite.dev');
  return pathname + '?' + queryToInject + (search ? '&' + search.slice(1) : '') + (hash || '');
}
export class ErrorOverlay {}
`);
    });

    app.use((req: Request, res: Response, next: NextFunction) => {
      vitePromise
        .then((vite) => {
          vite.middlewares(req, res, next);
        })
        .catch(next);
    });
  } else {
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir, { index: false }));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    } else {
      app.get('/', (_req, res) => {
        res.status(200).send('Dhingal Nexus API running.');
      });
    }
  }

  // Global error handler — logs full detail server-side, never leaks stack traces or SQL errors
  app.use((err: Error & { status?: number; type?: string }, _req: Request, res: Response, _next: NextFunction) => {
    console.error('[Server Error]', err);

    if (err.type === 'entity.parse.failed') {
      res.status(400).json({ error: 'Malformed JSON request payload.' });
      return;
    }

    if (err.message === 'Origin not allowed by CORS policy.') {
      res.status(403).json({ error: 'Cross-origin request blocked.' });
      return;
    }

    const status = err.status && err.status >= 400 && err.status < 500 ? err.status : 500;
    res.status(status).json({
      error:
        status < 500
          ? err.message
          : 'An unexpected server error occurred. Please try again later.',
    });
  });

  const httpServer = app.listen(port, '0.0.0.0', () => {
    console.log(`Dhingal Nexus server listening on http://0.0.0.0:${port}`);
  });

  httpServer.on('error', (err: NodeJS.ErrnoException) => {
    if (err.code === 'EADDRINUSE') {
      console.error(
        `Port ${port} is already in use. Stop the existing process or run with PORT=${port + 1}.`
      );
      process.exit(1);
    }
    throw err;
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
