"use client";

import { AppShell } from "@/components/AppShell";
import { formatRupiahCompact } from "@/lib/format";

// Dashboard: dense summary cards (not a marketing hero — DESIGN.md: apps are dense).
export default function DashboardPage() {
  const cards = [
    { label: "Omzet Hari Ini", value: formatRupiahCompact(486000), tone: "brand" },
    { label: "Order", value: "23", tone: "ink" },
    { label: "Item Terlaris", value: "Kopi Susu", tone: "ink" },
    { label: "Shift", value: "Buka", tone: "ok" },
  ] as const;

  return (
    <AppShell>
      <main className="flex-1 p-3">
        <h1 className="mb-3 font-display text-xl font-bold">Dashboard</h1>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {cards.map((c) => (
            <div key={c.label} className="elevate rounded-lg bg-surface-2 p-4">
              <p className="text-xs font-medium text-brand-ink/60">{c.label}</p>
              <p
                className={
                  "tabular mt-2 font-display text-2xl font-bold " +
                  (c.tone === "brand"
                    ? "text-brand"
                    : c.tone === "ok"
                      ? "text-ok"
                      : "text-brand-ink")
                }
              >
                {c.value}
              </p>
            </div>
          ))}
        </div>
      </main>
    </AppShell>
  );
}
