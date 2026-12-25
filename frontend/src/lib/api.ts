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

export interface CreateOrderDTO {
  id: string;
  lines: OrderLineDTO[];
  payment: string;
  note?: string;
  paid?: number;
  offline?: boolean;
  created_at?: string;
}

export interface OrderDTO {
  id: string;
  total: number;
  status: string;
  payment: string;
  note: string;
  created_at: string;
  paid?: number | null;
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

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string
  ) {
    super(message);
  }
}

// True when the backend gave no answer of its own: network error, timeout, or a
// gateway/tunnel error (502 and up). Only then may an order go to the offline queue.
export function isUnreachable(e: unknown): boolean {
  return !(e instanceof ApiError) || e.status >= 502;
}

export function errorMessage(e: unknown): string {
  return e instanceof ApiError ? e.message : "Server tidak terjangkau. Coba lagi.";
}

async function http<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(BASE + path, {
    headers: { "Content-Type": "application/json" },
    ...init,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new ApiError(res.status, body?.error ?? `Gagal (kode ${res.status}). Coba lagi.`);
  }
  const text = await res.text();
  return (text ? JSON.parse(text) : undefined) as T;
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
  createOrder: (order: CreateOrderDTO) =>
    http<OrderDTO>("/orders", {
      method: "POST",
      body: JSON.stringify(order),
      signal: AbortSignal.timeout(10_000),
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
