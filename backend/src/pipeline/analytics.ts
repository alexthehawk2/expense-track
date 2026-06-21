import { prisma } from '../db';

/**
 * Deterministic spending analytics. These run as plain SQL aggregations so the
 * numbers are always exact — the LLM is only ever asked to *phrase* them, never
 * to compute them (plan.md §7).
 */

export interface Range {
  from: Date;
  to: Date;
}

function num(value: unknown): number {
  if (value === null || value === undefined) return 0;
  return Number(value as number);
}

export async function totalSpent(userId: string, range: Range): Promise<number> {
  const result = await prisma.expense.aggregate({
    where: { userId, spentAt: { gte: range.from, lte: range.to } },
    _sum: { amount: true },
  });
  return num(result._sum.amount);
}

export interface CategorySlice {
  categoryId: string | null;
  category: string;
  color: string | null;
  total: number;
}

export async function spendByCategory(
  userId: string,
  range: Range,
): Promise<CategorySlice[]> {
  const grouped = await prisma.expense.groupBy({
    by: ['categoryId'],
    where: { userId, spentAt: { gte: range.from, lte: range.to } },
    _sum: { amount: true },
  });

  const categories = await prisma.category.findMany({
    where: { OR: [{ userId }, { isSystem: true }] },
    select: { id: true, name: true, color: true },
  });
  const lookup = new Map(categories.map((c) => [c.id, c]));

  return grouped
    .map((g) => {
      const cat = g.categoryId ? lookup.get(g.categoryId) : undefined;
      return {
        categoryId: g.categoryId,
        category: cat?.name ?? 'Uncategorized',
        color: cat?.color ?? null,
        total: num(g._sum.amount),
      };
    })
    .sort((a, b) => b.total - a.total);
}

export interface DailyPoint {
  date: string;
  total: number;
}

export async function dailyTrend(userId: string, range: Range): Promise<DailyPoint[]> {
  const rows = await prisma.expense.findMany({
    where: { userId, spentAt: { gte: range.from, lte: range.to } },
    select: { spentAt: true, amount: true },
    orderBy: { spentAt: 'asc' },
  });
  const byDay = new Map<string, number>();
  for (const r of rows) {
    const key = r.spentAt.toISOString().slice(0, 10);
    byDay.set(key, (byDay.get(key) ?? 0) + num(r.amount));
  }
  return [...byDay.entries()].map(([date, total]) => ({ date, total }));
}

export interface MerchantTotal {
  merchant: string;
  total: number;
  count: number;
}

export async function topMerchants(
  userId: string,
  range: Range,
  limit = 5,
): Promise<MerchantTotal[]> {
  const grouped = await prisma.expense.groupBy({
    by: ['merchant'],
    where: {
      userId,
      spentAt: { gte: range.from, lte: range.to },
      merchant: { not: null },
    },
    _sum: { amount: true },
    _count: { _all: true },
  });
  return grouped
    .map((g) => ({
      merchant: g.merchant ?? 'Unknown',
      total: num(g._sum.amount),
      count: g._count._all,
    }))
    .sort((a, b) => b.total - a.total)
    .slice(0, limit);
}

export interface BudgetStatus {
  categoryId: string | null;
  category: string;
  limit: number;
  spent: number;
  ratio: number;
}

export async function budgetStatus(
  userId: string,
  range: Range,
): Promise<BudgetStatus[]> {
  const budgets = await prisma.budget.findMany({
    where: { userId },
    include: { category: { select: { name: true } } },
  });
  const out: BudgetStatus[] = [];
  for (const b of budgets) {
    const spentAgg = await prisma.expense.aggregate({
      where: {
        userId,
        categoryId: b.categoryId,
        spentAt: { gte: range.from, lte: range.to },
      },
      _sum: { amount: true },
    });
    const spent = num(spentAgg._sum.amount);
    const limit = num(b.limitAmount);
    out.push({
      categoryId: b.categoryId,
      category: b.category?.name ?? 'Overall',
      limit,
      spent,
      ratio: limit > 0 ? spent / limit : 0,
    });
  }
  return out.sort((a, b) => b.ratio - a.ratio);
}
