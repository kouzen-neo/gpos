import { test, expect, type Page } from "@playwright/test";

// Needs a backend with a throwaway database: every test adds products and orders.
let product: { id: string; name: string };
let other: { id: string; name: string };

const orderCount = async (page: Page) =>
  ((await (await page.request.get("/api/orders")).json()) as unknown[]).length;
const payButton = (page: Page) => page.getByRole("button", { name: "Bayar", exact: true });
const saved = (page: Page) => page.getByText(/tersimpan ✓/);
const pick = (page: Page, name: string) =>
  page.getByRole("main").getByRole("button", { name }).click();

async function createItem(page: Page, name: string, price: number) {
  const category_id = `e2e-${name.toLowerCase().replace(/ /g, "-")}`;
  const cat = await page.request.post("/api/categories", { data: { name: category_id } });
  expect(cat.ok()).toBeTruthy();
  const res = await page.request.post("/api/items", { data: { name, price, category_id } });
  expect(res.ok()).toBeTruthy();
  return (await res.json()) as { id: string; name: string };
}

test.beforeEach(async ({ page }) => {
  const run = `${Date.now()}`;
  product = await createItem(page, `Kopi ${run}`, 18000);
  other = await createItem(page, `Roti ${run}`, 15000);
  await page.goto("/kasir");
  await pick(page, product.name);
});

test("menambahkan item, membayar, dan mencetak struk", async ({ page }) => {
  await payButton(page).click();
  await expect(saved(page)).toBeVisible();
  await page.getByRole("button", { name: /Order Baru/i }).click();
  await expect(page.getByText(/Keranjang kosong/i)).toBeVisible();
});

test("muat ulang setelah bayar tidak menawarkan transaksi yang sama", async ({ page }) => {
  const before = await orderCount(page);
  await payButton(page).click();
  await expect(saved(page)).toBeVisible();
  await page.reload();
  await expect(page.getByText(/Keranjang kosong/i)).toBeVisible();
  await expect(payButton(page)).toBeDisabled();
  expect(await orderCount(page)).toBe(before + 1);
});

test("uang kurang tidak bisa dibayar", async ({ page }) => {
  const cash = page.getByPlaceholder(/uang pas/i);
  await cash.fill("5000");
  await expect(payButton(page)).toBeDisabled();
  await cash.fill("20000");
  await payButton(page).click();
  await expect(page.locator("#thermal-receipt-print")).toContainText(/Kembalian\s*Rp\s*2\.000/);
});

test("struk tidak berubah saat pelanggan berikutnya dilayani", async ({ page }) => {
  await payButton(page).click();
  const receipt = page.locator("#thermal-receipt-print");
  await expect(receipt).toContainText("18.000");
  const text = await receipt.textContent();
  await pick(page, other.name);
  await expect(page.getByText("Keranjang (1)")).toBeVisible();
  expect(await receipt.textContent()).toBe(text);
  await page.getByRole("button", { name: /Order Baru/i }).click();
  await expect(page.getByText("Keranjang (1)")).toBeVisible();
});

test("balasan server hilang lalu sinkron: tetap satu order", async ({ page }) => {
  const before = await orderCount(page);
  await page.route("**/api/orders", async (route) => {
    await route.fetch();
    await route.abort();
  });
  await payButton(page).click();
  await expect(page.getByText(/\(Offline\) tersimpan/)).toBeVisible();
  await page.unroute("**/api/orders");
  await page.getByRole("button", { name: /Sinkronkan/ }).click();
  await expect(page.getByText(/transaksi offline tersimpan/)).toBeHidden();
  expect(await orderCount(page)).toBe(before + 1);
});

test("order offline memakai harga di struk, order ditolak tidak menghambat", async ({ page }) => {
  const before = await orderCount(page);
  // A refused order at the front of the queue.
  await page.evaluate(() => {
    const bad = { id: "rusak", lines: [], payment: "tunai", createdAt: new Date().toISOString() };
    localStorage.setItem("gpos-offline-queue", JSON.stringify({ state: { queue: [bad] }, version: 0 }));
  });
  await page.reload();
  await expect(page.getByText(/1 ditolak/)).toBeVisible();

  await page.route("**/api/orders", (route) => route.abort());
  await payButton(page).click();
  await expect(page.getByText(/\(Offline\) tersimpan/)).toBeVisible();
  const items = await (await page.request.get("/api/items")).json();
  const item = items.find((i: { id: string }) => i.id === product.id);
  await page.request.put(`/api/items/${product.id}`, { data: { ...item, price: 25000 } });

  await page.unroute("**/api/orders");
  await page.getByRole("button", { name: /Sinkronkan/ }).click();
  await expect.poll(() => orderCount(page)).toBe(before + 1);
  const [latest] = await (await page.request.get("/api/orders")).json();
  expect(latest.total).toBe(18000);
});

test("harga berubah: order ditolak, keranjang memakai harga baru", async ({ page }) => {
  const before = await orderCount(page);
  const items = await (await page.request.get("/api/items")).json();
  const item = items.find((i: { id: string }) => i.id === product.id);
  await page.request.put(`/api/items/${product.id}`, { data: { ...item, price: 25000 } });
  await payButton(page).click();
  await expect(page.getByText(/sudah berubah/)).toBeVisible();
  expect(await orderCount(page)).toBe(before);
  await payButton(page).click();
  await expect(page.locator("#thermal-receipt-print")).toContainText("25.000");
  expect(await orderCount(page)).toBe(before + 1);
});
