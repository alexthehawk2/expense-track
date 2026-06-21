import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../db';
import { encryptSecret, maskSecret } from '../crypto/encryption';
import { createLLMProvider } from '../llm';
import {
  budgetStatus,
  dailyTrend,
  spendByCategory,
  topMerchants,
  totalSpent,
  type Range,
} from '../pipeline/analytics';
import { startOfMonth, startOfPrevMonth } from '../pipeline/dates';

/**
 * Portal REST API. This single-user-first build resolves "the" user as the
 * first account; the structure is multi-user-ready (swap in session auth).
 */

async function currentUserId(): Promise<string | null> {
  const user = await prisma.user.findFirst({ orderBy: { createdAt: 'asc' } });
  return user?.id ?? null;
}

function parseRange(query: Record<string, unknown>): Range {
  const now = new Date();
  const from = query.from ? new Date(String(query.from)) : startOfMonth(now);
  const to = query.to ? new Date(String(query.to)) : now;
  return { from, to };
}

export async function registerApiRoutes(app: FastifyInstance): Promise<void> {
  app.get('/api/health', async () => ({ status: 'ok', time: new Date().toISOString() }));

  // ── Dashboard overview ─────────────────────────────────────────────
  app.get('/api/overview', async (request) => {
    const userId = await currentUserId();
    if (!userId) return emptyOverview();
    const range = parseRange(request.query as Record<string, unknown>);
    const prev: Range = {
      from: startOfPrevMonth(range.from),
      to: new Date(startOfMonth(range.from).getTime() - 1),
    };

    const [total, prevTotal, byCategory, trend, merchants, budgets, recent] =
      await Promise.all([
        totalSpent(userId, range),
        totalSpent(userId, prev),
        spendByCategory(userId, range),
        dailyTrend(userId, range),
        topMerchants(userId, range, 5),
        budgetStatus(userId, range),
        prisma.expense.findMany({
          where: { userId },
          orderBy: { createdAt: 'desc' },
          take: 8,
          include: { category: { select: { name: true, color: true } } },
        }),
      ]);

    return { total, prevTotal, byCategory, trend, merchants, budgets, recent };
  });

  // ── Expenses CRUD ──────────────────────────────────────────────────
  app.get('/api/expenses', async (request) => {
    const userId = await currentUserId();
    if (!userId) return { expenses: [] };
    const q = request.query as Record<string, string | undefined>;
    const expenses = await prisma.expense.findMany({
      where: {
        userId,
        ...(q.categoryId ? { categoryId: q.categoryId } : {}),
        ...(q.needsReview === 'true' ? { needsReview: true } : {}),
      },
      orderBy: { spentAt: 'desc' },
      take: q.limit ? Number(q.limit) : 100,
      include: { category: { select: { name: true, color: true } } },
    });
    return { expenses };
  });

  const expenseInput = z.object({
    amount: z.number().positive(),
    currency: z.string().length(3).default('INR'),
    categoryId: z.string().nullable().optional(),
    merchant: z.string().nullable().optional(),
    description: z.string().nullable().optional(),
    paymentMethod: z.string().nullable().optional(),
    spentAt: z.string(),
  });

  app.post('/api/expenses', async (request, reply) => {
    const userId = await currentUserId();
    if (!userId) return reply.code(400).send({ error: 'No user' });
    const data = expenseInput.parse(request.body);
    const expense = await prisma.expense.create({
      data: {
        userId,
        amount: data.amount,
        currency: data.currency,
        categoryId: data.categoryId ?? null,
        merchant: data.merchant ?? null,
        description: data.description ?? null,
        paymentMethod: data.paymentMethod ?? null,
        spentAt: new Date(data.spentAt),
        source: 'manual',
        confidence: 1,
      },
    });
    return reply.code(201).send(expense);
  });

  app.patch('/api/expenses/:id', async (request) => {
    const { id } = request.params as { id: string };
    const data = expenseInput.partial().parse(request.body);
    return prisma.expense.update({
      where: { id },
      data: {
        ...data,
        ...(data.spentAt ? { spentAt: new Date(data.spentAt) } : {}),
        needsReview: false,
      },
    });
  });

  app.delete('/api/expenses/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    await prisma.expense.delete({ where: { id } });
    return reply.code(204).send();
  });

  // ── Categories ─────────────────────────────────────────────────────
  app.get('/api/categories', async () => {
    const userId = await currentUserId();
    const categories = await prisma.category.findMany({
      where: { OR: [{ userId: userId ?? undefined }, { isSystem: true }] },
      orderBy: { name: 'asc' },
    });
    return { categories };
  });

  const categoryInput = z.object({
    name: z.string().min(1),
    color: z.string().optional(),
    icon: z.string().optional(),
  });

  app.post('/api/categories', async (request, reply) => {
    const userId = await currentUserId();
    if (!userId) return reply.code(400).send({ error: 'No user' });
    const data = categoryInput.parse(request.body);
    const category = await prisma.category.create({
      data: { userId, name: data.name, color: data.color, icon: data.icon },
    });
    return reply.code(201).send(category);
  });

  app.patch('/api/categories/:id', async (request) => {
    const { id } = request.params as { id: string };
    const data = categoryInput.partial().parse(request.body);
    return prisma.category.update({ where: { id }, data });
  });

  app.delete('/api/categories/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    await prisma.category.delete({ where: { id } });
    return reply.code(204).send();
  });

  // ── Budgets ────────────────────────────────────────────────────────
  app.get('/api/budgets', async (request) => {
    const userId = await currentUserId();
    if (!userId) return { budgets: [] };
    const range = parseRange(request.query as Record<string, unknown>);
    return { budgets: await budgetStatus(userId, range) };
  });

  const budgetInput = z.object({
    categoryId: z.string().nullable().optional(),
    period: z.enum(['monthly', 'weekly']).default('monthly'),
    limitAmount: z.number().positive(),
  });

  app.post('/api/budgets', async (request, reply) => {
    const userId = await currentUserId();
    if (!userId) return reply.code(400).send({ error: 'No user' });
    const data = budgetInput.parse(request.body);
    const budget = await prisma.budget.create({
      data: {
        userId,
        categoryId: data.categoryId ?? null,
        period: data.period,
        limitAmount: data.limitAmount,
      },
    });
    return reply.code(201).send(budget);
  });

  app.delete('/api/budgets/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    await prisma.budget.delete({ where: { id } });
    return reply.code(204).send();
  });

  // ── Analytics ──────────────────────────────────────────────────────
  app.get('/api/analytics', async (request) => {
    const userId = await currentUserId();
    if (!userId) return { byCategory: [], trend: [], merchants: [] };
    const range = parseRange(request.query as Record<string, unknown>);
    const [byCategory, trend, merchants] = await Promise.all([
      spendByCategory(userId, range),
      dailyTrend(userId, range),
      topMerchants(userId, range, 10),
    ]);
    return { byCategory, trend, merchants };
  });

  // ── BYOK LLM settings ──────────────────────────────────────────────
  app.get('/api/settings/llm', async () => {
    const userId = await currentUserId();
    if (!userId) return { configured: false };
    const setting = await prisma.llmSetting.findFirst({
      where: { userId, active: true },
      orderBy: { createdAt: 'desc' },
    });
    if (!setting) return { configured: false };
    return {
      configured: true,
      provider: setting.provider,
      model: setting.model,
      keyPreview: maskSecret(setting.apiKeyEnc.slice(0, 12)),
    };
  });

  const llmInput = z.object({
    provider: z.enum(['anthropic', 'gemini']),
    model: z.string().min(1),
    apiKey: z.string().min(8),
  });

  app.post('/api/settings/llm', async (request, reply) => {
    const userId = await currentUserId();
    if (!userId) return reply.code(400).send({ error: 'No user' });
    const data = llmInput.parse(request.body);
    await prisma.llmSetting.updateMany({
      where: { userId, active: true },
      data: { active: false },
    });
    await prisma.llmSetting.create({
      data: {
        userId,
        provider: data.provider,
        model: data.model,
        apiKeyEnc: encryptSecret(data.apiKey),
        active: true,
      },
    });
    return reply.code(201).send({ ok: true });
  });

  // Test a key without persisting it.
  app.post('/api/settings/llm/test', async (request) => {
    const data = llmInput.parse(request.body);
    const provider = createLLMProvider(data);
    const ok = await provider.testConnection();
    return { ok };
  });
}

function emptyOverview() {
  return {
    total: 0,
    prevTotal: 0,
    byCategory: [],
    trend: [],
    merchants: [],
    budgets: [],
    recent: [],
  };
}
