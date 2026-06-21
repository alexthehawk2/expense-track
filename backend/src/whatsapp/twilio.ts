import crypto from 'node:crypto';
import { config } from '../config';
import type { InboundMessage, MessagingProvider, WebhookContext } from './types';

/** Strip Twilio's "whatsapp:" prefix to bare E.164. */
function normalizeNumber(raw: string): string {
  return raw.replace(/^whatsapp:/i, '').trim();
}

/**
 * Twilio WhatsApp (sandbox or number). Inbound is form-encoded; outbound is the
 * Messages REST API. Signature scheme: HMAC-SHA1 over the full URL with POST
 * params appended in sorted order, keyed by the auth token.
 * https://www.twilio.com/docs/usage/security#validating-requests
 */
export class TwilioProvider implements MessagingProvider {
  readonly name = 'twilio' as const;

  verifyWebhook(ctx: WebhookContext): boolean {
    const signature = ctx.headers['x-twilio-signature'];
    const authToken = config.whatsapp.twilio.authToken;
    if (!authToken || typeof signature !== 'string') return false;

    const params = (ctx.body ?? {}) as Record<string, string>;
    const sorted = Object.keys(params).sort();
    let data = ctx.url;
    for (const key of sorted) data += key + params[key];

    const expected = crypto
      .createHmac('sha1', authToken)
      .update(Buffer.from(data, 'utf8'))
      .digest('base64');

    try {
      return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
    } catch {
      return false;
    }
  }

  parseInbound(ctx: WebhookContext): InboundMessage[] {
    const body = (ctx.body ?? {}) as Record<string, string>;
    if (!body.From || !body.Body) return [];
    return [
      {
        from: normalizeNumber(body.From),
        text: body.Body,
        mediaUrl: body.MediaUrl0,
        providerMessageId: body.MessageSid,
        timestamp: new Date(),
      },
    ];
  }

  async sendText(to: string, text: string): Promise<void> {
    const { accountSid, authToken, from } = config.whatsapp.twilio;
    if (!accountSid || !authToken) {
      throw new Error('Twilio credentials are not configured.');
    }
    const url = `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`;
    const form = new URLSearchParams({
      To: `whatsapp:${to}`,
      From: from,
      Body: text,
    });
    const auth = Buffer.from(`${accountSid}:${authToken}`).toString('base64');
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        authorization: `Basic ${auth}`,
        'content-type': 'application/x-www-form-urlencoded',
      },
      body: form,
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => '');
      throw new Error(`Twilio send error ${res.status}: ${detail.slice(0, 200)}`);
    }
  }
}
