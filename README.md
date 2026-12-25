<p align="center">
  <img src="./assets/logo.png" width="120" height="120" alt="gPOS Logo" />
</p>

<h1 align="center">gPOS</h1>

<p align="center">
  <strong>Sistem Point of Sale Modern, Ringan, dan Offline-First</strong><br>
  Dibangun khusus untuk retail, cafe, dan jasa dengan performa tinggi dan keandalan jaringan lokal.
</p>

---

## Ringkasan

gPOS adalah sistem kasir mandiri (*self-hosted POS*) yang dirancang dengan pendekatan **offline-first** dan arsitektur modular. Aplikasi ini menggabungkan backend berperforma tinggi berbasis Rust dengan antarmuka web modern berbasis Next.js App Router.

Sistem tetap dapat beroperasi melayani transaksi saat koneksi jaringan terputus, menyimpan antrean pesanan secara lokal, dan otomatis menyinkronkannya kembali ke backend SQLite saat koneksi pulih.

---

## Fitur Utama

### 1. Kasir (Point of Sale)
- **Katalog & Navigasi Cepat:** Pencarian produk instan dengan pintasan keyboard `/` serta tab kategori dengan scroll halus.
- **Keranjang Sentuh:** Pengaturan kuantitas, catatan khusus per item (misal: tanpa gula, tingkat kepedasan), dan penghitungan subtotal otomatis.
- **Metode Pembayaran:** Mendukung Tunai, QRIS, dan Transfer Bank.
- **Tombol Uang Cepat (Quick Cash):** Tombol 1-tap untuk Uang Pas serta nominal pecahan rupiah umum (Rp 20.000, Rp 50.000, Rp 100.000) dengan kalkulasi kembalian *real-time*.
- **Cetak Struk Fisik:** Kompatibel dengan printer kasir thermal ukuran 58mm dan 80mm via dialog cetak browser.
- **Manajemen Shift:** Buka dan tutup shift kasir dengan pencatatan modal awal laci (*cash drawer float*).
- **Offline-First:** Transaksi tetap tersimpan di penyimpanan lokal browser saat server tidak terjangkau.

<p align="center">
  <img src="./assets/screenshots/kasir.png" alt="Antarmuka Kasir gPOS" width="100%" />
</p>

### 2. Katalog Produk (Item)
- Pengelolaan penuh produk dan kategori (tambah, ubah, hapus).
- Pengurutan data interaktif pada setiap kolom tabel (Nama, Kategori, Satuan, Harga).
- Fitur Pin Cepat untuk menempatkan produk unggulan di baris terdepan layar kasir.
- Dialog konfirmasi pengamanan sebelum menghapus data produk.
- Tiga kartu ringkasan inventaris (Total Produk, Total Kategori, Produk Unggulan).

<p align="center">
  <img src="./assets/screenshots/item.png" alt="Antarmuka Katalog Item gPOS" width="100%" />
</p>

### 3. Dashboard Analitik
- Empat metrik utama: Total Omzet Hari Ini, Jumlah Pesanan, Produk Terlaris, dan Status Shift Kasir.
- Rincian penerimaan pendapatan berdasarkan metode bayar (Tunai vs QRIS vs Transfer) untuk memudahkan pencocokan uang fisik di laci kasir.
- Tata letak seimbang: Umpan transaksi hari ini berdampingan dengan grafik tren omzet mingguan.
- Modal rincian pesanan interaktif saat baris transaksi diklik.

<p align="center">
  <img src="./assets/screenshots/dashboard.png" alt="Antarmuka Dashboard gPOS" width="100%" />
</p>

### 4. Laporan Penjualan
- Ringkasan performa finansial: Total Omzet Periode, Total Transaksi, dan Rata-rata Belanja (*Average Order Value / AOV*).
- Grafik batang tren omzet harian 7 hari terakhir.
- Filter multi-kriteria berdasarkan rentang waktu (Hari Ini, 7 Hari, Semua) dan metode pembayaran.
- Riwayat transaksi terperinci dengan pencarian nomor ID pesanan.
- Ekspor data transaksi ke format CSV untuk pembukuan di spreadsheet / Excel.

<p align="center">
  <img src="./assets/screenshots/laporan.png" alt="Antarmuka Laporan Penjualan gPOS" width="100%" />
</p>

---

## Arsitektur & Teknologi

