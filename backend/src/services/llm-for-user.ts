import { decryptSecret } from '../crypto/encryption';
import { prisma } from '../db';
import {
  createDefaultLLMProvider,
  createLLMProvider,
  type LLMProvider,
} from '../llm';

/**
 * Resolve the LLM provider for a user: prefer their own (BYOK) active key,
 * fall back to the environment default. Returns null if neither is set.
 */
export async function llmForUser(userId: string): Promise<LLMProvider | null> {
  const setting = await prisma.llmSetting.findFirst({
    where: { userId, active: true },
    orderBy: { createdAt: 'desc' },
  });

  if (setting) {
    try {
      const apiKey = decryptSecret(setting.apiKeyEnc);
      return createLLMProvider({
        provider: setting.provider as 'anthropic' | 'gemini',
        model: setting.model,
        apiKey,
      });
    } catch {
      // Fall through to the environment default if decryption fails.
    }
  }

  return createDefaultLLMProvider();
}
