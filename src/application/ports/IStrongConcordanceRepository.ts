import { StrongEntry } from '@domain/entities/StrongEntry';

export interface IStrongConcordanceRepository {
  findByCode(code: string): Promise<StrongEntry | null>;
  search(query: string, limit?: number): Promise<readonly StrongEntry[]>;
}
