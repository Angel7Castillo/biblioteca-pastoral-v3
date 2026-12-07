import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PUBLIC_DIR = path.join(__dirname, 'public');
const APP_DIST_DIR = path.resolve(__dirname, '..', 'dist');
const MAX_BODY_BYTES = 16 * 1024;
const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 60;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.svg': 'image/svg+xml',
  '.wasm': 'application/wasm',
};

function sanitizeText(value, maxLen = 300) {
  if (typeof value !== 'string') return '';
  return value.replace(/[<>]/g, '').trim().slice(0, maxLen);
}

function timingSafeTokenMatch(provided, expected) {
  if (!provided || !expected) return false;
  const a = Buffer.from(provided, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function setSecurityHeaders(res) {
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; connect-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'self';",
  );
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
}

function sendJson(res, status, payload) {
  setSecurityHeaders(res);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload));
}

async function readJsonBody(req) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > MAX_BODY_BYTES) {
      throw new Error('PAYLOAD_TOO_LARGE');
    }
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? JSON.parse(raw) : {};
}

async function loadMetrics(filePath) {
  try {
    const content = await fs.readFile(filePath, 'utf8');
    const parsed = JSON.parse(content);
    return {
      visits: Array.isArray(parsed.visits) ? parsed.visits : [],
      surveys: Array.isArray(parsed.surveys) ? parsed.surveys : [],
    };
  } catch {
    return { visits: [], surveys: [] };
  }
}

async function saveMetrics(filePath, data) {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, JSON.stringify(data, null, 2), 'utf8');
}

async function serveStaticFile(res, baseDir, relativePath, replacements = null) {
  const normalized = path.normalize(relativePath).replace(/^(\.\.(\/|\\|$))+/, '');
  const fullPath = path.join(baseDir, normalized);
  if (!fullPath.startsWith(baseDir)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }
  try {
    const ext = path.extname(fullPath).toLowerCase();
    const mime = MIME_TYPES[ext] || 'application/octet-stream';
    setSecurityHeaders(res);
    if (replacements && ext === '.html') {
      let html = await fs.readFile(fullPath, 'utf8');
      for (const [token, val] of Object.entries(replacements)) {
        html = html.split(token).join(val);
      }
      res.writeHead(200, { 'Content-Type': mime });
      res.end(html);
      return;
    }
    const content = await fs.readFile(fullPath);
    res.writeHead(200, { 'Content-Type': mime });
    res.end(content);
  } catch {
    res.writeHead(404);
    res.end('Not Found');
  }
}

