"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { api } from "@/lib/api";
import { formatRupiah } from "@/lib/format";

function delta(now: number, prev: number) {
  if (prev <= 0) return null;
  const pct = Math.round(((now - prev) / prev) * 100);
  return pct;
}

export default function DashboardPage() {
  const [data, setData] = useState<{
    omzet: number;
    count: number;
    omzet_yesterday: number;
    top_item: string;
  } | null>(null);
  const [status, setStatus] = useState<"loading" | "error" | "ready">("loading");

  useEffect(() => {
    api
      .ordersToday()
      .then((d) => {
        setData(d);
        setStatus("ready");
      })
      .catch(() => setStatus("error"));
  }, []);

  const d = data ?? { omzet: 0, count: 0, omzet_yesterday: 0, top_item: "-" };
  const pct = delta(d.omzet, d.omzet_yesterday);

  return (
    <AppShell>
      <main className="flex-1 p-3">
        <h1 className="mb-3 font-display text-xl font-bold">Dashboard</h1>
        {status === "error" ? (
          <p className="py-16 text-center text-sm text-brand-ink/60">
            Gagal memuat. Backend (port 8080) menyala?
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="elevate rounded-lg bg-surface-2 p-4">
              <p className="text-xs font-medium text-brand-ink/60">Omzet Hari Ini</p>
              <p className="tabular mt-2 font-display text-2xl font-bold text-brand">
                {status === "loading" ? "…" : formatRupiah(d.omzet)}
              </p>
              {pct !== null && (
                <p
                  className={
                    "mt-1 text-xs font-medium " +
                    (pct >= 0 ? "text-ok" : "text-error")
                  }
                >
                  {pct >= 0 ? "▲" : "▼"} {Math.abs(pct)}% vs kemarin
                </p>
              )}
            </div>
            <div className="elevate rounded-lg bg-surface-2 p-4">
              <p className="text-xs font-medium text-brand-ink/60">Order</p>
              <p className="tabular mt-2 font-display text-2xl font-bold text-brand-ink">
                {status === "loading" ? "…" : d.count}
              </p>
            </div>
            <div className="elevate rounded-lg bg-surface-2 p-4">
              <p className="text-xs font-medium text-brand-ink/60">Item Terlaris</p>
              <p className="mt-2 font-display text-2xl font-bold text-brand-ink">
                {status === "loading" ? "…" : d.top_item}
              </p>
            </div>
            <div className="elevate rounded-lg bg-surface-2 p-4">
              <p className="text-xs font-medium text-brand-ink/60">Shift</p>
              <p className="mt-2 font-display text-2xl font-bold text-ok">Buka</p>
            </div>
          </div>
        )}
      </main>
    </AppShell>
  );
}
