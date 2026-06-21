import { prisma } from '../db';
import type { ExtractedExpense } from '../llm';
import { llmForUser } from '../services/llm-for-user';
import { knownCategoryNames, resolveCategoryId } from '../services/categories';
import { resolveSpentAt, toIsoDate } from './dates';
import { answerSpendingQuestion } from './query-engine';

const HELP = `👋 I'm your expense ledger. Just text me what you spent, like:
• "spent 450 on groceries at dmart yesterday"
• "120 coffee, 60 auto"
Ask me things like "how much on food this month?" or "what's my top category?".
Reply "edit <amount>" to fix the last entry.`;

function formatMoney(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

/** Find or lazily create the user behind a WhatsApp number. */
async function ensureUser(whatsappNumber: string) {
  return prisma.user.upsert({
    where: { whatsappNumber },
    update: {},
    create: { whatsappNumber, displayName: whatsappNumber },
  });
}

/**
 * Core inbound handler. Returns the text reply to send back to the user.
 * Pure of transport concerns so it's trivially unit-testable.
 */
export async function processInboundText(
  whatsappNumber: string,
  text: string,
): Promise<string> {
  const user = await ensureUser(whatsappNumber);
  const today = new Date();

  const llm = await llmForUser(user.id);
  if (!llm) {
    await logMessage(user.id, 'in', text, 'other');
    return 'No AI key is configured yet. Add your Claude or Gemini key in the portal Settings to get started.';
  }

  const intent = await llm.classifyIntent(text).catch(() => 'other' as const);
  await logMessage(user.id, 'in', text, intent);

  let reply: string;
  switch (intent) {
    case 'log_expense':
      reply = await handleLogExpense(user.id, text, today, user.baseCurrency, llm);
      break;
    case 'query':
      reply = await answerSpendingQuestion(
        user.id,
        text,
        today,
        user.baseCurrency,
        llm,
      ).catch(() => "I couldn't work that out just now — try rephrasing?");
      break;
    case 'correction':
      reply = await handleCorrection(user.id, text, user.baseCurrency);
      break;
    default:
      reply = HELP;
  }

  await logMessage(user.id, 'out', reply, intent);
  return reply;
}

async function handleLogExpense(
  userId: string,
  text: string,
  today: Date,
  currency: string,
  llm: NonNullable<Awaited<ReturnType<typeof llmForUser>>>,
): Promise<string> {
  const known = await knownCategoryNames(userId);
  const result = await llm
    .extractExpenses(text, {
      today: toIsoDate(today),
      defaultCurrency: currency,
      knownCategories: known,
    })
    .catch(() => null);

  if (!result || result.expenses.length === 0) {
    return "I couldn't spot an amount there. Try \"spent 250 on lunch\".";
  }

  const saved = await Promise.all(
    result.expenses.map((e) => persistExpense(userId, e, text, today)),
  );

  const lowConfidence = saved.some((s) => s.needsReview);
  const lines = saved.map(
    (s) =>
      `✅ ${formatMoney(s.amount, s.currency)} — ${s.category}${
        s.merchant ? ` (${s.merchant})` : ''
      }, ${s.spentAtLabel}`,
  );
  const footer = lowConfidence
    ? '\n⚠️ I wasn\'t fully sure on one — check the review queue in the portal.'
    : '\nReply "edit <amount>" to fix the last one.';
  return lines.join('\n') + footer;
}

async function persistExpense(
  userId: string,
  e: ExtractedExpense,
  rawMessage: string,
  today: Date,
) {
  const categoryId = await resolveCategoryId(userId, e.category);
  const spentAt = resolveSpentAt(e.spentAt, today);
  const needsReview = e.confidence < 0.6;

  const category = await prisma.category.findUnique({
    where: { id: categoryId },
    select: { name: true },
  });

  await prisma.expense.create({
    data: {
      userId,
      amount: e.amount,
      currency: e.currency,
      categoryId,
      merchant: e.merchant,
      description: e.description,
      paymentMethod: e.paymentMethod,
      spentAt,
      source: 'whatsapp',
      rawMessage,
      confidence: e.confidence,
      needsReview,
    },
  });

  return {
    amount: e.amount,
    currency: e.currency,
    category: category?.name ?? e.category,
    merchant: e.merchant,
    needsReview,
    spentAtLabel: spentAt.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
    }),
  };
}

async function handleCorrection(
  userId: string,
  text: string,
  currency: string,
): Promise<string> {
  const amountMatch = /(\d+(?:\.\d+)?)/.exec(text);
  const last = await prisma.expense.findFirst({
    where: { userId },
    orderBy: { createdAt: 'desc' },
  });
  if (!last) return 'There is nothing to correct yet.';

  if (amountMatch) {
    const amount = Number(amountMatch[1]);
    await prisma.expense.update({
      where: { id: last.id },
      data: { amount, needsReview: false },
    });
    return `Updated the last entry to ${formatMoney(amount, currency)}.`;
  }
  return 'Tell me the corrected amount, e.g. "edit 500".';
}

async function logMessage(
  userId: string,
  direction: 'in' | 'out',
  body: string,
  intent: string,
): Promise<void> {
  await prisma.message.create({ data: { userId, direction, body, intent } });
}
