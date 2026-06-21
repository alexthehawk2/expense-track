import { config } from '../config';
import { MetaProvider } from './meta';
import { TwilioProvider } from './twilio';
import type { MessagingProvider } from './types';

export * from './types';

let cached: MessagingProvider | null = null;

/** The configured messaging provider (singleton). */
export function getMessagingProvider(): MessagingProvider {
  if (cached) return cached;
  cached =
    config.whatsapp.provider === 'meta' ? new MetaProvider() : new TwilioProvider();
  return cached;
}
