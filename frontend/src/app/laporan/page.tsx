"use client";

import { AppShell } from "@/components/AppShell";
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Tooltip } from "recharts";

const data = [
  { hari: "Sen", omzet: 320000 },
  { hari: "Sel", omzet: 410000 },
  { hari: "Rab", omzet: 365000 },
  { hari: "Kam", omzet: 480000 },
  { hari: "Jum", omzet: 620000 },
  { hari: "Sab", omzet: 710000 },
  { hari: "Min", omzet: 540000 },
];

export default function LaporanPage() {
  return (
    <AppShell>
      <main className="flex-1 p-3">
        <h1 className="mb-3 font-display text-xl font-bold">Laporan</h1>
        <div className="elevate rounded-lg bg-surface-2 p-4">
          <p className="mb-3 text-sm font-medium text-brand-ink/60">Omzet 7 Hari</p>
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
      </main>
    </AppShell>
  );
}
