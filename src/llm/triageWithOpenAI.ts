import type OpenAI from 'openai';

import { TicketInputSchema, TriageSchema, type Triage } from '../domain.js';
import { parseJsonObject } from '../utils/safeJson.js';

const ModelOutputSchema = TriageSchema;

function buildSystemPrompt(): string {
  return [
    'You are a backend classifier for customer support tickets.',
    'Return ONLY valid JSON (no markdown, no prose).',
    '',
    'Choose one category from: billing, technical, account, sales, other.',
    'Choose one priority from: low, normal, high, urgent.',
    '',
    'Flags:',
    '- requires_human: true if the ticket needs a human agent (refunds, cancellations, threats, unclear complex issues).',
    '- is_abusive: true if the user is insulting, threatening, or uses hate speech.',
    '- missing_info: true if key info is missing (order id, account email, error message/steps, etc.).',
    '- is_vip_customer: set true only if the ticket explicitly indicates VIP/enterprise/high-value customer; otherwise omit or false.',
    '',
    'Output JSON schema:',
    '{"category":"billing|technical|account|sales|other","priority":"low|normal|high|urgent","flags":{"requires_human":boolean,"is_abusive":boolean,"missing_info":boolean,"is_vip_customer"?:boolean}}',
  ].join('\n');
}

export async function triageWithOpenAI(params: {
  client: OpenAI;
  model: string;
  input: unknown;
}): Promise<{ triage: Triage; inputTokens: number; outputTokens: number }>
{
  const { client, model } = params;
  const input = TicketInputSchema.parse(params.input);

  const completion = await client.chat.completions.create({
    model,
    temperature: 0,
    response_format: { type: 'json_object' },
    messages: [
      { role: 'system', content: buildSystemPrompt() },
      {
        role: 'user',
        content: `Subject: ${input.subject}\n\nBody: ${input.body}`,
      },
    ],
  });

  const content = completion.choices[0]?.message?.content ?? '';
  const json = parseJsonObject(content);
  const triage = ModelOutputSchema.parse(json);

  const usage = completion.usage;
  const inputTokens = usage?.prompt_tokens ?? 0;
  const outputTokens = usage?.completion_tokens ?? 0;

  return { triage, inputTokens, outputTokens };
}
