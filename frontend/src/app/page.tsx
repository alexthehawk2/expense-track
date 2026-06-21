import AppShell from "@/components/AppShell";
import ChatEcho from "@/components/ChatEcho";
import ReceiptTape from "@/components/ReceiptTape";
import { DonutChart, TrendArea } from "@/components/charts";
import { IconArrowDown, IconArrowUp, IconPlus } from "@/components/icons";
import {
  budgets,
  byCategory,
  chatSample,
  expenses,
  totalLastMonth,
  totalThisMonth,
  trend,
} from "@/lib/data";
import { deltaPct, money, num, pct } from "@/lib/format";

export default function DashboardPage() {
  const delta = deltaPct(totalThisMonth, totalLastMonth);
  const up = delta >= 0;
  const top = byCategory[0];
  const budgetSpent = budgets.reduce((s, b) => s + b.spent, 0);
  const budgetLimit = budgets.reduce((s, b) => s + b.limit, 0);
  const recent = expenses.slice(0, 5);

  return (
    <AppShell
      eyebrow="June 2026 · overview"
      title="Good evening, Demo"
      actions={
        <button className="btn btn-accent btn-sm">
          <IconPlus /> Add expense
        </button>
      }
    >
      {/* KPIs */}
      <section className="grid grid-kpi">
        <div className="card stat animate d1">
          <div className="eyebrow">Spent this month</div>
          <div className="stat-value">{money(totalThisMonth, "INR", true)}</div>
          <div className="stat-foot">
            <span className={`delta ${up ? "up" : "down"}`}>
              {up ? <IconArrowUp /> : <IconArrowDown />}
              {Math.abs(delta)}%
            </span>
            vs {money(totalLastMonth, "INR", true)} last month
          </div>
        </div>
        <div className="card stat animate d2">
          <div className="eyebrow">Transactions</div>
          <div className="stat-value">{expenses.length}</div>
          <div className="stat-foot">all logged from WhatsApp</div>
        </div>
        <div className="card stat animate d3">
          <div className="eyebrow">Top category</div>
          <div className="stat-value" style={{ fontSize: "1.5rem" }}>
            {top?.category}
          </div>
          <div className="stat-foot">
            <span className="cat-chip">
              <span className="tick" style={{ background: top?.color }} />
              {money(top?.total ?? 0, "INR", true)}
            </span>
          </div>
        </div>
        <div className="card stat animate d4">
          <div className="eyebrow">Budget used</div>
          <div className="stat-value">{pct(budgetSpent, budgetLimit)}</div>
          <div className="stat-foot">
            {money(budgetSpent, "INR", true)} of {money(budgetLimit, "INR", true)}
          </div>
        </div>
      </section>

      {/* Trend + category split */}
      <section className="grid grid-2" style={{ marginTop: 18 }}>
        <div className="card animate d2">
          <div className="card-head">
            <span className="h2">Spending this month</span>
            <span className="eyebrow">cumulative</span>
          </div>
          <TrendArea data={trend} />
        </div>
        <div className="card animate d3">
          <div className="card-head">
            <span className="h2">Where it went</span>
          </div>
          <DonutChart data={byCategory} size={172} />
          <div className="legend" style={{ marginTop: 18 }}>
            {byCategory.slice(0, 5).map((c) => (
              <div className="legend-row" key={c.category}>
                <span className="tick" style={{ background: c.color }} />
                <span className="lname">{c.category}</span>
                <span className="lval">{num(c.total)}</span>
                <span className="lpct">{pct(c.total, totalThisMonth)}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Signatures: receipt tape + chat echo */}
      <section className="grid grid-2" style={{ marginTop: 18, alignItems: "start" }}>
        <div className="animate d3">
          <ReceiptTape items={recent} title="Recent transactions" />
        </div>
        <div className="stack">
          <div className="card animate d4">
            <div className="card-head">
              <span className="h2">Straight from the chat</span>
              <span className="pill method">live</span>
            </div>
            <ChatEcho turns={chatSample} />
          </div>
          <div className="card animate d5">
            <div className="card-head">
              <span className="h2">Budget watch</span>
            </div>
            {budgets.slice(0, 2).map((b) => {
              const ratio = b.spent / b.limit;
              const cls = ratio >= 1 ? "over" : ratio >= 0.8 ? "warn" : "";
              return (
                <div className="budget" key={b.category}>
                  <div className="budget-top">
                    <span className="budget-name">
                      <span className="tick" style={{ background: b.color }} />
                      {b.category}
                    </span>
                    <span className="budget-fig">
                      <b>{num(b.spent)}</b> / {num(b.limit)}
                    </span>
                  </div>
                  <div className="track">
                    <div
                      className={`fill ${cls}`}
                      style={{ width: `${Math.min(ratio * 100, 100)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </AppShell>
  );
}