export function createPortalServer(options = {}) {
  const adminToken = options.adminToken ?? process.env.PORTAL_ADMIN_TOKEN ?? '';
  const msStoreUrl =
    options.msStoreUrl ??
    process.env.PORTAL_MS_STORE_URL ??
    'https://apps.microsoft.com/store/apps';
  const dataDir = options.dataDir ?? process.env.PORTAL_DATA_DIR ?? path.join(__dirname, 'data');
  const metricsFile = path.join(dataDir, 'metrics.json');
  const rateMap = new Map();

  function isRateLimited(ip) {
    const now = Date.now();
    const entry = rateMap.get(ip);
    if (!entry || now > entry.resetAt) {
      rateMap.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
      return false;
    }
    entry.count += 1;
    return entry.count > RATE_MAX_REQUESTS;
  }

  return http.createServer(async (req, res) => {
    const url = new URL(req.url || '/', 'http://localhost');
    const pathname = url.pathname;
    const ip = req.socket.remoteAddress || 'unknown';

    if (pathname.startsWith('/api/') && isRateLimited(ip)) {
      sendJson(res, 429, { error: 'Demasiadas solicitudes. Intenta nuevamente en un minuto.' });
      return;
    }

    if (req.method === 'POST' && pathname === '/api/visita') {
      try {
        const body = await readJsonBody(req);
        const metrics = await loadMetrics(metricsFile);
        metrics.visits.unshift({
          path: sanitizeText(body.path || '/', 120),
          referrer: sanitizeText(body.referrer || 'Directo', 200),
          timestamp: new Date().toISOString(),
        });
        metrics.visits = metrics.visits.slice(0, 5000);
        await saveMetrics(metricsFile, metrics);
        sendJson(res, 201, { ok: true });
      } catch (err) {
        const status = err instanceof Error && err.message === 'PAYLOAD_TOO_LARGE' ? 413 : 400;
        sendJson(res, status, { error: 'Solicitud inválida' });
      }
      return;
    }

    if (req.method === 'POST' && pathname === '/api/encuesta/submit') {
      try {
        const body = await readJsonBody(req);
        const nombre = sanitizeText(body.nombre, 120);
        const rol = sanitizeText(body.rol, 80);
        const iglesia = sanitizeText(body.iglesia, 140);
        const pais = sanitizeText(body.pais, 80);
        const email = sanitizeText(body.email, 140);
        const valoracion = Number(body.valoracion) || 5;
        const sugerencias = sanitizeText(body.sugerencias, 1000);

        if (!nombre || !rol) {
          sendJson(res, 400, { error: 'Nombre y rol ministerial son obligatorios.' });
          return;
        }

        const metrics = await loadMetrics(metricsFile);
        metrics.surveys.unshift({
          id: crypto.randomUUID(),
          nombre,
          rol,
          iglesia,
          pais,
          email,
          valoracion: Math.min(5, Math.max(1, Math.round(valoracion))),
          sugerencias,
          timestamp: new Date().toISOString(),
        });
        metrics.surveys = metrics.surveys.slice(0, 2000);
        await saveMetrics(metricsFile, metrics);
        sendJson(res, 201, { ok: true });
      } catch (err) {
        const status = err instanceof Error && err.message === 'PAYLOAD_TOO_LARGE' ? 413 : 400;
        sendJson(res, status, { error: 'No se pudo registrar la encuesta.' });
      }
      return;
    }

    if (req.method === 'GET' && pathname === '/api/metrics') {
      if (!adminToken) {
        sendJson(res, 503, { error: 'PORTAL_ADMIN_TOKEN no configurado en el servidor.' });
        return;
      }
      const authHeader = req.headers.authorization || '';
      const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
      if (!timingSafeTokenMatch(token, adminToken)) {
        sendJson(res, 401, { error: 'Acceso no autorizado.' });
        return;
      }
      const metrics = await loadMetrics(metricsFile);
      const summary = {
        totalVisits: metrics.visits.length,
        storeClicks: metrics.visits.filter((v) => v.path === '/store/microsoft').length,
        demoVisits: metrics.visits.filter((v) => v.path === '/app').length,
        totalSurveys: metrics.surveys.length,
      };
      sendJson(res, 200, { summary, visits: metrics.visits.slice(0, 100), surveys: metrics.surveys });
      return;
    }

    if (req.method !== 'GET') {
      res.writeHead(405);
      res.end('Method Not Allowed');
      return;
    }

    const htmlVars = { '__MS_STORE_URL__': msStoreUrl };
    if (pathname === '/' || pathname === '/index.html') {
      await serveStaticFile(res, PUBLIC_DIR, 'index.html', htmlVars);
      return;
    }
    if (pathname === '/encuesta' || pathname === '/encuesta/') {
      await serveStaticFile(res, PUBLIC_DIR, 'encuesta.html', htmlVars);
      return;
    }
    if (pathname === '/m3tr1c4s' || pathname === '/m3tr1c4s/') {
      await serveStaticFile(res, PUBLIC_DIR, 'm3tr1c4s.html', htmlVars);
      return;
    }
    if (pathname === '/app' || pathname.startsWith('/app/')) {
      const subPath = pathname === '/app' || pathname === '/app/' ? 'index.html' : pathname.slice(5);
      await serveStaticFile(res, APP_DIST_DIR, subPath);
      return;
    }

    await serveStaticFile(res, PUBLIC_DIR, pathname.slice(1));
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  const port = Number(process.env.PORTAL_PORT || 4173);
  const host = process.env.PORTAL_HOST || '127.0.0.1';
  const server = createPortalServer();
  server.listen(port, host, () => {
    process.stdout.write(`Biblioteca Pastoral Portal escuchando en http://${host}:${port}\n`);
  });
}
