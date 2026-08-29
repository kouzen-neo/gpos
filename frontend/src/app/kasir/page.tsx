"use client";

import { useEffect, useState } from "react";
import { ShoppingCart } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { ItemGrid } from "@/components/ItemGrid";
import { CartSheet } from "@/components/CartSheet";
import { EmptyState } from "@/components/EmptyState";
import { api, type ItemDTO, type CategoryDTO } from "@/lib/api";
import { useCart } from "@/lib/store";

export default function KasirPage() {
  const [items, setItems] = useState<ItemDTO[]>([]);
  const [cats, setCats] = useState<CategoryDTO[]>([]);
  const [cat, setCat] = useState<string>("all");
  const [sheet, setSheet] = useState(false);
  const [status, setStatus] = useState<"loading" | "error" | "ready">("loading");
  const add = useCart((s) => s.add);
  const count = useCart((s) => s.lines.reduce((n, l) => n + l.qty, 0));

  useEffect(() => {
    Promise.all([api.listItems(), api.listCategories()])
      .then(([data, c]) => {
        setItems(data);
        setCats(c);
        setStatus("ready");
      })
      .catch(() => setStatus("error"));
  }, []);

  const visible =
    cat === "all" ? items : items.filter((i) => i.category_id === cat);
  const sorted = [...visible].sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned));

  // Categories that actually have items and aren't the catch-all bucket.
  const catIds = Array.from(
    new Set(items.map((i) => i.category_id).filter((c) => c !== "uncategorized"))
  );

  if (status === "loading") {
    return (
      <AppShell>
        <main className="flex-1 p-3">
          <p className="py-16 text-center text-sm text-brand-ink/60">Memuat katalog…</p>
        </main>
      </AppShell>
    );
  }

  if (status === "error") {
    return (
      <AppShell>
        <main className="flex-1 p-3">
          <EmptyState
            title="Gagal memuat katalog"
            hint="Pastikan backend gPOS (port 8080) menyala."
          />
        </main>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="flex flex-1 min-h-0 min-w-0 overflow-hidden">
        <main className="flex-1 min-w-0 p-3 pb-28 lg:pb-3">
          <div className="mb-3 flex gap-2 overflow-x-auto px-0.5 pb-1 pr-3">
            <Tab active={cat === "all"} onClick={() => setCat("all")}>
              Semua
            </Tab>
            {catIds.map((id) => (
              <Tab key={id} active={cat === id} onClick={() => setCat(id)}>
                {cats.find((c) => c.id === id)?.name ?? id}
              </Tab>
            ))}
          </div>

          {items.length === 0 ? (
            <EmptyState title="Belum ada item" hint="Tambah di menu Item." />
          ) : (
            <ItemGrid
              items={sorted}
              onPick={(it) =>
                add({
                  itemId: it.id,
                  name: it.name,
                  unit: it.unit,
                  unitPrice: it.price,
                })
              }
            />
          )}
        </main>

        <CartSheet open={sheet} onClose={() => setSheet(false)} onCheckout={() => setSheet(false)} />
      </div>

      <button
        onClick={() => setSheet(true)}
        className="press motion fixed bottom-16 right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-accent font-semibold text-surface shadow-lg lg:hidden"
      >
        <ShoppingCart size={20} />
        <span className="tabular">{count}</span>
      </button>
    </AppShell>
  );
}

function Tab({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={
        "press motion shrink-0 rounded-lg px-4 py-2 text-sm font-semibold " +
        (active ? "bg-brand text-surface" : "bg-surface-2 text-brand-ink hover:bg-border")
      }
    >
      {children}
    </button>
  );
}
