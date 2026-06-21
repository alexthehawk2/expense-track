import { config } from '../config';
import { AnthropicProvider } from './anthropic';
import { GeminiProvider } from './gemini';
import type { LLMProvider, ProviderCredentials } from './types';

export * from './types';

export interface ProviderConfig {
  provider: 'anthropic' | 'gemini';
  model: string;
  apiKey: string;
  /** Optional API base URL override (gateways/proxies). */
  baseUrl?: string;
}

/** Build a provider from explicit (per-user, decrypted) credentials. */
export function createLLMProvider(cfg: ProviderConfig): LLMProvider {
  const creds: ProviderCredentials = {
    apiKey: cfg.apiKey,
    model: cfg.model,
    baseUrl: cfg.baseUrl,
  };
  switch (cfg.provider) {
    case 'anthropic':
      return new AnthropicProvider(creds);
    case 'gemini':
      return new GeminiProvider(creds);
    default: {
      const exhaustive: never = cfg.provider;
      throw new Error(`Unknown LLM provider: ${String(exhaustive)}`);
    }
  }
}

/** Fallback provider from environment defaults (used when a user has no key). */
export function createDefaultLLMProvider(): LLMProvider | null {
  const provider = config.llm.provider;
  const apiKey =
    provider === 'anthropic' ? config.llm.anthropicApiKey : config.llm.geminiApiKey;
  if (!apiKey) return null;
  return createLLMProvider({
    provider,
    model: config.llm.model,
    apiKey,
    baseUrl: provider === 'anthropic' ? config.llm.anthropicBaseUrl : undefined,
  });
}
