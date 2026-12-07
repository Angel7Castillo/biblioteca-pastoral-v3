import { BibleRef } from '@domain/value-objects/BibleRef';

export interface BibleVerseRecord {
  readonly book: string;
  readonly chapter: number;
  readonly verse: number;
  readonly text: string;
  readonly versionCode: string;
}

export interface BibleChapterResult {
  readonly book: string;
  readonly chapter: number;
  readonly versionCode: string;
  readonly usedFallback: boolean;
  readonly verses: readonly BibleVerseRecord[];
}

export interface IBibleRepository {
  getChapter(book: string, chapter: number, versionCode: string): Promise<BibleChapterResult>;
  searchVerses(query: string, versionCode: string, limit?: number): Promise<readonly BibleVerseRecord[]>;
  compareVerse(reference: BibleRef, versionCodes: readonly string[]): Promise<readonly BibleVerseRecord[]>;
}
