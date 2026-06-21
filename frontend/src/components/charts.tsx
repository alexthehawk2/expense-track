"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { CategorySlice, DailyPoint } from "@/lib/types";
import { money, shortDate, axisShort } from "@/lib/format";

const AXIS = "#8a958d";
const GRID = "#e4e0d4";

function TipBox({ label, value }: { label: string; value: string }) {
  return (
    <div
      style={{
        background: "#14241c",
        color: "#eaf1ec",
        padding: "8px 11px",
        borderRadius: 9,
        fontSize: 12,
        boxShadow: "0 8px 24px rgba(20,36,28,.25)",
      }}
    >
      <div style={{ opacity: 0.7, marginBottom: 2 }}>{label}</div>
      <div
        style={{ fontFamily: "var(--font-mono)", fontWeight: 700, fontSize: 14 }}
      >
        {value}
      </div>
    </div>
  );
}

export function DonutChart({
  data,
  size = 200,
}: {
  data: CategorySlice[];
  size?: number;
}) {
  return (
    <div style={{ width: "100%", height: size }}>
      <ResponsiveContainer>
        <PieChart>
          <Pie
            data={data}
            dataKey="total"
            nameKey="category"
            innerRadius="62%"
            outerRadius="100%"
            paddingAngle={2}
            stroke="none"
            isAnimationActive={false}
          >
            {data.map((d) => (
              <Cell key={d.category} fill={d.color} />
            ))}
          </Pie>
          <Tooltip
            content={({ active, payload }) =>
              active && payload && payload[0] ? (
                <TipBox
                  label={String(payload[0].name)}
                  value={money(Number(payload[0].value), "INR")}
                />
              ) : null
            }
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

export function TrendArea({ data }: { data: DailyPoint[] }) {
  return (
    <div style={{ width: "100%", height: 230 }}>
      <ResponsiveContainer>
        <AreaChart data={data} margin={{ top: 8, right: 6, bottom: 0, left: -8 }}>
          <defs>
            <linearGradient id="grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1c6b47" stopOpacity={0.22} />
              <stop offset="100%" stopColor="#1c6b47" stopOpacity={0} />
            </linearGradient>
          </defs>
          <XAxis
            dataKey="date"
            tickFormatter={(d) => shortDate(d)}
            tick={{ fill: AXIS, fontSize: 11 }}
            axisLine={{ stroke: GRID }}
            tickLine={false}
            minTickGap={28}
          />
          <YAxis
            tickFormatter={(v) => axisShort(Number(v))}
            tick={{ fill: AXIS, fontSize: 11, fontFamily: "var(--font-mono)" }}
            axisLine={false}
            tickLine={false}
            width={48}
          />
          <Tooltip
            content={({ active, payload, label }) =>
              active && payload && payload[0] ? (
                <TipBox
                  label={shortDate(String(label))}
                  value={money(Number(payload[0].value), "INR")}
                />
              ) : null
            }
          />
          <Area
            type="monotone"
            dataKey="total"
            stroke="#1c6b47"
            strokeWidth={2.5}
            fill="url(#grad)"
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function DailyBars({ data }: { data: DailyPoint[] }) {
  return (
    <div style={{ width: "100%", height: 220 }}>
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 8, right: 6, bottom: 0, left: -8 }}>
          <XAxis
            dataKey="date"
            tickFormatter={(d) => shortDate(d)}
            tick={{ fill: AXIS, fontSize: 11 }}
            axisLine={{ stroke: GRID }}
            tickLine={false}
            minTickGap={16}
          />
          <YAxis
            tickFormatter={(v) => axisShort(Number(v))}
            tick={{ fill: AXIS, fontSize: 11, fontFamily: "var(--font-mono)" }}
            axisLine={false}
            tickLine={false}
            width={48}
          />
          <Tooltip
            cursor={{ fill: "rgba(20,36,28,.05)" }}
            content={({ active, payload, label }) =>
              active && payload && payload[0] ? (
                <TipBox
                  label={shortDate(String(label))}
                  value={money(Number(payload[0].value), "INR")}
                />
              ) : null
            }
          />
          <Bar dataKey="total" fill="#1c6b47" radius={[5, 5, 0, 0]} maxBarSize={26} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
