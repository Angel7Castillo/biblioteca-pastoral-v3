import initSqlJs, { Database, SqlJsStatic } from 'sql.js';
import {
  ISqlStorageEngine,
  SqlBindValue,
  SqlExecuteResult,
} from '@application/ports/ISqlStorageEngine';
import { applyDatabaseSchema, FtsCapability } from './schema';

export interface SqlJsEngineOptions {
  readonly storageKey?: string;
  readonly wasmUrl?: string;
  readonly persistToIndexedDb?: boolean;
}

const IDB_NAME = 'biblioteca_pastoral_v3_db';
const IDB_STORE = 'sqlite_snapshots';
const DEFAULT_STORAGE_KEY = 'main_db_v3';

function openSnapshotDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(IDB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('No se pudo abrir IndexedDB.'));
  });
}

async function readSnapshot(key: string): Promise<Uint8Array | null> {
  if (typeof indexedDB === 'undefined') return null;
  const db = await openSnapshotDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readonly');
    const req = tx.objectStore(IDB_STORE).get(key);
    req.onsuccess = () => {
      db.close();
      resolve(req.result instanceof Uint8Array ? req.result : null);
    };
    req.onerror = () => {
      db.close();
      reject(req.error ?? new Error('Error leyendo snapshot SQLite desde IndexedDB.'));
    };
  });
}

async function writeSnapshot(key: string, data: Uint8Array): Promise<void> {
  if (typeof indexedDB === 'undefined') return;
  const db = await openSnapshotDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readwrite');
    tx.objectStore(IDB_STORE).put(data, key);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Error guardando snapshot SQLite en IndexedDB.'));
    };
  });
}

function normalizeParams(params?: readonly SqlBindValue[]): (string | number | null | Uint8Array)[] {
  if (!params) return [];
  return params.map((value) => (typeof value === 'boolean' ? (value ? 1 : 0) : value));
}

export class SqlJsStorageEngine implements ISqlStorageEngine {
  private db: Database | null = null;
  private sqlModule: SqlJsStatic | null = null;
  private ftsCapability: FtsCapability = 'none';
  private inTransaction = false;

  constructor(private readonly options: SqlJsEngineOptions = {}) {}

  public getFtsCapability(): FtsCapability {
    return this.ftsCapability;
  }

  public async initialize(): Promise<void> {
    if (this.db) return;

    this.sqlModule = await initSqlJs(
      this.options.wasmUrl ? { locateFile: () => this.options.wasmUrl as string } : undefined,
    );

    const key = this.options.storageKey ?? DEFAULT_STORAGE_KEY;
    const saved = this.options.persistToIndexedDb ? await readSnapshot(key) : null;
    this.db = saved ? new this.sqlModule.Database(saved) : new this.sqlModule.Database();
    this.ftsCapability = await applyDatabaseSchema(this);
  }

  public async execute(
    sql: string,
    params?: readonly SqlBindValue[],
  ): Promise<SqlExecuteResult> {
    const db = this.requireDb();
    db.run(sql, normalizeParams(params));
    const rowsAffected = db.getRowsModified();
    if (!this.inTransaction) {
      await this.flushSnapshot();
    }
    return { rowsAffected };
  }

  public async select<T extends Record<string, unknown>>(
    sql: string,
    params?: readonly SqlBindValue[],
  ): Promise<readonly T[]> {
    const db = this.requireDb();
    const stmt = db.prepare(sql);
    try {
      const bound = normalizeParams(params);
      if (bound.length > 0) {
        stmt.bind(bound);
      }
      const rows: T[] = [];
      while (stmt.step()) {
        rows.push(stmt.getAsObject() as T);
      }
      return rows;
    } finally {
      stmt.free();
    }
  }

  public async transaction<T>(fn: () => Promise<T>): Promise<T> {
    const db = this.requireDb();
    const nested = this.inTransaction;
    if (!nested) {
      db.run('BEGIN TRANSACTION');
      this.inTransaction = true;
    }
    try {
      const result = await fn();
      if (!nested) {
        db.run('COMMIT');
        this.inTransaction = false;
        await this.flushSnapshot();
      }
      return result;
    } catch (error) {
      if (!nested) {
        db.run('ROLLBACK');
        this.inTransaction = false;
      }
      throw error;
    }
  }

  public close(): void {
    if (this.db) {
      this.db.close();
      this.db = null;
    }
  }

  private requireDb(): Database {
    if (!this.db) {
      throw new Error('SqlJsStorageEngine no está inicializado. Llama a initialize() primero.');
    }
    return this.db;
  }

  private async flushSnapshot(): Promise<void> {
    if (!this.options.persistToIndexedDb || !this.db) return;
    const key = this.options.storageKey ?? DEFAULT_STORAGE_KEY;
    await writeSnapshot(key, this.db.export());
  }
}
