// Single network touchpoint for the frontend (ARCHITECTURE.md).
// Uses the same-origin /api proxy so it works behind tunnels (cloudflared/Tailscale)
// without hardcoding the backend host in the browser. The server forwards to
// GPOS_BACKEND (default http://localhost:8080).
const BASE = "/api";

export interface ItemDTO {
  id: string;
  name: string;
  price: number;
  category_id: string;
  unit: "pcs" | "kg" | "service";
  is_service: boolean;
  pinned: boolean;
}

export interface CategoryDTO {
  id: string;
  name: string;
  kind: string;
}

export interface OrderLineDTO {
  item_id: string;
  name: string;
  unit: string;
  qty: number;
  unit_price: number;
  note?: string;
}

export interface OrderDTO {
  id: string;
  total: number;
  status: string;
  payment: string;
  note: string;
  created_at: string;
}

export interface OrderDetailDTO extends OrderDTO {
  lines: {
    id: string;
    item_id: string;
    name: string;
    unit: string;
    qty: number;
    unit_price: number;
    note: string;
  }[];
}

async function http<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(BASE + path, {
    headers: { "Content-Type": "application/json" },
    ...init,
  });
  if (!res.ok) throw new Error(`${path} -> ${res.status}`);
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export const api = {
  listItems: () => http<ItemDTO[]>("/items"),
  createItem: (b: Omit<ItemDTO, "id">) =>
    http<ItemDTO>("/items", { method: "POST", body: JSON.stringify(b) }),
  updateItem: (id: string, b: Omit<ItemDTO, "id">) =>
    http<void>(`/items/${id}`, { method: "PUT", body: JSON.stringify(b) }),
  deleteItem: (id: string) => http<void>(`/items/${id}`, { method: "DELETE" }),
  listCategories: () => http<CategoryDTO[]>("/categories"),
  createCategory: (name: string) =>
    http<CategoryDTO>("/categories", {
      method: "POST",
      body: JSON.stringify({ name }),
    }),
  updateCategory: (id: string, name: string) =>
    http<void>(`/categories/${id}`, {
      method: "PUT",
      body: JSON.stringify({ name }),
    }),
  deleteCategory: (id: string) => http<void>(`/categories/${id}`, { method: "DELETE" }),
  createOrder: (lines: OrderLineDTO[], payment?: string, note?: string) =>
    http<{ id: string; total: number; payment: string }>("/orders", {
      method: "POST",
      body: JSON.stringify({ lines, payment: payment ?? "tunai", note: note ?? "" }),
    }),
  listOrders: () => http<OrderDTO[]>("/orders"),
  getOrder: (id: string) => http<OrderDetailDTO>(`/orders/${id}`),
  ordersToday: () =>
    http<{
      omzet: number;
      count: number;
      omzet_yesterday: number;
      top_item: string;
      payments?: { tunai: number; qris: number; transfer: number };
    }>("/orders/today"),
  dailyReport: () =>
    http<{ date: string; hari: string; omzet: number; count: number }[]>(
      "/reports/daily"
    ),
};
