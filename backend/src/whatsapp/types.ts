/**
 * Provider-agnostic messaging contract (plan.md §3). Swapping Twilio ↔ Meta
 * Cloud API is a config change, never a change to the pipeline.
 */

export interface InboundMessage {
  /** Sender in E.164 (no provider prefixes), e.g. "+15551234567". */
  from: string;
  text: string;
  mediaUrl?: string;
  /** Provider message id, for de-duplication of webhook retries. */
  providerMessageId?: string;
  timestamp: Date;
}

export interface WebhookContext {
  /** Raw request body (needed for signature verification). */
  rawBody: string;
  headers: Record<string, string | string[] | undefined>;
  /** Parsed body (form or JSON) the provider understands. */
  body: unknown;
  /** Full external URL Twilio used (required for its signature scheme). */
  url: string;
  query: Record<string, string | undefined>;
}

export interface MessagingProvider {
  readonly name: 'twilio' | 'meta';

  /** Verify a webhook is genuinely from the provider. */
  verifyWebhook(ctx: WebhookContext): boolean;

  /**
   * Handle the GET verification handshake some providers (Meta) require.
   * Returns a challenge string to echo, or null if not applicable.
   */
  handleVerification?(query: Record<string, string | undefined>): string | null;

  /** Extract zero or more inbound messages from a webhook payload. */
  parseInbound(ctx: WebhookContext): InboundMessage[];

  /** Send a plain-text reply. */
  sendText(to: string, text: string): Promise<void>;
}
