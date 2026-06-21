import { config } from '../config';
import {
  buildExtractionSystem,
  buildQuerySystem,
  INTENT_SYSTEM,
  parseJsonLoose,
} from './prompts';
import {
  ExtractionResultSchema,
  IntentSchema,
  type ExtractionContext,
  type ExtractionResult,
  type Intent,
  type LLMProvider,
  type ProviderCredentials,
  type QueryFacts,
} from './types';

const ANTHROPIC_VERSION = '2023-06-01';

/** Claude implementation of the provider contract (plan.md §9). */
export class AnthropicProvider implements LLMProvider {
  readonly name = 'anthropic' as const;
  private readonly messagesUrl: string;

  constructor(private readonly creds: ProviderCredentials) {
    const base = (creds.baseUrl ?? config.llm.anthropicBaseUrl).replace(/\/+$/, '');
    this.messagesUrl = `${base}/v1/messages`;
  }

  private async complete(system: string, user: string, maxTokens = 1024): Promise<string> {
    const res = await fetch(this.messagesUrl, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': this.creds.apiKey,
        'anthropic-version': ANTHROPIC_VERSION,
      },
      body: JSON.stringify({
        model: this.creds.model,
        max_tokens: maxTokens,
        system,
        messages: [{ role: 'user', content: user }],
      }),
    });

    if (!res.ok) {
      const detail = await res.text().catch(() => '');
      throw new Error(`Anthropic API error ${res.status}: ${detail.slice(0, 300)}`);
    }

    const data = (await res.json()) as { content?: Array<{ text?: string }> };
    return data.content?.map((c) => c.text ?? '').join('').trim() ?? '';
  }

  async classifyIntent(text: string): Promise<Intent> {
    const out = await this.complete(INTENT_SYSTEM, text, 16);
    const parsed = IntentSchema.safeParse(out.toLowerCase().trim());
    return parsed.success ? parsed.data : 'other';
  }

  async extractExpenses(text: string, context: ExtractionContext): Promise<ExtractionResult> {
    const out = await this.complete(buildExtractionSystem(context), text, 1024);
    const json = parseJsonLoose(out);
    return ExtractionResultSchema.parse(json);
  }

  async answerQuery(facts: QueryFacts): Promise<string> {
    return this.complete(buildQuerySystem(facts), facts.question, 400);
  }

  async testConnection(): Promise<boolean> {
    try {
      await this.complete('Reply with OK.', 'ping', 8);
      return true;
    } catch {
      return false;
    }
  }
}
