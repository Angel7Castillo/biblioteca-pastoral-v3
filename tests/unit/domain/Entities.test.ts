import { describe, expect, it } from 'vitest';
import {
  BibleNote,
  BibleRef,
  ForbiddenAccessError,
  MinisterProfile,
  Series,
  StrongEntry,
  Teaching,
  ValidationError,
} from '@domain/index';

const NOW = '2026-12-07T10:00:00.000Z';

describe('MinisterProfile Entity', () => {
  it('crea y actualiza de forma inmutable', () => {
    const profile = MinisterProfile.create({
      id: 'pastor-1',
      name: 'Pastor Juan',
      churchName: 'Iglesia Central',
      role: 'Pastor Principal',
      createdAt: NOW,
      updatedAt: NOW,
    });

    const updated = profile.withDetails({ name: 'Pastor Juan Pérez', avatarColor: '#16A34A' }, '2026-12-07T11:00:00.000Z');
    expect(profile.name).toBe('Pastor Juan');
    expect(updated.name).toBe('Pastor Juan Pérez');
    expect(updated.avatarColor).toBe('#16A34A');
  });

  it('rechaza datos inválidos', () => {
    expect(() => MinisterProfile.create({ id: '', name: 'Juan', createdAt: NOW, updatedAt: NOW })).toThrow(ValidationError);
    expect(() => MinisterProfile.create({ id: 'p1', name: 'A', createdAt: NOW, updatedAt: NOW })).toThrow(ValidationError);
    expect(() => MinisterProfile.create({ id: 'p1', name: 'Juan', avatarColor: 'red', createdAt: NOW, updatedAt: NOW })).toThrow(ValidationError);
  });
});

describe('Series Entity', () => {
  it('crea una serie válida y verifica aislamiento multi-perfil', () => {
    const series = Series.create({
      id: 'ser-1',
      userId: 'pastor-1',
      title: 'Romanos: Vida en el Espíritu',
      description: 'Estudio expositivo de Romanos 8',
      startDate: '2026-12-01',
      endDate: '2026-12-31',
      createdAt: NOW,
      updatedAt: NOW,
    });

    expect(() => series.assertOwnedBy('pastor-1')).not.toThrow();
    expect(() => series.assertOwnedBy('pastor-2')).toThrow(ForbiddenAccessError);
  });

  it('valida fechas y campos obligatorios', () => {
    expect(() => Series.create({ id: '', userId: 'u1', title: 'Serie', createdAt: NOW, updatedAt: NOW })).toThrow(ValidationError);
    expect(() => Series.create({ id: 's1', userId: '', title: 'Serie', createdAt: NOW, updatedAt: NOW })).toThrow(ValidationError);
    expect(() => Series.create({ id: 's1', userId: 'u1', title: 'A', createdAt: NOW, updatedAt: NOW })).toThrow(ValidationError);
    expect(() => Series.create({ id: 's1', userId: 'u1', title: 'Serie', color: 'azul', createdAt: NOW, updatedAt: NOW })).toThrow(ValidationError);
    expect(() => Series.create({ id: 's1', userId: 'u1', title: 'Serie', startDate: '01/12/2026', createdAt: NOW, updatedAt: NOW })).toThrow(ValidationError);
    expect(() => Series.create({ id: 's1', userId: 'u1', title: 'Serie', endDate: 'bad', createdAt: NOW, updatedAt: NOW })).toThrow(ValidationError);
    expect(() => Series.create({
      id: 's1',
      userId: 'u1',
      title: 'Serie',
      startDate: '2026-12-20',
      endDate: '2026-12-10',
      createdAt: NOW,
      updatedAt: NOW,
    })).toThrow(ValidationError);
  });
});

describe('Teaching Entity', () => {
  it('calcula palabras, tiempo estimado, deduplica tags y preserva inmutabilidad', () => {
    const teaching = Teaching.create({
      id: 't-1',
      userId: 'pastor-1',
      title: 'La Gracia Soberana',
      content: '<p>Por gracia sois salvos por medio de la fe</p>',
      biblicalReferences: [BibleRef.parse('Efesios 2:8-9')],
      tags: ['Gracia', 'gracia', 'Salvación', '  '],
      seriesId: 'ser-1',
      seriesOrder: 1,
      preachDate: '2026-12-13',
      createdAt: NOW,
      updatedAt: NOW,
    });

    expect(teaching.wordCount).toBe(9);
    expect(teaching.estimatedMinutes).toBe(1);
    expect(teaching.tags).toEqual(['Gracia', 'Salvación']);
    expect(() => teaching.assertOwnedBy('pastor-1')).not.toThrow();
    expect(() => teaching.assertOwnedBy('otro')).toThrow(ForbiddenAccessError);

    const fav = teaching.toggleFavorite('2026-12-07T11:00:00.000Z');
    expect(teaching.isFavorite).toBe(false);
    expect(fav.isFavorite).toBe(true);

    const detached = teaching.detachFromSeries('2026-12-07T12:00:00.000Z');
    expect(detached.seriesId).toBeNull();
    expect(detached.seriesOrder).toBeNull();
  });

  it('valida invariantes de título, fecha y orden en serie', () => {
    expect(() => Teaching.create({ id: '', userId: 'u1', title: 'T', createdAt: NOW, updatedAt: NOW })).toThrow(ValidationError);
    expect(() => Teaching.create({ id: 't1', userId: '', title: 'T', createdAt: NOW, updatedAt: NOW })).toThrow(ValidationError);
    expect(() => Teaching.create({ id: 't1', userId: 'u1', title: '   ', createdAt: NOW, updatedAt: NOW })).toThrow(ValidationError);
    expect(() => Teaching.create({ id: 't1', userId: 'u1', title: 'T', preachDate: '13-12-2026', createdAt: NOW, updatedAt: NOW })).toThrow(ValidationError);
    expect(() => Teaching.create({ id: 't1', userId: 'u1', title: 'T', seriesId: 's1', seriesOrder: 0, createdAt: NOW, updatedAt: NOW })).toThrow(ValidationError);
  });
});

