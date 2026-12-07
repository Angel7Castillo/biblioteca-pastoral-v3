import { MinisterProfile } from '@domain/entities/MinisterProfile';
import { IMinisterProfileRepository } from '@application/ports/IMinisterProfileRepository';
import { ISqlStorageEngine } from '@application/ports/ISqlStorageEngine';

interface ProfileRow extends Record<string, unknown> {
  id: string;
  name: string;
  church_name: string | null;
  role: string | null;
  phone: string | null;
  email: string | null;
  avatar_color: string;
  created_at: string;
  updated_at: string;
}

function mapRow(row: ProfileRow): MinisterProfile {
  return MinisterProfile.create({
    id: row.id,
    name: row.name,
    churchName: row.church_name,
    role: row.role,
    phone: row.phone ?? null,
    email: row.email ?? null,
    avatarColor: row.avatar_color,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  });
}

export class SqlMinisterProfileRepository implements IMinisterProfileRepository {
  constructor(private readonly engine: ISqlStorageEngine) {}

  public async findAll(): Promise<readonly MinisterProfile[]> {
    const rows = await this.engine.select<ProfileRow>(
      'SELECT * FROM minister_profiles ORDER BY created_at ASC',
    );
    return rows.map(mapRow);
  }

  public async findById(id: string): Promise<MinisterProfile | null> {
    const rows = await this.engine.select<ProfileRow>(
      'SELECT * FROM minister_profiles WHERE id = ?',
      [id],
    );
    return rows[0] ? mapRow(rows[0]) : null;
  }

  public async save(profile: MinisterProfile): Promise<void> {
    await this.engine.execute(
      `INSERT INTO minister_profiles (id, name, church_name, role, phone, email, avatar_color, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         name = excluded.name,
         church_name = excluded.church_name,
         role = excluded.role,
         phone = excluded.phone,
         email = excluded.email,
         avatar_color = excluded.avatar_color,
         updated_at = excluded.updated_at`,
      [
        profile.id,
        profile.name,
        profile.churchName,
        profile.role,
        profile.phone,
        profile.email,
        profile.avatarColor,
        profile.createdAt,
        profile.updatedAt,
      ],
    );
  }

  public async delete(id: string): Promise<void> {
    await this.engine.execute('DELETE FROM minister_profiles WHERE id = ?', [id]);
  }
}
