import { Series } from '@domain/entities/Series';
import { ISeriesRepository } from '@application/ports/ISeriesRepository';
import { ISqlStorageEngine } from '@application/ports/ISqlStorageEngine';

interface SeriesRow extends Record<string, unknown> {
  id: string;
  user_id: string;
  title: string;
  description: string;
  color: string;
  start_date: string | null;
  end_date: string | null;
  created_at: string;
  updated_at: string;
}

function mapRow(row: SeriesRow): Series {
  return Series.create({
    id: row.id,
    userId: row.user_id,
    title: row.title,
    description: row.description,
    color: row.color,
    startDate: row.start_date,
    endDate: row.end_date,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  });
}

export class SqlSeriesRepository implements ISeriesRepository {
  constructor(private readonly engine: ISqlStorageEngine) {}

  public async findAllByUser(userId: string): Promise<readonly Series[]> {
    const rows = await this.engine.select<SeriesRow>(
      'SELECT * FROM series WHERE user_id = ? ORDER BY created_at DESC',
      [userId],
    );
    return rows.map(mapRow);
  }

  public async findById(id: string, userId: string): Promise<Series | null> {
    const rows = await this.engine.select<SeriesRow>(
      'SELECT * FROM series WHERE id = ? AND user_id = ?',
      [id, userId],
    );
    return rows[0] ? mapRow(rows[0]) : null;
  }

  public async findByTitle(title: string, userId: string): Promise<Series | null> {
    const rows = await this.engine.select<SeriesRow>(
      'SELECT * FROM series WHERE LOWER(title) = LOWER(?) AND user_id = ?',
      [title.trim(), userId],
    );
    return rows[0] ? mapRow(rows[0]) : null;
  }

  public async save(series: Series): Promise<void> {
    await this.engine.execute(
      `INSERT INTO series (id, user_id, title, description, color, start_date, end_date, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         title = excluded.title,
         description = excluded.description,
         color = excluded.color,
         start_date = excluded.start_date,
         end_date = excluded.end_date,
         updated_at = excluded.updated_at
       WHERE series.user_id = excluded.user_id`,
      [
        series.id,
        series.userId,
        series.title,
        series.description,
        series.color,
        series.startDate,
        series.endDate,
        series.createdAt,
        series.updatedAt,
      ],
    );
  }

  public async delete(id: string, userId: string): Promise<void> {
    await this.engine.execute('DELETE FROM series WHERE id = ? AND user_id = ?', [id, userId]);
  }
}
