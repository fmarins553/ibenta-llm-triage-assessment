import { describe, expect, it } from 'vitest';

import { createApp } from '../src/app.js';

describe('POST /triage-ticket', () => {
  it('returns 400 for invalid payload', async () => {
    const app = createApp({
      triageService: async () => {
        throw new Error('should not be called');
      },
    });

    const res = await app.inject({
      method: 'POST',
      url: '/triage-ticket',
      payload: { subject: '', body: '' },
    });

    expect(res.statusCode).toBe(400);
  });

  it('returns triage + usage on success', async () => {
    const app = createApp({
      triageService: async ({ requestId }) => ({
        category: 'billing',
        priority: 'urgent',
        flags: {
          requires_human: true,
          is_abusive: false,
          missing_info: false,
        },
        usage: { inputTokens: 10, outputTokens: 5, costUSD: 0.000001 },
        provider: 'openai',
        model: 'gpt-4o-mini',
        requestId,
      }),
    });

    const res = await app.inject({
      method: 'POST',
      url: '/triage-ticket',
      payload: { subject: 'Refund request', body: 'Please refund order #123' },
    });

    expect(res.statusCode).toBe(200);
    const json = res.json();
    expect(json.category).toBe('billing');
    expect(json.usage.inputTokens).toBe(10);
  });
});
