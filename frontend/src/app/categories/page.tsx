"use client";

import { useState } from "react";
import AppShell from "@/components/AppShell";
import { IconPlus } from "@/components/icons";
import { categories, expenses } from "@/lib/data";
import { money, num } from "@/lib/format";

const PRESET = ["#1c6b47", "#e2613b", "#c99a2e", "#2a8c8c", "#7c5c8a", "#46618f"];

function stats(name: string) {
  const items = expenses.filter((e) => e.category === name);
  return { count: items.length, total: items.reduce((s, e) => s + e.amount, 0) };
}

export default function CategoriesPage() {
  const [name, setName] = useState("");
  const [color, setColor] = useState(PRESET[1]);

  const ranked = [...categories]
    .map((c) => ({ ...c, ...stats(c.name) }))
    .sort((a, b) => b.total - a.total);

  return (
    <AppShell eyebrow="organize" title="Categories">
      <section className="grid grid-2" style={{ alignItems: "start" }}>
        <div className="grid grid-3" style={{ gridTemplateColumns: "repeat(2, 1fr)" }}>
          {ranked.map((c) => (
            <div className="cat-card" key={c.id}>
              <div className="cat-swatch" style={{ background: c.color }}>
                {c.icon}
              </div>
              <div style={{ minWidth: 0 }}>
                <div className="n">{c.name}</div>
                <div className="s">
                  {c.count} txns · ₹{num(c.total)}
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="card">
          <div className="card-head">
            <span className="h2">New category</span>
          </div>
          <p className="muted" style={{ fontSize: "0.88rem", marginBottom: 16 }}>
            Categories are created automatically when the bot meets a new kind of
            spending — but you can add your own here.
          </p>
          <div className="field">
            <label htmlFor="cat-name">Name</label>
            <input
              id="cat-name"
              className="input"
              placeholder="e.g. Health"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="field">
            <label>Color</label>
            <div style={{ display: "flex", gap: 10 }}>
              {PRESET.map((p) => (
                <button
                  key={p}
                  onClick={() => setColor(p)}
                  aria-label={`Choose color ${p}`}
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: 8,
                    background: p,
                    border:
                      color === p
                        ? "2px solid var(--ink)"
                        : "2px solid transparent",
                    boxShadow: "0 0 0 1px var(--line)",
                  }}
                />
              ))}
            </div>
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              marginTop: 8,
            }}
          >
            <span className="cat-chip">
              <span className="tick" style={{ background: color }} />
              {name || "Preview"}
            </span>
            <button className="btn btn-primary btn-sm" style={{ marginLeft: "auto" }}>
              <IconPlus /> Add category
            </button>
          </div>
        </div>
      </section>

      <div className="muted" style={{ marginTop: 16, fontSize: "0.85rem" }}>
        Tip: merge two categories from any card&apos;s menu — the bot relearns the
        merged name on the next message.
      </div>
    </AppShell>
  );
}
