import { NotFoundError } from '@domain/errors/DomainError';
import { IMinisterProfileRepository } from '../ports/IMinisterProfileRepository';
import { ISeriesRepository } from '../ports/ISeriesRepository';
import { ITeachingRepository } from '../ports/ITeachingRepository';
import { IBibleNoteRepository } from '../ports/IBibleNoteRepository';
import { BACKUP_FORMAT, BackupV3Envelope } from '../dtos/BackupDTO';
import { IdClockProvider } from './ManageProfilesUseCase';

export class ExportBackupUseCase {
  constructor(
    private readonly profileRepo: IMinisterProfileRepository,
    private readonly seriesRepo: ISeriesRepository,
    private readonly teachingRepo: ITeachingRepository,
    private readonly noteRepo: IBibleNoteRepository,
    private readonly provider: IdClockProvider,
  ) {}

  public async execute(userId: string): Promise<BackupV3Envelope> {
    const cleanUserId = userId.trim();
    const profile = await this.profileRepo.findById(cleanUserId);
    if (!profile) {
      throw new NotFoundError('Perfil ministerial', userId);
    }

    const [seriesList, teachings, bibleNotes] = await Promise.all([
      this.seriesRepo.findAllByUser(cleanUserId),
      this.teachingRepo.findByFilter({ userId: cleanUserId }),
      this.noteRepo.findByFilter({ userId: cleanUserId }),
    ]);

    return {
      format: BACKUP_FORMAT,
      version: '3.0',
      exportedAt: this.provider.nowIso(),
      profile: {
        id: profile.id,
        name: profile.name,
        churchName: profile.churchName,
        role: profile.role,
        phone: profile.phone,
        email: profile.email,
        avatarColor: profile.avatarColor,
        createdAt: profile.createdAt,
        updatedAt: profile.updatedAt,
      },
      series: seriesList.map((s) => ({
        id: s.id,
        title: s.title,
        description: s.description,
        color: s.color,
        startDate: s.startDate,
        endDate: s.endDate,
        createdAt: s.createdAt,
        updatedAt: s.updatedAt,
      })),
      teachings: teachings.map((t) => ({
        id: t.id,
        title: t.title,
        content: t.content,
        summary: t.summary,
        biblicalReferences: t.biblicalReferences.map((r) => r.toCanonical()),
        tags: [...t.tags],
        seriesId: t.seriesId,
        seriesOrder: t.seriesOrder,
        status: t.status.value,
        preachDate: t.preachDate,
        isFavorite: t.isFavorite,
        createdAt: t.createdAt,
        updatedAt: t.updatedAt,
      })),
      bibleNotes: bibleNotes.map((n) => ({
        id: n.id,
        reference: n.reference.toCanonical(),
        content: n.content,
        tags: [...n.tags],
        createdAt: n.createdAt,
        updatedAt: n.updatedAt,
      })),
    };
  }
}
