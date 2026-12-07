import { describe, expect, it } from 'vitest';
import {
  ImportBackupUseCase,
  ManageBibleNotesUseCase,
  ManageProfilesUseCase,
  ManageSeriesUseCase,
} from '@application/index';
import { ForbiddenAccessError, NotFoundError, ValidationError } from '@domain/errors/DomainError';
import { SqlJsStorageEngine } from '@infrastructure/database/SqlJsStorageEngine';
import { SqlMinisterProfileRepository } from '@infrastructure/database/SqlMinisterProfileRepository';
import { SqlSeriesRepository } from '@infrastructure/database/SqlSeriesRepository';
import { SqlTeachingRepository } from '@infrastructure/database/SqlTeachingRepository';
import { SqlBibleNoteRepository } from '@infrastructure/database/SqlBibleNoteRepository';

function createClock() {
  let seq = 1;
  return {
    generateId: () => `sec-${seq++}`,
    nowIso: () => '2026-12-07T15:00:00.000Z',
  };
}

describe('Seguridad OWASP y Cobertura de Casos de Uso (Fase 5)', () => {
  it('verifica CRUD + aislamiento BOLA en ManageBibleNotesUseCase y ManageSeriesUseCase', async () => {
    const engine = new SqlJsStorageEngine({ persistToIndexedDb: false });
    await engine.initialize();
    const fts = engine.getFtsCapability();
    const clock = createClock();

    const profiles = new ManageProfilesUseCase(new SqlMinisterProfileRepository(engine), clock);
    const seriesRepo = new SqlSeriesRepository(engine);
    const teachingRepo = new SqlTeachingRepository(engine, fts);
    const noteRepo = new SqlBibleNoteRepository(engine, fts);
    const seriesUc = new ManageSeriesUseCase(seriesRepo, teachingRepo, clock);
    const notesUc = new ManageBibleNotesUseCase(noteRepo, clock);

    const p1 = await profiles.create({ name: 'Pastor A', churchName: 'Iglesia A', role: 'Pastor' });
    const p2 = await profiles.create({ name: 'Pastor B', churchName: 'Iglesia B', role: 'Maestro' });

    // Series CRUD + update + NotFound cross-profile
    const s1 = await seriesUc.create({ userId: p1.id, title: 'Hechos', description: 'Iglesia primitiva' });
    const s1Updated = await seriesUc.update({ id: s1.id, userId: p1.id, title: 'Hechos Revisado', color: '#1D4ED8' });
    expect(s1Updated.title).toBe('Hechos Revisado');
    expect((await seriesUc.listByUser(p1.id)).length).toBe(1);
    await expect(seriesUc.update({ id: s1.id, userId: p2.id, title: 'Hack' })).rejects.toThrow(NotFoundError);
    await expect(seriesUc.delete(s1.id, p2.id)).rejects.toThrow(NotFoundError);
    await seriesUc.delete(s1.id, p1.id);

    // BibleNotes CRUD + update + delete + cross-profile NotFound
    const note = await notesUc.create({
      userId: p1.id,
      reference: 'Romanos 8:28',
      content: 'Todas las cosas ayudan a bien.',
      tags: ['fe'],
    });
    const noteUpdated = await notesUc.update({
      id: note.id,
      userId: p1.id,
      content: 'Todas las cosas ayudan a bien a los que aman a Dios.',
      tags: ['fe', 'esperanza'],
    });
    expect(noteUpdated.tags).toContain('esperanza');
    expect((await notesUc.list({ userId: p1.id, query: 'aman' })).length).toBe(1);
    await expect(
      notesUc.update({ id: note.id, userId: p2.id, content: 'Intrusión' }),
    ).rejects.toThrow(ForbiddenAccessError);
    await expect(notesUc.delete(note.id, p2.id)).rejects.toThrow(ForbiddenAccessError);
    await notesUc.delete(note.id, p1.id);
    expect((await notesUc.list({ userId: p1.id })).length).toBe(0);

    engine.close();
  });

  it('rechaza respaldos > 10 MB, JSON corrupto y neutraliza claves __proto__ en ImportBackupUseCase', async () => {
    const engine = new SqlJsStorageEngine({ persistToIndexedDb: false });
    await engine.initialize();
    const fts = engine.getFtsCapability();
    const clock = createClock();

    const profiles = new ManageProfilesUseCase(new SqlMinisterProfileRepository(engine), clock);
    const p1 = await profiles.create({ name: 'Pastor Seguro' });
    const importer = new ImportBackupUseCase(
      new SqlSeriesRepository(engine),
      new SqlTeachingRepository(engine, fts),
      new SqlBibleNoteRepository(engine, fts),
      clock,
    );

    const oversized = 'x'.repeat(10 * 1024 * 1024 + 5);
    await expect(importer.execute(oversized, p1.id)).rejects.toThrow(ValidationError);
    await expect(importer.execute('{json-corrupto', p1.id)).rejects.toThrow(ValidationError);

    const pollutedPayload =
      '{"format":"biblioteca-pastoral-backup","version":"3.0","exportedAt":"2026-12-07T15:00:00.000Z","__proto__":{"polluted":true},"profile":{"id":"p-ext","name":"Ext","churchName":"","role":"Pastor","avatarColor":"#0F766E"},"series":[],"teachings":[],"bibleNotes":[]}';
    const res = await importer.execute(pollutedPayload, p1.id);
    expect(res.sourceVersion).toBe('3.0');
    expect(({} as Record<string, unknown>)['polluted']).toBeUndefined();

    engine.close();
  });
});
