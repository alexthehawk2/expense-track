"use client";

import { useState, type ReactNode } from "react";
import Sidebar from "./Sidebar";
import { IconMenu } from "./icons";

const RANGES = ["This month", "30 days", "This year"];

export default function AppShell({
  eyebrow,
  title,
  actions,
  children,
}: {
  eyebrow: string;
  title: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [range, setRange] = useState(0);

  return (
    <div className="app-shell">
      <Sidebar open={open} />
      <div className="main">
        <header className="topbar">
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <button
              className="btn btn-ghost btn-sm menu-btn"
              style={{ display: "none", padding: 8 }}
              onClick={() => setOpen((v) => !v)}
              aria-label="Toggle navigation"
            >
              <IconMenu />
            </button>
            <div className="topbar-titles">
              <div className="eyebrow">{eyebrow}</div>
              <h1 className="h1">{title}</h1>
            </div>
          </div>
          <div className="topbar-actions">
            <div className="range" role="group" aria-label="Date range">
              {RANGES.map((r, i) => (
                <button
                  key={r}
                  className={i === range ? "on" : ""}
                  onClick={() => setRange(i)}
                >
                  {r}
                </button>
              ))}
            </div>
            {actions}
            <div className="avatar" title="Demo account">
              D
            </div>
          </div>
        </header>
        <main className="page">{children}</main>
      </div>
    </div>
  );
}
