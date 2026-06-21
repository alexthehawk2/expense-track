"use client";

import { useState, type FormEvent } from "react";
import AppShell from "@/components/AppShell";
import { DailyBars, DonutChart } from "@/components/charts";
import {
  budgets,
  byCategory,
  dailyBars,
  topMerchants,
  totalThisMonth,
} from "@/lib/data";
import type { ChatTurn } from "@/lib/types";
import { money, num, pct } from "@/lib/format";

const maxMerchant = Math.max(...topMerchants.map((m) => m.total));

/** Canned, data-grounded answers — mirrors how the backend phrases exact figures. */
function answer(question: string): string {
  const q = question.toLowerCase();
  if (/(dining|food|eat)/.test(q)) {
    const d = byCategory.find((c) => c.category === "Dining");
    const b = budgets.find((x) => x.category === "Dining");
    return `You've spent ${money(d?.total ?? 0)} on Dining this month${
      b ? ` — about ${pct(b.spent, b.limit)} of your ${money(b.limit)} budget.` : "."
    }`;
  }
  if (/(top|biggest|most|category)/.test(q)) {
    const t = byCategory[0];
    return `Your biggest category is ${t?.category} at ${money(t?.total ?? 0)}, ${pct(
      t?.total ?? 0,
      totalThisMonth,
    )} of everything you've spent this month.`;
  }
  if (/(merchant|where|store|shop)/.test(q)) {
    const m = topMerchants[0];
    return `You spend the most at ${m?.merchant} — ${money(m?.total ?? 0)} across ${m?.count} visit(s) this month.`;
  }
  return `You've spent ${money(totalThisMonth)} in total this month across ${byCategory.length} categories.`;
}

export default function AnalyticsPage() {
  const [draft, setDraft] = useState("");
  const [turns, setTurns] = useState<ChatTurn[]>([
    {
      from: "them",
      text: "Ask me anything about your spending — I answer with exact figures.",
      time: "now",
    },
  ]);

  function ask(e: FormEvent) {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setTurns((t) => [
      ...t,
      { from: "me", text, time: "now" },
      { from: "them", text: answer(text), time: "now" },
    ]);
    setDraft("");
  }

  return (
    <AppShell eyebrow="insights" title="Analytics">
      <section className="grid grid-2" style={{ alignItems: "start" }}>
        <div className="card">
          <div className="card-head">
            <span className="h2">Daily spend</span>
            <span className="eyebrow">last 14 days</span>
          </div>
          <DailyBars data={dailyBars} />
        </div>
        <div className="card">
          <div className="card-head">
            <span className="h2">Category split</span>
          </div>
          <DonutChart data={byCategory} size={168} />
          <div className="legend" style={{ marginTop: 16 }}>
            {byCategory.map((c) => (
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

      <section className="grid grid-2" style={{ marginTop: 18, alignItems: "start" }}>
        <div className="card">
          <div className="card-head">
            <span className="h2">Top merchants</span>
          </div>
          <div className="stack" style={{ gap: 14 }}>
            {topMerchants.map((m) => (
              <div key={m.merchant}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    marginBottom: 6,
                    fontSize: "0.9rem",
                  }}
                >
                  <span style={{ fontWeight: 600 }}>{m.merchant}</span>
                  <span className="amount" style={{ fontWeight: 700 }}>
                    ₹{num(m.total)}
                  </span>
                </div>
                <div className="track">
                  <div
                    className="fill"
                    style={{ width: `${(m.total / maxMerchant) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="card-head">
            <span className="h2">Ask your spending</span>
            <span className="pill method">exact figures</span>
          </div>
          <div className="chat" style={{ marginBottom: 14 }}>
            {turns.map((t, i) => (
              <div key={i} className={`bubble ${t.from}`}>
                {t.text}
              </div>
            ))}
          </div>
          <form onSubmit={ask} style={{ display: "flex", gap: 8 }}>
            <input
              className="input"
              placeholder="How much on dining this month?"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
            />
            <button className="btn btn-primary" type="submit">
              Ask
            </button>
          </form>
          <div className="help">
            Numbers come from SQL aggregation, not the model&apos;s arithmetic — so
            they&apos;re always exact.
          </div>
        </div>
      </section>
    </AppShell>
  );
}
