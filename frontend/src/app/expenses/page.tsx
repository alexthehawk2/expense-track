"use client";

import { useMemo, useState } from "react";
import AppShell from "@/components/AppShell";
import { IconPlus, IconSearch, IconTrash } from "@/components/icons";
import { categories, expenses as ALL } from "@/lib/data";
import { money, num, shortDate } from "@/lib/format";

export default function ExpensesPage() {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [reviewOnly, setReviewOnly] = useState(false);

  const rows = useMemo(() => {
    return ALL.filter((e) => {
      if (reviewOnly && !e.needsReview) return false;
      if (cat !== "all" && e.category !== cat) return false;
      if (q) {
        const hay = `${e.merchant ?? ""} ${e.category} ${e.rawMessage ?? ""}`.toLowerCase();
        if (!hay.includes(q.toLowerCase())) return false;
      }
      return true;
    });
  }, [q, cat, reviewOnly]);

  const total = rows.reduce((s, e) => s + e.amount, 0);
  const reviewCount = ALL.filter((e) => e.needsReview).length;

  return (
    <AppShell
      eyebrow="ledger"
      title="Expenses"
      actions={
        <button className="btn btn-accent btn-sm">
          <IconPlus /> Add expense
        </button>
      }
    >
      {reviewCount > 0 && (
        <div className="hint" style={{ marginBottom: 18 }}>
          <span>
            {reviewCount} {reviewCount === 1 ? "entry needs" : "entries need"} a
            quick look — the parser wasn&apos;t fully sure. Confirm or correct them
            below.
          </span>
          <button
            className="btn btn-ghost btn-sm"
            style={{ marginLeft: "auto" }}
            onClick={() => setReviewOnly((v) => !v)}
          >
            {reviewOnly ? "Show all" : "Review now"}
          </button>
        </div>
      )}

      <div className="card">
        <div
          className="card-head"
          style={{ flexWrap: "wrap", gap: 12, marginBottom: 18 }}
        >
          <div
            className="range"
            style={{ flex: 1, minWidth: 220, maxWidth: 360, padding: "0 12px" }}
          >
            <IconSearch
              width={18}
              height={18}
              style={{ color: "var(--text-faint)" }}
            />
            <input
              className="input"
              placeholder="Search merchant, note, category…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              style={{ border: 0, background: "transparent", boxShadow: "none" }}
            />
          </div>
          <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
            <select
              className="select"
              value={cat}
              onChange={(e) => setCat(e.target.value)}
              style={{ width: "auto" }}
            >
              <option value="all">All categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
            <span className="muted" style={{ fontSize: "0.85rem", whiteSpace: "nowrap" }}>
              {rows.length} · <b className="amount">{money(total, "INR", true)}</b>
            </span>
          </div>
        </div>

        <div className="table-wrap">
          <table className="ledger">
            <thead>
              <tr>
                <th>Date</th>
                <th>Merchant &amp; message</th>
                <th>Category</th>
                <th>Method</th>
                <th className="num">Amount</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map((e) => (
                <tr key={e.id}>
                  <td className="amount" style={{ color: "var(--text-soft)", whiteSpace: "nowrap" }}>
                    {shortDate(e.spentAt)}
                  </td>
                  <td>
                    <div className="td-merchant">{e.merchant ?? "—"}</div>
                    {e.rawMessage && (
                      <div className="td-raw">&ldquo;{e.rawMessage}&rdquo;</div>
                    )}
                  </td>
                  <td>
                    <span className="cat-chip">
                      <span className="tick" style={{ background: e.categoryColor }} />
                      {e.category}
                    </span>
                  </td>
                  <td>
                    {e.paymentMethod && (
                      <span className="pill method">{e.paymentMethod}</span>
                    )}
                  </td>
                  <td className="num cell-amt">
                    {num(e.amount)}
                    {e.needsReview && (
                      <div>
                        <span className="pill review">review</span>
                      </div>
                    )}
                  </td>
                  <td className="num">
                    <button
                      className="btn btn-ghost btn-sm"
                      style={{ padding: 7 }}
                      aria-label={`Delete expense at ${e.merchant ?? e.category}`}
                    >
                      <IconTrash />
                    </button>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={6} style={{ textAlign: "center", padding: 40 }}>
                    <span className="muted">
                      No expenses match. Try clearing the filters.
                    </span>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}
