import crypto from 'node:crypto';
import { config } from '../config';
import type { InboundMessage, MessagingProvider, WebhookContext } from './types';

interface MetaWebhookBody {
  entry?: Array<{
    changes?: Array<{
      value?: {
        messages?: Array<{
          from?: string;
          id?: string;
          timestamp?: string;
          type?: string;
          text?: { body?: string };
          image?: { link?: string };
        }>;
      };
    }>;
  }>;
}

/**
 * Meta WhatsApp Cloud API (the official, production-grade path).
 * - GET handshake: echo hub.challenge when hub.verify_token matches.
 * - POST signature: X-Hub-Signature-256 = HMAC-SHA256(rawBody, appSecret).
 * https://developers.facebook.com/docs/whatsapp/cloud-api/webhooks
 */
export class MetaProvider implements MessagingProvider {
  readonly name = 'meta' as const;

  handleVerification(query: Record<string, string | undefined>): string | null {
    const mode = query['hub.mode'];
    const token = query['hub.verify_token'];
    const challenge = query['hub.challenge'];
    if (mode === 'subscribe' && token === config.whatsapp.meta.verifyToken) {
      return challenge ?? '';
    }
    return null;
  }

  verifyWebhook(ctx: WebhookContext): boolean {
    const header = ctx.headers['x-hub-signature-256'];
    const appSecret = config.whatsapp.meta.appSecret;
    if (!appSecret || typeof header !== 'string') return false;

    const expected =
      'sha256=' +
      crypto.createHmac('sha256', appSecret).update(ctx.rawBody, 'utf8').digest('hex');

    try {
      return crypto.timingSafeEqual(Buffer.from(header), Buffer.from(expected));
    } catch {
      return false;
    }
  }

  parseInbound(ctx: WebhookContext): InboundMessage[] {
    const body = ctx.body as MetaWebhookBody;
    const out: InboundMessage[] = [];
    for (const entry of body.entry ?? []) {
      for (const change of entry.changes ?? []) {
        for (const msg of change.value?.messages ?? []) {
          if (!msg.from) continue;
          out.push({
            from: msg.from.startsWith('+') ? msg.from : `+${msg.from}`,
            text: msg.text?.body ?? '',
            mediaUrl: msg.image?.link,
            providerMessageId: msg.id,
            timestamp: msg.timestamp
              ? new Date(Number(msg.timestamp) * 1000)
              : new Date(),
          });
        }
      }
    }
    return out;
  }

  async sendText(to: string, text: string): Promise<void> {
    const { phoneNumberId, accessToken } = config.whatsapp.meta;
    if (!phoneNumberId || !accessToken) {
      throw new Error('Meta WhatsApp credentials are not configured.');
    }
    const url = `https://graph.facebook.com/v20.0/${phoneNumberId}/messages`;
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${accessToken}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: to.replace(/^\+/, ''),
        type: 'text',
        text: { body: text },
      }),
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => '');
      throw new Error(`Meta send error ${res.status}: ${detail.slice(0, 200)}`);
    }
  }
}
