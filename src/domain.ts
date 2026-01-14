import { z } from 'zod';

export const TicketInputSchema = z.object({
  subject: z.string().min(1).max(200),
  body: z.string().min(1).max(10_000),
});

export type TicketInput = z.infer<typeof TicketInputSchema>;

export const CategorySchema = z.enum([
  'billing',
  'technical',
  'account',
  'sales',
  'other',
]);

export const PrioritySchema = z.enum(['low', 'normal', 'high', 'urgent']);

export const FlagsSchema = z.object({
  requires_human: z.boolean(),
  is_abusive: z.boolean(),
  missing_info: z.boolean(),
  is_vip_customer: z.boolean().optional(),
});

export const TriageSchema = z.object({
  category: CategorySchema,
  priority: PrioritySchema,
  flags: FlagsSchema,
});

export type Triage = z.infer<typeof TriageSchema>;

export const UsageSchema = z.object({
  inputTokens: z.number().int().nonnegative(),
  outputTokens: z.number().int().nonnegative(),
  costUSD: z.number().nonnegative(),
});

export type Usage = z.infer<typeof UsageSchema>;

export const TriageResponseSchema = TriageSchema.extend({
  usage: UsageSchema,
  provider: z.literal('openai'),
  model: z.string().min(1),
  requestId: z.string().min(1),
});

export type TriageResponse = z.infer<typeof TriageResponseSchema>;
