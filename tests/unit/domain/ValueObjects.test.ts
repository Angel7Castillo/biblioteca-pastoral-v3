import { describe, expect, it } from 'vitest';
import {
  BibleRef,
  BibleVersion,
  ConflictError,
  DomainError,
  ForbiddenAccessError,
  NotFoundError,
  OFFLINE_DEFAULT_VERSION,
  TeachingStatus,
  ValidationError,
} from '@domain/index';

describe('Domain Errors', () => {
  it('mantiene códigos y prototipos correctos', () => {
    const base = new DomainError('Base');
    const validation = new ValidationError('Inválido');
    const notFound = new NotFoundError('Teaching', 't-1');
    const forbidden = new ForbiddenAccessError();
    const conflict = new ConflictError('Duplicado');

    expect(base).toBeInstanceOf(Error);
    expect(base.code).toBe('DOMAIN_ERROR');
    expect(validation).toBeInstanceOf(DomainError);
    expect(validation.code).toBe('VALIDATION_ERROR');
    expect(notFound.message).toContain('t-1');
    expect(forbidden.code).toBe('FORBIDDEN_ACCESS');
    expect(conflict.code).toBe('CONFLICT_ERROR');
  });
});

describe('BibleRef Value Object', () => {
  it('parsea y formatea referencias de capítulo, versículo único y rango', () => {
    const chapterOnly = BibleRef.parse('Salmos 23');
    const single = BibleRef.parse('Juan 3:16');
    const range = BibleRef.parse('1 Corintios 13:4-7');

    expect(chapterOnly.toCanonical()).toBe('Salmos 23');
    expect(single.toCanonical()).toBe('Juan 3:16');
    expect(range.toCanonical()).toBe('1 Corintios 13:4-7');
    expect(single.equals(BibleRef.create({ book: 'juan', chapter: 3, verseStart: 16 }))).toBe(true);
    expect(BibleRef.create({ book: 'Juan', chapter: 3, verseStart: 16, verseEnd: 16 }).toCanonical()).toBe('Juan 3:16');
  });

  it('rechaza referencias inválidas y rangos inconsistentes', () => {
    expect(() => BibleRef.parse('')).toThrow(ValidationError);
    expect(() => BibleRef.create({ book: 'A', chapter: 1 })).toThrow(ValidationError);
    expect(() => BibleRef.create({ book: 'Salmos', chapter: 151 })).toThrow(ValidationError);
    expect(() => BibleRef.create({ book: 'Salmos', chapter: 119, verseStart: 200 })).toThrow(ValidationError);
    expect(() => BibleRef.create({ book: 'Juan', chapter: 3, verseEnd: 16 })).toThrow(ValidationError);
    expect(() => BibleRef.create({ book: 'Juan', chapter: 3, verseStart: 16, verseEnd: 10 })).toThrow(ValidationError);
  });
});

describe('TeachingStatus Value Object', () => {
  it('normaliza estados actuales y legacy v1/v2', () => {
    expect(TeachingStatus.draft().value).toBe('DRAFT');
    expect(TeachingStatus.create('borrador').value).toBe('DRAFT');
    expect(TeachingStatus.create('IN_PROGRESS').value).toBe('IN_PROGRESS');
    expect(TeachingStatus.create('publicado').value).toBe('COMPLETED');
    expect(TeachingStatus.create('ARCHIVED').isArchived()).toBe(true);
    expect(TeachingStatus.draft().equals(TeachingStatus.create('draft'))).toBe(true);
  });

  it('rechaza estados desconocidos', () => {
    expect(() => TeachingStatus.create('desconocido')).toThrow(ValidationError);
  });
});

describe('BibleVersion Value Object', () => {
  it('expone RVR1909 como versión offline por defecto y valida códigos soportados', () => {
    const def = BibleVersion.defaultOffline();
    expect(def.info.code).toBe(OFFLINE_DEFAULT_VERSION);
    expect(def.info.isOffline).toBe(true);

    const nvi = BibleVersion.fromCode('nvi');
    expect(nvi.info.code).toBe('NVI');
    expect(nvi.info.isOffline).toBe(false);
    expect(() => BibleVersion.fromCode('FAKE99')).toThrow(ValidationError);
  });
});
