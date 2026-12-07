import { ISqlStorageEngine } from '@application/ports/ISqlStorageEngine';

export type FtsCapability = 'fts5' | 'fts4' | 'none';

const CORE_TABLES_SQL: readonly string[] = [
  `CREATE TABLE IF NOT EXISTS minister_profiles (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    church_name TEXT,
    role TEXT,
    phone TEXT,
    email TEXT,
    avatar_color TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS series (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    color TEXT NOT NULL,
    start_date TEXT,
    end_date TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES minister_profiles(id) ON DELETE CASCADE
  )`,
  `CREATE INDEX IF NOT EXISTS idx_series_user ON series(user_id)`,
  `CREATE TABLE IF NOT EXISTS teachings (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    title TEXT NOT NULL,
    content TEXT NOT NULL DEFAULT '',
    summary TEXT NOT NULL DEFAULT '',
    biblical_references_json TEXT NOT NULL DEFAULT '[]',
    tags_json TEXT NOT NULL DEFAULT '[]',
    series_id TEXT,
    series_order INTEGER,
    status TEXT NOT NULL DEFAULT 'DRAFT',
    preach_date TEXT,
    is_favorite INTEGER NOT NULL DEFAULT 0,
    word_count INTEGER NOT NULL DEFAULT 0,
    estimated_minutes INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES minister_profiles(id) ON DELETE CASCADE,
    FOREIGN KEY (series_id) REFERENCES series(id) ON DELETE SET NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_teachings_user ON teachings(user_id)`,
  `CREATE INDEX IF NOT EXISTS idx_teachings_series ON teachings(user_id, series_id)`,
  `CREATE INDEX IF NOT EXISTS idx_teachings_date ON teachings(user_id, preach_date)`,
  `CREATE TABLE IF NOT EXISTS bible_notes (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    book TEXT NOT NULL,
    chapter INTEGER NOT NULL,
    verse_start INTEGER,
    verse_end INTEGER,
    content TEXT NOT NULL,
    tags_json TEXT NOT NULL DEFAULT '[]',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES minister_profiles(id) ON DELETE CASCADE
  )`,
  `CREATE INDEX IF NOT EXISTS idx_notes_user_ref ON bible_notes(user_id, book, chapter)`,
];

export async function detectFtsCapability(engine: ISqlStorageEngine): Promise<FtsCapability> {
  try {
    const rows = await engine.select<{ compile_options: string }>('PRAGMA compile_options');
    const options = new Set(rows.map((r) => String(r.compile_options ?? '').toUpperCase()));
    if (options.has('ENABLE_FTS5')) return 'fts5';
    if (options.has('ENABLE_FTS3') || options.has('ENABLE_FTS4')) return 'fts4';
    return 'none';
  } catch {
    return 'none';
  }
}

export async function applyDatabaseSchema(engine: ISqlStorageEngine): Promise<FtsCapability> {
  await engine.execute('PRAGMA foreign_keys = ON');
  for (const statement of CORE_TABLES_SQL) {
    await engine.execute(statement);
  }

  // Migración retrocompatible para bases SQLite existentes sin phone/email
  const profileCols = await engine.select<{ name: string }>('PRAGMA table_info(minister_profiles)');
  const colNames = new Set(profileCols.map((c) => c.name));
  if (!colNames.has('phone')) {
    await engine.execute('ALTER TABLE minister_profiles ADD COLUMN phone TEXT');
  }
  if (!colNames.has('email')) {
    await engine.execute('ALTER TABLE minister_profiles ADD COLUMN email TEXT');
  }

  const fts = await detectFtsCapability(engine);
  if (fts === 'fts5' || fts === 'fts4') {
    await engine.execute(
      `CREATE VIRTUAL TABLE IF NOT EXISTS teachings_fts USING ${fts}(
        teaching_id,
        user_id,
        title,
        summary,
        content_plain,
        tags
      )`,
    );
    await engine.execute(
      `CREATE VIRTUAL TABLE IF NOT EXISTS bible_notes_fts USING ${fts}(
        note_id,
        user_id,
        reference_text,
        content,
        tags
      )`,
    );
  }

  return fts;
}

export function buildFtsMatchQuery(rawQuery: string): string {
  const tokens = rawQuery
    .trim()
    .split(/\s+/)
    .map((token) => token.replace(/[^0-9A-Za-zÁÉÍÓÚáéíóúÑñÜü_]/g, ''))
    .filter((token) => token.length > 0);

  if (tokens.length === 0) return '';
  return tokens.map((token) => `${token}*`).join(' ');
}

export function stripHtmlTags(html: string): string {
  return html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}
