import { BibleRef } from '@domain/value-objects/BibleRef';
import {
  BibleChapterResult,
  BibleVerseRecord,
  IBibleRepository,
} from '@application/ports/IBibleRepository';
import { OfflineRvr1909BibleAdapter } from './OfflineRvr1909BibleAdapter';

export interface OnlineBibleFetcher {
  fetchChapter(book: string, chapter: number, versionCode: string): Promise<readonly BibleVerseRecord[]>;
}

const DEFAULT_LRU_CAPACITY = 100;

export class HybridBibleRepository implements IBibleRepository {
  private readonly lruCache = new Map<string, BibleChapterResult>();

  constructor(
    private readonly offlineAdapter: OfflineRvr1909BibleAdapter,
    private readonly onlineFetcher?: OnlineBibleFetcher,
    private readonly maxCacheEntries: number = DEFAULT_LRU_CAPACITY,
  ) {}

  public async getChapter(
    book: string,
    chapter: number,
    versionCode: string = 'RVR1909',
  ): Promise<BibleChapterResult> {
    const code = versionCode.trim().toUpperCase();
    if (code === 'RVR1909') {
      return this.offlineAdapter.getChapter(book, chapter, 'RVR1909');
    }

    const cacheKey = `${code}::${book.trim().toLowerCase()}::${chapter}`;
    const cached = this.getFromLru(cacheKey);
    if (cached) {
      return cached;
    }

    if (this.onlineFetcher) {
      try {
        const verses = await this.onlineFetcher.fetchChapter(book, chapter, code);
        if (verses.length > 0) {
          const result: BibleChapterResult = {
            book: verses[0]?.book ?? book,
            chapter,
            versionCode: code,
            usedFallback: false,
            verses,
          };
          this.setInLru(cacheKey, result);
          return result;
        }
      } catch {
        // Fallback silencioso a RVR1909 offline según HU-04
      }
    }

    return this.offlineAdapter.getChapter(book, chapter, code);
  }

  public async searchVerses(
    query: string,
    versionCode: string = 'RVR1909',
    limit: number = 50,
  ): Promise<readonly BibleVerseRecord[]> {
    return this.offlineAdapter.searchVerses(query, versionCode, limit);
  }

  public async compareVerse(
    reference: BibleRef,
    versionCodes: readonly string[],
  ): Promise<readonly BibleVerseRecord[]> {
    const start = reference.verseStart ?? 1;
    const end = reference.verseEnd ?? start;
    const uniqueCodes = Array.from(
      new Set(versionCodes.map((c) => c.trim().toUpperCase()).filter((c) => c.length > 0)),
    );
    const targets = uniqueCodes.length > 0 ? uniqueCodes : ['RVR1909'];

    const combined: BibleVerseRecord[] = [];
    for (const code of targets) {
      const chapter = await this.getChapter(reference.book, reference.chapter, code);
      const matched = chapter.verses.filter((v) => v.verse >= start && v.verse <= end);
      combined.push(...matched);
    }
    return combined;
  }

  private getFromLru(key: string): BibleChapterResult | null {
    const entry = this.lruCache.get(key);
    if (!entry) return null;
    this.lruCache.delete(key);
    this.lruCache.set(key, entry);
    return entry;
  }

  private setInLru(key: string, value: BibleChapterResult): void {
    if (this.lruCache.has(key)) {
      this.lruCache.delete(key);
    } else if (this.lruCache.size >= this.maxCacheEntries) {
      const oldestKey = this.lruCache.keys().next().value;
      if (oldestKey !== undefined) {
        this.lruCache.delete(oldestKey);
      }
    }
    this.lruCache.set(key, value);
  }
}
