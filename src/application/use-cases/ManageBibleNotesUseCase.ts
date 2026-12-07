import { BibleNote } from '@domain/entities/BibleNote';
import { BibleRef } from '@domain/value-objects/BibleRef';
import { ForbiddenAccessError, NotFoundError, ValidationError } from '@domain/errors/DomainError';
import { BibleNoteFilter, IBibleNoteRepository } from '../ports/IBibleNoteRepository';
import { IdClockProvider } from './ManageProfilesUseCase';
import {
  BibleRefInput,
  CreateBibleNoteInput,
  CreateBibleNoteInputSchema,
  UpdateBibleNoteInput,
  UpdateBibleNoteInputSchema,
} from '../dtos/InputDTOs';

function toBibleRef(input: BibleRefInput): BibleRef {
  return typeof input === 'string' ? BibleRef.parse(input) : BibleRef.create(input);
}

export class ManageBibleNotesUseCase {
  constructor(
    private readonly noteRepo: IBibleNoteRepository,
    private readonly provider: IdClockProvider,
  ) {}

  public async list(filter: BibleNoteFilter): Promise<readonly BibleNote[]> {
    if (!filter.userId.trim()) {
      throw new ValidationError('El userId es obligatorio para listar notas bíblicas.');
    }
    return this.noteRepo.findByFilter({ ...filter, userId: filter.userId.trim() });
  }

  public async getById(id: string, userId: string): Promise<BibleNote> {
    const note = await this.noteRepo.findById(id.trim(), userId.trim());
    if (!note) {
      throw new NotFoundError('Nota bíblica', id);
    }
    note.assertOwnedBy(userId);
    return note;
  }

  public async create(rawInput: CreateBibleNoteInput): Promise<BibleNote> {
    const parsed = CreateBibleNoteInputSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new ValidationError(parsed.error.issues[0]?.message ?? 'Datos de nota bíblica inválidos.');
    }

    const now = this.provider.nowIso();
    const note = BibleNote.create({
      id: parsed.data.id ?? this.provider.generateId(),
      userId: parsed.data.userId,
      reference: toBibleRef(parsed.data.reference),
      content: parsed.data.content,
      tags: parsed.data.tags,
      createdAt: now,
      updatedAt: now,
    });

    await this.noteRepo.save(note);
    return note;
  }

  public async update(rawInput: UpdateBibleNoteInput): Promise<BibleNote> {
    const parsed = UpdateBibleNoteInputSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new ValidationError(parsed.error.issues[0]?.message ?? 'Datos de actualización de nota inválidos.');
    }

    const existing = await this.noteRepo.findById(parsed.data.id, parsed.data.userId);
    if (!existing) {
      throw new ForbiddenAccessError('No tienes acceso a esta nota bíblica o no existe en tu perfil.');
    }
    existing.assertOwnedBy(parsed.data.userId);

    const updated = BibleNote.create({
      id: existing.id,
      userId: existing.userId,
      reference: parsed.data.reference ? toBibleRef(parsed.data.reference) : existing.reference,
      content: parsed.data.content ?? existing.content,
      tags: parsed.data.tags ?? existing.tags,
      createdAt: existing.createdAt,
      updatedAt: this.provider.nowIso(),
    });

    await this.noteRepo.save(updated);
    return updated;
  }

  public async delete(id: string, userId: string): Promise<void> {
    const existing = await this.noteRepo.findById(id.trim(), userId.trim());
    if (!existing) {
      throw new ForbiddenAccessError('No tienes acceso a esta nota bíblica o no existe en tu perfil.');
    }
    existing.assertOwnedBy(userId);
    await this.noteRepo.delete(existing.id, existing.userId);
  }
}
