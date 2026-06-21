import Fastify from 'fastify';
import cors from '@fastify/cors';
import { config } from './config';
import { registerApiRoutes } from './api/routes';
import { registerWebhook } from './api/webhook';

declare module 'fastify' {
  interface FastifyRequest {
    /** Raw request body string, preserved for webhook signature verification. */
    rawBody?: string;
  }
}

async function main(): Promise<void> {
  const app = Fastify({
    logger: {
      level: config.isProd ? 'info' : 'debug',
      transport: config.isProd
        ? undefined
        : { target: 'pino-pretty', options: { translateTime: 'HH:MM:ss' } },
    },
  });

  await app.register(cors, { origin: true });

  // Capture the raw body (as string) while still parsing JSON and form bodies.
  // Webhook signature schemes hash the exact bytes we received.
  app.addContentTypeParser(
    ['application/json', 'application/x-www-form-urlencoded'],
    { parseAs: 'string' },
    (request, body, done) => {
      const raw = typeof body === 'string' ? body : body.toString();
      request.rawBody = raw;
      try {
        if (request.headers['content-type']?.includes('application/json')) {
          done(null, raw.length ? JSON.parse(raw) : {});
        } else {
          done(null, Object.fromEntries(new URLSearchParams(raw)));
        }
      } catch (err) {
        done(err as Error, undefined);
      }
    },
  );

  await registerWebhook(app);
  await registerApiRoutes(app);

  try {
    await app.listen({ port: config.port, host: '0.0.0.0' });
    app.log.info(`Ledger API listening on :${config.port}`);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
}

void main();
