"use client";

import { useState } from "react";
import AppShell from "@/components/AppShell";
import { IconBolt, IconCheck } from "@/components/icons";

const MODELS: Record<string, string[]> = {
  anthropic: [
    "claude-3-5-sonnet-latest",
    "claude-3-5-haiku-latest",
    "claude-3-opus-latest",
  ],
  gemini: ["gemini-2.5-flash", "gemini-2.5-pro", "gemini-flash-latest"],
};

type TestState = "idle" | "testing" | "ok" | "fail";

export default function SettingsPage() {
  const [provider, setProvider] = useState<"anthropic" | "gemini">("anthropic");
  const [model, setModel] = useState(MODELS.anthropic[0]);
  const [key, setKey] = useState("");
  const [test, setTest] = useState<TestState>("idle");

  function pick(p: "anthropic" | "gemini") {
    setProvider(p);
    setModel(MODELS[p][0] as string);
    setTest("idle");
  }

  function runTest() {
    if (!key) {
      setTest("fail");
      return;
    }
    setTest("testing");
    setTimeout(() => setTest(key.length > 12 ? "ok" : "fail"), 900);
  }

  return (
    <AppShell eyebrow="configuration" title="Settings">
      <section className="grid grid-2" style={{ alignItems: "start" }}>
        <div className="stack">
          {/* BYOK */}
          <div className="card">
            <div className="card-head">
              <span className="h2">
                <IconBolt width={18} height={18} style={{ color: "var(--gold)" }} />
                AI provider
              </span>
              <span className="pill method">bring your own key</span>
            </div>
            <p className="muted" style={{ fontSize: "0.88rem", marginBottom: 16 }}>
              Your key is encrypted before it&apos;s stored and never shown again.
              Ledger only uses it to parse your messages and phrase answers.
            </p>

            <div className="field">
              <label>Provider</label>
              <div className="range" style={{ display: "inline-flex" }}>
                <button
                  className={provider === "anthropic" ? "on" : ""}
                  onClick={() => pick("anthropic")}
                >
                  Claude
                </button>
                <button
                  className={provider === "gemini" ? "on" : ""}
                  onClick={() => pick("gemini")}
                >
                  Gemini
                </button>
              </div>
            </div>

            <div className="field">
              <label htmlFor="model">Model</label>
              <select
                id="model"
                className="select"
                value={model}
                onChange={(e) => setModel(e.target.value)}
              >
                {MODELS[provider]?.map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="key">
                {provider === "anthropic" ? "Anthropic" : "Google AI"} API key
              </label>
              <input
                id="key"
                className="input mono"
                type="password"
                placeholder={provider === "anthropic" ? "sk-ant-…" : "AIza…"}
                value={key}
                onChange={(e) => {
                  setKey(e.target.value);
                  setTest("idle");
                }}
              />
              <div className="help">Stored encrypted with AES-256-GCM.</div>
            </div>

            <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
              <button className="btn btn-ghost" onClick={runTest}>
                {test === "testing" ? "Testing…" : "Test connection"}
              </button>
              <button className="btn btn-primary">Save key</button>
              {test === "ok" && (
                <span className="delta down">
                  <IconCheck width={14} height={14} /> connected
                </span>
              )}
              {test === "fail" && (
                <span className="delta up">key looks invalid</span>
              )}
            </div>
          </div>

          {/* WhatsApp */}
          <div className="card">
            <div className="card-head">
              <span className="h2">WhatsApp number</span>
              <span className="delta down">
                <span className="dot" style={{ background: "var(--brand)" }} />
                connected
              </span>
            </div>
            <div className="field">
              <label>Provider</label>
              <select className="select" defaultValue="twilio">
                <option value="twilio">Twilio (sandbox / number)</option>
                <option value="meta">Meta WhatsApp Cloud API</option>
              </select>
            </div>
            <div className="field" style={{ marginBottom: 0 }}>
              <label htmlFor="allow">Allowed senders</label>
              <input
                id="allow"
                className="input mono"
                defaultValue="+91 98765 34567"
              />
              <div className="help">
                Only these numbers can log expenses — everything else is ignored.
              </div>
            </div>
          </div>
        </div>

        <div className="stack">
          <div className="card">
            <div className="card-head">
              <span className="h2">Account</span>
            </div>
            <div className="field">
              <label htmlFor="cur">Base currency</label>
              <select id="cur" className="select" defaultValue="INR">
                <option>INR</option>
                <option>USD</option>
                <option>EUR</option>
                <option>GBP</option>
              </select>
            </div>
            <div className="field" style={{ marginBottom: 0 }}>
              <label htmlFor="tz">Timezone</label>
              <select id="tz" className="select" defaultValue="Asia/Kolkata">
                <option>Asia/Kolkata</option>
                <option>UTC</option>
                <option>America/New_York</option>
              </select>
            </div>
          </div>

          <div className="card">
            <div className="card-head">
              <span className="h2">Your data</span>
            </div>
            <p className="muted" style={{ fontSize: "0.88rem", marginBottom: 14 }}>
              Export everything as CSV or JSON at any time. Deleting is permanent.
            </p>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <button className="btn btn-ghost btn-sm">Export CSV</button>
              <button className="btn btn-ghost btn-sm">Export JSON</button>
              <button
                className="btn btn-sm"
                style={{
                  marginLeft: "auto",
                  color: "var(--danger)",
                  border: "1px solid var(--danger)",
                  background: "transparent",
                }}
              >
                Delete all data
              </button>
            </div>
          </div>
        </div>
      </section>
    </AppShell>
  );
}
