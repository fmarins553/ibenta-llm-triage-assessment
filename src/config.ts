import { z } from 'zod';
import 'dotenv/config';

export const SupportedOpenAIModel = z.enum(['gpt-4o-mini', 'gpt-4o']);

const ConfigSchema = z.object({
  HOST: z.string().default('0.0.0.0'),
  PORT: z.coerce.number().int().positive().default(3000),
  OPENAI_API_KEY: z.string().min(1),
  OPENAI_MODEL: SupportedOpenAIModel.default('gpt-4o-mini'),
});

export type AppConfig = z.infer<typeof ConfigSchema>;

export function loadConfig(env: NodeJS.ProcessEnv): AppConfig {
  return ConfigSchema.parse(env);
}
