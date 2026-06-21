import { z } from 'zod';

/** Intent of an inbound WhatsApp message. */
export const IntentSchema = z.enum([
  'log_expense',
  'query',
  'correction',
  'other',
]);
export type Intent = z.infer<typeof IntentSchema>;

/** A single expense as extracted by the model (pre-normalization). */
export const ExtractedExpenseSchema = z.object({
  amount: z.number().nonnegative(),
  currency: z.string().length(3).default('INR'),
  category: z.string().min(1),
  merchant: z.string().nullable().default(null),
  paymentMethod: z.string().nullable().default(null),
  /** ISO date (YYYY-MM-DD) or relative phrase the normalizer resolves. */
  spentAt: z.string().nullable().default(null),
  description: z.string().nullable().default(null),
  confidence: z.number().min(0).max(1).default(0.8),
});
export type ExtractedExpense = z.infer<typeof ExtractedExpenseSchema>;

export const ExtractionResultSchema = z.object({
  expenses: z.array(ExtractedExpenseSchema),
});
export type ExtractionResult = z.infer<typeof ExtractionResultSchema>;

/** Aggregated facts handed to the model so it phrases — never computes — numbers. */
export interface QueryFacts {
  question: string;
  currency: string;
  rows: Array<Record<string, string | number>>;
  summary?: string;
}

/**
 * Provider-agnostic contract. Swapping Claude ↔ Gemini is a config change,
 * never a change to business logic. (plan.md §9)
 */
export interface LLMProvider {
  readonly name: 'anthropic' | 'gemini';
  classifyIntent(text: string): Promise<Intent>;
  extractExpenses(text: string, context: ExtractionContext): Promise<ExtractionResult>;
  answerQuery(facts: QueryFacts): Promise<string>;
  testConnection(): Promise<boolean>;
}

export interface ExtractionContext {
  /** Today's date in the user's timezone, ISO (YYYY-MM-DD). */
  today: string;
  defaultCurrency: string;
  /** Existing category names to encourage reuse over inventing new ones. */
  knownCategories: string[];
}

export interface ProviderCredentials {
  apiKey: string;
  model: string;
  /** Optional override of the API base URL (for gateways/proxies). */
  baseUrl?: string;
}
