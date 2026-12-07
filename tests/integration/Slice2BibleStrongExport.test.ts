import { describe, expect, it, vi } from 'vitest';
import { BibleRef } from '@domain/value-objects/BibleRef';
import { MinisterProfile } from '@domain/entities/MinisterProfile';
import { Series } from '@domain/entities/Series';
import { Teaching } from '@domain/entities/Teaching';
import { OfflineRvr1909BibleAdapter } from '@infrastructure/bibles/OfflineRvr1909BibleAdapter';
import {
  HybridBibleRepository,
  OnlineBibleFetcher,
} from '@infrastructure/bibles/HybridBibleRepository';
import { OfflineStrongConcordanceAdapter } from '@infrastructure/strong/OfflineStrongConcordanceAdapter';
import { DocumentExporter, sanitizeFileName } from '@infrastructure/exporters/DocumentExporter';

describe('Slice 2 — Biblia Offline/Híbrida, Strong y Exportación (HU-04 & HU-05)', () => {
  it('HU-04: lee RVR1909 offline, busca versículos y consulta Strong G26 sin conexión', async () => {
    const offline = new OfflineRvr1909BibleAdapter();
    const chapter = await offline.getChapter('Juan', 3, 'RVR1909');

    expect(chapter.book).toBe('Juan');
    expect(chapter.chapter).toBe(3);
    expect(chapter.usedFallback).toBe(false);
    expect(chapter.verses.length).toBeGreaterThanOrEqual(36);
    expect(chapter.verses[15]?.verse).toBe(16);
    expect(chapter.verses[15]?.text.toLowerCase()).toContain('amó dios al mundo');

    const matches = await offline.searchVerses('Jehová es mi pastor', 'RVR1909', 10);
    expect(matches.some((v) => v.book === 'Salmos' && v.chapter === 23 && v.verse === 1)).toBe(true);

    const strong = new OfflineStrongConcordanceAdapter();
    const g26 = await strong.findByCode('G26');
    expect(g26).not.toBeNull();
    expect(g26?.code).toBe('G26');
    expect(g26?.testament).toBe('NT');

    const searchStrong = await strong.search('agape', 10);
    expect(searchStrong.length).toBeGreaterThan(0);
  });

  it('HU-04: hace fallback silencioso a RVR1909 sin red y usa caché LRU cuando hay respuesta online', async () => {
    const offline = new OfflineRvr1909BibleAdapter();
    const failingFetcher: OnlineBibleFetcher = {
      fetchChapter: vi.fn().mockRejectedValue(new Error('Network offline')),
    };

    const hybridOffline = new HybridBibleRepository(offline, failingFetcher);
    const fallbackResult = await hybridOffline.getChapter('Juan', 3, 'NVI');
    expect(fallbackResult.versionCode).toBe('RVR1909');
    expect(fallbackResult.usedFallback).toBe(true);
    expect(fallbackResult.verses[15]?.verse).toBe(16);

    const onlineFetcher: OnlineBibleFetcher = {
      fetchChapter: vi.fn().mockResolvedValue([
        {
          book: 'Juan',
          chapter: 3,
          verse: 16,
          text: 'Porque tanto amó Dios al mundo que dio a su Hijo unigénito...',
          versionCode: 'NVI',
        },
      ]),
    };
    const hybridOnline = new HybridBibleRepository(offline, onlineFetcher, 2);
    const first = await hybridOnline.getChapter('Juan', 3, 'NVI');
    const second = await hybridOnline.getChapter('Juan', 3, 'NVI');
    expect(first.versionCode).toBe('NVI');
    expect(first.usedFallback).toBe(false);
    expect(second.versionCode).toBe('NVI');
    expect(onlineFetcher.fetchChapter).toHaveBeenCalledTimes(1);

    const comparison = await hybridOnline.compareVerse(BibleRef.parse('Juan 3:16'), [
      'RVR1909',
      'NVI',
    ]);
    expect(comparison).toHaveLength(2);
    expect(comparison.map((v) => v.versionCode)).toEqual(['RVR1909', 'NVI']);
  });

  it('HU-05: exporta a Markdown, DOCX válido y HTML imprimible sanitizado con nombres seguros', async () => {
    const exporter = new DocumentExporter();
    const series = Series.create({
      id: 'ser-1',
      userId: 'usr-1',
      title: 'Serie de Juan',
      createdAt: '2026-12-07T00:00:00Z',
      updatedAt: '2026-12-07T00:00:00Z',
    });
    const teaching = Teaching.create({
      id: 't-1',
      userId: 'usr-1',
      title: 'El Amor: <script>alert(1)</script> / Vida?',
      summary: 'Resumen expositivo',
      content:
        '<h2>Introducción</h2><p>Dios es amor.</p><blockquote>Porque de tal manera amó Dios</blockquote><ul><li>Punto 1</li></ul>',
      biblicalReferences: [BibleRef.parse('Juan 3:16')],
      tags: ['amor', 'evangelio'],
      seriesId: series.id,
      preachDate: '2026-12-13',
      createdAt: '2026-12-07T00:00:00Z',
      updatedAt: '2026-12-07T00:00:00Z',
    });

    const md = await exporter.exportTeaching(teaching, 'markdown', series);
    expect(md.fileName).toMatch(/\.md$/);
    expect(md.fileName).not.toMatch(/[\\/:*?"<>|]/);
    expect(typeof md.data).toBe('string');
    expect(md.data).toContain('## Introducción');
    expect(md.data).toContain('> Porque de tal manera amó Dios');
    expect(md.data).toContain('- Punto 1');
    expect(md.data).not.toContain('<h2>');

    const docx = await exporter.exportTeaching(teaching, 'docx', series);
    expect(docx.fileName).toMatch(/\.docx$/);
    expect(docx.data).toBeInstanceOf(Uint8Array);
    const bytes = docx.data as Uint8Array;
    // Encabezado ZIP estándar OOXML ('PK')
    expect(bytes[0]).toBe(0x50);
    expect(bytes[1]).toBe(0x4b);

    const author = MinisterProfile.create({
      id: 'usr-1',
      name: 'Pastor Juan Pérez',
      role: 'Pastor Principal',
      churchName: 'Iglesia Gracia Viva',
      phone: '+54 9 11 5555-1234',
      email: 'pastor@iglesia.org',
      createdAt: '2026-12-07T00:00:00Z',
      updatedAt: '2026-12-07T00:00:00Z',
    });

    const pdfDoc = await exporter.exportTeaching(teaching, 'pdf', series, author);
    expect(pdfDoc.fileName).toMatch(/\.pdf$/);
    expect(pdfDoc.fileName).not.toMatch(/[\\/:*?"<>|]/);
    expect(pdfDoc.mimeType).toBe('application/pdf');
    expect(pdfDoc.data).toBeInstanceOf(Uint8Array);
    const pdfText = new TextDecoder('latin1').decode(pdfDoc.data as Uint8Array);
    expect(pdfText.startsWith('%PDF-')).toBe(true);
    expect(pdfText).toContain('Pastor Juan');
    expect(pdfText).toContain('Iglesia Gracia Viva');
    expect(pdfText).toContain('pastor@iglesia.org');
    expect(pdfText).toContain('Biblioteca Pastoral');

    expect(sanitizeFileName('   ***   ', 'md')).toBe('bosquejo_pastoral.md');
  });
});
