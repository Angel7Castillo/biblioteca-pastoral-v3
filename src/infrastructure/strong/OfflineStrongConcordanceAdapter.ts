import { StrongEntry } from '@domain/entities/StrongEntry';
import { IStrongConcordanceRepository } from '@application/ports/IStrongConcordanceRepository';
import { defaultStaticJsonLoader, JsonDataLoader } from '../bibles/OfflineRvr1909BibleAdapter';

interface RawStrongRecord {
  readonly id?: string;
  readonly lang?: string;
  readonly lemma?: string;
  readonly translit?: string;
  readonly pron?: string;
  readonly def?: string;
  readonly kjv?: string;
  readonly esGloss?: string;
}

function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export class OfflineStrongConcordanceAdapter implements IStrongConcordanceRepository {
  private byCode: Map<string, StrongEntry> | null = null;
  private entries: readonly StrongEntry[] | null = null;
  private loadPromise: Promise<void> | null = null;

  constructor(private readonly loader: JsonDataLoader = defaultStaticJsonLoader) {}

  private async ensureLoaded(): Promise<void> {
    if (this.byCode && this.entries) return;
    if (!this.loadPromise) {
      this.loadPromise = this.loader<Record<string, RawStrongRecord>>('strong-dictionary.json').then(
        (rawDict) => {
          const map = new Map<string, StrongEntry>();
          const list: StrongEntry[] = [];

          for (const key of Object.keys(rawDict)) {
            const item = rawDict[key];
            if (!item || !item.id || !item.lemma) continue;
            const definition = [item.esGloss, item.def].filter(Boolean).join(' — ').trim();
            if (!definition) continue;

            try {
              const entry = StrongEntry.create({
                code: item.id,
                lemma: item.lemma,
                transliteration: item.translit ?? item.lemma,
                pronunciation: item.pron ?? '',
                definition,
                usage: item.kjv ?? '',
              });
              map.set(entry.code, entry);
              list.push(entry);
            } catch {
              // Ignora entradas malformadas del diccionario fuente
            }
          }

          this.byCode = map;
          this.entries = list;
        },
      );
    }
    await this.loadPromise;
  }

  public async findByCode(code: string): Promise<StrongEntry | null> {
    await this.ensureLoaded();
    if (!this.byCode) return null;

    const clean = code.trim().toUpperCase();
    if (!clean) return null;

    if (/^\d+$/.test(clean)) {
      return this.byCode.get(`G${clean}`) ?? this.byCode.get(`H${clean}`) ?? null;
    }

    return this.byCode.get(clean) ?? null;
  }

  public async search(query: string, limit: number = 30): Promise<readonly StrongEntry[]> {
    await this.ensureLoaded();
    if (!this.entries) return [];

    const clean = query.trim();
    if (!clean) return [];

    if (/^[GH]?\d+$/i.test(clean)) {
      const exact = await this.findByCode(clean);
      if (exact) return [exact];
    }

    const q = normalize(clean);
    const maxResults = Math.max(1, Math.min(limit, 100));
    const scored: Array<{ entry: StrongEntry; score: number }> = [];

    for (const entry of this.entries) {
      const translit = normalize(entry.transliteration);
      const lemma = normalize(entry.lemma);
      const def = normalize(entry.definition);

      let score = 0;
      if (translit === q || lemma === q) score = 100;
      else if (translit.startsWith(q)) score = 70;
      else if (def.startsWith(q)) score = 60;
      else if (translit.includes(q)) score = 45;
      else if (def.includes(q)) score = 25;

      if (score > 0) {
        scored.push({ entry, score });
      }
    }

    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, maxResults).map((s) => s.entry);
  }
}
