# gPOS — ARCHITECTURE.md

## Stack
- **Frontend:** Next.js 15 (App Router) + TypeScript + Tailwind CSS
- **UI primitives:** shadcn/ui, re-themed to DESIGN.md tokens (no default violet)
- **State:** Zustand (cart, shift, UI) — light, no Redux
- **Icons:** Lucide
- **Charts:** Recharts (laporan, minimal)
- **Tests:** Vitest (units) + Playwright (E2E checkout flow)
- **Backend (later):** Rust (Axum) + SQLx + SQLite — separate service
- **Offline:** PWA service worker + localStorage queue

## Directory layout (frontend = `gpos-frontend/`)
```
gpos-frontend/
├── app/
│   ├── layout.tsx          # fonts, html lang=id, theme vars
│   ├── page.tsx            # Dashboard
│   ├── kasir/page.tsx      # Cashier (grid + cart sheet + numpad)
│   ├── item/page.tsx       # Catalog management
│   ├── laporan/page.tsx    # Reports
│   └── globals.css         # CSS variables from DESIGN.md
├── components/
│   ├── ui/                 # re-themed shadcn primitives
│   ├── ItemGrid.tsx        # responsive catalog grid
│   ├── CartSheet.tsx       # mobile bottom-sheet / desktop side panel
│   ├── TouchButton.tsx     # 48px touch target
│   ├── Numpad.tsx          # on-screen numeric keypad
│   └── EmptyState.tsx      # empty/loading/error states
├── lib/
│   ├── store.ts            # Zustand cart + shift store
│   ├── format.ts           # Rupiah / tabular formatting
│   └── mock-data.ts        # cafe + laundry sample items
├── public/manifest.webmanifest   # PWA
└── tailwind.config.ts      # maps CSS vars -> theme
```

## Module responsibilities
- `kasir`: pure UI + cart state. Talks to mock-data now, API later via `lib/api`.
- `item`: catalog CRUD UI over `lib/mock-data` (API later).
- `laporan`: reads aggregated sales (mock now).
- `lib/store`: single source of cart/shift truth; persists to localStorage.
- `lib/format`: ONLY place Rupiah/number formatting lives (DRY).

## Data model (mock → API)
- `Item { id, name, price, categoryId, unit: 'pcs'|'kg'|'service', isService }`
- `Category { id, name, kind: 'cafe'|'laundry' }`
- `OrderLine { itemId, qty, unitPrice, modifiers[], note }`
- `Order { id, lines[], total, tenders[], status, customer?, createdAt }`

## Boundaries
- UI never imports backend DB directly. API layer (`lib/api.ts`) is the only
  network touchpoint, so offline queueing swaps in cleanly.
- No component reaches across features; shared logic lives in `lib/`.
```
