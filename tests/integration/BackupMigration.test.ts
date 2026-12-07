import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ValidationError } from '@domain/errors/DomainError';
import {
  BACKUP_FORMAT,
  ExportBackupUseCase,
  IdClockProvider,
  ImportBackupUseCase,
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
    generateId: () => `mig-${seq++}`,
    nowIso: () => '2026-12-07T10:35:00.000Z',
  };
}

describe('Slice 1 — Backup v3 Completo y Migración Retrocompatible v2 / v1 (HU-02)', () => {
  let engine: SqlJsStorageEngine;
  let profilesUc: ManageProfilesUseCase;
  let seriesUc: ManageSeriesUseCase;
  let teachingsUc: ManageTeachingsUseCase;
  let notesUc: ManageBibleNotesUseCase;
  let exportUc: ExportBackupUseCase;
  let importUc: ImportBackupUseCase;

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
    exportUc = new ExportBackupUseCase(profileRepo, seriesRepo, teachingRepo, noteRepo, provider);
    importUc = new ImportBackupUseCase(seriesRepo, teachingRepo, noteRepo, provider);
  });

  afterEach(() => {
    engine.close();
  });

  it('exporta un respaldo v3 completo e importa sin duplicar en otro perfil ministerial', async () => {
    const origen = await profilesUc.create({ name: 'Pastor Origen', churchName: 'Iglesia Sur' });
    const destino = await profilesUc.create({ name: 'Pastor Destino' });

    const serie = await seriesUc.create({
      userId: origen.id,
      title: 'Cartas de Pedro',
      color: '#0F766E',
    });
    await teachingsUc.create({
      userId: origen.id,
      title: 'Esperanza Viva',
      content: '<p>1 Pedro 1:3-9</p>',
      biblicalReferences: ['1 Pedro 1:3-9'],
      tags: ['esperanza'],
      seriesId: serie.id,
      seriesOrder: 1,
      status: 'COMPLETED',
      preachDate: '2026-12-06',
    });
    await notesUc.create({
      userId: origen.id,
      reference: '1 Pedro 1:3',
      content: 'Regeneración para una esperanza viva.',
      tags: ['exégesis'],
    });

    const exported = await exportUc.execute(origen.id);
    expect(exported.format).toBe(BACKUP_FORMAT);
    expect(exported.version).toBe('3.0');
    expect(exported.series).toHaveLength(1);
    expect(exported.teachings).toHaveLength(1);
    expect(exported.bibleNotes).toHaveLength(1);

    // Primera importación en destino
    const firstImport = await importUc.execute(JSON.stringify(exported), destino.id);
    expect(firstImport).toEqual({
      sourceVersion: '3.0',
      seriesImported: 1,
      teachingsImported: 1,
      teachingsSkipped: 0,
      bibleNotesImported: 1,
      bibleNotesSkipped: 0,
    });

    const destSeries = await seriesUc.listByUser(destino.id);
    const destTeachings = await teachingsUc.list({ userId: destino.id });
    expect(destTeachings[0]?.seriesId).toBe(destSeries[0]?.id);

    // Re-importación idempotente: omite duplicados
    const secondImport = await importUc.execute(exported, destino.id);
    expect(secondImport.teachingsImported).toBe(0);
    expect(secondImport.teachingsSkipped).toBe(1);
    expect(secondImport.bibleNotesSkipped).toBe(1);
  });

  it('migra respaldo v2.0 creando entidades Series deduplicadas a partir de strings', async () => {
    const pastor = await profilesUc.create({ name: 'Pastor Migración' });
    const v2Backup = {
      format: 'biblioteca-pastoral-backup',
      version: '2.0',
      exportedAt: '2026-06-01T12:00:00Z',
      teachings: [
        {
          id: 'old-1',
          title: 'Justificados por la Fe',
          content: '<p>Romanos 5:1</p>',
          biblicalReferences: ['Romanos 5:1'],
          tags: ['fe'],
          series: 'Estudio de Romanos',
          status: 'PUBLISHED',
          date: '2026-05-10',
          isFavorite: true,
        },
        {
          id: 'old-2',
          title: 'Paz para con Dios',
          content: '<p>Romanos 5:2</p>',
          bibleReference: 'Romanos 5:2',
          tags: ['paz'],
          series: 'estudio de romanos',
          status: 'DRAFT',
          date: '2026-05-17',
        },
      ],
    };

    const result = await importUc.execute(v2Backup, pastor.id);
    expect(result.sourceVersion).toBe('2.0');
    expect(result.seriesImported).toBe(1);
    expect(result.teachingsImported).toBe(2);
    expect(result.teachingsSkipped).toBe(0);

    const series = await seriesUc.listByUser(pastor.id);
    expect(series).toHaveLength(1);
    expect(series[0]?.title).toBe('Estudio de Romanos');

    const teachings = await teachingsUc.list({ userId: pastor.id });
    expect(teachings).toHaveLength(2);
    expect(teachings.every((t) => t.seriesId === series[0]?.id)).toBe(true);
    expect(teachings.find((t) => t.title === 'Justificados por la Fe')?.status.value).toBe(
      'COMPLETED',
    );
  });

  it('migra respaldos legacy v1 (objeto y arreglo) y rechaza atómicamente JSON corrupto o inválido', async () => {
    const pastor = await profilesUc.create({ name: 'Pastor Legacy' });

    const v1Array = [
      { title: 'Sermón Antiguo 1', content: 'Contenido v1', bibleReference: 'Juan 3:16' },
    ];
    const res1 = await importUc.execute(v1Array, pastor.id);
    expect(res1.sourceVersion).toBe('1.0');
    expect(res1.teachingsImported).toBe(1);

    const v1Object = {
      teachings: [{ title: 'Sermón Antiguo 2', content: 'Otro v1' }],
    };
    const res2 = await importUc.execute(v1Object, pastor.id);
    expect(res2.sourceVersion).toBe('1.0');
    expect(res2.teachingsImported).toBe(1);

    // JSON truncado / corrupto
    await expect(importUc.execute('{corrupto', pastor.id)).rejects.toThrow(ValidationError);
    // Esquema desconocido
    await expect(importUc.execute({ foo: 'bar' }, pastor.id)).rejects.toThrow(ValidationError);

    // Los 2 sermones previos permanecen intactos
    const all = await teachingsUc.list({ userId: pastor.id });
    expect(all).toHaveLength(2);
  });
});
