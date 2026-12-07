import { Series } from '@domain/entities/Series';
import { ConflictError, NotFoundError, ValidationError } from '@domain/errors/DomainError';
import { ISeriesRepository } from '../ports/ISeriesRepository';
import { ITeachingRepository } from '../ports/ITeachingRepository';
import { IdClockProvider } from './ManageProfilesUseCase';
import {
  CreateSeriesInput,
  CreateSeriesInputSchema,
  UpdateSeriesInput,
  UpdateSeriesInputSchema,
} from '../dtos/InputDTOs';

export interface DeleteSeriesResult {
  readonly deletedSeriesId: string;
  readonly detachedTeachingsCount: number;
}

export class ManageSeriesUseCase {
  constructor(
    private readonly seriesRepo: ISeriesRepository,
    private readonly teachingRepo: ITeachingRepository,
    private readonly provider: IdClockProvider,
  ) {}

  public async listByUser(userId: string): Promise<readonly Series[]> {
    return this.seriesRepo.findAllByUser(userId.trim());
  }

  public async getById(id: string, userId: string): Promise<Series> {
    const series = await this.seriesRepo.findById(id.trim(), userId.trim());
    if (!series) {
      throw new NotFoundError('Serie', id);
    }
    series.assertOwnedBy(userId);
    return series;
  }

  public async create(rawInput: CreateSeriesInput): Promise<Series> {
    const parsed = CreateSeriesInputSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new ValidationError(parsed.error.issues[0]?.message ?? 'Datos de serie inválidos.');
    }

    const duplicate = await this.seriesRepo.findByTitle(parsed.data.title, parsed.data.userId);
    if (duplicate) {
      throw new ConflictError(`Ya existe una serie llamada "${parsed.data.title}" en este perfil.`);
    }

    const now = this.provider.nowIso();
    const series = Series.create({
      id: parsed.data.id ?? this.provider.generateId(),
      userId: parsed.data.userId,
      title: parsed.data.title,
      description: parsed.data.description,
      color: parsed.data.color,
      startDate: parsed.data.startDate,
      endDate: parsed.data.endDate,
      createdAt: now,
      updatedAt: now,
    });

    await this.seriesRepo.save(series);
    return series;
  }

  public async update(rawInput: UpdateSeriesInput): Promise<Series> {
    const parsed = UpdateSeriesInputSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new ValidationError(parsed.error.issues[0]?.message ?? 'Datos de actualización de serie inválidos.');
    }

    const existing = await this.getById(parsed.data.id, parsed.data.userId);
    const updated = Series.create({
      id: existing.id,
      userId: existing.userId,
      title: parsed.data.title ?? existing.title,
      description: parsed.data.description ?? existing.description,
      color: parsed.data.color ?? existing.color,
      startDate: parsed.data.startDate !== undefined ? parsed.data.startDate : existing.startDate,
      endDate: parsed.data.endDate !== undefined ? parsed.data.endDate : existing.endDate,
      createdAt: existing.createdAt,
      updatedAt: this.provider.nowIso(),
    });

    await this.seriesRepo.save(updated);
    return updated;
  }

  public async delete(id: string, userId: string): Promise<DeleteSeriesResult> {
    const existing = await this.getById(id, userId);
    const detachedTeachingsCount = await this.teachingRepo.detachSeries(
      existing.id,
      existing.userId,
      this.provider.nowIso(),
    );
    await this.seriesRepo.delete(existing.id, existing.userId);
    return {
      deletedSeriesId: existing.id,
      detachedTeachingsCount,
    };
  }
}
