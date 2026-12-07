import { BibleNote } from '@domain/entities/BibleNote';
import { Series } from '@domain/entities/Series';
import { Teaching } from '@domain/entities/Teaching';
import { ValidationError } from '@domain/errors/DomainError';
import { BibleRef } from '@domain/value-objects/BibleRef';
import { TEACHING_STATUSES, TeachingStatusValue } from '@domain/value-objects/TeachingStatus';
import { IBibleNoteRepository } from '../ports/IBibleNoteRepository';
import { ISeriesRepository } from '../ports/ISeriesRepository';
import { ITeachingRepository } from '../ports/ITeachingRepository';
import {
  BackupLegacyTeaching,
  BackupV1ArraySchema,
  BackupV1ObjectSchema,
  BackupV2EnvelopeSchema,
  BackupV3Envelope,
  BackupV3EnvelopeSchema,
} from '../dtos/BackupDTO';
import { IdClockProvider } from './ManageProfilesUseCase';

export interface ImportBackupResult {
  readonly sourceVersion: '3.0' | '2.0' | '1.0';
  readonly seriesImported: number;
  readonly teachingsImported: number;
  readonly teachingsSkipped: number;
  readonly bibleNotesImported: number;
  readonly bibleNotesSkipped: number;
}

const ISO_DATE_PREFIX = /^(\d{4}-\d{2}-\d{2})/;

function normalizeLegacyStatus(raw?: string): TeachingStatusValue {
  if (!raw) return 'DRAFT';
  const upper = raw.trim().toUpperCase().replace(/\s+/g, '_');
  if (upper === 'PUBLISHED' || upper === 'PREACHED' || upper === 'READY') return 'COMPLETED';
  if ((TEACHING_STATUSES as readonly string[]).includes(upper)) {
    return upper as TeachingStatusValue;
  }
  return 'DRAFT';
}

function normalizeDate(raw?: string | null): string | null {
  if (!raw) return null;
  const match = ISO_DATE_PREFIX.exec(raw.trim());
  return match?.[1] ?? null;
}

function parseRefsSafely(rawRefs: readonly string[], singleRef?: string | null): readonly BibleRef[] {
  const candidates = [...rawRefs];
  if (singleRef && singleRef.trim().length > 0) {
    candidates.push(singleRef.trim());
  }
  const parsed: BibleRef[] = [];
  for (const item of candidates) {
    try {
      const ref = BibleRef.parse(item);
      if (!parsed.some((existing) => existing.equals(ref))) {
        parsed.push(ref);
      }
    } catch {
      // Ignora referencias malformadas de versiones legacy sin abortar la migración
    }
  }
  return parsed;
}

export class ImportBackupUseCase {
  constructor(
    private readonly seriesRepo: ISeriesRepository,
    private readonly teachingRepo: ITeachingRepository,
    private readonly noteRepo: IBibleNoteRepository,
    private readonly provider: IdClockProvider,
  ) {}

  public async execute(rawPayload: unknown, targetUserId: string): Promise<ImportBackupResult> {
    const userId = targetUserId.trim();
    if (userId.length === 0) {
      throw new ValidationError('El perfil destino (userId) es obligatorio para importar.');
    }

    const parsedJson = this.parseJsonIfString(rawPayload);

    const v3 = BackupV3EnvelopeSchema.safeParse(parsedJson);
    if (v3.success) {
      return this.importV3(v3.data, userId);
    }

    const v2 = BackupV2EnvelopeSchema.safeParse(parsedJson);
    if (v2.success) {
      return this.importLegacy(v2.data.teachings, userId, '2.0');
    }

    const v1Obj = BackupV1ObjectSchema.safeParse(parsedJson);
    if (v1Obj.success) {
      return this.importLegacy(v1Obj.data.teachings, userId, '1.0');
    }

    const v1Arr = BackupV1ArraySchema.safeParse(parsedJson);
    if (v1Arr.success) {
      return this.importLegacy(v1Arr.data, userId, '1.0');
    }

    throw new ValidationError(
      'El archivo de respaldo no cumple con el formato válido de Biblioteca Pastoral (v1, v2 o v3).',
    );
  }

