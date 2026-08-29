"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { api, type OrderDTO } from "@/lib/api";
import { formatRupiah } from "@/lib/format";
import { useCart } from "@/lib/store";

function delta(now: number, prev: number) {
  if (prev <= 0) return null;
  const pct = Math.round(((now - prev) / prev) * 100);
  return pct;
}

// e.g. "2026-08-29T21:33:00+07:00" → "21:33"
function fmtTime(iso: string) {
  return new Date(iso).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
}

function payLabel(p: string) {
  return p === "qris" ? "QRIS" : p.charAt(0).toUpperCase() + p.slice(1);
}

export default function DashboardPage() {
  const [data, setData] = useState<{
    omzet: number;
    count: number;
    omzet_yesterday: number;
    top_item: string;
  } | null>(null);
  const [status, setStatus] = useState<"loading" | "error" | "ready">("loading");
  const [orders, setOrders] = useState<OrderDTO[]>([]);
  const shiftOpen = useCart((s) => s.shiftOpen);

  useEffect(() => {
    api
      .ordersToday()
      .then((d) => {
        setData(d);
        setStatus("ready");
      })
      .catch(() => setStatus("error"));

    // Secondary fetch: today's recent orders for the live feed.
    api.listOrders().then((all) => {
      const today = new Date().toLocaleDateString("en-CA"); // "YYYY-MM-DD"
      setOrders(all.filter((o) => o.created_at.slice(0, 10) === today).slice(0, 5));
    }).catch(() => {});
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
          <>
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
                <p className={"mt-2 font-display text-2xl font-bold " + (shiftOpen ? "text-ok" : "text-brand-ink/40")}>
                  {shiftOpen ? "Buka" : "Tutup"}
                </p>
              </div>
            </div>

            {/* Live feed: 5 transaksi terakhir hari ini */}
            <div className="mt-4">
              <p className="mb-2 text-xs font-medium text-brand-ink/60">Transaksi Hari Ini</p>
              {orders.length === 0 ? (
                <p className="text-sm text-brand-ink/40">
                  {status === "loading" ? "…" : "Belum ada transaksi hari ini."}
                </p>
              ) : (
                <div className="elevate overflow-hidden rounded-lg bg-surface-2">
                  {orders.map((o, i) => (
                    <div
                      key={o.id}
                      className={
                        "flex items-center justify-between px-4 py-2.5 " +
                        (i < orders.length - 1 ? "border-b border-border/60" : "")
                      }
                    >
                      <div className="flex items-center gap-3">
                        <span className="tabular text-xs text-brand-ink/50">{fmtTime(o.created_at)}</span>
                        <span className="rounded bg-surface px-1.5 py-0.5 text-xs font-medium text-brand-ink/60">
                          {payLabel(o.payment)}
                        </span>
                        <span className="hidden text-xs text-brand-ink/40 sm:inline">#{o.id.slice(0, 8)}</span>
                      </div>
                      <span className="tabular text-sm font-bold text-brand">{formatRupiah(o.total)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </main>
    </AppShell>
  );
}
