import { MinisterProfile } from '@domain/entities/MinisterProfile';
import { Series } from '@domain/entities/Series';
import { Teaching } from '@domain/entities/Teaching';

export type ExportFormat = 'markdown' | 'docx' | 'pdf';

export interface ExportedDocument {
  readonly fileName: string;
  readonly mimeType: string;
  readonly data: Uint8Array | string;
}

export interface IDocumentExporter {
  exportTeaching(
    teaching: Teaching,
    format: ExportFormat,
    series?: Series | null,
    author?: MinisterProfile | null,
  ): Promise<ExportedDocument>;
}
