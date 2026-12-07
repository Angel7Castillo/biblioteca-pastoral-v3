import { z } from 'zod';
import { TEACHING_STATUSES } from '@domain/value-objects/TeachingStatus';

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const HEX_COLOR = /^#[0-9A-Fa-f]{6}$/;

export const CreateProfileInputSchema = z.object({
  id: z.string().trim().min(1).optional(),
  name: z.string().trim().min(2).max(100),
  churchName: z.string().trim().max(150).nullable().optional(),
  role: z.string().trim().max(100).nullable().optional(),
  phone: z.string().trim().max(40).nullable().optional(),
  email: z.string().trim().max(120).nullable().optional(),
  avatarColor: z.string().trim().regex(HEX_COLOR).optional(),
});

export const UpdateProfileInputSchema = z.object({
  id: z.string().trim().min(1),
  name: z.string().trim().min(2).max(100).optional(),
  churchName: z.string().trim().max(150).nullable().optional(),
  role: z.string().trim().max(100).nullable().optional(),
  phone: z.string().trim().max(40).nullable().optional(),
  email: z.string().trim().max(120).nullable().optional(),
  avatarColor: z.string().trim().regex(HEX_COLOR).optional(),
});

export const CreateSeriesInputSchema = z.object({
  id: z.string().trim().min(1).optional(),
  userId: z.string().trim().min(1),
  title: z.string().trim().min(2).max(150),
  description: z.string().trim().max(1000).optional(),
  color: z.string().trim().regex(HEX_COLOR).optional(),
  startDate: z.string().trim().regex(ISO_DATE).nullable().optional(),
  endDate: z.string().trim().regex(ISO_DATE).nullable().optional(),
});

export const UpdateSeriesInputSchema = z.object({
  id: z.string().trim().min(1),
  userId: z.string().trim().min(1),
  title: z.string().trim().min(2).max(150).optional(),
  description: z.string().trim().max(1000).optional(),
  color: z.string().trim().regex(HEX_COLOR).optional(),
  startDate: z.string().trim().regex(ISO_DATE).nullable().optional(),
  endDate: z.string().trim().regex(ISO_DATE).nullable().optional(),
});

export const BibleRefInputSchema = z.union([
  z.string().trim().min(3),
  z.object({
    book: z.string().trim().min(2).max(60),
    chapter: z.number().int().min(1).max(150),
    verseStart: z.number().int().min(1).max(176).optional(),
    verseEnd: z.number().int().min(1).max(176).optional(),
  }),
]);

export const CreateTeachingInputSchema = z.object({
  id: z.string().trim().min(1).optional(),
  userId: z.string().trim().min(1),
  title: z.string().trim().min(1).max(250),
  content: z.string().optional(),
  summary: z.string().max(1000).optional(),
  biblicalReferences: z.array(BibleRefInputSchema).optional(),
  tags: z.array(z.string().trim().max(50)).optional(),
  seriesId: z.string().trim().min(1).nullable().optional(),
  seriesOrder: z.number().int().min(1).nullable().optional(),
  status: z.enum(TEACHING_STATUSES).optional(),
  preachDate: z.string().trim().regex(ISO_DATE).nullable().optional(),
  isFavorite: z.boolean().optional(),
});

export const UpdateTeachingInputSchema = z.object({
  id: z.string().trim().min(1),
  userId: z.string().trim().min(1),
  title: z.string().trim().min(1).max(250).optional(),
  content: z.string().optional(),
  summary: z.string().max(1000).optional(),
  biblicalReferences: z.array(BibleRefInputSchema).optional(),
  tags: z.array(z.string().trim().max(50)).optional(),
  seriesId: z.string().trim().min(1).nullable().optional(),
  seriesOrder: z.number().int().min(1).nullable().optional(),
  status: z.enum(TEACHING_STATUSES).optional(),
  preachDate: z.string().trim().regex(ISO_DATE).nullable().optional(),
  isFavorite: z.boolean().optional(),
});

export const CreateBibleNoteInputSchema = z.object({
  id: z.string().trim().min(1).optional(),
  userId: z.string().trim().min(1),
  reference: BibleRefInputSchema,
  content: z.string().trim().min(1).max(5000),
  tags: z.array(z.string().trim().max(50)).optional(),
});

export const UpdateBibleNoteInputSchema = z.object({
  id: z.string().trim().min(1),
  userId: z.string().trim().min(1),
  reference: BibleRefInputSchema.optional(),
  content: z.string().trim().min(1).max(5000).optional(),
  tags: z.array(z.string().trim().max(50)).optional(),
});

export type CreateProfileInput = z.infer<typeof CreateProfileInputSchema>;
export type UpdateProfileInput = z.infer<typeof UpdateProfileInputSchema>;
export type CreateSeriesInput = z.infer<typeof CreateSeriesInputSchema>;
export type UpdateSeriesInput = z.infer<typeof UpdateSeriesInputSchema>;
export type BibleRefInput = z.infer<typeof BibleRefInputSchema>;
export type CreateTeachingInput = z.infer<typeof CreateTeachingInputSchema>;
export type UpdateTeachingInput = z.infer<typeof UpdateTeachingInputSchema>;
export type CreateBibleNoteInput = z.infer<typeof CreateBibleNoteInputSchema>;
export type UpdateBibleNoteInput = z.infer<typeof UpdateBibleNoteInputSchema>;
