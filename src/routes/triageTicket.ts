import type { FastifyPluginAsync } from 'fastify';

import {
  TicketInputSchema,
  TriageResponseSchema,
  type TicketInput,
  type TriageResponse,
} from '../domain.js';

export type TriageService = (params: {
  requestId: string;
  ticket: TicketInput;
}) => Promise<Omit<TriageResponse, 'requestId'> & { requestId?: string }>;

type ErrorResponse = {
  error: string;
  requestId: string;
  details?: unknown;
};

export const triageTicketRoutes = (deps: {
  triageService: TriageService;
}): FastifyPluginAsync => {
  return async (app) => {
    app.post('/triage-ticket', async (req, reply) => {
      const headerRequestId = req.headers['x-request-id'];
      const requestId =
        (typeof headerRequestId === 'string' ? headerRequestId : undefined) ??
        req.id;

      const parsed = TicketInputSchema.safeParse(req.body);
      if (!parsed.success) {
        const payload: ErrorResponse = {
          error: 'Invalid request body',
          requestId,
        };
        if (process.env.NODE_ENV !== 'production') {
          payload.details = parsed.error.issues;
        }
        return reply.status(400).send(payload);
      }

      try {
        const result = await deps.triageService({
          requestId,
          ticket: parsed.data,
        });

        const withRequestId = {
          ...result,
          requestId: result.requestId ?? requestId,
        };

        const safe = TriageResponseSchema.parse(withRequestId);
        return reply.status(200).send(safe);
      } catch (err) {
        req.log.error({ err }, 'triage failed');

        const payload: ErrorResponse = {
          error: 'Provider failure while triaging ticket',
          requestId,
        };
        if (process.env.NODE_ENV !== 'production') {
          payload.details = err instanceof Error ? err.message : err;
        }

        return reply.status(502).send(payload);
      }
    });
  };
};
