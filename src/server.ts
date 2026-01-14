import { createApp } from './app.js';
import { loadConfig } from './config.js';
import { createOpenAIClient } from './llm/openai.js';
import { triageWithOpenAI } from './llm/triageWithOpenAI.js';
import { calculateCostUSD } from './cost/pricing.js';

const config = loadConfig(process.env);

const client = createOpenAIClient(config.OPENAI_API_KEY);

const triageService = async (params: {
  requestId: string;
  ticket: { subject: string; body: string };
}) => {
  const { triage, inputTokens, outputTokens } = await triageWithOpenAI({
    client,
    model: config.OPENAI_MODEL,
    input: params.ticket,
  });

  const costUSD = calculateCostUSD({
    model: config.OPENAI_MODEL,
    inputTokens,
    outputTokens,
  });

  return {
    ...triage,
    usage: { inputTokens, outputTokens, costUSD },
    provider: 'openai' as const,
    model: config.OPENAI_MODEL,
    requestId: params.requestId,
  };
};

const app = createApp({ triageService });

await app.listen({ host: config.HOST, port: config.PORT });
