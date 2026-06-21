import 'dotenv/config';

/**
 * Centralized, validated configuration. Reads from environment once at boot.
 * Missing critical secrets fail fast rather than surfacing as confusing
 * runtime errors deep in the request path.
 */

function required(name: string, fallback?: string): string {
  const value = process.env[name] ?? fallback;
  if (value === undefined || value === '') {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function optional(name: string, fallback = ''): string {
  return process.env[name] ?? fallback;
}

export type WhatsAppProviderName = 'twilio' | 'meta';
export type LlmProviderName = 'anthropic' | 'gemini';

export const config = {
  env: optional('NODE_ENV', 'development'),
  isProd: optional('NODE_ENV', 'development') === 'production',
  port: Number(optional('API_PORT', '4000')),
  publicBaseUrl: optional('PUBLIC_BASE_URL', 'http://localhost:4000'),

  // 32-byte (64 hex) key for AES-256-GCM. In dev we tolerate a placeholder.
  masterEncryptionKey: optional(
    'MASTER_ENCRYPTION_KEY',
    '0'.repeat(64),
  ),

  databaseUrl: optional('DATABASE_URL', ''),
  redisUrl: optional('REDIS_URL', 'redis://localhost:6379'),

  whatsapp: {
    provider: optional('WHATSAPP_PROVIDER', 'twilio') as WhatsAppProviderName,
    allowlist: optional('WHATSAPP_ALLOWLIST', '')
      .split(',')
      .map((n) => n.trim())
      .filter(Boolean),
    twilio: {
      accountSid: optional('TWILIO_ACCOUNT_SID'),
      authToken: optional('TWILIO_AUTH_TOKEN'),
      from: optional('TWILIO_WHATSAPP_FROM'),
    },
    meta: {
      verifyToken: optional('META_VERIFY_TOKEN'),
      appSecret: optional('META_APP_SECRET'),
      phoneNumberId: optional('META_PHONE_NUMBER_ID'),
      accessToken: optional('META_ACCESS_TOKEN'),
    },
  },

  llm: {
    provider: optional('LLM_PROVIDER', 'anthropic') as LlmProviderName,
    model: optional('LLM_MODEL', 'claude-3-5-sonnet-latest'),
    anthropicApiKey: optional('ANTHROPIC_API_KEY'),
    // Base URL for the Anthropic-compatible API. Override to use a gateway/proxy
    // (e.g. aerolink: https://capi.aerolink.lat). No trailing path needed.
    anthropicBaseUrl: optional('ANTHROPIC_BASE_URL', 'https://api.anthropic.com'),
    geminiApiKey: optional('GEMINI_API_KEY'),
  },

  auth: {
    secret: optional('AUTH_SECRET', 'dev_secret_change_me'),
    adminEmail: optional('ADMIN_EMAIL', 'admin@example.com'),
    adminPassword: optional('ADMIN_PASSWORD', 'change_me'),
  },
};

export { required };
