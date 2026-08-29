import { useState } from "react";
import { X, Plus, Minus, Trash2, Receipt } from "lucide-react";
import { useCart, lineTotal, cartTotal } from "@/lib/store";
import { formatRupiah } from "@/lib/format";
import { api } from "@/lib/api";
import { TouchButton } from "./TouchButton";

interface Props {
  open: boolean;
  onClose: () => void;
  onCheckout: () => void;
}

const PAYMENTS = [
  { id: "tunai", label: "Tunai" },
  { id: "qris", label: "QRIS" },
  { id: "transfer", label: "Transfer" },
];

// Desktop: fixed right panel. Mobile (<lg): bottom-sheet drawer.
export function CartSheet({ open, onClose, onCheckout }: Props) {
  const { lines, inc, dec, remove, setNote, clear } = useCart();
  const total = cartTotal(lines);
  const [payment, setPayment] = useState("tunai");
  const [paid, setPaid] = useState("");
  const [done, setDone] = useState<{ id: string; change: number } | null>(null);
  const [busy, setBusy] = useState(false);

  const paidNum = Number(paid.replace(/\D/g, "")) || 0;
  const change = payment === "tunai" ? Math.max(0, paidNum - total) : 0;

  const panel = (
    <div className="flex h-full flex-col bg-surface">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <h2 className="font-display text-lg font-bold">Order</h2>
        <button onClick={onClose} aria-label="Tutup" className="p-1">
          <X size={22} />
        </button>
      </div>

      <div className="flex-1 space-y-2 overflow-y-auto p-3">
        {lines.length === 0 ? (
          <p className="py-16 text-center text-sm text-brand-ink/60">
            Keranjang kosong. Ketuk item di kiri.
          </p>
        ) : (
          lines.map((l) => (
            <div key={l.itemId} className="elevate rounded-lg bg-surface-2 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold">{l.name}</span>
                <span className="tabular text-sm font-bold text-brand">
                  {formatRupiah(lineTotal(l))}
                </span>
              </div>
              <input
                value={l.note}
                onChange={(e) => setNote(l.itemId, e.target.value)}
                placeholder="Catatan (tanpa gula, parfum…)"
                className="mt-2 w-full rounded-md bg-surface px-2 py-1 text-xs outline-none"
              />
              <div className="mt-2 flex items-center justify-between">
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => dec(l.itemId)}
                    aria-label="Kurang"
                    className="elevate flex h-9 w-9 items-center justify-center rounded-md bg-surface"
                  >
                    <Minus size={18} />
                  </button>
                  <span className="tabular w-10 text-center text-base font-bold">
                    {l.qty}
                  </span>
                  <button
                    onClick={() => inc(l.itemId)}
                    aria-label="Tambah"
                    className="elevate flex h-9 w-9 items-center justify-center rounded-md bg-surface"
                  >
                    <Plus size={18} />
                  </button>
                  <button
                    onClick={() => remove(l.itemId)}
                    aria-label="Hapus"
                    className="ml-1 p-1 text-error"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
                <span className="tabular text-xs text-brand-ink/60">
                  {l.qty} {l.unit} × {formatRupiah(l.unitPrice)}
                </span>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="border-t border-border p-3">
        {done ? (
          <div className="rounded-lg bg-surface-2 p-4 text-center">
            <p className="text-sm font-semibold text-ok">Order {done.id.slice(0, 8)} tersimpan ✓</p>
            <p className="tabular mt-1 text-xs text-brand-ink/60">
              {formatRupiah(total)}
              {done.change > 0 && ` · Kembalian ${formatRupiah(done.change)}`}
            </p>
            <TouchButton
              variant="ghost"
              className="mt-3 w-full"
              onClick={() => {
                setDone(null);
                setPaid("");
                clear();
              }}
            >
              Selesai
            </TouchButton>
          </div>
        ) : (
          <>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-sm text-brand-ink/70">Total</span>
              <span className="tabular font-display text-2xl font-bold text-brand">
                {formatRupiah(total)}
              </span>
            </div>

            <div className="mb-3 flex gap-2">
              {PAYMENTS.map((p) => (
                <button
                  key={p.id}
                  onClick={() => setPayment(p.id)}
                  className={
                    "flex-1 rounded-md py-2 text-sm font-semibold " +
                    (payment === p.id
                      ? "bg-brand text-surface"
                      : "bg-surface-2 text-brand-ink hover:bg-border")
                  }
                >
                  {p.label}
                </button>
              ))}
            </div>

            {payment === "tunai" && (
              <div className="mb-3">
                <label className="mb-1 block text-xs font-medium text-brand-ink/60">
                  Uang Diterima
                </label>
                <input
                  inputMode="numeric"
                  value={paid}
                  onChange={(e) => setPaid(e.target.value)}
                  placeholder="0"
                  className="tabular w-full rounded-md bg-surface-2 px-3 py-2 outline-none"
                />
                {paidNum > 0 && (
                  <p className="tabular mt-1 text-xs text-brand-ink/60">
                    Kembalian: <span className="font-bold text-ok">{formatRupiah(change)}</span>
                  </p>
                )}
              </div>
            )}

            <TouchButton
              variant="accent"
              className="w-full"
              disabled={lines.length === 0 || busy}
              onClick={async () => {
                setBusy(true);
                try {
                  const res = await api.createOrder(
                    lines.map((l) => ({
                      item_id: l.itemId,
                      name: l.name,
                      unit: l.unit,
                      qty: l.qty,
                      unit_price: l.unitPrice,
                      note: l.note,
                    })),
                    payment,
                    ""
                  );
                  setDone({ id: res.id, change });
                  onCheckout();
                } finally {
                  setBusy(false);
                }
              }}
            >
              <Receipt size={18} /> Bayar
            </TouchButton>
            {lines.length > 0 && (
              <button
                onClick={() => {
                  if (confirm("Kosongkan keranjang?")) clear();
                }}
                className="mt-2 w-full text-center text-xs text-brand-ink/50 hover:text-error"
              >
                Kosongkan keranjang
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop side panel */}
      <aside className="hidden w-[340px] shrink-0 border-l border-border lg:block">
        {panel}
      </aside>

      {/* Mobile bottom-sheet */}
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/30" onClick={onClose} />
          <div className="motion absolute inset-x-0 bottom-0 top-12 rounded-t-lg bg-surface shadow-2xl">
            {panel}
          </div>
        </div>
      )}
    </>
  );
}
