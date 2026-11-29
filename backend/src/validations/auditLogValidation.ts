import { z } from 'zod';

const queryInteger = z
  .string()
  .regex(/^\d+$/, 'Harus berupa integer')
  .transform(Number)
  .pipe(z.number().int().safe());

const positiveQueryInteger = z
  .string()
  .regex(/^[1-9]\d*$/, 'Harus berupa bilangan bulat positif')
  .transform(Number)
  .pipe(z.number().int().positive().safe());

const calendarDate = z
  .string()
  .regex(/^(?!0000)\d{4}-\d{2}-\d{2}$/, 'Format tanggal harus YYYY-MM-DD')
  .refine((value) => {
    const date = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
  }, 'Harus berupa tanggal yang valid');

export const auditLogListQuerySchema = z.object({
  page: queryInteger.pipe(z.number().min(1)).optional().default(1),
  pageSize: queryInteger.pipe(z.number().min(1).max(100)).optional().default(20),
  action: z.string().max(50).optional(),
  targetTable: z.string().max(50).optional(),
  targetId: positiveQueryInteger.optional(),
  userId: positiveQueryInteger.optional(),
  from: calendarDate.optional(),
  to: calendarDate.optional(),
}).strict().refine(
  (query) => query.from === undefined || query.to === undefined || query.from <= query.to,
  { path: ['from'], message: 'Tanggal from tidak boleh setelah tanggal to' },
);

export const auditLogIdParamsSchema = z.object({
  id: positiveQueryInteger,
}).strict();

export type AuditLogListQuery = z.infer<typeof auditLogListQuerySchema>;
export type AuditLogIdParams = z.infer<typeof auditLogIdParamsSchema>;
