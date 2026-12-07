import {
  ExportBackupUseCase,
  IBibleRepository,
  IDocumentExporter,
  IdClockProvider,
  ImportBackupUseCase,
  IStrongConcordanceRepository,
  ManageBibleNotesUseCase,
  ManageProfilesUseCase,
  ManageSeriesUseCase,
  ManageTeachingsUseCase,
  SeedDemoWorkspaceUseCase,
} from '@application/index';
import { SqlJsStorageEngine } from '@infrastructure/database/SqlJsStorageEngine';
import { SqlMinisterProfileRepository } from '@infrastructure/database/SqlMinisterProfileRepository';
import { SqlSeriesRepository } from '@infrastructure/database/SqlSeriesRepository';
import { SqlTeachingRepository } from '@infrastructure/database/SqlTeachingRepository';
import { SqlBibleNoteRepository } from '@infrastructure/database/SqlBibleNoteRepository';
import { OfflineRvr1909BibleAdapter } from '@infrastructure/bibles/OfflineRvr1909BibleAdapter';
import { BollsOnlineBibleFetcher } from '@infrastructure/bibles/BollsOnlineBibleFetcher';
import { HybridBibleRepository } from '@infrastructure/bibles/HybridBibleRepository';
import { OfflineStrongConcordanceAdapter } from '@infrastructure/strong/OfflineStrongConcordanceAdapter';
import { DocumentExporter } from '@infrastructure/exporters/DocumentExporter';

export interface AppContainer {
  readonly profiles: ManageProfilesUseCase;
  readonly series: ManageSeriesUseCase;
  readonly teachings: ManageTeachingsUseCase;
  readonly notes: ManageBibleNotesUseCase;
  readonly exportBackup: ExportBackupUseCase;
  readonly importBackup: ImportBackupUseCase;
  readonly seedDemo: SeedDemoWorkspaceUseCase;
  readonly bible: IBibleRepository;
  readonly strong: IStrongConcordanceRepository;
  readonly exporter: IDocumentExporter;
  readonly close: () => void;
}

function createRuntimeClockProvider(): IdClockProvider {
  return {
    generateId: () => {
      if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return crypto.randomUUID();
      }
      if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
        const bytes = new Uint8Array(16);
        crypto.getRandomValues(bytes);
        return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
      }
      throw new Error('Generador criptográfico de IDs no disponible en este entorno.');
    },
    nowIso: () => new Date().toISOString(),
  };
}

const DEMO_SEED_STORAGE_KEY = 'bp_demo_seeded_v1';

function isWebDemoEnvironment(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  return !('__TAURI_INTERNALS__' in window);
}

function hasDemoSeedFlag(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(DEMO_SEED_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function markDemoSeedFlag(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DEMO_SEED_STORAGE_KEY, '1');
  } catch {
    // Ignorar en navegadores con almacenamiento restringido
  }
}

export async function createAppContainer(options?: {
  readonly persistToIndexedDb?: boolean;
  readonly wasmUrl?: string;
  readonly seedDemoData?: boolean;
}): Promise<AppContainer> {
  const engine = new SqlJsStorageEngine({
    persistToIndexedDb: options?.persistToIndexedDb ?? true,
    wasmUrl: options?.wasmUrl ?? './sql-wasm.wasm',
  });
  await engine.initialize();

  const fts = engine.getFtsCapability();
  const provider = createRuntimeClockProvider();

  const profileRepo = new SqlMinisterProfileRepository(engine);
  const seriesRepo = new SqlSeriesRepository(engine);
  const teachingRepo = new SqlTeachingRepository(engine, fts);
  const noteRepo = new SqlBibleNoteRepository(engine, fts);

  const profiles = new ManageProfilesUseCase(profileRepo, provider);
  const series = new ManageSeriesUseCase(seriesRepo, teachingRepo, provider);
  const teachings = new ManageTeachingsUseCase(teachingRepo, provider);
  const notes = new ManageBibleNotesUseCase(noteRepo, provider);
  const exportBackup = new ExportBackupUseCase(
    profileRepo,
    seriesRepo,
    teachingRepo,
    noteRepo,
    provider,
  );
  const importBackup = new ImportBackupUseCase(seriesRepo, teachingRepo, noteRepo, provider);
  const seedDemo = new SeedDemoWorkspaceUseCase(series, teachings, notes);

  const offlineBible = new OfflineRvr1909BibleAdapter();
  const onlineBible = new BollsOnlineBibleFetcher();
  const bible = new HybridBibleRepository(offlineBible, onlineBible);
  const strong = new OfflineStrongConcordanceAdapter();
  const exporter = new DocumentExporter();

  // Garantiza que siempre exista al menos un perfil ministerial inicial
  let existingProfiles = await profiles.list();
  if (existingProfiles.length === 0) {
    const initialProfile = await profiles.create({
      name: 'Pastor Principal',
      churchName: 'Iglesia Local',
      role: 'Pastor',
      avatarColor: '#0F766E',
    });
    existingProfiles = [initialProfile];
  }

  // En Demo Web en línea, precarga 5 ejemplos pastorales la primera vez para mostrar la suite completa
  const shouldSeedDemo =
    options?.seedDemoData !== undefined
      ? options.seedDemoData
      : isWebDemoEnvironment() && !hasDemoSeedFlag();

  const firstProfile = existingProfiles[0];
  if (shouldSeedDemo && firstProfile) {
    const seedResult = await seedDemo.execute(firstProfile.id);
    if (seedResult.seeded && options?.seedDemoData === undefined) {
      markDemoSeedFlag();
    }
  }

  return {
    profiles,
    series,
    teachings,
    notes,
    exportBackup,
    importBackup,
    seedDemo,
    bible,
    strong,
    exporter,
    close: () => engine.close(),
  };
}
