"use client";

import { useEffect, useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { EmptyState } from "@/components/EmptyState";
import { TouchButton } from "@/components/TouchButton";
import { ItemForm } from "@/components/ItemForm";
import { Pencil, Trash2, ArrowUpDown, ArrowUp, ArrowDown } from "lucide-react";
import { api, type ItemDTO, type CategoryDTO } from "@/lib/api";
import { formatRupiah } from "@/lib/format";

type SortKey = "name" | "category" | "unit" | "price";
type SortOrder = "asc" | "desc";

export default function ItemPage() {
  const [items, setItems] = useState<ItemDTO[]>([]);
  const [cats, setCats] = useState<CategoryDTO[]>([]);
  const [status, setStatus] = useState<"loading" | "error" | "ready">("loading");
  const [editing, setEditing] = useState<ItemDTO | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [version, setVersion] = useState(0);
  const [sortKey, setSortKey] = useState<SortKey>("name");
  const [sortOrder, setSortOrder] = useState<SortOrder>("asc");

  useEffect(() => {
    let active = true;
    Promise.all([api.listItems(), api.listCategories()])
      .then(([i, c]) => {
        if (!active) return;
        setItems(i);
        setCats(c);
        setStatus("ready");
      })
      .catch(() => {
        if (active) setStatus("error");
      });
    return () => {
      active = false;
    };
  }, [version]);

  async function remove(id: string) {
    await api.deleteItem(id);
    setVersion((v) => v + 1);
  }

  function handleSort(key: SortKey) {
    if (sortKey === key) {
      setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortOrder(key === "price" ? "desc" : "asc");
    }
  }

  const sortedItems = useMemo(() => {
    return [...items].sort((a, b) => {
      let cmp = 0;
      if (sortKey === "name") {
        cmp = a.name.localeCompare(b.name, "id");
      } else if (sortKey === "category") {
        const catA = cats.find((c) => c.id === a.category_id)?.name ?? a.category_id;
        const catB = cats.find((c) => c.id === b.category_id)?.name ?? b.category_id;
        cmp = catA.localeCompare(catB, "id");
      } else if (sortKey === "unit") {
        cmp = a.unit.localeCompare(b.unit, "id");
      } else if (sortKey === "price") {
        cmp = a.price - b.price;
      }
      return sortOrder === "asc" ? cmp : -cmp;
    });
  }, [items, cats, sortKey, sortOrder]);

  if (status === "loading") {
    return (
      <AppShell>
        <main className="flex-1 p-3">
          <p className="py-16 text-center text-sm text-brand-ink/60">Memuat…</p>
        </main>
      </AppShell>
    );
  }

  const renderSortHeader = (key: SortKey, label: string) => {
    const active = sortKey === key;
    return (
      <th className="py-2 pr-4">
        <button
          type="button"
          onClick={() => handleSort(key)}
          className="press inline-flex items-center gap-1.5 font-semibold text-brand-ink/70 hover:text-brand"
        >
          <span>{label}</span>
          {active ? (
            sortOrder === "asc" ? (
              <ArrowUp size={14} className="text-brand" />
            ) : (
              <ArrowDown size={14} className="text-brand" />
            )
          ) : (
            <ArrowUpDown size={14} className="opacity-30 hover:opacity-80" />
          )}
        </button>
      </th>
    );
  };

  return (
    <AppShell>
      <main className="flex-1 p-3">
        <div className="mb-3 flex items-center justify-between">
          <h1 className="font-display text-xl font-bold">Katalog Item</h1>
          <TouchButton
            variant="accent"
            onClick={() => {
              setEditing(null);
              setShowForm(true);
            }}
          >
            + Item Baru
          </TouchButton>
        </div>

        {status === "error" ? (
          <EmptyState title="Gagal memuat" hint="Backend (port 8080) menyala?" />
        ) : items.length === 0 ? (
          <EmptyState title="Belum ada item" hint="Tambah lewat tombol di atas." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-brand-ink/60">
                <tr className="border-b border-border">
                  {renderSortHeader("name", "Nama")}
                  {renderSortHeader("category", "Kategori")}
                  {renderSortHeader("unit", "Satuan")}
                  {renderSortHeader("price", "Harga")}
                  <th className="py-2 pr-3"></th>
                </tr>
              </thead>
              <tbody>
                {sortedItems.map((i) => {
                  const cat = cats.find((c) => c.id === i.category_id);
                  return (
                    <tr key={i.id} className="border-b border-border/60">
                      <td className="py-2 pr-4 font-medium">{i.name}</td>
                      <td className="py-2 pr-4">{cat?.name ?? i.category_id}</td>
                      <td className="py-2 pr-4 uppercase">{i.unit}</td>
                      <td className="tabular py-2 pr-4 font-semibold text-brand">
                        {formatRupiah(i.price)}
                      </td>
                      <td className="py-2 pr-3 text-right">
                        <button
                          type="button"
                          aria-label="Edit item"
                          className="p-1 text-brand-ink/50 hover:text-brand"
                          onClick={() => {
                            setEditing(i);
                            setShowForm(true);
                          }}
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          type="button"
                          aria-label="Hapus item"
                          className="p-1 text-brand-ink/50 hover:text-error"
                          onClick={() => remove(i.id)}
                        >
                          <Trash2 size={15} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </main>

      {showForm && (
        <ItemForm
          cats={cats}
          initial={editing}
          onClose={() => setShowForm(false)}
          onCategoriesChange={(c) => setCats((prev) => [...prev, c])}
          onCategoryRemoved={(id) => setCats((prev) => prev.filter((c) => c.id !== id))}
          onSaved={() => {
            setShowForm(false);
            setVersion((v) => v + 1);
          }}
        />
      )}
    </AppShell>
  );
}
