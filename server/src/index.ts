
import { initTRPC } from '@trpc/server';
import { createHTTPServer } from '@trpc/server/adapters/standalone';
import 'dotenv/config';
import cors from 'cors';
import superjson from 'superjson';
import { z } from 'zod';

// Import schemas
import {
  createDisputeInputSchema,
  createHearingInputSchema,
  createDocumentInputSchema,
  createMinutesInputSchema,
  createDecisionInputSchema,
  updateDisputeInputSchema,
  updateHearingInputSchema,
  updateDecisionInputSchema
} from './schema';

// Import handlers
import { createDispute } from './handlers/create_dispute';
import { getDisputes } from './handlers/get_disputes';
import { getDisputeById } from './handlers/get_dispute_by_id';
import { updateDispute } from './handlers/update_dispute';
import { createHearing } from './handlers/create_hearing';
import { getHearingsByDispute } from './handlers/get_hearings_by_dispute';
import { updateHearing } from './handlers/update_hearing';
import { createDocument } from './handlers/create_document';
import { getDocumentsByDispute } from './handlers/get_documents_by_dispute';
import { createMinutes } from './handlers/create_minutes';
import { getMinutesByHearing } from './handlers/get_minutes_by_hearing';
import { createDecision } from './handlers/create_decision';
import { getDecisionsByDispute } from './handlers/get_decisions_by_dispute';
import { updateDecision } from './handlers/update_decision';

const t = initTRPC.create({
  transformer: superjson,
});

const publicProcedure = t.procedure;
const router = t.router;

const appRouter = router({
  healthcheck: publicProcedure.query(() => {
    return { status: 'ok', timestamp: new Date().toISOString() };
  }),

  // Dispute management routes
  createDispute: publicProcedure
    .input(createDisputeInputSchema)
    .mutation(({ input }) => createDispute(input)),
  
  getDisputes: publicProcedure
    .query(() => getDisputes()),
  
  getDisputeById: publicProcedure
    .input(z.object({ id: z.number() }))
    .query(({ input }) => getDisputeById(input.id)),
  
  updateDispute: publicProcedure
    .input(updateDisputeInputSchema)
    .mutation(({ input }) => updateDispute(input)),

  // Hearing management routes
  createHearing: publicProcedure
    .input(createHearingInputSchema)
    .mutation(({ input }) => createHearing(input)),
  
  getHearingsByDispute: publicProcedure
    .input(z.object({ disputeId: z.number() }))
    .query(({ input }) => getHearingsByDispute(input.disputeId)),
  
  updateHearing: publicProcedure
    .input(updateHearingInputSchema)
    .mutation(({ input }) => updateHearing(input)),

  // Document management routes
  createDocument: publicProcedure
    .input(createDocumentInputSchema)
    .mutation(({ input }) => createDocument(input)),
  
  getDocumentsByDispute: publicProcedure
    .input(z.object({ disputeId: z.number() }))
    .query(({ input }) => getDocumentsByDispute(input.disputeId)),

  // Minutes management routes
  createMinutes: publicProcedure
    .input(createMinutesInputSchema)
    .mutation(({ input }) => createMinutes(input)),
  
  getMinutesByHearing: publicProcedure
    .input(z.object({ hearingId: z.number() }))
    .query(({ input }) => getMinutesByHearing(input.hearingId)),

  // Decision management routes
  createDecision: publicProcedure
    .input(createDecisionInputSchema)
    .mutation(({ input }) => createDecision(input)),
  
  getDecisionsByDispute: publicProcedure
    .input(z.object({ disputeId: z.number() }))
    .query(({ input }) => getDecisionsByDispute(input.disputeId)),
  
  updateDecision: publicProcedure
    .input(updateDecisionInputSchema)
    .mutation(({ input }) => updateDecision(input)),
});

export type AppRouter = typeof appRouter;

async function start() {
  const port = process.env['SERVER_PORT'] || 2022;
  const server = createHTTPServer({
    middleware: (req, res, next) => {
      cors()(req, res, next);
    },
    router: appRouter,
    createContext() {
      return {};
    },
  });
  server.listen(port);
  console.log(`Information Commission Case Management System listening at port: ${port}`);
}

start();
