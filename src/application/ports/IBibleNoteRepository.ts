import { BibleNote } from '@domain/entities/BibleNote';

export interface BibleNoteFilter {
  readonly userId: string;
  readonly book?: string;
  readonly chapter?: number;
  readonly query?: string;
  readonly tag?: string;
}

export interface IBibleNoteRepository {
  findByFilter(filter: BibleNoteFilter): Promise<readonly BibleNote[]>;
  findById(id: string, userId: string): Promise<BibleNote | null>;
  save(note: BibleNote): Promise<void>;
  delete(id: string, userId: string): Promise<void>;
}
