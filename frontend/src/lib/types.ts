export interface Category {
  id: string;
  name: string;
  color: string;
  icon?: string;
}

export interface Expense {
  id: string;
  amount: number;
  currency: string;
  category: string;
  categoryColor: string;
  merchant: string | null;
  paymentMethod: string | null;
  spentAt: string; // ISO date
  rawMessage: string | null;
  needsReview: boolean;
  source: "whatsapp" | "manual";
}

export interface CategorySlice {
  category: string;
  color: string;
  total: number;
}

export interface DailyPoint {
  date: string;
  total: number;
}

export interface MerchantTotal {
  merchant: string;
  total: number;
  count: number;
}

export interface BudgetStatus {
  category: string;
  color: string;
  limit: number;
  spent: number;
}

export interface ChatTurn {
  from: "me" | "them";
  text: string;
  time: string;
}
