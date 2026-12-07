import { MinisterProfile } from '@domain/entities/MinisterProfile';

export interface IMinisterProfileRepository {
  findAll(): Promise<readonly MinisterProfile[]>;
  findById(id: string): Promise<MinisterProfile | null>;
  save(profile: MinisterProfile): Promise<void>;
  delete(id: string): Promise<void>;
}
