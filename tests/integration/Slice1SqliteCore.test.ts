import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  ConflictError,
  ForbiddenAccessError,
  NotFoundError,
  ValidationError,
} from '@domain/errors/DomainError';
import {
  IdClockProvider,
  ManageBibleNotesUseCase,
  ManageProfilesUseCase,
  ManageSeriesUseCase,
  ManageTeachingsUseCase,
} from '@application/index';
import { SqlJsStorageEngine } from '@infrastructure/database/SqlJsStorageEngine';
import { SqlMinisterProfileRepository } from '@infrastructure/database/SqlMinisterProfileRepository';
import { SqlSeriesRepository } from '@infrastructure/database/SqlSeriesRepository';
import { SqlTeachingRepository } from '@infrastructure/database/SqlTeachingRepository';
import { SqlBibleNoteRepository } from '@infrastructure/database/SqlBibleNoteRepository';

function createClockProvider(): IdClockProvider {
  let seq = 1;
  return {
    generateId: () => `id-${seq++}`,
    nowIso: () => '2026-12-07T10:30:00.000Z',
  };
}

describe('Slice 1 — SQLite Real + FTS + Aislamiento Multi-Perfil (HU-01 & HU-03)', () => {
  let engine: SqlJsStorageEngine;
  let profilesUc: ManageProfilesUseCase;
  let seriesUc: ManageSeriesUseCase;
  let teachingsUc: ManageTeachingsUseCase;
  let notesUc: ManageBibleNotesUseCase;

  beforeEach(async () => {
    engine = new SqlJsStorageEngine({ persistToIndexedDb: false });
    await engine.initialize();
    const fts = engine.getFtsCapability();
    const provider = createClockProvider();

    const profileRepo = new SqlMinisterProfileRepository(engine);
    const seriesRepo = new SqlSeriesRepository(engine);
    const teachingRepo = new SqlTeachingRepository(engine, fts);
    const noteRepo = new SqlBibleNoteRepository(engine, fts);

    profilesUc = new ManageProfilesUseCase(profileRepo, provider);
    seriesUc = new ManageSeriesUseCase(seriesRepo, teachingRepo, provider);
    teachingsUc = new ManageTeachingsUseCase(teachingRepo, provider);
    notesUc = new ManageBibleNotesUseCase(noteRepo, provider);
  });

  afterEach(() => {
    engine.close();
  });

  it('inicializa SQLite real con soporte FTS activo', () => {
    expect(['fts4', 'fts5']).toContain(engine.getFtsCapability());
  });

  it('HU-01: garantiza aislamiento estricto entre perfiles ministeriales y rechaza accesos cruzados', async () => {
    const pastorA = await profilesUc.create({ name: 'Pastor A', churchName: 'Iglesia Central' });
    const maestraB = await profilesUc.create({ name: 'Maestra B', role: 'Escuela Bíblica' });

    const sermonA = await teachingsUc.create({
      userId: pastorA.id,
      title: 'La Gracia Soberana',
      content: '<p>Estudio profundo de Efesios 2 sobre la gracia transformadora.</p>',
      biblicalReferences: ['Efesios 2:8-9'],
      tags: ['gracia', 'evangelio'],
      status: 'IN_PROGRESS',
      preachDate: '2026-12-13',
    });

    const sermonB = await teachingsUc.create({
      userId: maestraB.id,
      title: 'La Gracia en los Niños',
      content: '<p>Guía didáctica sobre la gracia para escuela dominical.</p>',
      biblicalReferences: ['Mateo 19:14'],
      tags: ['gracia', 'niños'],
    });

    await notesUc.create({
      userId: pastorA.id,
      reference: 'Efesios 2:8',
      content: 'Charis en griego (G5485): favor inmerecido.',
      tags: ['griego'],
    });
    const noteB = await notesUc.create({
      userId: maestraB.id,
      reference: 'Mateo 19:14',
      content: 'Nota exclusiva de Maestra B.',
    });

    // Búsqueda FTS aislada por perfil
    const searchA = await teachingsUc.list({ userId: pastorA.id, query: 'gracia' });
    expect(searchA.map((t) => t.id)).toEqual([sermonA.id]);

    const searchB = await teachingsUc.list({ userId: maestraB.id, query: 'gracia' });
    expect(searchB.map((t) => t.id)).toEqual([sermonB.id]);

    const notesA = await notesUc.list({ userId: pastorA.id, query: 'Charis' });
    expect(notesA).toHaveLength(1);
    expect(notesA[0]?.reference.toCanonical()).toBe('Efesios 2:8');

    // Acceso cruzado rechazado con ForbiddenAccessError sin alterar datos de Maestra B
    await expect(
      teachingsUc.update({ id: sermonB.id, userId: pastorA.id, title: 'Hackeado' }),
    ).rejects.toThrow(ForbiddenAccessError);

    await expect(teachingsUc.delete(sermonB.id, pastorA.id)).rejects.toThrow(ForbiddenAccessError);
    await expect(teachingsUc.toggleFavorite(sermonB.id, pastorA.id)).rejects.toThrow(
      ForbiddenAccessError,
    );
    await expect(notesUc.delete(noteB.id, pastorA.id)).rejects.toThrow(ForbiddenAccessError);

    const untouchedB = await teachingsUc.getById(sermonB.id, maestraB.id);
    expect(untouchedB.title).toBe('La Gracia en los Niños');
  });

  it('HU-03: gestiona series, filtra calendario por fechas y al borrar serie desvincula bosquejos sin borrarlos', async () => {
    const pastor = await profilesUc.create({ name: 'Pastor Ángel' });
    const series = await seriesUc.create({
      userId: pastor.id,
      title: 'Romanos: Vida en el Espíritu',
      description: 'Serie expositiva trimestral',
      color: '#1D4ED8',
      startDate: '2026-12-01',
      endDate: '2026-12-31',
    });

    // Título duplicado en el mismo perfil lanza ConflictError
    await expect(
      seriesUc.create({ userId: pastor.id, title: 'romanos: vida en el espíritu' }),
    ).rejects.toThrow(ConflictError);

    const t1 = await teachingsUc.create({
      userId: pastor.id,
      title: 'Ninguna Condenación',
      seriesId: series.id,
      seriesOrder: 1,
      preachDate: '2026-12-06',
      status: 'COMPLETED',
    });
    const t2 = await teachingsUc.create({
      userId: pastor.id,
      title: 'Más que Vencedores',
      seriesId: series.id,
      seriesOrder: 2,
      preachDate: '2026-12-20',
      status: 'DRAFT',
    });

    // Filtro de calendario por rango de fechas y serie
    const decemberList = await teachingsUc.list({
      userId: pastor.id,
      seriesId: series.id,
      fromDate: '2026-12-01',
      toDate: '2026-12-31',
    });
    expect(decemberList).toHaveLength(2);

    // Eliminar serie desvincula las 2 enseñanzas sin eliminarlas
    const deleteResult = await seriesUc.delete(series.id, pastor.id);
    expect(deleteResult.detachedTeachingsCount).toBe(2);

    const survivingT1 = await teachingsUc.getById(t1.id, pastor.id);
    const survivingT2 = await teachingsUc.getById(t2.id, pastor.id);
    expect(survivingT1.seriesId).toBeNull();
    expect(survivingT1.seriesOrder).toBeNull();
    expect(survivingT2.seriesId).toBeNull();
  });

  it('soporta CRUD completo de perfiles, duplicación, favoritos y protección del último perfil', async () => {
    const p1 = await profilesUc.create({ name: 'Pastor Uno' });
    await expect(profilesUc.delete(p1.id)).rejects.toThrow(ValidationError);

    const p2 = await profilesUc.create({ name: 'Pastor Dos' });
    const renamed = await profilesUc.update({ id: p2.id, name: 'Pastor Segundo', role: 'Anciano' });
    expect(renamed.name).toBe('Pastor Segundo');
    expect(renamed.role).toBe('Anciano');

    const original = await teachingsUc.create({
      userId: p1.id,
      title: 'Salmo 23',
      content: 'Jehová es mi pastor',
      tags: ['Salmos'],
    });
    const fav = await teachingsUc.toggleFavorite(original.id, p1.id);
    expect(fav.isFavorite).toBe(true);

    const copy = await teachingsUc.duplicate(original.id, p1.id);
    expect(copy.id).not.toBe(original.id);
    expect(copy.title).toBe('Salmo 23 (Copia)');
    expect(copy.isFavorite).toBe(false);

    await profilesUc.delete(p2.id);
    await expect(profilesUc.getById(p2.id)).rejects.toThrow(NotFoundError);
  });
});
