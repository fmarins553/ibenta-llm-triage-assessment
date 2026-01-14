export type Pricing = {
  inputUSDPer1M: number;
  outputUSDPer1M: number;
};

export const OPENAI_PRICING_PER_1M: Record<string, Pricing> = {
  'gpt-4o-mini': { inputUSDPer1M: 0.15, outputUSDPer1M: 0.6 },
  'gpt-4o': { inputUSDPer1M: 5, outputUSDPer1M: 15 },
};

export function calculateCostUSD(params: {
  model: string;
  inputTokens: number;
  outputTokens: number;
}): number {
  const { model, inputTokens, outputTokens } = params;
  const pricing = OPENAI_PRICING_PER_1M[model];
  if (!pricing) {
    throw new Error(
      `Missing pricing for model ${model}. Add it to OPENAI_PRICING_PER_1M.`,
    );
  }

  const cost =
    (inputTokens / 1_000_000) * pricing.inputUSDPer1M +
    (outputTokens / 1_000_000) * pricing.outputUSDPer1M;

  return Number(cost.toFixed(6));
}
