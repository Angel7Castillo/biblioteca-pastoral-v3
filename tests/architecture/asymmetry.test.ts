import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const ROOT_DIR = path.resolve(__dirname, '../..');
const DOMAIN_DIR = path.join(ROOT_DIR, 'src', 'domain');
const APPLICATION_DIR = path.join(ROOT_DIR, 'src', 'application');

function listTsFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const results: string[] = [];
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...listTsFiles(fullPath));
    } else if (entry.isFile() && entry.name.endsWith('.ts')) {
      results.push(fullPath);
    }
  }
  return results;
}

function extractImports(content: string): string[] {
  const regex = /(?:import|export)\s+(?:type\s+)?[\s\S]*?from\s+['"]([^'"]+)['"]/g;
  const imports: string[] = [];
  let match: RegExpExecArray | null;
  while ((match = regex.exec(content)) !== null) {
    if (match[1]) imports.push(match[1]);
  }
  return imports;
}

describe('Clean Architecture — Test de Asimetría (Gate 2)', () => {
  it('src/domain no importa ninguna dependencia externa ni capas externas', () => {
    const files = listTsFiles(DOMAIN_DIR);
    expect(files.length).toBeGreaterThan(0);

    const violations: string[] = [];
    for (const file of files) {
      const imports = extractImports(fs.readFileSync(file, 'utf-8'));
      for (const spec of imports) {
        const isRelative = spec.startsWith('./') || spec.startsWith('../');
        const escapesDomain = spec.includes('/application') || spec.includes('/infrastructure') || spec.includes('/main');
        if (!isRelative || escapesDomain) {
          violations.push(`${path.relative(ROOT_DIR, file)} -> ${spec}`);
        }
      }
    }

    expect(violations).toEqual([]);
  });

  it('src/application nunca importa de infrastructure, main, React ni frameworks de plataforma', () => {
    const files = listTsFiles(APPLICATION_DIR);
    expect(files.length).toBeGreaterThan(0);

    const forbidden = [
      '@infrastructure',
      '@main',
      '/infrastructure',
      '/main',
      'react',
      'react-dom',
      'vite',
      '@tauri-apps',
      '@capacitor',
    ];

    const violations: string[] = [];
    for (const file of files) {
      const imports = extractImports(fs.readFileSync(file, 'utf-8'));
      for (const spec of imports) {
        if (forbidden.some((f) => spec === f || spec.startsWith(`${f}/`) || spec.includes(f))) {
          violations.push(`${path.relative(ROOT_DIR, file)} -> ${spec}`);
        }
      }
    }

    expect(violations).toEqual([]);
  });
});