- **Backend:** Rust 2021, Axum 0.7, Tokio (async runtime), SQLx, SQLite (`gpos.db`).
- **Frontend:** Next.js 16 (App Router, Turbopack), React 19, TypeScript, Tailwind CSS v4, Zustand.
- **Proxy Same-Origin:** Endpoint `/api/*` diteruskan secara internal ke backend Rust untuk mencegah kendala CORS dan masalah header pada reverse proxy / tunnel.
- **Standar Desain:** Sistem desain berbasis token warna (Hijau Teduh), tipografi berpasangan (Space Grotesk & Public Sans), dan bebas elemen visual non-standar.

---

## Panduan Menjalankan

### Prasyarat
- Rust toolchain (`cargo`, `rustc`)
- Node.js (versi 20 atau lebih baru)
- Paket manajer `pnpm`

### 1. Menjalankan Backend
Masuk ke direktori backend dan jalankan server:
```bash
cd backend
cargo run
```
Backend akan aktif di `http://0.0.0.0:8080`.

Database baru hanya berisi kategori bawaan. Untuk mencoba dengan produk dan transaksi contoh, jalankan dengan database baru: `GPOS_SEED_DEMO=1 DATABASE_PATH=demo.db cargo run`. Jangan dipakai untuk toko sungguhan.

### 2. Menjalankan Frontend

#### Mode Produksi (Disarankan untuk Operasional Toko & Akses Jarak Jauh)
Mode produksi tidak menggunakan WebSocket HMR, sehingga sangat stabil saat diakses via tunnel atau jaringan lokal:
```bash
cd frontend
pnpm build
HOSTNAME=0.0.0.0 PORT=3000 pnpm start
```

#### Mode Pengembangan (Development)
Untuk keperluan modifikasi kode harian dengan hot-reload:
```bash
cd frontend
pnpm dev
```
Frontend dapat diakses melalui peramban di `http://localhost:3000`.

### 3. Deploy dengan Podman / Podman Compose
gPOS dapat dijalankan secara instan dan terisolasi menggunakan Podman:

```bash
# Jalankan seluruh stack (Backend Rust + Frontend Next.js + SQLite Volume)
podman compose up -d --build

# Cek status kontainer
podman compose ps

# Hentikan layanan
podman compose down
```

Aplikasi langsung aktif di `http://localhost:3000` dengan database tersimpan aman di volume `gpos_data`.

Pergantian hari di laporan mengikuti zona waktu `TZ` (bawaan `Asia/Jakarta`). Untuk WITA atau WIT: `TZ=Asia/Makassar podman compose up -d`.

---

## Akses Jarak Jauh & Tablet Kasir

### 1. Melalui Jaringan WiFi Toko (LAN)
Perangkat tablet atau ponsel di jaringan WiFi yang sama dapat mengakses IP lokal mesin server:
```
http://<IP-LOKAL-SERVER>:3000
```
Contoh: `http://192.168.100.8:3000`

### 2. Melalui Tailscale (VPN Mesh)
Jika mesin server terhubung ke Tailscale, akses dapat dilakukan dari perangkat mana saja yang berada dalam tailnet yang sama:
```
http://<IP-TAILSCALE>:3000
```

### 3. Melalui Cloudflare Tunnel
Untuk akses publik terenkripsi melalui domain Cloudflare:
```bash
cloudflared tunnel --url http://localhost:3000 --http-host-header localhost:3000
```

---

## Verifikasi & Kualitas Kode

Proyek ini dilengkapi dengan skrip pengujian dan audit kualitas otomatis:

```bash
# Jalankan linter ESLint dan audit anti-slop
cd frontend
pnpm run lint

# Jalankan pengujian end-to-end (Playwright), butuh backend dengan database kosong di port 8080
pnpm run test:e2e

# Jalankan pengujian backend
cd ../backend
cargo test
```

---

## Struktur Direktori

```
gpos/
├── assets/                  # Aset grafis (logo.svg, screenshots)
├── backend/                 # Layanan backend Rust
│   ├── src/
│   │   ├── routes/          # Handler modular (items, orders, reports)
│   │   ├── db.rs            # Konfigurasi database SQLite
│   │   ├── models.rs        # Struktur data domain
│   │   └── main.rs          # Inisialisasi router & server Axum
│   ├── Cargo.toml
│   └── Dockerfile           # Multi-stage image backend Rust
├── frontend/                # Antarmuka kasir Next.js
│   ├── e2e/                 # Pengujian otomatis Playwright
│   ├── scripts/             # Guard linter & aturan desain
│   ├── src/
│   │   ├── app/             # Halaman App Router (kasir, item, laporan)
│   │   ├── components/      # Komponen UI modular
│   │   └── lib/             # API client, store Zustand, helper
│   ├── Dockerfile           # Multi-stage standalone Next.js image
│   └── package.json
├── compose.yaml             # Konfigurasi Podman / Docker Compose
└── README.md                # Dokumentasi proyek
```
