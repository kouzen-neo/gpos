"use client";

import { AppShell } from "@/components/AppShell";
import { EmptyState } from "@/components/EmptyState";
import { PackageOpen } from "lucide-react";
import { items, categories } from "@/lib/mock-data";
import { formatRupiah } from "@/lib/format";

export default function ItemPage() {
  return (
    <AppShell>
      <main className="flex-1 p-3">
        <div className="mb-3 flex items-center justify-between">
          <h1 className="font-display text-xl font-bold">Katalog Item</h1>
          <button className="motion min-h-[44px] rounded-lg bg-accent px-4 text-sm font-semibold text-surface">
            + Item Baru
          </button>
        </div>

        {items.length === 0 ? (
          <EmptyState title="Belum ada item" hint="Tambah item lewat tombol di atas." icon={<PackageOpen size={32} />} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-brand-ink/60">
                <tr className="border-b border-border">
                  <th className="py-2 pr-4">Nama</th>
                  <th className="py-2 pr-4">Kategori</th>
                  <th className="py-2 pr-4">Satuan</th>
                  <th className="py-2 pr-4 text-right">Harga</th>
                </tr>
              </thead>
              <tbody>
                {items.map((i) => {
                  const cat = categories.find((c) => c.id === i.categoryId);
                  return (
                    <tr key={i.id} className="border-b border-border/60">
                      <td className="py-2 pr-4 font-medium">{i.name}</td>
                      <td className="py-2 pr-4">{cat?.name}</td>
                      <td className="py-2 pr-4 uppercase">{i.unit}</td>
                      <td className="tabular py-2 pr-4 text-right font-semibold text-brand">
                        {formatRupiah(i.price)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </AppShell>
  );
}
