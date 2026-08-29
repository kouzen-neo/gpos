"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Tooltip } from "recharts";
import { api } from "@/lib/api";

const HARI = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

export default function LaporanPage() {
  const [data, setData] = useState<{ hari: string; omzet: number }[]>([]);
  const [status, setStatus] = useState<"loading" | "error" | "ready">("loading");

  useEffect(() => {
    api
      .dailyReport()
      .then((rows) => {
        // rows: last 7 days, one per day, already ordered Sen..Min by date.
        setData(
          rows.map((r) => ({ hari: r.hari, omzet: r.omzet }))
        );
        setStatus("ready");
      })
      .catch(() => setStatus("error"));
  }, []);

  return (
    <AppShell>
      <main className="flex-1 p-3">
        <h1 className="mb-3 font-display text-xl font-bold">Laporan</h1>
        {status === "error" ? (
          <p className="py-16 text-center text-sm text-brand-ink/60">
            Gagal memuat. Backend (port 8080) menyala?
          </p>
        ) : (
          <div className="elevate rounded-lg bg-surface-2 p-4">
            <p className="mb-3 text-sm font-medium text-brand-ink/60">Omzet per Hari</p>
            <div className="chart-wrap">
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={data}>
                  <XAxis dataKey="hari" tick={{ fontSize: 12, fill: "#1f2a24" }} />
                  <YAxis tick={{ fontSize: 11, fill: "#1f2a24" }} width={48} />
                  <Tooltip
                    formatter={(v) => "Rp" + Number(v).toLocaleString("id-ID")}
                    contentStyle={{ borderRadius: 8, border: "1px solid #dad2c4" }}
                  />
                  <Bar dataKey="omzet" fill="#2f6b4f" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </main>
    </AppShell>
  );
}
