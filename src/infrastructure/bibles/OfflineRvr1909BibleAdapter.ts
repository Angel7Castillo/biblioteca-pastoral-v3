import { BibleRef } from '@domain/value-objects/BibleRef';
import { NotFoundError } from '@domain/errors/DomainError';
import {
  BibleChapterResult,
  BibleVerseRecord,
  IBibleRepository,
} from '@application/ports/IBibleRepository';
import { BIBLE_BOOKS, normalizeBibleKey, resolveBibleBook } from './bibleBooks';

interface RawBibleBook {
  readonly abbrev: string;
  readonly name: string;
  readonly chapters: readonly (readonly string[])[];
}

export type JsonDataLoader = <T>(filename: string) => Promise<T>;

export async function defaultStaticJsonLoader<T>(filename: string): Promise<T> {
  if (typeof window !== 'undefined' && typeof window.fetch === 'function') {
    const candidates = [`./data/${filename}`, `/data/${filename}`];
    for (const url of candidates) {
      const response = await fetch(url);
      if (response.ok) {
        return (await response.json()) as T;
      }
    }
    throw new Error(`No se pudo cargar el archivo estático "${filename}".`);
  }

  const fs = await import('node:fs/promises');
  const path = await import('node:path');
  const fullPath = path.resolve(process.cwd(), 'public', 'data', filename);
  const content = await fs.readFile(fullPath, 'utf-8');
  return JSON.parse(content) as T;
}

export class OfflineRvr1909BibleAdapter implements IBibleRepository {
  private books: readonly RawBibleBook[] | null = null;
  private loadPromise: Promise<readonly RawBibleBook[]> | null = null;

  constructor(private readonly loader: JsonDataLoader = defaultStaticJsonLoader) {}

  private async ensureLoaded(): Promise<readonly RawBibleBook[]> {
    if (this.books) return this.books;
    if (!this.loadPromise) {
      this.loadPromise = this.loader<readonly RawBibleBook[]>('es_rvr1909.json')
        .then((data) => {
          this.books = data;
          return data;
        })
        .catch((err: unknown) => {
          this.loadPromise = null;
          throw err;
        });
    }
    return this.loadPromise;
  }

  public async getChapter(
    book: string,
    chapter: number,
    versionCode: string = 'RVR1909',
  ): Promise<BibleChapterResult> {
    const data = await this.ensureLoaded();
    const meta = resolveBibleBook(book);
    if (!meta || !data[meta.index]) {
      throw new NotFoundError('Libro bíblico', book);
    }

    const rawBook = data[meta.index]!;
    const versesRaw = rawBook.chapters[chapter - 1];
    if (!versesRaw) {
      throw new NotFoundError('Capítulo bíblico', `${meta.esName} ${chapter}`);
    }

    const verses: BibleVerseRecord[] = versesRaw.map((text, idx) => ({
      book: meta.esName,
      chapter,
      verse: idx + 1,
      text,
      versionCode: 'RVR1909',
    }));

    return {
      book: meta.esName,
      chapter,
      versionCode: 'RVR1909',
      usedFallback: versionCode.trim().toUpperCase() !== 'RVR1909',
      verses,
    };
  }

  public async searchVerses(
    query: string,
    versionCode: string = 'RVR1909',
    limit: number = 50,
  ): Promise<readonly BibleVerseRecord[]> {
    void versionCode;
    const normalizedQuery = normalizeBibleKey(query);
    if (normalizedQuery.length < 2) return [];

    const data = await this.ensureLoaded();
    const results: BibleVerseRecord[] = [];
    const maxResults = Math.max(1, Math.min(limit, 200));

    for (let bIdx = 0; bIdx < data.length; bIdx++) {
      const rawBook = data[bIdx];
      const bookMeta = BIBLE_BOOKS[bIdx];
      if (!rawBook || !bookMeta) continue;

      for (let cIdx = 0; cIdx < rawBook.chapters.length; cIdx++) {
        const chapterVerses = rawBook.chapters[cIdx];
        if (!chapterVerses) continue;

        for (let vIdx = 0; vIdx < chapterVerses.length; vIdx++) {
          const text = chapterVerses[vIdx];
          if (text && normalizeBibleKey(text).includes(normalizedQuery)) {
            results.push({
              book: bookMeta.esName,
              chapter: cIdx + 1,
              verse: vIdx + 1,
              text,
              versionCode: 'RVR1909',
            });
            if (results.length >= maxResults) {
              return results;
            }
          }
        }
      }
    }

    return results;
  }

  public async compareVerse(
    reference: BibleRef,
    versionCodes: readonly string[],
  ): Promise<readonly BibleVerseRecord[]> {
    void versionCodes;
    const chapterData = await this.getChapter(reference.book, reference.chapter, 'RVR1909');
    const start = reference.verseStart ?? 1;
    const end = reference.verseEnd ?? start;
    return chapterData.verses.filter((v) => v.verse >= start && v.verse <= end);
  }
}
