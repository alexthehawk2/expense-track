import type { ExtractionContext, QueryFacts } from './types';

/**
 * Prompts are kept provider-neutral here so Anthropic and Gemini stay in
 * lock-step. Each returns plain strings the providers wrap in their own
 * request envelopes.
 */

export const INTENT_SYSTEM = `You classify a single WhatsApp message from a personal expense-tracking bot.
Return ONLY one lowercase token, nothing else:
- log_expense : the user is recording money they spent (one or more items)
- query       : the user is asking a question about their spending
- correction  : the user is fixing/changing a previously logged expense
- other       : greetings, help requests, or anything else`;

export function buildExtractionSystem(ctx: ExtractionContext): string {
  return `You extract structured expenses from a casual WhatsApp message.
Today is ${ctx.today}. Default currency is ${ctx.defaultCurrency}.
Resolve relative dates ("yesterday", "last friday") to an absolute YYYY-MM-DD.
Prefer these existing categories when they fit: ${ctx.knownCategories.join(', ') || '(none yet)'}.
Only invent a new category when none fit.

Return ONLY valid JSON matching this shape, no prose, no markdown fences:
{
  "expenses": [
    {
      "amount": number,
      "currency": "ISO-4217 3-letter code",
      "category": "string",
      "merchant": "string or null",
      "paymentMethod": "cash | upi | card | netbanking | wallet | null",
      "spentAt": "YYYY-MM-DD",
      "description": "short string or null",
      "confidence": number between 0 and 1
    }
  ]
}
A message may contain several expenses (e.g. "250 coffee and 1200 fuel"). Set a
lower confidence when the amount, category, or date is genuinely ambiguous.`;
}

export function buildQuerySystem(facts: QueryFacts): string {
  return `You are a friendly personal-finance assistant answering over WhatsApp.
You are given pre-computed, exact figures. NEVER do your own arithmetic and
NEVER invent numbers — use only the data provided. Keep the reply to 1-3 short
sentences, plain text suitable for a chat, currency in ${facts.currency}.

Question: ${facts.question}
Data (already aggregated): ${JSON.stringify(facts.rows)}
${facts.summary ? `Context: ${facts.summary}` : ''}`;
}

/** Strip markdown code fences a model may wrap JSON in, then parse. */
export function parseJsonLoose<T = unknown>(raw: string): T {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?/i, '')
    .replace(/```$/, '')
    .trim();
  return JSON.parse(cleaned) as T;
}
