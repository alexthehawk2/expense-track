"use client";

import { useState } from "react";
import AppShell from "@/components/AppShell";
import { IconPlus } from "@/components/icons";
import { budgets, categories } from "@/lib/data";
import { money, num, pct } from "@/lib/format";

export default function BudgetsPage() {
  const [amount, setAmount] = useState("");
  const totalSpent = budgets.reduce((s, b) => s + b.spent, 0);
  const totalLimit = budgets.reduce((s, b) => s + b.limit, 0);

  return (
    <AppShell eyebrow="stay on track" title="Budgets">
      <section className="grid grid-2" style={{ alignItems: "start" }}>
        <div className="card">
          <div className="card-head">
            <span className="h2">Monthly budgets</span>
            <span className="eyebrow">
              {money(totalSpent, "INR", true)} of {money(totalLimit, "INR", true)}
            </span>
          </div>

          {budgets.map((b) => {
            const ratio = b.spent / b.limit;
            const over = b.spent > b.limit;
            const cls = over ? "over" : ratio >= 0.8 ? "warn" : "";
            const remaining = b.limit - b.spent;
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
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    marginTop: 7,
                    fontSize: "0.78rem",
                  }}
                >
                  <span className="muted">{pct(b.spent, b.limit)} used</span>
                  <span
                    style={{
                      fontFamily: "var(--font-mono)",
                      fontWeight: 600,
                      color: over ? "var(--danger)" : "var(--brand)",
                    }}
                  >
                    {over
                      ? `over by ₹${num(Math.abs(remaining))}`
                      : `₹${num(remaining)} left`}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="stack">
          <div className="card">
            <div className="card-head">
              <span className="h2">Set a budget</span>
            </div>
            <div className="field">
              <label htmlFor="b-cat">Category</label>
              <select id="b-cat" className="select">
                {categories.map((c) => (
                  <option key={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="b-amt">Monthly limit (₹)</label>
              <input
                id="b-amt"
                className="input mono"
                inputMode="numeric"
                placeholder="5000"
                value={amount}
                onChange={(e) => setAmount(e.target.value.replace(/[^0-9]/g, ""))}
              />
            </div>
            <button className="btn btn-primary" style={{ width: "100%" }}>
              <IconPlus /> Save budget
            </button>
          </div>

          <div className="hint">
            When a category crosses 80% of its limit, the bot pings you on
            WhatsApp — so you hear about it before the month closes.
          </div>
        </div>
      </section>
    </AppShell>
  );
}
