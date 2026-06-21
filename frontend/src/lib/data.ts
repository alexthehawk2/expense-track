import type {
  BudgetStatus,
  Category,
  CategorySlice,
  ChatTurn,
  DailyPoint,
  Expense,
  MerchantTotal,
} from "./types";

/**
 * Sample data so the portal is explorable before a database or WhatsApp number
 * is wired up. Shapes mirror the backend REST responses; swapping to live data
 * is a fetch call away.
 */

export const CURRENCY = "INR";

export const categories: Category[] = [
  { id: "c1", name: "Groceries", color: "#1c6b47", icon: "G" },
  { id: "c2", name: "Dining", color: "#e2613b", icon: "D" },
  { id: "c3", name: "Transport", color: "#46618f", icon: "T" },
  { id: "c4", name: "Subscriptions", color: "#7c5c8a", icon: "S" },
  { id: "c5", name: "Utilities", color: "#2a8c8c", icon: "U" },
  { id: "c6", name: "Shopping", color: "#c99a2e", icon: "Sh" },
];

const color = (name: string) =>
  categories.find((c) => c.name === name)?.color ?? "#8a958d";

function iso(daysAgo: number): string {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString().slice(0, 10);
}

export const expenses: Expense[] = [
  ["Dining", 420, "Third Wave Coffee", "upi", 0, "spent 420 at third wave coffee", false],
  ["Groceries", 1840, "DMart", "card", 1, "1840 groceries dmart", false],
  ["Transport", 180, "Uber", "upi", 1, "uber 180 to office", false],
  ["Subscriptions", 649, "Netflix", "card", 2, "netflix renewed 649", false],
  ["Dining", 1260, "Toit", "card", 3, "dinner at toit 1260 with friends", false],
  ["Transport", 95, "Auto", "cash", 4, "auto 95", true],
  ["Utilities", 2300, "BESCOM", "netbanking", 5, "paid electricity bill 2300", false],
  ["Shopping", 3499, "Decathlon", "card", 6, "3499 decathlon running shoes", false],
  ["Groceries", 760, "Local Market", "cash", 7, "veggies 760 from market", false],
  ["Dining", 540, "Swiggy", "upi", 8, "swiggy 540 biryani", false],
  ["Shopping", 1299, "Myntra", "card", 11, "myntra order 1299", false],
  ["Groceries", 2100, "BigBasket", "upi", 14, "bigbasket monthly 2100", false],
  ["Dining", 360, "Blue Tokai", "upi", 16, "coffee beans 360", false],
  ["Transport", 1450, "IndianOil", "card", 18, "fuel 1450", false],
  ["Subscriptions", 1180, "iCloud + Spotify", "card", 20, "icloud and spotify 1180", false],
].map(([category, amount, merchant, method, days, raw, review], i) => ({
  id: `e${i + 1}`,
  amount: amount as number,
  currency: CURRENCY,
  category: category as string,
  categoryColor: color(category as string),
  merchant: merchant as string,
  paymentMethod: method as string,
  spentAt: iso(days as number),
  rawMessage: raw as string,
  needsReview: review as boolean,
  source: "whatsapp" as const,
}));

export const totalThisMonth = expenses.reduce((s, e) => s + e.amount, 0);
export const totalLastMonth = 17430;

export const byCategory: CategorySlice[] = categories
  .map((c) => ({
    category: c.name,
    color: c.color,
    total: expenses
      .filter((e) => e.category === c.name)
      .reduce((s, e) => s + e.amount, 0),
  }))
  .filter((s) => s.total > 0)
  .sort((a, b) => b.total - a.total);

export const trend: DailyPoint[] = (() => {
  const days = 21;
  const points: DailyPoint[] = [];
  let cum = 0;
  for (let i = days; i >= 0; i--) {
    const date = iso(i);
    const spent = expenses
      .filter((e) => e.spentAt === date)
      .reduce((s, e) => s + e.amount, 0);
    cum += spent;
    points.push({ date, total: cum });
  }
  return points;
})();

export const dailyBars: DailyPoint[] = (() => {
  const out: DailyPoint[] = [];
  for (let i = 13; i >= 0; i--) {
    const date = iso(i);
    out.push({
      date,
      total: expenses
        .filter((e) => e.spentAt === date)
        .reduce((s, e) => s + e.amount, 0),
    });
  }
  return out;
})();

export const topMerchants: MerchantTotal[] = (() => {
  const map = new Map<string, { total: number; count: number }>();
  for (const e of expenses) {
    if (!e.merchant) continue;
    const cur = map.get(e.merchant) ?? { total: 0, count: 0 };
    cur.total += e.amount;
    cur.count += 1;
    map.set(e.merchant, cur);
  }
  return [...map.entries()]
    .map(([merchant, v]) => ({ merchant, ...v }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 6);
})();

export const budgets: BudgetStatus[] = [
  { category: "Dining", color: color("Dining"), limit: 3000, spent: 2580 },
  { category: "Groceries", color: color("Groceries"), limit: 6000, spent: 4700 },
  { category: "Shopping", color: color("Shopping"), limit: 4000, spent: 4798 },
  { category: "Transport", color: color("Transport"), limit: 3000, spent: 1725 },
];

export const chatSample: ChatTurn[] = [
  { from: "me", text: "spent 420 at third wave coffee", time: "9:12 AM" },
  { from: "them", text: "✅ ₹420 — Dining (Third Wave Coffee), today", time: "9:12 AM" },
  { from: "me", text: "how much on dining this month?", time: "9:13 AM" },
  {
    from: "them",
    text: "You've spent ₹2,580 on Dining this month — about 86% of your ₹3,000 budget.",
    time: "9:13 AM",
  },
];

export const reviewCount = expenses.filter((e) => e.needsReview).length;
