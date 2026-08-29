import type { Item } from "@/lib/mock-data";
import { formatRupiahCompact } from "@/lib/format";

interface Props {
  items: Item[];
  onPick: (item: Item) => void;
}

// Responsive grid: 2 (sm) → 3 (md) → 4 (lg) → 6 (xl) columns.
// Borderless cards: bg-shift + soft elevation, not gray borders (DESIGN.md).
export function ItemGrid({ items, onPick }: Props) {
  if (items.length === 0) {
    return (
      <p className="text-brand-ink/60 py-16 text-center text-base">
        Tidak ada item di kategori ini.
      </p>
    );
  }
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
      {items.map((item) => (
        <button
          key={item.id}
          onClick={() => onPick(item)}
          className="motion elevate flex min-h-[96px] flex-col justify-between rounded-lg bg-surface-2 p-3 text-left hover:bg-surface active:scale-[0.98]"
        >
          <span className="text-sm font-semibold leading-tight">{item.name}</span>
          <span className="tabular mt-2 text-sm font-bold text-brand">
            {formatRupiahCompact(item.price)}
          </span>
        </button>
      ))}
    </div>
  );
}
