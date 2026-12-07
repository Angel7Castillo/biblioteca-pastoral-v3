import { z } from 'zod';
import { TEACHING_STATUSES } from '@domain/value-objects/TeachingStatus';

export const BACKUP_FORMAT = 'biblioteca-pastoral-backup' as const;

export const BackupV3ProfileSchema = z.object({
  id: z.string().trim().min(1),
  name: z.string().trim().min(2).max(100),
  churchName: z.string().nullable().optional(),
  role: z.string().nullable().optional(),
  phone: z.string().nullable().optional(),
  email: z.string().nullable().optional(),
  avatarColor: z.string().optional(),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
});

export const BackupV3SeriesSchema = z.object({
  id: z.string().trim().min(1),
  title: z.string().trim().min(2).max(150),
  description: z.string().optional().default(''),
  color: z.string().optional().default('#0F766E'),
  startDate: z.string().nullable().optional().default(null),
  endDate: z.string().nullable().optional().default(null),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
});

export const BackupV3TeachingSchema = z.object({
  id: z.string().trim().min(1),
  title: z.string().trim().min(1).max(250),
  content: z.string().optional().default(''),
  summary: z.string().optional().default(''),
  biblicalReferences: z.array(z.string()).optional().default([]),
  tags: z.array(z.string()).optional().default([]),
  seriesId: z.string().nullable().optional().default(null),
  seriesOrder: z.number().int().min(1).nullable().optional().default(null),
  status: z.enum(TEACHING_STATUSES).optional().default('DRAFT'),
  preachDate: z.string().nullable().optional().default(null),
  isFavorite: z.boolean().optional().default(false),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
});

export const BackupV3NoteSchema = z.object({
  id: z.string().trim().min(1),
  reference: z.string().trim().min(3),
  content: z.string().trim().min(1),
  tags: z.array(z.string()).optional().default([]),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
});

export const BackupV3EnvelopeSchema = z.object({
  format: z.literal(BACKUP_FORMAT),
  version: z.literal('3.0'),
  exportedAt: z.string().min(1),
  profile: BackupV3ProfileSchema,
  series: z.array(BackupV3SeriesSchema),
  teachings: z.array(BackupV3TeachingSchema),
  bibleNotes: z.array(BackupV3NoteSchema),
});

export const BackupLegacyTeachingSchema = z.object({
  id: z.string().trim().min(1).optional(),
  title: z.string().trim().min(1).max(250),
  content: z.string().optional().default(''),
  summary: z.string().optional().default(''),
  biblicalReferences: z.array(z.string()).optional().default([]),
  bibleReference: z.string().nullable().optional(),
  tags: z.array(z.string()).optional().default([]),
  series: z.string().nullable().optional().default(null),
  status: z.string().optional(),
  preachDate: z.string().nullable().optional(),
  date: z.string().nullable().optional(),
  isFavorite: z.boolean().optional().default(false),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
});

export const BackupV2EnvelopeSchema = z.object({
  format: z.literal(BACKUP_FORMAT),
  version: z.literal('2.0'),
  exportedAt: z.string().optional(),
  teachings: z.array(BackupLegacyTeachingSchema),
});

export const BackupV1ObjectSchema = z.object({
  teachings: z.array(BackupLegacyTeachingSchema),
});

export const BackupV1ArraySchema = z.array(BackupLegacyTeachingSchema).min(1);

export type BackupV3Envelope = z.infer<typeof BackupV3EnvelopeSchema>;
export type BackupV2Envelope = z.infer<typeof BackupV2EnvelopeSchema>;
export type BackupLegacyTeaching = z.infer<typeof BackupLegacyTeachingSchema>;
