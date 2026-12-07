import { Series } from '@domain/entities/Series';

export interface ISeriesRepository {
  findAllByUser(userId: string): Promise<readonly Series[]>;
  findById(id: string, userId: string): Promise<Series | null>;
  findByTitle(title: string, userId: string): Promise<Series | null>;
  save(series: Series): Promise<void>;
  delete(id: string, userId: string): Promise<void>;
}
