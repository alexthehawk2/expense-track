"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  IconBudget,
  IconChart,
  IconDashboard,
  IconReceipt,
  IconSettings,
  IconTag,
} from "./icons";
import { reviewCount } from "@/lib/data";

const NAV = [
  { href: "/", label: "Dashboard", Icon: IconDashboard },
  { href: "/expenses", label: "Expenses", Icon: IconReceipt },
  { href: "/categories", label: "Categories", Icon: IconTag },
  { href: "/budgets", label: "Budgets", Icon: IconBudget },
  { href: "/analytics", label: "Analytics", Icon: IconChart },
  { href: "/settings", label: "Settings", Icon: IconSettings },
];

export default function Sidebar({ open }: { open: boolean }) {
  const pathname = usePathname();
  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <aside className={`sidebar${open ? " open" : ""}`}>
      <div className="brand">
        <div className="brand-mark">₹</div>
        <div>
          <div className="brand-name">Ledger</div>
          <div className="brand-sub">talk · track · total</div>
        </div>
      </div>

      <nav className="nav" aria-label="Primary">
        <div className="nav-label">Overview</div>
        {NAV.slice(0, 2).map(({ href, label, Icon }) => (
          <Link
            key={href}
            href={href}
            className={`nav-item${isActive(href) ? " active" : ""}`}
            aria-current={isActive(href) ? "page" : undefined}
          >
            <Icon />
            <span>{label}</span>
            {href === "/expenses" && reviewCount > 0 && (
              <span className="pill review" style={{ marginLeft: "auto" }}>
                {reviewCount} review
              </span>
            )}
          </Link>
        ))}
        <div className="nav-label">Manage</div>
        {NAV.slice(2).map(({ href, label, Icon }) => (
          <Link
            key={href}
            href={href}
            className={`nav-item${isActive(href) ? " active" : ""}`}
            aria-current={isActive(href) ? "page" : undefined}
          >
            <Icon />
            <span>{label}</span>
          </Link>
        ))}
      </nav>

      <div className="conn">
        <div className="conn-row">
          <span className="dot pulse" />
          <span>WhatsApp connected</span>
        </div>
        <div className="conn-meta">+91 ••••• 34567 · Twilio</div>
      </div>
    </aside>
  );
}
