import { z } from 'zod';
import { BibleVerseRecord } from '@application/ports/IBibleRepository';
import { OnlineBibleFetcher } from './HybridBibleRepository';
import { resolveBibleBook } from './bibleBooks';

const BOLLS_VERSION_MAP: Readonly<Record<string, string>> = {
  RVR1909: 'RV1909',
  RVR1960: 'RV1960',
  NTV: 'NTV',
  LBLA: 'LBLA',
  NVI: 'NVI',
  PDT: 'PDT',
  DHH: 'PDT',
  TLA: 'PDT',
  BEAR1569: 'BEAR1569',
  VULGATA: 'VULG',
  KJV: 'KJV',
  ESV: 'ESV',
  NASB: 'NASB',
};

const BollsVerseSchema = z.object({
  verse: z.coerce.number().int().positive(),
  text: z.string(),
});

const BollsChapterSchema = z.array(BollsVerseSchema);

const DEFAULT_TIMEOUT_MS = 8000;

/**
 * Sanitiza texto proveniente de APIs externas contra XSS y retira etiquetas Strong (<S>1234</S>).
 */
export function sanitizeApiVerseText(raw: string): string {
  return raw
    .replace(/<S>[0-9]+<\/S>/gi, '')
    .replace(/<[^>]*>?/gm, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

export class BollsOnlineBibleFetcher implements OnlineBibleFetcher {
  private readonly fetchImpl: typeof fetch;
  private readonly baseUrl: string;
  private readonly timeoutMs: number;

  constructor(options?: {
    readonly fetchImpl?: typeof fetch;
    readonly baseUrl?: string;
    readonly timeoutMs?: number;
  }) {
    this.fetchImpl = options?.fetchImpl ?? ((...args) => fetch(...args));
    this.baseUrl = (options?.baseUrl ?? 'https://bolls.life').replace(/\/+$/, '');
    this.timeoutMs = options?.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  }

  public async fetchChapter(
    book: string,
    chapter: number,
    versionCode: string,
  ): Promise<readonly BibleVerseRecord[]> {
    const meta = resolveBibleBook(book);
    if (!meta || !Number.isInteger(chapter) || chapter < 1) {
      return [];
    }

    const normalizedCode = versionCode.trim().toUpperCase();
    const apiCode = BOLLS_VERSION_MAP[normalizedCode];
    if (!apiCode) {
      return [];
    }

    const bookNumber = meta.index + 1;
    const url = `${this.baseUrl}/get-chapter/${encodeURIComponent(apiCode)}/${bookNumber}/${chapter}/`;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      const response = await this.fetchImpl(url, { signal: controller.signal });
      if (!response.ok) {
        throw new Error(`Bolls API HTTP ${response.status}`);
      }
      const rawJson: unknown = await response.json();
      const parsed = BollsChapterSchema.parse(rawJson);
      return parsed.map((item) => ({
        book: meta.esName,
        chapter,
        verse: item.verse,
        text: sanitizeApiVerseText(item.text),
        versionCode: normalizedCode,
      }));
    } finally {
      clearTimeout(timer);
    }
  }
}
