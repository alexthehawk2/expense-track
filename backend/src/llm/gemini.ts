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

const GEMINI_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

/** Gemini implementation of the provider contract (plan.md §9). */
export class GeminiProvider implements LLMProvider {
  readonly name = 'gemini' as const;

  constructor(private readonly creds: ProviderCredentials) {}

  /** Gemini 2.5+/3.x "think" by default, eating the output-token budget. We
   * disable it — expense parsing is deterministic and needs no reasoning. */
  private supportsThinking(): boolean {
    const m = this.creds.model;
    return /gemini-(2\.5|3(\.\d)?)/.test(m) || /(flash|pro)-latest/.test(m);
  }

  private async complete(
    system: string,
    user: string,
    opts: { json?: boolean; maxTokens?: number } = {},
  ): Promise<string> {
    const url = `${GEMINI_BASE}/${this.creds.model}:generateContent?key=${this.creds.apiKey}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: 'user', parts: [{ text: user }] }],
        generationConfig: {
          maxOutputTokens: opts.maxTokens ?? 1024,
          ...(opts.json ? { responseMimeType: 'application/json' } : {}),
          ...(this.supportsThinking() ? { thinkingConfig: { thinkingBudget: 0 } } : {}),
        },
      }),
    });

    if (!res.ok) {
      const detail = await res.text().catch(() => '');
      throw new Error(`Gemini API error ${res.status}: ${detail.slice(0, 300)}`);
    }

    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    return (
      data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('').trim() ?? ''
    );
  }

  async classifyIntent(text: string): Promise<Intent> {
    const out = await this.complete(INTENT_SYSTEM, text, { maxTokens: 16 });
    const parsed = IntentSchema.safeParse(out.toLowerCase().trim());
    return parsed.success ? parsed.data : 'other';
  }

  async extractExpenses(text: string, context: ExtractionContext): Promise<ExtractionResult> {
    const out = await this.complete(buildExtractionSystem(context), text, {
      json: true,
      maxTokens: 1024,
    });
    const json = parseJsonLoose(out);
    return ExtractionResultSchema.parse(json);
  }

  async answerQuery(facts: QueryFacts): Promise<string> {
    return this.complete(buildQuerySystem(facts), facts.question, { maxTokens: 400 });
  }

  async testConnection(): Promise<boolean> {
    try {
      await this.complete('Reply with OK.', 'ping', { maxTokens: 8 });
      return true;
    } catch {
      return false;
    }
  }
}