  private parseJsonIfString(raw: unknown): unknown {
    if (typeof raw !== 'string') return raw;
    const MAX_BACKUP_BYTES = 10 * 1024 * 1024;
    if (raw.length > MAX_BACKUP_BYTES) {
      throw new ValidationError('El archivo de respaldo supera el límite máximo permitido de 10 MB.');
    }
    try {
      return JSON.parse(raw, (key, value: unknown) => {
        if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
          return undefined;
        }
        return value;
      });
    } catch {
      throw new ValidationError('El archivo JSON de respaldo está corrupto o malformado.');
    }
  }

  private async importV3(data: BackupV3Envelope, userId: string): Promise<ImportBackupResult> {
    const now = this.provider.nowIso();
    const seriesIdMap = new Map<string, string>();
    let seriesImported = 0;

    for (const s of data.series) {
      const existing = await this.seriesRepo.findByTitle(s.title, userId);
      if (existing) {
        seriesIdMap.set(s.id, existing.id);
        continue;
      }
      const newId = this.provider.generateId();
      const entity = Series.create({
        id: newId,
        userId,
        title: s.title,
        description: s.description,
        color: s.color,
        startDate: normalizeDate(s.startDate),
        endDate: normalizeDate(s.endDate),
        createdAt: s.createdAt ?? now,
        updatedAt: s.updatedAt ?? now,
      });
      await this.seriesRepo.save(entity);
      seriesIdMap.set(s.id, newId);
      seriesImported++;
    }

    let teachingsImported = 0;
    let teachingsSkipped = 0;
    const existingTeachings = await this.teachingRepo.findByFilter({ userId });
    const existingKeys = new Set(
      existingTeachings.map((t) => `${t.title.toLowerCase()}::${t.preachDate ?? ''}`),
    );

    for (const t of data.teachings) {
      const preachDate = normalizeDate(t.preachDate);
      const dedupeKey = `${t.title.trim().toLowerCase()}::${preachDate ?? ''}`;
      if (existingKeys.has(dedupeKey)) {
        teachingsSkipped++;
        continue;
      }
      const mappedSeriesId = t.seriesId ? (seriesIdMap.get(t.seriesId) ?? null) : null;
      const entity = Teaching.create({
        id: this.provider.generateId(),
        userId,
        title: t.title,
        content: t.content,
        summary: t.summary,
        biblicalReferences: parseRefsSafely(t.biblicalReferences),
        tags: t.tags,
        seriesId: mappedSeriesId,
        seriesOrder: mappedSeriesId ? t.seriesOrder : null,
        status: t.status,
        preachDate,
        isFavorite: t.isFavorite,
        createdAt: t.createdAt ?? now,
        updatedAt: t.updatedAt ?? now,
      });
      await this.teachingRepo.save(entity);
      existingKeys.add(dedupeKey);
      teachingsImported++;
    }

    let bibleNotesImported = 0;
    let bibleNotesSkipped = 0;
    const existingNotes = await this.noteRepo.findByFilter({ userId });
    const existingNoteKeys = new Set(
      existingNotes.map((n) => `${n.reference.toCanonical().toLowerCase()}::${n.content.trim()}`),
    );

    for (const n of data.bibleNotes) {
      let ref: BibleRef;
      try {
        ref = BibleRef.parse(n.reference);
      } catch {
        bibleNotesSkipped++;
        continue;
      }
      const noteKey = `${ref.toCanonical().toLowerCase()}::${n.content.trim()}`;
      if (existingNoteKeys.has(noteKey)) {
        bibleNotesSkipped++;
        continue;
      }
      const entity = BibleNote.create({
        id: this.provider.generateId(),
        userId,
        reference: ref,
        content: n.content,
        tags: n.tags,
        createdAt: n.createdAt ?? now,
        updatedAt: n.updatedAt ?? now,
      });
      await this.noteRepo.save(entity);
      existingNoteKeys.add(noteKey);
      bibleNotesImported++;
    }

    return {
      sourceVersion: '3.0',
      seriesImported,
      teachingsImported,
      teachingsSkipped,
      bibleNotesImported,
      bibleNotesSkipped,
    };
  }

  private async importLegacy(
    items: readonly BackupLegacyTeaching[],
    userId: string,
    sourceVersion: '2.0' | '1.0',
  ): Promise<ImportBackupResult> {
    const now = this.provider.nowIso();
    const seriesByName = new Map<string, string>();
    let seriesImported = 0;
    let teachingsImported = 0;
    let teachingsSkipped = 0;

    const existingTeachings = await this.teachingRepo.findByFilter({ userId });
    const existingKeys = new Set(
      existingTeachings.map((t) => `${t.title.toLowerCase()}::${t.preachDate ?? ''}`),
    );

    for (const item of items) {
      const preachDate = normalizeDate(item.preachDate ?? item.date);
      const dedupeKey = `${item.title.trim().toLowerCase()}::${preachDate ?? ''}`;
      if (existingKeys.has(dedupeKey)) {
        teachingsSkipped++;
        continue;
      }

      let seriesId: string | null = null;
      const rawSeriesName = item.series?.trim() ?? '';
      if (rawSeriesName.length >= 2) {
        const normalizedKey = rawSeriesName.toLowerCase();
        const cached = seriesByName.get(normalizedKey);
        if (cached) {
          seriesId = cached;
        } else {
          const existingSeries = await this.seriesRepo.findByTitle(rawSeriesName, userId);
          if (existingSeries) {
            seriesId = existingSeries.id;
          } else {
            const newSeries = Series.create({
              id: this.provider.generateId(),
              userId,
              title: rawSeriesName,
              createdAt: now,
              updatedAt: now,
            });
            await this.seriesRepo.save(newSeries);
            seriesId = newSeries.id;
            seriesImported++;
          }
          seriesByName.set(normalizedKey, seriesId);
        }
      }

      const teaching = Teaching.create({
        id: this.provider.generateId(),
        userId,
        title: item.title,
        content: item.content,
        summary: item.summary,
        biblicalReferences: parseRefsSafely(item.biblicalReferences, item.bibleReference),
        tags: item.tags,
        seriesId,
        seriesOrder: null,
        status: normalizeLegacyStatus(item.status),
        preachDate,
        isFavorite: item.isFavorite,
        createdAt: item.createdAt ?? now,
        updatedAt: item.updatedAt ?? now,
      });

      await this.teachingRepo.save(teaching);
      existingKeys.add(dedupeKey);
      teachingsImported++;
    }

    return {
      sourceVersion,
      seriesImported,
      teachingsImported,
      teachingsSkipped,
      bibleNotesImported: 0,
      bibleNotesSkipped: 0,
    };
  }
}
