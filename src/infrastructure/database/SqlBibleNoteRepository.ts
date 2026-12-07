import { BibleNote } from '@domain/entities/BibleNote';
import { BibleRef } from '@domain/value-objects/BibleRef';
import { BibleNoteFilter, IBibleNoteRepository } from '@application/ports/IBibleNoteRepository';
import { ISqlStorageEngine, SqlBindValue } from '@application/ports/ISqlStorageEngine';
import { buildFtsMatchQuery, FtsCapability } from './schema';

interface BibleNoteRow extends Record<string, unknown> {
  id: string;
  user_id: string;
  book: string;
  chapter: number;
  verse_start: number | null;
  verse_end: number | null;
  content: string;
  tags_json: string;
  created_at: string;
  updated_at: string;
}

function parseTags(raw: string): string[] {
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function mapRow(row: BibleNoteRow): BibleNote {
  return BibleNote.create({
    id: row.id,
    userId: row.user_id,
    reference: BibleRef.create({
      book: row.book,
      chapter: row.chapter,
      verseStart: row.verse_start ?? undefined,
      verseEnd: row.verse_end ?? undefined,
    }),
    content: row.content,
    tags: parseTags(row.tags_json),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  });
}

export class SqlBibleNoteRepository implements IBibleNoteRepository {
  constructor(
    private readonly engine: ISqlStorageEngine,
    private readonly ftsCapability: FtsCapability = 'fts4',
  ) {}

  public async findByFilter(filter: BibleNoteFilter): Promise<readonly BibleNote[]> {
    const conditions: string[] = ['n.user_id = ?'];
    const params: SqlBindValue[] = [filter.userId];

    if (filter.book?.trim()) {
      conditions.push('LOWER(n.book) = LOWER(?)');
      params.push(filter.book.trim());
    }
    if (filter.chapter !== undefined) {
      conditions.push('n.chapter = ?');
      params.push(filter.chapter);
    }

    const queryText = filter.query?.trim() ?? '';
    const ftsQuery = queryText ? buildFtsMatchQuery(queryText) : '';
    let sql: string;

    if (ftsQuery && this.ftsCapability !== 'none') {
      conditions.push('bible_notes_fts MATCH ?');
      params.push(ftsQuery);
      sql = `SELECT n.* FROM bible_notes n
             INNER JOIN bible_notes_fts ON bible_notes_fts.note_id = n.id AND bible_notes_fts.user_id = n.user_id
             WHERE ${conditions.join(' AND ')}
             ORDER BY n.updated_at DESC`;
    } else {
      if (queryText) {
        const pattern = `%${queryText.toLowerCase()}%`;
        conditions.push('(LOWER(n.content) LIKE ? OR LOWER(n.book) LIKE ?)');
        params.push(pattern, pattern);
      }
      sql = `SELECT n.* FROM bible_notes n
             WHERE ${conditions.join(' AND ')}
             ORDER BY n.updated_at DESC`;
    }

    const rows = await this.engine.select<BibleNoteRow>(sql, params);
    const entities = rows.map(mapRow);

    if (filter.tag?.trim()) {
      const targetTag = filter.tag.trim().toLowerCase();
      return entities.filter((n) => n.tags.some((t) => t.toLowerCase() === targetTag));
    }
    return entities;
  }

  public async findById(id: string, userId: string): Promise<BibleNote | null> {
    const rows = await this.engine.select<BibleNoteRow>(
      'SELECT * FROM bible_notes WHERE id = ? AND user_id = ?',
      [id, userId],
    );
    return rows[0] ? mapRow(rows[0]) : null;
  }

  public async save(note: BibleNote): Promise<void> {
    const tagsJson = JSON.stringify(note.tags);
    await this.engine.transaction(async () => {
      await this.engine.execute(
        `INSERT INTO bible_notes (
           id, user_id, book, chapter, verse_start, verse_end, content, tags_json, created_at, updated_at
         )
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           book = excluded.book,
           chapter = excluded.chapter,
           verse_start = excluded.verse_start,
           verse_end = excluded.verse_end,
           content = excluded.content,
           tags_json = excluded.tags_json,
           updated_at = excluded.updated_at
         WHERE bible_notes.user_id = excluded.user_id`,
        [
          note.id,
          note.userId,
          note.reference.book,
          note.reference.chapter,
          note.reference.verseStart ?? null,
          note.reference.verseEnd ?? null,
          note.content,
          tagsJson,
          note.createdAt,
          note.updatedAt,
        ],
      );

      if (this.ftsCapability !== 'none') {
        await this.engine.execute(
          'DELETE FROM bible_notes_fts WHERE note_id = ? AND user_id = ?',
          [note.id, note.userId],
        );
        await this.engine.execute(
          `INSERT INTO bible_notes_fts (note_id, user_id, reference_text, content, tags)
           VALUES (?, ?, ?, ?, ?)`,
          [
            note.id,
            note.userId,
            note.reference.toCanonical(),
            note.content,
            note.tags.join(' '),
          ],
        );
      }
    });
  }

  public async delete(id: string, userId: string): Promise<void> {
    await this.engine.transaction(async () => {
      await this.engine.execute('DELETE FROM bible_notes WHERE id = ? AND user_id = ?', [
        id,
        userId,
      ]);
      if (this.ftsCapability !== 'none') {
        await this.engine.execute(
          'DELETE FROM bible_notes_fts WHERE note_id = ? AND user_id = ?',
          [id, userId],
        );
      }
    });
  }
}
