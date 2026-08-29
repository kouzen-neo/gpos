"use client";

import { useState } from "react";
import { ShoppingCart } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { ItemGrid } from "@/components/ItemGrid";
import { CartSheet } from "@/components/CartSheet";
import { items, categories, type Item } from "@/lib/mock-data";
import { useCart } from "@/lib/store";

export default function KasirPage() {
  const [cat, setCat] = useState<string>("all");
  const [sheet, setSheet] = useState(false);
  const add = useCart((s) => s.add);
  const count = useCart((s) => s.lines.reduce((n, l) => n + l.qty, 0));

  const visible = cat === "all" ? items : items.filter((i) => i.categoryId === cat);
  // Pinned first — kasir paling sering ketuk ini (AGENTS.md: no extra abstraction).
  const sorted = [...visible].sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned));

  return (
    <AppShell>
      <div className="flex flex-1 min-h-0 min-w-0 overflow-hidden">
        <main className="flex-1 min-w-0 p-3 pb-28 lg:pb-3">
          <div className="mb-3 flex gap-2 overflow-x-auto px-0.5 pb-1 pr-3">
            <Tab active={cat === "all"} onClick={() => setCat("all")}>
              Semua
            </Tab>
            {categories.map((c) => (
              <Tab key={c.id} active={cat === c.id} onClick={() => setCat(c.id)}>
                {c.name}
              </Tab>
            ))}
          </div>
          <ItemGrid items={sorted} onPick={(item: Item) => add(item)} />
        </main>

        <CartSheet open={sheet} onClose={() => setSheet(false)} onCheckout={() => setSheet(false)} />
      </div>

      <button
        onClick={() => setSheet(true)}
        className="motion fixed bottom-16 right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-accent font-semibold text-surface shadow-lg lg:hidden"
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
        "motion shrink-0 rounded-lg px-4 py-2 text-sm font-semibold " +
        (active ? "bg-brand text-surface" : "bg-surface-2 text-brand-ink hover:bg-border")
      }
    >
      {children}
    </button>
  );
}
