import { z } from 'zod';
import { BibleVerseRecord } from '@application/ports/IBibleRepository';
import { OnlineBibleFetcher } from './HybridBibleRepository';
import { resolveBibleBook } from './bibleBooks';

const BOLLS_VERSION_MAP = new Map<string, string>([
  ['RVR1909', 'RV1909'],
  ['RVR1960', 'RV1960'],
  ['NTV', 'NTV'],
  ['LBLA', 'LBLA'],
  ['NVI', 'NVI'],
  ['PDT', 'PDT'],
  ['DHH', 'PDT'],
  ['TLA', 'PDT'],
  ['BEAR1569', 'BEAR1569'],
  ['VULGATA', 'VULG'],
  ['KJV', 'KJV'],
  ['ESV', 'ESV'],
  ['NASB', 'NASB'],
]);

const BollsVerseSchema = z.object({
  verse: z.coerce.number().int().min(1).max(176),
  text: z.string().max(5000),
});

const BollsChapterSchema = z.array(BollsVerseSchema).max(200);

const DEFAULT_TIMEOUT_MS = 8000;
const MAX_CHAPTER_NUMBER = 150;

/**
 * Sanitiza texto proveniente de APIs externas contra XSS y retira etiquetas Strong (<S>1234</S>).
 * Decodifica entidades básicas ANTES de eliminar etiquetas y finalmente remueve cualquier '<'/'>' residual.
 */
export function sanitizeApiVerseText(raw: string): string {
  const truncated = raw.slice(0, 5000);
  const decoded = truncated
    .replace(/<S>[0-9]+<\/S>/gi, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');

  return decoded
    .replace(/<[^>]*>?/gm, '')
    .replace(/[<>]/g, '')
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
    const candidate = (options?.baseUrl ?? 'https://bolls.life').replace(/\/+$/, '');
    if (!candidate.startsWith('https://')) {
      throw new Error('La URL base de la API bíblica debe usar HTTPS.');
    }
    this.baseUrl = candidate;
    this.timeoutMs = options?.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  }

  public async fetchChapter(
    book: string,
    chapter: number,
    versionCode: string,
  ): Promise<readonly BibleVerseRecord[]> {
    const meta = resolveBibleBook(book);
    if (!meta || !Number.isInteger(chapter) || chapter < 1 || chapter > MAX_CHAPTER_NUMBER) {
      return [];
    }

    const normalizedCode = versionCode.trim().toUpperCase();
    const apiCode = BOLLS_VERSION_MAP.get(normalizedCode);
    if (!apiCode) {
      return [];
    }

    const bookNumber = meta.index + 1;
    const url = `${this.baseUrl}/get-chapter/${encodeURIComponent(apiCode)}/${bookNumber}/${chapter}/`;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      const response = await this.fetchImpl(url, {
        signal: controller.signal,
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
      });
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
