import { test, expect } from "@playwright/test";

test.describe("Kasir Checkout Flow", () => {
  test("menambahkan item, membayar, dan mencetak struk", async ({ page }) => {
    // 1. Buka halaman kasir
    await page.goto("/kasir");

    // 2. Tunggu grid item tampil
    const firstItem = page.locator("button:has-text('Rp')").first();
    await expect(firstItem).toBeVisible({ timeout: 10000 });

    // 3. Tambahkan item ke keranjang
    await firstItem.click();

    // 4. Verifikasi tombol bayar aktif
    const bayarBtn = page.getByRole("button", { name: /Bayar/i });
    await expect(bayarBtn).toBeVisible();
    await expect(bayarBtn).toBeEnabled();

    // 5. Eksekusi pembayaran (klik bayar)
    await bayarBtn.click();

    // 6. Verifikasi struk/konfirmasi order tersimpan muncul
    const receiptBanner = page.locator("text=/tersimpan/i");
    await expect(receiptBanner).toBeVisible({ timeout: 10000 });

    // 7. Mulai order baru
    const newOrderBtn = page.getByRole("button", { name: /Order Baru/i });
    await expect(newOrderBtn).toBeVisible();
    await newOrderBtn.click();

    // 8. Verifikasi keranjang kembali kosong
    await expect(page.locator("text=/Keranjang kosong/i")).toBeVisible();
  });
});
