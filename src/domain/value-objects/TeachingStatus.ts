import { ValidationError } from '../errors/DomainError';

export const TEACHING_STATUSES = ['DRAFT', 'IN_PROGRESS', 'COMPLETED', 'ARCHIVED'] as const;

export type TeachingStatusValue = (typeof TEACHING_STATUSES)[number];

const LEGACY_STATUS_MAP: Readonly<Record<string, TeachingStatusValue>> = Object.freeze({
  borrador: 'DRAFT',
  draft: 'DRAFT',
  en_progreso: 'IN_PROGRESS',
  in_progress: 'IN_PROGRESS',
  completado: 'COMPLETED',
  completed: 'COMPLETED',
  publicado: 'COMPLETED',
  published: 'COMPLETED',
  archivado: 'ARCHIVED',
  archived: 'ARCHIVED',
});

export class TeachingStatus {
  public readonly value: TeachingStatusValue;

  private constructor(value: TeachingStatusValue) {
    this.value = value;
    Object.freeze(this);
  }

  public static create(raw: string): TeachingStatus {
    const normalized = raw.trim().toLowerCase();
    const mapped = LEGACY_STATUS_MAP[normalized];
    if (!mapped) {
      throw new ValidationError(`Estado de enseñanza inválido: "${raw}"`);
    }
    return new TeachingStatus(mapped);
  }

  public static draft(): TeachingStatus {
    return new TeachingStatus('DRAFT');
  }

  public isArchived(): boolean {
    return this.value === 'ARCHIVED';
  }

  public equals(other: TeachingStatus): boolean {
    return this.value === other.value;
  }
}
