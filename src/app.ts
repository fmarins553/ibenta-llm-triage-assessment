import Fastify from 'fastify';

import type { TriageService } from './routes/triageTicket.js';
import { healthRoutes } from './routes/health.js';
import { triageTicketRoutes } from './routes/triageTicket.js';

export function createApp(deps: { triageService: TriageService }) {
  const app = Fastify({
    logger: {
      level: process.env.LOG_LEVEL ?? 'info',
    },
    genReqId: (req) => (req.headers['x-request-id'] as string) ?? crypto.randomUUID(),
  });

  app.register(healthRoutes);
  app.register(triageTicketRoutes({ triageService: deps.triageService }));

  return app;
}
