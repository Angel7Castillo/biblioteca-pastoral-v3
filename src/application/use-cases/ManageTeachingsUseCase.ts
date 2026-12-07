import { Teaching } from '@domain/entities/Teaching';
import { BibleRef } from '@domain/value-objects/BibleRef';
import { ForbiddenAccessError, NotFoundError, ValidationError } from '@domain/errors/DomainError';
import { ITeachingRepository, TeachingFilter } from '../ports/ITeachingRepository';
import { IdClockProvider } from './ManageProfilesUseCase';
import {
  BibleRefInput,
  CreateTeachingInput,
  CreateTeachingInputSchema,
  UpdateTeachingInput,
  UpdateTeachingInputSchema,
} from '../dtos/InputDTOs';

function toBibleRefs(inputs?: readonly BibleRefInput[]): readonly BibleRef[] {
  if (!inputs) return [];
  return inputs.map((item) => (typeof item === 'string' ? BibleRef.parse(item) : BibleRef.create(item)));
}

export class ManageTeachingsUseCase {
  constructor(
    private readonly teachingRepo: ITeachingRepository,
    private readonly provider: IdClockProvider,
  ) {}

  public async list(filter: TeachingFilter): Promise<readonly Teaching[]> {
    if (!filter.userId.trim()) {
      throw new ValidationError('El userId es obligatorio para listar enseñanzas.');
    }
    return this.teachingRepo.findByFilter({
      ...filter,
      userId: filter.userId.trim(),
    });
  }

  public async getById(id: string, userId: string): Promise<Teaching> {
    const teaching = await this.teachingRepo.findById(id.trim(), userId.trim());
    if (!teaching) {
      throw new NotFoundError('Enseñanza', id);
    }
    teaching.assertOwnedBy(userId);
    return teaching;
  }

  public async create(rawInput: CreateTeachingInput): Promise<Teaching> {
    const parsed = CreateTeachingInputSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new ValidationError(parsed.error.issues[0]?.message ?? 'Datos de enseñanza inválidos.');
    }

    const now = this.provider.nowIso();
    const teaching = Teaching.create({
      id: parsed.data.id ?? this.provider.generateId(),
      userId: parsed.data.userId,
      title: parsed.data.title,
      content: parsed.data.content,
      summary: parsed.data.summary,
      biblicalReferences: toBibleRefs(parsed.data.biblicalReferences),
      tags: parsed.data.tags,
      seriesId: parsed.data.seriesId,
      seriesOrder: parsed.data.seriesOrder,
      status: parsed.data.status,
      preachDate: parsed.data.preachDate,
      isFavorite: parsed.data.isFavorite,
      createdAt: now,
      updatedAt: now,
    });

    await this.teachingRepo.save(teaching);
    return teaching;
  }

  public async update(rawInput: UpdateTeachingInput): Promise<Teaching> {
    const parsed = UpdateTeachingInputSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new ValidationError(parsed.error.issues[0]?.message ?? 'Datos de actualización inválidos.');
    }

    const existing = await this.teachingRepo.findById(parsed.data.id, parsed.data.userId);
    if (!existing) {
      throw new ForbiddenAccessError('No tienes acceso a esta enseñanza o no existe en tu perfil.');
    }
    existing.assertOwnedBy(parsed.data.userId);

    const updated = Teaching.create({
      id: existing.id,
      userId: existing.userId,
      title: parsed.data.title ?? existing.title,
      content: parsed.data.content ?? existing.content,
      summary: parsed.data.summary ?? existing.summary,
      biblicalReferences:
        parsed.data.biblicalReferences !== undefined
          ? toBibleRefs(parsed.data.biblicalReferences)
          : existing.biblicalReferences,
      tags: parsed.data.tags ?? existing.tags,
      seriesId: parsed.data.seriesId !== undefined ? parsed.data.seriesId : existing.seriesId,
      seriesOrder: parsed.data.seriesOrder !== undefined ? parsed.data.seriesOrder : existing.seriesOrder,
      status: parsed.data.status ?? existing.status,
      preachDate: parsed.data.preachDate !== undefined ? parsed.data.preachDate : existing.preachDate,
      isFavorite: parsed.data.isFavorite ?? existing.isFavorite,
      createdAt: existing.createdAt,
      updatedAt: this.provider.nowIso(),
    });

    await this.teachingRepo.save(updated);
    return updated;
  }

  public async toggleFavorite(id: string, userId: string): Promise<Teaching> {
    const existing = await this.teachingRepo.findById(id.trim(), userId.trim());
    if (!existing) {
      throw new ForbiddenAccessError('No tienes acceso a esta enseñanza o no existe en tu perfil.');
    }
    existing.assertOwnedBy(userId);
    const updated = existing.toggleFavorite(this.provider.nowIso());
    await this.teachingRepo.save(updated);
    return updated;
  }

  public async duplicate(id: string, userId: string): Promise<Teaching> {
    const existing = await this.getById(id, userId);
    const now = this.provider.nowIso();
    const copy = Teaching.create({
      id: this.provider.generateId(),
      userId: existing.userId,
      title: `${existing.title} (Copia)`,
      content: existing.content,
      summary: existing.summary,
      biblicalReferences: existing.biblicalReferences,
      tags: existing.tags,
      seriesId: existing.seriesId,
      seriesOrder: existing.seriesOrder,
      status: 'DRAFT',
      preachDate: null,
      isFavorite: false,
      createdAt: now,
      updatedAt: now,
    });
    await this.teachingRepo.save(copy);
    return copy;
  }

  public async delete(id: string, userId: string): Promise<void> {
    const existing = await this.teachingRepo.findById(id.trim(), userId.trim());
    if (!existing) {
      throw new ForbiddenAccessError('No tienes acceso a esta enseñanza o no existe en tu perfil.');
    }
    existing.assertOwnedBy(userId);
    await this.teachingRepo.delete(existing.id, existing.userId);
  }
}
