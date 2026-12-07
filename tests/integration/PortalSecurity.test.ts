import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
// @ts-expect-error ESM server module sin archivo .d.ts
import { createPortalServer } from '../../portal/server.mjs';

describe('Fase 6 — Portal Web, Encuesta y Seguridad de /m3tr1c4s', () => {
  let server: Server;
  let baseUrl: string;
  let tempDir: string;
  const TEST_TOKEN = 'test-portal-token-32-chars-minimum-ok';

  beforeAll(async () => {
    tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'bp-portal-test-'));
    server = createPortalServer({
      adminToken: TEST_TOKEN,
      msStoreUrl: 'https://apps.microsoft.com/detail/EXAMPLE',
      dataDir: tempDir,
    });
    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', () => resolve());
    });
    const addr = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  afterAll(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await fs.rm(tempDir, { recursive: true, force: true });
  });

  it('sirve la landing con Microsoft Store (Windows) y Demo en Línea sin enlaces de Android', async () => {
    const resp = await fetch(`${baseUrl}/`);
    expect(resp.status).toBe(200);
    expect(resp.headers.get('x-content-type-options')).toBe('nosniff');
    expect(resp.headers.get('x-frame-options')).toBe('DENY');
    expect(resp.headers.get('content-security-policy')).toContain("script-src 'self';");
    expect(resp.headers.get('content-security-policy')).not.toContain('wasm-unsafe-eval');

    const appResp = await fetch(`${baseUrl}/app/`);
    expect(appResp.status).toBe(200);
    expect(appResp.headers.get('content-security-policy')).toContain("script-src 'self' 'wasm-unsafe-eval';");
    expect(appResp.headers.get('content-security-policy')).toContain('https://bolls.life');

    const html = await resp.text();
    expect(html).toContain('Microsoft Store');
    expect(html).toContain('https://apps.microsoft.com/detail/EXAMPLE');
    expect(html).toContain('Probar Demo en Línea');
    expect(html).toContain('/app');
    expect(html).toContain('Hermenéutica');
    expect(html).toContain('Homilética');
    expect(html).toContain('puente');
    expect(html).toContain('/theme.js');
    expect(html).toContain('id="themeToggleBtn"');
    expect(html.toLowerCase()).not.toContain('android');
    expect(html.toLowerCase()).not.toContain('google play');

    const surveyResp = await fetch(`${baseUrl}/encuesta`);
    expect(surveyResp.status).toBe(200);
    const surveyHtml = await surveyResp.text();
    expect(surveyHtml).toContain('/theme.js');
    expect(surveyHtml).toContain('id="themeToggleBtn"');

    const themeJsResp = await fetch(`${baseUrl}/theme.js`);
    expect(themeJsResp.status).toBe(200);
    expect(await themeJsResp.text()).toContain("bp_portal_theme");
  });

  it('protege /api/metrics con token por variable de entorno y valida /api/encuesta/submit', async () => {
    const unauth = await fetch(`${baseUrl}/api/metrics`);
    expect(unauth.status).toBe(401);

    const wrong = await fetch(`${baseUrl}/api/metrics`, {
      headers: { Authorization: 'Bearer wrong-token' },
    });
    expect(wrong.status).toBe(401);

    const badSurvey = await fetch(`${baseUrl}/api/encuesta/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rol: '', intencionUso: '' }),
    });
    expect(badSurvey.status).toBe(400);

    const goodSurvey = await fetch(`${baseUrl}/api/encuesta/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nombre: 'Pastor Samuel <script>',
        rol: 'Pastor / Pastora',
        frecuencia: 'Semanal',
        iglesia: 'Iglesia Central',
        pais: 'Uruguay',
        herramientasActuales: ['Word / Google Docs', 'Cuadernos o libretas de papel'],
        estudioProfundo: 'Busco en páginas web / Google',
        usoEnPulpito: 'Hojas impresas / cuaderno',
        dolores: ['Notas dispersas entre cuadernos, Word y celular', 'Dependencia de internet en el templo o estudio'],
        frustracionActual: 'Pierdo <b>notas</b> en varios archivos',
        intencionUso: 'Sí, definitivamente la usaría',
        funcionesValoradas: ['Biblia + Strong 100% sin internet', 'Exportación directa a PDF A4 limpio'],
        funcionDeseada: 'Más diccionarios',
        email: 'samuel@iglesia.org',
      }),
    });
    expect(goodSurvey.status).toBe(201);

    const authResp = await fetch(`${baseUrl}/api/metrics`, {
      headers: { Authorization: `Bearer ${TEST_TOKEN}` },
    });
    expect(authResp.status).toBe(200);
    const data = (await authResp.json()) as {
      summary: {
        totalSurveys: number;
        adoptionRatePct: number;
        contactsCount: number;
        topRole: { label: string; count: number };
        topPain: { label: string; count: number };
      };
      distributions: {
        dolores: Array<{ label: string; count: number }>;
        intencionUso: Array<{ label: string; count: number }>;
      };
      surveys: Array<{ nombre: string; frustracionActual: string }>;
    };
    expect(data.summary.totalSurveys).toBe(1);
    expect(data.summary.adoptionRatePct).toBe(100);
    expect(data.summary.contactsCount).toBe(1);
    expect(data.summary.topRole.label).toBe('Pastor / Pastora');
    expect(data.distributions.dolores.length).toBe(2);
    expect(data.distributions.intencionUso[0]?.count).toBe(1);
    expect(data.surveys[0]?.nombre).toBe('Pastor Samuel script');
    expect(data.surveys[0]?.frustracionActual).toBe('Pierdo bnotas/b en varios archivos');
  });

  it('falla cerrado (503) en /api/metrics cuando PORTAL_ADMIN_TOKEN no está configurado', async () => {
    const noTokenServer: Server = createPortalServer({ adminToken: '', dataDir: tempDir });
    await new Promise<void>((resolve) => noTokenServer.listen(0, '127.0.0.1', () => resolve()));
    const addr = noTokenServer.address() as AddressInfo;
    try {
      const resp = await fetch(`http://127.0.0.1:${addr.port}/api/metrics`);
      expect(resp.status).toBe(503);
    } finally {
      await new Promise<void>((resolve) => noTokenServer.close(() => resolve()));
    }
  });
});
