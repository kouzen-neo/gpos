"use client";

import { useEffect, useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { OrderDetailModal } from "@/components/OrderDetailModal";
import { TransactionTable } from "@/components/TransactionTable";
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Tooltip } from "recharts";
import { api, type OrderDTO } from "@/lib/api";
import { formatRupiah } from "@/lib/format";
import { Download, Search } from "lucide-react";

function formatShort(v: number) {
  if (v >= 1_000_000) {
    const s = (v / 1_000_000).toFixed(1).replace(".0", "");
    return `${s}jt`;
  }
  if (v >= 1_000) return `${Math.round(v / 1_000)}rb`;
  return String(v);
}

export default function LaporanPage() {
  const [chartData, setChartData] = useState<{ hari: string; omzet: number }[]>([]);
  const [orders, setOrders] = useState<OrderDTO[]>([]);
  const [status, setStatus] = useState<"loading" | "error" | "ready">("loading");
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

  // Filters
  const [period, setPeriod] = useState<"today" | "7days" | "all">("7days");
  const [payment, setPayment] = useState<string>("all");
  const [search, setSearch] = useState<string>("");

  useEffect(() => {
    Promise.all([api.dailyReport(), api.listOrders()])
      .then(([rows, list]) => {
        setChartData(rows.map((r) => ({ hari: r.hari, omzet: r.omzet })));
        setOrders(list);
        setStatus("ready");
      })
      .catch(() => setStatus("error"));
  }, []);

  const filteredOrders = useMemo(() => {
    const now = new Date();
    const todayStr = now.toLocaleDateString("en-CA");
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
      .toLocaleDateString("en-CA");

    return orders.filter((o) => {
      const orderDate = o.created_at.slice(0, 10);
      if (period === "today" && orderDate !== todayStr) return false;
      if (period === "7days" && orderDate < sevenDaysAgo) return false;
      if (payment !== "all" && o.payment.toLowerCase() !== payment) return false;
      if (search.trim()) {
        const q = search.toLowerCase().trim();
        const matchId = o.id.toLowerCase().includes(q);
        const matchNote = o.note.toLowerCase().includes(q);
        if (!matchId && !matchNote) return false;
      }
      return true;
    });
  }, [orders, period, payment, search]);

  const totalOmzet = useMemo(
    () => filteredOrders.reduce((sum, o) => sum + o.total, 0),
    [filteredOrders]
  );
  const totalCount = filteredOrders.length;
  const aov = totalCount > 0 ? Math.round(totalOmzet / totalCount) : 0;

  function handleExportCSV() {
    const headers = ["ID Order", "Tanggal", "Jam", "Metode Bayar", "Status", "Total Rp", "Catatan"];
    const rows = filteredOrders.map((o) => {
      const d = new Date(o.created_at);
      return [
        `"${o.id}"`,
        `"${d.toLocaleDateString("id-ID")}"`,
        `"${d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}"`,
        `"${o.payment}"`,
        `"${o.status}"`,
        o.total,
        `"${(o.note || "").replace(/"/g, '""')}"`,
      ].join(",");
    });
    const csvContent = "data:text/csv;charset=utf-8,\uFEFF" + [headers.join(","), ...rows].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `laporan-transaksi-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  return (
    <AppShell>
      <main className="flex-1 p-3">
        {/* Header & Export Button */}
        <div className="mb-3 flex items-center justify-between">
          <h1 className="font-display text-xl font-bold">Laporan Penjualan</h1>
          <button
            type="button"
            onClick={handleExportCSV}
            disabled={filteredOrders.length === 0}
            className="press flex items-center gap-1.5 rounded-lg bg-surface-2 px-3 py-2 text-xs font-semibold text-brand-ink hover:bg-border disabled:opacity-50"
          >
            <Download size={14} className="text-brand" />
            <span>Export CSV</span>
          </button>
        </div>

        {status === "error" ? (
          <p className="py-16 text-center text-sm text-brand-ink/60">
            Gagal memuat. Backend (port 8080) menyala?
          </p>
        ) : (
          <>
            {/* 3 Kartu Ringkasan Finansial Periode */}
            <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="elevate rounded-lg bg-surface-2 p-4">
                <p className="text-xs font-medium text-brand-ink/60">Total Omzet Periode</p>
                <p className="tabular mt-2 font-display text-2xl font-bold text-brand">
                  {status === "loading" ? "…" : formatRupiah(totalOmzet)}
                </p>
              </div>
              <div className="elevate rounded-lg bg-surface-2 p-4">
                <p className="text-xs font-medium text-brand-ink/60">Total Transaksi</p>
                <p className="tabular mt-2 font-display text-2xl font-bold text-brand-ink">
                  {status === "loading" ? "…" : totalCount}
                </p>
              </div>
              <div className="elevate rounded-lg bg-surface-2 p-4">
                <p className="text-xs font-medium text-brand-ink/60">Rata-rata Transaksi (AOV)</p>
                <p className="tabular mt-2 font-display text-2xl font-bold text-brand-ink">
                  {status === "loading" ? "…" : formatRupiah(aov)}
                </p>
              </div>
            </div>

            {/* Grafik Omzet Harian */}
            <div className="mb-4 elevate rounded-lg bg-surface-2 p-4">
              <p className="mb-3 text-sm font-medium text-brand-ink/60">Omzet per Hari (7 Hari Terakhir)</p>
              <div className="chart-wrap">
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={chartData}>
                    <XAxis dataKey="hari" tick={{ fontSize: 12, fill: "#1f2a24" }} />
                    <YAxis
                      tick={{ fontSize: 11, fill: "#1f2a24" }}
                      width={52}
                      tickFormatter={formatShort}
                    />
                    <Tooltip
                      formatter={(v) => [formatRupiah(Number(v)), "Omzet"]}
                      contentStyle={{
                        borderRadius: 8,
                        border: "1px solid #dad2c4",
                        background: "#f7f4ee",
                      }}
                      labelStyle={{ fontWeight: 600 }}
                    />
                    <Bar dataKey="omzet" fill="#2f6b4f" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Bilah Filter & Pencarian */}
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                {/* Filter Periode */}
                <div className="flex rounded-md bg-surface-2 p-0.5">
                  <button
                    type="button"
                    onClick={() => setPeriod("today")}
                    className={
                      "press rounded px-2.5 py-1 text-xs font-semibold " +
                      (period === "today" ? "bg-brand text-surface" : "text-brand-ink/70")
                    }
                  >
                    Hari Ini
                  </button>
                  <button
                    type="button"
                    onClick={() => setPeriod("7days")}
                    className={
                      "press rounded px-2.5 py-1 text-xs font-semibold " +
                      (period === "7days" ? "bg-brand text-surface" : "text-brand-ink/70")
                    }
                  >
                    7 Hari
                  </button>
                  <button
                    type="button"
                    onClick={() => setPeriod("all")}
                    className={
                      "press rounded px-2.5 py-1 text-xs font-semibold " +
                      (period === "all" ? "bg-brand text-surface" : "text-brand-ink/70")
                    }
                  >
                    Semua
                  </button>
                </div>

                {/* Filter Metode Bayar */}
                <div className="flex rounded-md bg-surface-2 p-0.5">
                  {["all", "tunai", "qris", "transfer"].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setPayment(m)}
                      className={
                        "press rounded px-2.5 py-1 text-xs font-semibold uppercase " +
                        (payment === m ? "bg-brand text-surface" : "text-brand-ink/70")
                      }
                    >
                      {m === "all" ? "Semua Bayar" : m}
                    </button>
                  ))}
                </div>
              </div>

              {/* Pencarian */}
              <div className="relative w-full sm:w-64">
                <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-brand-ink/40" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari ID order / catatan…"
                  className="w-full rounded-md bg-surface-2 pl-8 pr-3 py-1.5 text-xs outline-none placeholder:text-brand-ink/40"
                />
              </div>
            </div>

            {/* Tabel Riwayat Transaksi */}
            <TransactionTable
              orders={filteredOrders}
              onSelectOrder={(id) => setSelectedOrderId(id)}
            />
          </>
        )}
      </main>

      {/* Modal Detail Order saat baris diklik */}
      {selectedOrderId && (
        <OrderDetailModal
          orderId={selectedOrderId}
          onClose={() => setSelectedOrderId(null)}
        />
      )}
    </AppShell>
  );
}
