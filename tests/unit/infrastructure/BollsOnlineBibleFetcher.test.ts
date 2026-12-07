import { describe, expect, it, vi } from 'vitest';
import {
  BollsOnlineBibleFetcher,
  sanitizeApiVerseText,
} from '@infrastructure/bibles/BollsOnlineBibleFetcher';

describe('BollsOnlineBibleFetcher', () => {
  it('sanitiza HTML/XSS (incluso entidades codificadas) y etiquetas Strong <S>...</S>', () => {
    const clean = sanitizeApiVerseText(
      'Porque de tal manera<S>3779</S> &lt;img src=x onerror=alert(1)&gt;amó <b>Dios</b> al mundo &amp; dio a su Hijo.',
    );
    expect(clean).toBe('Porque de tal manera amó Dios al mundo & dio a su Hijo.');
    expect(clean).not.toContain('<img');
    expect(clean).not.toContain('<S>');
  });

  it('rechaza baseUrl sin HTTPS por seguridad de transporte', () => {
    expect(() => new BollsOnlineBibleFetcher({ baseUrl: 'http://bolls.life' })).toThrow(/HTTPS/);
  });

  it('consulta la API de Bolls.life, valida el contrato Zod y mapea a BibleVerseRecord', async () => {
    const mockFetch = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => [
        { verse: 16, text: 'Porque de tal manera amó Dios<S>2316</S> al mundo.' },
      ],
    })) as unknown as typeof fetch;

    const fetcher = new BollsOnlineBibleFetcher({ fetchImpl: mockFetch });
    const verses = await fetcher.fetchChapter('Juan', 3, 'RVR1960');

    expect(mockFetch).toHaveBeenCalledWith(
      'https://bolls.life/get-chapter/RV1960/43/3/',
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
    expect(verses).toEqual([
      {
        book: 'Juan',
        chapter: 3,
        verse: 16,
        text: 'Porque de tal manera amó Dios al mundo.',
        versionCode: 'RVR1960',
      },
    ]);
  });

  it('retorna lista vacía ante libro desconocido o versión no mapeada', async () => {
    const mockFetch = vi.fn() as unknown as typeof fetch;
    const fetcher = new BollsOnlineBibleFetcher({ fetchImpl: mockFetch });

    expect(await fetcher.fetchChapter('LibroInexistente', 1, 'RVR1960')).toEqual([]);
    expect(await fetcher.fetchChapter('Juan', 3, 'UNKNOWN_VER')).toEqual([]);
    expect(mockFetch).not.toHaveBeenCalled();
  });
});
