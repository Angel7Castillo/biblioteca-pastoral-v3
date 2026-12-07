import { Teaching } from '@domain/entities/Teaching';
import { BibleRef } from '@domain/value-objects/BibleRef';
import { TeachingStatusValue } from '@domain/value-objects/TeachingStatus';
import { ITeachingRepository, TeachingFilter } from '@application/ports/ITeachingRepository';
import { ISqlStorageEngine, SqlBindValue } from '@application/ports/ISqlStorageEngine';
import { buildFtsMatchQuery, FtsCapability, stripHtmlTags } from './schema';

interface TeachingRow extends Record<string, unknown> {
  id: string;
  user_id: string;
  title: string;
  content: string;
  summary: string;
  biblical_references_json: string;
  tags_json: string;
  series_id: string | null;
  series_order: number | null;
  status: string;
  preach_date: string | null;
  is_favorite: number;
  created_at: string;
  updated_at: string;
}

function parseJsonStringArray(raw: string): string[] {
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function mapRow(row: TeachingRow): Teaching {
  const refStrings = parseJsonStringArray(row.biblical_references_json);
  const refs: BibleRef[] = [];
  for (const r of refStrings) {
    try {
      refs.push(BibleRef.parse(r));
    } catch {
      // Omit invalid persisted ref gracefully
    }
  }
  return Teaching.create({
    id: row.id,
    userId: row.user_id,
    title: row.title,
    content: row.content,
    summary: row.summary,
    biblicalReferences: refs,
    tags: parseJsonStringArray(row.tags_json),
    seriesId: row.series_id,
    seriesOrder: row.series_order,
    status: row.status as TeachingStatusValue,
    preachDate: row.preach_date,
    isFavorite: row.is_favorite === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  });
}

export class SqlTeachingRepository implements ITeachingRepository {
  constructor(
    private readonly engine: ISqlStorageEngine,
    private readonly ftsCapability: FtsCapability = 'fts4',
  ) {}

  public async findByFilter(filter: TeachingFilter): Promise<readonly Teaching[]> {
    const conditions: string[] = ['t.user_id = ?'];
    const params: SqlBindValue[] = [filter.userId];

    if (filter.status) {
      conditions.push('t.status = ?');
      params.push(filter.status);
    }
    if (filter.seriesId) {
      conditions.push('t.series_id = ?');
      params.push(filter.seriesId);
    }
    if (filter.onlyFavorites) {
      conditions.push('t.is_favorite = 1');
    }
    if (filter.fromDate) {
      conditions.push('t.preach_date >= ?');
      params.push(filter.fromDate);
    }
    if (filter.toDate) {
      conditions.push('t.preach_date <= ?');
      params.push(filter.toDate);
    }

    const queryText = filter.query?.trim() ?? '';
    const ftsQuery = queryText ? buildFtsMatchQuery(queryText) : '';
    let sql: string;

    if (ftsQuery && this.ftsCapability !== 'none') {
      conditions.push('teachings_fts MATCH ?');
      params.push(ftsQuery);
      sql = `SELECT t.* FROM teachings t
             INNER JOIN teachings_fts ON teachings_fts.teaching_id = t.id AND teachings_fts.user_id = t.user_id
             WHERE ${conditions.join(' AND ')}
             ORDER BY t.updated_at DESC`;
    } else {
      if (queryText) {
        const pattern = `%${queryText.toLowerCase()}%`;
        conditions.push(
          '(LOWER(t.title) LIKE ? OR LOWER(t.summary) LIKE ? OR LOWER(t.content) LIKE ?)',
        );
        params.push(pattern, pattern, pattern);
      }
      sql = `SELECT t.* FROM teachings t
             WHERE ${conditions.join(' AND ')}
             ORDER BY t.updated_at DESC`;
    }

    const rows = await this.engine.select<TeachingRow>(sql, params);
    const entities = rows.map(mapRow);

    if (filter.tag?.trim()) {
      const targetTag = filter.tag.trim().toLowerCase();
      return entities.filter((t) => t.tags.some((tag) => tag.toLowerCase() === targetTag));
    }

    return entities;
  }

  public async findById(id: string, userId: string): Promise<Teaching | null> {
    const rows = await this.engine.select<TeachingRow>(
      'SELECT * FROM teachings WHERE id = ? AND user_id = ?',
      [id, userId],
    );
    return rows[0] ? mapRow(rows[0]) : null;
  }

  public async save(teaching: Teaching): Promise<void> {
    const refsJson = JSON.stringify(teaching.biblicalReferences.map((r) => r.toCanonical()));
    const tagsJson = JSON.stringify(teaching.tags);

    await this.engine.transaction(async () => {
      await this.engine.execute(
        `INSERT INTO teachings (
           id, user_id, title, content, summary, biblical_references_json, tags_json,
           series_id, series_order, status, preach_date, is_favorite, word_count,
           estimated_minutes, created_at, updated_at
         )
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           title = excluded.title,
           content = excluded.content,
           summary = excluded.summary,
           biblical_references_json = excluded.biblical_references_json,
           tags_json = excluded.tags_json,
           series_id = excluded.series_id,
           series_order = excluded.series_order,
           status = excluded.status,
           preach_date = excluded.preach_date,
           is_favorite = excluded.is_favorite,
           word_count = excluded.word_count,
           estimated_minutes = excluded.estimated_minutes,
           updated_at = excluded.updated_at
         WHERE teachings.user_id = excluded.user_id`,
        [
          teaching.id,
          teaching.userId,
          teaching.title,
          teaching.content,
          teaching.summary,
          refsJson,
          tagsJson,
          teaching.seriesId,
          teaching.seriesOrder,
          teaching.status.value,
          teaching.preachDate,
          teaching.isFavorite ? 1 : 0,
          teaching.wordCount,
          teaching.estimatedMinutes,
          teaching.createdAt,
          teaching.updatedAt,
        ],
      );

      if (this.ftsCapability !== 'none') {
        await this.engine.execute(
          'DELETE FROM teachings_fts WHERE teaching_id = ? AND user_id = ?',
          [teaching.id, teaching.userId],
        );
        await this.engine.execute(
          `INSERT INTO teachings_fts (teaching_id, user_id, title, summary, content_plain, tags)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [
            teaching.id,
            teaching.userId,
            teaching.title,
            teaching.summary,
            stripHtmlTags(teaching.content),
            teaching.tags.join(' '),
          ],
        );
      }
    });
  }

  public async delete(id: string, userId: string): Promise<void> {
    await this.engine.transaction(async () => {
      await this.engine.execute('DELETE FROM teachings WHERE id = ? AND user_id = ?', [id, userId]);
      if (this.ftsCapability !== 'none') {
        await this.engine.execute(
          'DELETE FROM teachings_fts WHERE teaching_id = ? AND user_id = ?',
          [id, userId],
        );
      }
    });
  }

  public async detachSeries(seriesId: string, userId: string, nowIso: string): Promise<number> {
    const result = await this.engine.execute(
      `UPDATE teachings
       SET series_id = NULL, series_order = NULL, updated_at = ?
       WHERE series_id = ? AND user_id = ?`,
      [nowIso, seriesId, userId],
    );
    return result.rowsAffected;
  }
}
