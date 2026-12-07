import { ForbiddenAccessError, ValidationError } from '../errors/DomainError';
import { BibleRef } from '../value-objects/BibleRef';
import { TeachingStatus, TeachingStatusValue } from '../value-objects/TeachingStatus';

export interface TeachingProps {
  readonly id: string;
  readonly userId: string;
  readonly title: string;
  readonly content?: string;
  readonly summary?: string;
  readonly biblicalReferences?: readonly BibleRef[];
  readonly tags?: readonly string[];
  readonly seriesId?: string | null;
  readonly seriesOrder?: number | null;
  readonly status?: TeachingStatus | TeachingStatusValue;
  readonly preachDate?: string | null;
  readonly isFavorite?: boolean;
  readonly createdAt: string;
  readonly updatedAt: string;
}

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const AVERAGE_PREACHING_WPM = 130;

function countWords(text: string): number {
  const plain = text.replace(/<[^>]*>/g, ' ').trim();
  if (plain.length === 0) return 0;
  return plain.split(/\s+/).length;
}

function normalizeTags(tags: readonly string[]): readonly string[] {
  const seen = new Set<string>();
  const cleaned: string[] = [];
  for (const raw of tags) {
    const value = raw.trim();
    const key = value.toLowerCase();
    if (value.length > 0 && !seen.has(key)) {
      seen.add(key);
      cleaned.push(value);
    }
  }
  return Object.freeze(cleaned);
}

export class Teaching {
  public readonly id: string;
  public readonly userId: string;
  public readonly title: string;
  public readonly content: string;
  public readonly summary: string;
  public readonly biblicalReferences: readonly BibleRef[];
  public readonly tags: readonly string[];
  public readonly seriesId: string | null;
  public readonly seriesOrder: number | null;
  public readonly status: TeachingStatus;
  public readonly preachDate: string | null;
  public readonly isFavorite: boolean;
  public readonly wordCount: number;
  public readonly estimatedMinutes: number;
  public readonly createdAt: string;
  public readonly updatedAt: string;

  private constructor(props: {
    readonly id: string;
    readonly userId: string;
    readonly title: string;
    readonly content: string;
    readonly summary: string;
    readonly biblicalReferences: readonly BibleRef[];
    readonly tags: readonly string[];
    readonly seriesId: string | null;
    readonly seriesOrder: number | null;
    readonly status: TeachingStatus;
    readonly preachDate: string | null;
    readonly isFavorite: boolean;
    readonly wordCount: number;
    readonly estimatedMinutes: number;
    readonly createdAt: string;
    readonly updatedAt: string;
  }) {
    this.id = props.id;
    this.userId = props.userId;
    this.title = props.title;
    this.content = props.content;
    this.summary = props.summary;
    this.biblicalReferences = props.biblicalReferences;
    this.tags = props.tags;
    this.seriesId = props.seriesId;
    this.seriesOrder = props.seriesOrder;
    this.status = props.status;
    this.preachDate = props.preachDate;
    this.isFavorite = props.isFavorite;
    this.wordCount = props.wordCount;
    this.estimatedMinutes = props.estimatedMinutes;
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
    Object.freeze(this);
  }

  public static create(props: TeachingProps): Teaching {
    const id = props.id.trim();
    const userId = props.userId.trim();
    const title = props.title.trim();
    const content = props.content ?? '';
    const preachDate = props.preachDate?.trim() || null;

    if (id.length === 0) throw new ValidationError('El identificador de la enseñanza es obligatorio.');
    if (userId.length === 0) throw new ValidationError('El userId de la enseñanza es obligatorio.');
    if (title.length === 0 || title.length > 250) {
      throw new ValidationError('El título de la enseñanza debe tener entre 1 y 250 caracteres.');
    }
    if (preachDate && !ISO_DATE_REGEX.test(preachDate)) {
      throw new ValidationError('La fecha de predicación debe usar formato YYYY-MM-DD.');
    }
    if (props.seriesOrder !== undefined && props.seriesOrder !== null) {
      if (!Number.isInteger(props.seriesOrder) || props.seriesOrder < 1) {
        throw new ValidationError('El orden dentro de la serie debe ser un entero mayor o igual a 1.');
      }
    }

    const status =
      props.status instanceof TeachingStatus
        ? props.status
        : TeachingStatus.create(props.status ?? 'DRAFT');

    const wordCount = countWords(content);
    const estimatedMinutes = wordCount === 0 ? 0 : Math.max(1, Math.ceil(wordCount / AVERAGE_PREACHING_WPM));

    return new Teaching({
      id,
      userId,
      title,
      content,
      summary: (props.summary ?? '').trim(),
      biblicalReferences: Object.freeze([...(props.biblicalReferences ?? [])]),
      tags: normalizeTags(props.tags ?? []),
      seriesId: props.seriesId?.trim() || null,
      seriesOrder: props.seriesId ? (props.seriesOrder ?? null) : null,
      status,
      preachDate,
      isFavorite: props.isFavorite ?? false,
      wordCount,
      estimatedMinutes,
      createdAt: props.createdAt,
      updatedAt: props.updatedAt,
    });
  }

  public assertOwnedBy(userId: string): void {
    if (this.userId !== userId.trim()) {
      throw new ForbiddenAccessError('La enseñanza pertenece a otro perfil ministerial.');
    }
  }

  public toggleFavorite(nowIso: string): Teaching {
    return Teaching.create({
      ...this,
      isFavorite: !this.isFavorite,
      updatedAt: nowIso,
    });
  }

  public detachFromSeries(nowIso: string): Teaching {
    return Teaching.create({
      ...this,
      seriesId: null,
      seriesOrder: null,
      updatedAt: nowIso,
    });
  }
}
