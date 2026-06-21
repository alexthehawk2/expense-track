import type { FastifyInstance } from 'fastify';
import { config } from '../config';
import { processInboundText } from '../pipeline/process-message';
import { getMessagingProvider } from '../whatsapp';
import type { WebhookContext } from '../whatsapp';

/**
 * The only internet-exposed write path. Every inbound call is (1) signature
 * verified and (2) checked against the sender allowlist before any work or
 * cost is incurred (plan.md §10).
 */
export async function registerWebhook(app: FastifyInstance): Promise<void> {
  const provider = getMessagingProvider();

  // GET — provider verification handshake (Meta Cloud API).
  app.get('/webhook', async (request, reply) => {
    const query = request.query as Record<string, string | undefined>;
    if (provider.handleVerification) {
      const challenge = provider.handleVerification(query);
      if (challenge !== null) return reply.code(200).send(challenge);
      return reply.code(403).send('Verification failed');
    }
    return reply.code(200).send('ok');
  });

  // POST — inbound messages.
  app.post('/webhook', async (request, reply) => {
    const ctx: WebhookContext = {
      rawBody: request.rawBody ?? '',
      headers: request.headers,
      body: request.body,
      url: `${config.publicBaseUrl.replace(/\/$/, '')}${request.raw.url ?? '/webhook'}`,
      query: request.query as Record<string, string | undefined>,
    };

    if (!provider.verifyWebhook(ctx)) {
      request.log.warn('Rejected webhook: invalid signature');
      return reply.code(403).send('Invalid signature');
    }

    const messages = provider.parseInbound(ctx);

    // Acknowledge immediately so the provider doesn't retry; process after.
    reply.code(200).send('ok');

    for (const msg of messages) {
      if (!config.whatsapp.allowlist.includes(msg.from)) {
        request.log.warn({ from: msg.from }, 'Ignored message from non-allowlisted sender');
        continue;
      }
      try {
        const answer = await processInboundText(msg.from, msg.text);
        await provider.sendText(msg.from, answer);
      } catch (err) {
        request.log.error({ err }, 'Failed to process inbound message');
        await provider
          .sendText(msg.from, 'Something went wrong on my end — please try again.')
          .catch(() => undefined);
      }
    }
  });
}