describe('BibleNote Entity', () => {
  it('crea nota válida y valida pertenencia por userId', () => {
    const note = BibleNote.create({
      id: 'n-1',
      userId: 'pastor-1',
      reference: BibleRef.parse('Juan 3:16'),
      content: 'Amor sacrificial (agape G26)',
      tags: ['Exégesis', 'Exégesis'],
      createdAt: NOW,
      updatedAt: NOW,
    });

    expect(note.tags).toEqual(['Exégesis']);
    expect(() => note.assertOwnedBy('pastor-1')).not.toThrow();
    expect(() => note.assertOwnedBy('pastor-2')).toThrow(ForbiddenAccessError);
  });

  it('rechaza notas vacías o sin propietario', () => {
    const ref = BibleRef.parse('Juan 3:16');
    expect(() => BibleNote.create({ id: '', userId: 'u1', reference: ref, content: 'x', createdAt: NOW, updatedAt: NOW })).toThrow(ValidationError);
    expect(() => BibleNote.create({ id: 'n1', userId: '', reference: ref, content: 'x', createdAt: NOW, updatedAt: NOW })).toThrow(ValidationError);
    expect(() => BibleNote.create({ id: 'n1', userId: 'u1', reference: ref, content: '   ', createdAt: NOW, updatedAt: NOW })).toThrow(ValidationError);
  });
});

describe('StrongEntry Entity', () => {
  it('clasifica correctamente Hebreo (OT) y Griego (NT)', () => {
    const hebrew = StrongEntry.create({
      code: 'h2617',
      lemma: 'חֶסֶד',
      transliteration: 'chesed',
      definition: 'Misericordia, amor leal de pacto',
    });
    const greek = StrongEntry.create({
      code: 'G26',
      lemma: 'ἀγάπη',
      transliteration: 'agape',
      definition: 'Amor incondicional y sacrificial',
    });

    expect(hebrew.code).toBe('H2617');
    expect(hebrew.testament).toBe('OT');
    expect(greek.testament).toBe('NT');
  });

  it('rechaza códigos fuera de rango o incompletos', () => {
    expect(() => StrongEntry.create({ code: 'X10', lemma: 'a', transliteration: 'a', definition: 'a' })).toThrow(ValidationError);
    expect(() => StrongEntry.create({ code: 'H9000', lemma: 'a', transliteration: 'a', definition: 'a' })).toThrow(ValidationError);
    expect(() => StrongEntry.create({ code: 'G6000', lemma: 'a', transliteration: 'a', definition: 'a' })).toThrow(ValidationError);
    expect(() => StrongEntry.create({ code: 'G26', lemma: '', transliteration: 'agape', definition: 'amor' })).toThrow(ValidationError);
  });

  it('MinisterProfile soporta teléfono y correo validado', () => {
    const profile = MinisterProfile.create({
      id: 'p-contact',
      name: 'Pastor Juan Pérez',
      role: 'Pastor Principal',
      churchName: 'Iglesia Gracia Viva',
      phone: '+54 9 11 5555-1234',
      email: 'pastor@iglesia.org',
      createdAt: NOW,
      updatedAt: NOW,
    });
    expect(profile.phone).toBe('+54 9 11 5555-1234');
    expect(profile.email).toBe('pastor@iglesia.org');

    const updated = profile.withDetails({ phone: '+54 11 9999-0000', email: 'nuevo@iglesia.org' }, NOW);
    expect(updated.phone).toBe('+54 11 9999-0000');
    expect(updated.email).toBe('nuevo@iglesia.org');

    expect(() =>
      MinisterProfile.create({
        id: 'p-bad-email',
        name: 'Pastor Juan',
        email: 'correo-invalido',
        createdAt: NOW,
        updatedAt: NOW,
      }),
    ).toThrow(ValidationError);
    expect(() =>
      MinisterProfile.create({
        id: 'p-bad-phone',
        name: 'Pastor Juan',
        phone: '1'.repeat(45),
        createdAt: NOW,
        updatedAt: NOW,
      }),
    ).toThrow(ValidationError);
  });
});
