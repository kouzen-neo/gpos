"use client";

import { TouchButton } from "@/components/TouchButton";
import { formatRupiah } from "@/lib/format";
import { type OrderLine } from "@/lib/store";
import { Printer, RotateCcw, WifiOff } from "lucide-react";

interface Props {
  orderId: string;
  lines: OrderLine[];
  total: number;
  payment: string;
  paid: number;
  change: number;
  offline?: boolean;
  onNewOrder: () => void;
}

export function ThermalReceipt({
  orderId,
  lines,
  total,
  payment,
  paid,
  change,
  offline,
  onNewOrder,
}: Props) {
  const now = new Date();
  const dateStr = now.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  const timeStr = now.toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  });

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="rounded-lg bg-surface-2 p-4 text-center">
      <p className="text-sm font-semibold text-ok">
        Order {orderId.slice(0, 10)} {offline ? "(Offline)" : ""} tersimpan ✓
      </p>

      {offline && (
        <p className="mt-1 flex items-center justify-center gap-1 text-xs text-warn">
          <WifiOff size={13} /> Disimpan offline, akan disinkron saat online.
        </p>
      )}

      <p className="tabular mt-1 text-xs text-brand-ink/60">
        Total {formatRupiah(total)}
        {change > 0 && ` · Kembalian ${formatRupiah(change)}`}
      </p>

      {/* Buttons */}
      <div className="mt-3 flex gap-2">
        <TouchButton
          variant="primary"
          onClick={handlePrint}
          className="flex-1 text-xs"
        >
          <Printer size={15} /> Cetak Struk
        </TouchButton>
        <TouchButton
          variant="ghost"
          onClick={onNewOrder}
          className="flex-1 text-xs"
        >
          <RotateCcw size={15} /> Order Baru
        </TouchButton>
      </div>

      {/* Printable Thermal Receipt (Hidden on screen, visible only during print) */}
      <div id="thermal-receipt-print" className="hidden print:block text-left">
        <div className="text-center border-b border-black/30 pb-2 mb-2">
          <p className="font-bold text-sm">gPOS STORE</p>
          <p className="text-[10px]">Jl. Bisnis Modern No. 8</p>
          <p className="text-[10px]">{dateStr} {timeStr}</p>
          <p className="text-[10px] font-mono">Order: #{orderId.slice(0, 10)}</p>
        </div>

        <div className="space-y-1 mb-2 border-b border-black/30 pb-2">
          {lines.map((l, idx) => (
            <div key={idx} className="flex justify-between text-[11px]">
              <div>
                <span>{l.name}</span>
                <span className="text-[10px] block opacity-75">
                  {l.qty} × {formatRupiah(l.unitPrice)}
                </span>
              </div>
              <span className="font-semibold">{formatRupiah(l.qty * l.unitPrice)}</span>
            </div>
          ))}
        </div>

        <div className="space-y-0.5 text-[11px] mb-2 border-b border-black/30 pb-2">
          <div className="flex justify-between">
            <span>Total:</span>
            <span className="font-bold">{formatRupiah(total)}</span>
          </div>
          <div className="flex justify-between">
            <span>Bayar ({payment.toUpperCase()}):</span>
            <span>{payment === "tunai" ? formatRupiah(paid) : formatRupiah(total)}</span>
          </div>
          {payment === "tunai" && (
            <div className="flex justify-between">
              <span>Kembalian:</span>
              <span>{formatRupiah(change)}</span>
            </div>
          )}
        </div>

        <div className="text-center text-[10px] pt-1">
          <p>Terima kasih atas kunjungan Anda</p>
          <p className="opacity-60">gPOS — Kasir Modern</p>
        </div>
      </div>
    </div>
  );
}
