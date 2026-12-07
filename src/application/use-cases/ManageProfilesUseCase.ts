import { MinisterProfile } from '@domain/entities/MinisterProfile';
import { NotFoundError, ValidationError } from '@domain/errors/DomainError';
import { IMinisterProfileRepository } from '../ports/IMinisterProfileRepository';
import {
  CreateProfileInput,
  CreateProfileInputSchema,
  UpdateProfileInput,
  UpdateProfileInputSchema,
} from '../dtos/InputDTOs';

export interface IdClockProvider {
  generateId(): string;
  nowIso(): string;
}

export class ManageProfilesUseCase {
  constructor(
    private readonly profileRepo: IMinisterProfileRepository,
    private readonly provider: IdClockProvider,
  ) {}

  public async list(): Promise<readonly MinisterProfile[]> {
    return this.profileRepo.findAll();
  }

  public async getById(id: string): Promise<MinisterProfile> {
    const profile = await this.profileRepo.findById(id.trim());
    if (!profile) {
      throw new NotFoundError('Perfil ministerial', id);
    }
    return profile;
  }

  public async create(rawInput: CreateProfileInput): Promise<MinisterProfile> {
    const parsed = CreateProfileInputSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new ValidationError(parsed.error.issues[0]?.message ?? 'Datos de perfil inválidos.');
    }

    const now = this.provider.nowIso();
    const profile = MinisterProfile.create({
      id: parsed.data.id ?? this.provider.generateId(),
      name: parsed.data.name,
      churchName: parsed.data.churchName,
      role: parsed.data.role,
      phone: parsed.data.phone,
      email: parsed.data.email,
      avatarColor: parsed.data.avatarColor,
      createdAt: now,
      updatedAt: now,
    });

    await this.profileRepo.save(profile);
    return profile;
  }

  public async update(rawInput: UpdateProfileInput): Promise<MinisterProfile> {
    const parsed = UpdateProfileInputSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new ValidationError(parsed.error.issues[0]?.message ?? 'Datos de actualización de perfil inválidos.');
    }

    const existing = await this.getById(parsed.data.id);
    const updated = existing.withDetails(
      {
        name: parsed.data.name,
        churchName: parsed.data.churchName,
        role: parsed.data.role,
        phone: parsed.data.phone,
        email: parsed.data.email,
        avatarColor: parsed.data.avatarColor,
      },
      this.provider.nowIso(),
    );

    await this.profileRepo.save(updated);
    return updated;
  }

  public async delete(id: string): Promise<void> {
    const all = await this.profileRepo.findAll();
    const target = all.find((p) => p.id === id.trim());
    if (!target) {
      throw new NotFoundError('Perfil ministerial', id);
    }
    if (all.length <= 1) {
      throw new ValidationError('No se puede eliminar el único perfil ministerial existente.');
    }
    await this.profileRepo.delete(target.id);
  }
}
