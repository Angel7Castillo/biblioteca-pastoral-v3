import { Teaching } from '@domain/entities/Teaching';
import { TeachingStatusValue } from '@domain/value-objects/TeachingStatus';

export interface TeachingFilter {
  readonly userId: string;
  readonly query?: string;
  readonly status?: TeachingStatusValue;
  readonly seriesId?: string;
  readonly tag?: string;
  readonly onlyFavorites?: boolean;
  readonly fromDate?: string;
  readonly toDate?: string;
}

export interface ITeachingRepository {
  findByFilter(filter: TeachingFilter): Promise<readonly Teaching[]>;
  findById(id: string, userId: string): Promise<Teaching | null>;
  save(teaching: Teaching): Promise<void>;
  delete(id: string, userId: string): Promise<void>;
  detachSeries(seriesId: string, userId: string, nowIso: string): Promise<number>;
}
