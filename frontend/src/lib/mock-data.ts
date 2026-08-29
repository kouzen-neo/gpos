// Mock catalog: cafe + laundry. Backend (Rust/SQLite) replaces this later via lib/api.

export type Unit = "pcs" | "kg" | "service";

export interface Category {
  id: string;
  name: string;
  kind: "cafe" | "laundry";
}

export interface Item {
  id: string;
  name: string;
  price: number; // per unit
  categoryId: string;
  unit: Unit;
  isService: boolean;
  pinned?: boolean; // favorit, nempel di atas (AGENTS.md: no extra abstraction)
}

export const categories: Category[] = [
  { id: "minuman", name: "Minuman", kind: "cafe" },
  { id: "makanan", name: "Makanan", kind: "cafe" },
  { id: "cuci", name: "Cuci", kind: "laundry" },
  { id: "setrika", name: "Setrika", kind: "laundry" },
];

export const items: Item[] = [
  { id: "kpi", name: "Kopi Susu", price: 18000, categoryId: "minuman", unit: "pcs", isService: false, pinned: true },
  { id: "teh", name: "Teh Manis", price: 8000, categoryId: "minuman", unit: "pcs", isService: false },
  { id: "esp", name: "Es Presso", price: 15000, categoryId: "minuman", unit: "pcs", isService: false },
  { id: "roti", name: "Roti Bakar", price: 15000, categoryId: "makanan", unit: "pcs", isService: false, pinned: true },
  { id: "nasi", name: "Nasi Goreng", price: 22000, categoryId: "makanan", unit: "pcs", isService: false },
  { id: "kue", name: "Kue Harian", price: 12000, categoryId: "makanan", unit: "pcs", isService: false },
  { id: "kilo", name: "Cuci Kiloan", price: 7000, categoryId: "cuci", unit: "kg", isService: true, pinned: true },
  { id: "satuan", name: "Cuci Satuan", price: 5000, categoryId: "cuci", unit: "pcs", isService: true },
  { id: "express", name: "Cuci Express", price: 12000, categoryId: "cuci", unit: "kg", isService: true },
  { id: "setrika", name: "Setrika", price: 5000, categoryId: "setrika", unit: "kg", isService: true, pinned: true },
  { id: "lipat", name: "Lipat & Rapi", price: 4000, categoryId: "setrika", unit: "kg", isService: true },
];
