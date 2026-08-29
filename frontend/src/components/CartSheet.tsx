"use client";

import { useState } from "react";
import { useCart, useOfflineQueue, cartTotal, lineTotal } from "@/lib/store";
import { formatRupiah } from "@/lib/format";
import { TouchButton } from "@/components/TouchButton";
import { ThermalReceipt } from "@/components/ThermalReceipt";
import { Plus, Minus, Trash2, X, Receipt, AlertCircle } from "lucide-react";
import { api } from "@/lib/api";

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

export function CartSheet({ open, onClose, onCheckout }: Props) {
  const { lines, inc, dec, remove, setNote, clear } = useCart();
  const enqueueOffline = useOfflineQueue((s) => s.enqueue);
  const total = cartTotal(lines);
  const [payment, setPayment] = useState("tunai");
  const [paid, setPaid] = useState("");
  const [done, setDone] = useState<{ id: string; change: number; offline?: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [errMsg, setErrMsg] = useState<string | null>(null);
  const [clearPending, setClearPending] = useState(false);

  const paidNum = Number(paid.replace(/\D/g, "")) || 0;
  const change = payment === "tunai" ? Math.max(0, paidNum - total) : 0;

  const panel = (
    <div className="flex h-full flex-col bg-surface">
      <div className="flex items-center justify-between border-b border-border p-3">
        <h2 className="font-display text-lg font-bold">Keranjang ({lines.length})</h2>
        <button
          onClick={onClose}
          aria-label="Tutup keranjang"
          className="press p-1 text-brand-ink/60 lg:hidden"
        >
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
                    className="press elevate flex h-9 w-9 items-center justify-center rounded-md bg-surface"
                  >
                    <Minus size={18} />
                  </button>
                  <span className="tabular w-10 text-center text-base font-bold">
                    {l.qty}
                  </span>
                  <button
                    onClick={() => inc(l.itemId)}
                    aria-label="Tambah"
                    className="press elevate flex h-9 w-9 items-center justify-center rounded-md bg-surface"
                  >
                    <Plus size={18} />
                  </button>
                  <button
                    onClick={() => remove(l.itemId)}
                    aria-label="Hapus"
                    className="press ml-1 p-1 text-error"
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
          <ThermalReceipt
            orderId={done.id}
            lines={lines}
            total={total}
            payment={payment}
            paid={paidNum}
            change={done.change}
            offline={done.offline}
            onNewOrder={() => {
              setDone(null);
              setPaid("");
              clear();
            }}
          />
        ) : (
          <>
            <div className="mb-3 flex items-baseline justify-between">
              <span className="text-sm font-medium text-brand-ink/60">Total</span>
              <span className="tabular font-display text-2xl font-bold text-brand">
                {formatRupiah(total)}
              </span>
            </div>

            <div className="mb-3 grid grid-cols-3 gap-1 rounded-md bg-surface-2 p-1">
              {PAYMENTS.map((p) => (
                <button
                  key={p.id}
                  onClick={() => setPayment(p.id)}
                  className={`press rounded py-1.5 text-xs font-semibold ${
                    payment === p.id ? "bg-brand text-surface" : "text-brand-ink/70"
                  }`}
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

                {/* Tombol Uang Cepat (Quick Cash) */}
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPaid(String(total))}
                    className="press rounded-md bg-surface px-2.5 py-1 text-xs font-semibold text-brand hover:bg-surface-2 border border-border"
                  >
                    Uang Pas
                  </button>
                  {[20000, 50000, 100000].map((nominal) => (
                    <button
                      key={nominal}
                      type="button"
                      onClick={() => setPaid(String(nominal))}
                      className="press rounded-md bg-surface px-2.5 py-1 text-xs font-medium text-brand-ink/80 hover:bg-surface-2 border border-border"
                    >
                      {formatRupiah(nominal)}
                    </button>
                  ))}
                </div>

                {paidNum > 0 && (
                  <p className="tabular mt-1.5 text-xs text-brand-ink/60">
                    Kembalian: <span className="font-bold text-ok">{formatRupiah(change)}</span>
                  </p>
                )}
              </div>
            )}

            {errMsg && (
              <div className="mb-3 flex items-center gap-2 rounded-md bg-surface-2 px-3 py-2 text-xs text-error">
                <AlertCircle size={14} className="shrink-0" />
                {errMsg}
              </div>
            )}

            <TouchButton
              variant="accent"
              className="w-full"
              disabled={lines.length === 0 || busy}
              onClick={async () => {
                setErrMsg(null);
                setBusy(true);
                const orderLines = lines.map((l) => ({
                  item_id: l.itemId,
                  name: l.name,
                  unit: l.unit,
                  qty: l.qty,
                  unit_price: l.unitPrice,
                  note: l.note,
                }));

                try {
                  const res = await api.createOrder(orderLines, payment, "");
                  setDone({ id: res.id, change, offline: false });
                  onCheckout();
                } catch {
                  const offlineId = "offline-" + Date.now();
                  enqueueOffline({
                    id: offlineId,
                    lines: orderLines,
                    payment,
                    note: "",
                    createdAt: new Date().toISOString(),
                  });
                  setDone({ id: offlineId, change, offline: true });
                  onCheckout();
                } finally {
                  setBusy(false);
                }
              }}
            >
              <Receipt size={18} /> Bayar
            </TouchButton>

            {lines.length > 0 && (
              clearPending ? (
                <div className="mt-2 flex items-center justify-center gap-3">
                  <span className="text-xs text-brand-ink/60">Kosongkan keranjang?</span>
                  <button
                    onClick={() => { clear(); setClearPending(false); }}
                    className="text-xs font-semibold text-error"
                  >
                    Ya
                  </button>
                  <button
                    onClick={() => setClearPending(false)}
                    className="text-xs text-brand-ink/50"
                  >
                    Batal
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setClearPending(true)}
                  className="mt-2 w-full text-center text-xs text-brand-ink/50 hover:text-error"
                >
                  Kosongkan keranjang
                </button>
              )
            )}
          </>
        )}
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden w-[340px] shrink-0 border-l border-border lg:block">
        {panel}
      </aside>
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
