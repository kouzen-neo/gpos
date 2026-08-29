"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { EmptyState } from "@/components/EmptyState";
import { TouchButton } from "@/components/TouchButton";
import { Pencil, Trash2 } from "lucide-react";
import { api, type ItemDTO, type CategoryDTO } from "@/lib/api";
import { formatRupiah } from "@/lib/format";

export default function ItemPage() {
  const [items, setItems] = useState<ItemDTO[]>([]);
  const [cats, setCats] = useState<CategoryDTO[]>([]);
  const [status, setStatus] = useState<"loading" | "error" | "ready">("loading");
  const [editing, setEditing] = useState<ItemDTO | null>(null);
  const [showForm, setShowForm] = useState(false);

  async function load() {
    try {
      const [i, c] = await Promise.all([api.listItems(), api.listCategories()]);
      setItems(i);
      setCats(c);
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function remove(id: string) {
    await api.deleteItem(id);
    load();
  }

  if (status === "loading") {
    return (
      <AppShell>
        <main className="flex-1 p-3">
          <p className="py-16 text-center text-sm text-brand-ink/60">Memuat…</p>
        </main>
      </AppShell>
    );
  }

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
                  <th className="py-2 pr-4">Nama</th>
                  <th className="py-2 pr-4">Kategori</th>
                  <th className="py-2 pr-4">Satuan</th>
                  <th className="py-2 pr-4 text-right">Harga</th>
                  <th className="py-2 pr-3"></th>
                </tr>
              </thead>
              <tbody>
                {items.map((i) => {
                  const cat = cats.find((c) => c.id === i.category_id);
                  return (
                    <tr key={i.id} className="border-b border-border/60">
                      <td className="py-2 pr-4 font-medium">{i.name}</td>
                      <td className="py-2 pr-4">{cat?.name ?? i.category_id}</td>
                      <td className="py-2 pr-4 uppercase">{i.unit}</td>
                      <td className="tabular py-2 pr-4 text-right font-semibold text-brand">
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
          onCategoriesChange={(c) => setCats([...cats, c])}
          onCategoryRemoved={(id) => setCats(cats.filter((c) => c.id !== id))}
          onSaved={() => {
            setShowForm(false);
            load();
          }}
        />
      )}
    </AppShell>
  );
}

function ItemForm({
  cats,
  initial,
  onClose,
  onSaved,
  onCategoriesChange,
  onCategoryRemoved,
}: {
  cats: CategoryDTO[];
  initial: ItemDTO | null;
  onClose: () => void;
  onSaved: () => void;
  onCategoriesChange: (c: CategoryDTO) => void;
  onCategoryRemoved: (id: string) => void;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [price, setPrice] = useState(initial?.price ? String(initial.price) : "");
  const [categoryId, setCategoryId] = useState(initial?.category_id ?? cats[0]?.id ?? "");
  const [unit, setUnit] = useState<"pcs" | "kg" | "service">(initial?.unit ?? "pcs");
  const [isService, setIsService] = useState(initial?.is_service ?? false);
  const [pinned, setPinned] = useState(initial?.pinned ?? false);
  const [newCat, setNewCat] = useState("");
  const [showNewCat, setShowNewCat] = useState(false);

  async function addCategory() {
    const label = newCat.trim();
    if (!label) return;
    const c = await api.createCategory(label);
    onCategoriesChange(c);
    setCategoryId(c.id);
    setNewCat("");
  }

  async function save() {
    const body = {
      name,
      price: Number(price) || 0,
      category_id: categoryId,
      unit,
      is_service: isService,
      pinned,
    };
    if (initial) await api.updateItem(initial.id, body);
    else await api.createItem(body);
    onSaved();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div
        className="w-full max-w-sm rounded-lg bg-surface p-4"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="mb-3 font-display text-lg font-bold">
          {initial ? "Edit Item" : "Item Baru"}
        </h2>
        <label className="mb-2 block text-xs font-medium text-brand-ink/60">Nama</label>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="mb-3 w-full rounded-md bg-surface-2 px-3 py-2"
        />
        <label className="mb-2 block text-xs font-medium text-brand-ink/60">Harga</label>
        <input
          value={price}
          inputMode="numeric"
          onChange={(e) => setPrice(e.target.value)}
          className="tabular mb-3 w-full rounded-md bg-surface-2 px-3 py-2"
        />
        <div className="mb-3 flex gap-2">
          <div className="flex-1">
            <label className="mb-2 block text-xs font-medium text-brand-ink/60">Kategori</label>
            <div className="flex flex-col gap-1">
              {cats.map((c) => (
                <div
                  key={c.id}
                  className={
                    "flex items-center gap-2 rounded-md px-2 py-1.5 " +
                    (categoryId === c.id ? "bg-surface-2" : "hover:bg-surface-2")
                  }
                >
                  <input
                    type="radio"
                    name="cat"
                    checked={categoryId === c.id}
                    onChange={() => setCategoryId(c.id)}
                    className="accent-brand"
                  />
                  <span
                    className="flex-1 cursor-pointer text-sm"
                    onClick={() => setCategoryId(c.id)}
                  >
                    {c.name}
                  </span>
                  <button
                    type="button"
                    aria-label="Ubah nama kategori"
                    onClick={() => {
                      const n = prompt("Ubah nama kategori:", c.name);
                      if (n && n.trim() && n.trim() !== c.name) {
                        api.updateCategory(c.id, n.trim());
                        onCategoriesChange({ ...c, name: n.trim() });
                      }
                    }}
                    className="p-1 text-brand-ink/50 hover:text-brand"
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    type="button"
                    aria-label="Hapus kategori"
                    disabled={c.id === "uncategorized"}
                    onClick={() => {
                      if (
                        confirm(
                          `Hapus kategori "${c.name}"? Item di dalamnya dipindah ke Tanpa Kategori.`
                        )
                      ) {
                        api.deleteCategory(c.id);
                        onCategoryRemoved(c.id);
                        if (categoryId === c.id) setCategoryId("uncategorized");
                      }
                    }}
                    className="p-1 text-brand-ink/50 hover:text-error disabled:opacity-30"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setShowNewCat((v) => !v)}
              className="mt-2 text-xs text-brand hover:underline"
            >
              + Kategori Baru
            </button>
            {showNewCat && (
              <div className="mt-2 flex gap-2">
                <input
                  value={newCat}
                  onChange={(e) => setNewCat(e.target.value)}
                  placeholder="Nama kategori"
                  className="flex-1 rounded-md bg-surface-2 px-3 py-2"
                />
                <TouchButton variant="accent" onClick={addCategory}>
                  Tambah
                </TouchButton>
              </div>
            )}
          </div>
          <div className="flex-1">
            <label className="mb-2 block text-xs font-medium text-brand-ink/60">Satuan</label>
            <select
              value={unit}
              onChange={(e) => setUnit(e.target.value as "pcs" | "kg" | "service")}
              className="w-full rounded-md bg-surface-2 px-3 py-2"
            >
              <option value="pcs">pcs</option>
              <option value="kg">kg</option>
              <option value="service">service</option>
            </select>
          </div>
        </div>
        <label className="mb-3 flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={isService}
            onChange={(e) => setIsService(e.target.checked)}
          />
          Jasa (laundry)
        </label>
        <label className="mb-4 flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={pinned}
            onChange={(e) => setPinned(e.target.checked)}
          />
          Pin (tampil di atas)
        </label>
        <div className="flex gap-2">
          <TouchButton variant="ghost" className="flex-1" onClick={onClose}>
            Batal
          </TouchButton>
          <TouchButton variant="accent" className="flex-1" onClick={save}>
            Simpan
          </TouchButton>
        </div>
      </div>
    </div>
  );
}
