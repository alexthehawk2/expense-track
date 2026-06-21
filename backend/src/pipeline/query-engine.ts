import type { LLMProvider, QueryFacts } from '../llm';
import {
  spendByCategory,
  topMerchants,
  totalSpent,
  type Range,
} from './analytics';
import { startOfMonth, startOfPrevMonth } from './dates';

/**
 * Answer a natural-language spending question. We classify the question into a
 * small set of deterministic aggregations, compute exact figures, and hand them
 * to the model purely for phrasing (plan.md §7).
 */
export async function answerSpendingQuestion(
  userId: string,
  question: string,
  today: Date,
  currency: string,
  llm: LLMProvider,
): Promise<string> {
  const q = question.toLowerCase();
  const monthRange: Range = { from: startOfMonth(today), to: today };

  let facts: QueryFacts;

  if (/(category|categories|breakdown|split|where|most|biggest|top category)/.test(q)) {
    const slices = await spendByCategory(userId, monthRange);
    facts = {
      question,
      currency,
      rows: slices.map((s) => ({ category: s.category, total: s.total })),
      summary: 'Spending by category for the current month, highest first.',
    };
  } else if (/(merchant|store|shop|where do i|place)/.test(q)) {
    const merchants = await topMerchants(userId, monthRange, 5);
    facts = {
      question,
      currency,
      rows: merchants.map((m) => ({ merchant: m.merchant, total: m.total, visits: m.count })),
      summary: 'Top merchants by spend this month.',
    };
  } else if (/(last month|previous month|compared|vs|trend|more|less)/.test(q)) {
    const prev: Range = {
      from: startOfPrevMonth(today),
      to: new Date(startOfMonth(today).getTime() - 1),
    };
    const [thisMonth, prevMonth] = await Promise.all([
      totalSpent(userId, monthRange),
      totalSpent(userId, prev),
    ]);
    facts = {
      question,
      currency,
      rows: [{ thisMonth, lastMonth: prevMonth }],
      summary: 'Total spend this month vs last month.',
    };
  } else {
    const total = await totalSpent(userId, monthRange);
    facts = {
      question,
      currency,
      rows: [{ totalThisMonth: total }],
      summary: 'Total spend for the current month.',
    };
  }

  return llm.answerQuery(facts);
}
