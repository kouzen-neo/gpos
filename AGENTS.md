# gPOS — AGENTS.md (Rules for AI coding agents)

These rules exist because AI-generated code tends to accumulate tech debt fast:
god files, duplicated logic, premature/over-abstraction, inconsistent naming,
and giant silent commits. Follow them on EVERY change. When in doubt, do less.

## 1. Do the minimum
- Implement exactly what was asked. No new files, modules, or abstractions
  unless explicitly requested.
- A one-line fix stays a one-line fix. Do NOT add interfaces, base classes,
  factories, or "strategy" patterns "for future extensibility."

## 2. No god files / god objects
- One file = one responsibility. Soft cap ~250 lines per file.
- Never let a single module know about auth + payment + notify + cache.
- Split by FEATURE, not by type dump (`app/kasir`, `app/item`, `lib/db`).

## 3. Abstraction discipline
- Extract a helper ONLY after the same block repeats 3× — not preemptively.
- Shallow duplication (3 similar blocks) is acceptable; a premature generic is
  not. Prefer clear over clever.

## 4. No defensive noise
- No try/except around code that cannot throw.
- No null-guards on values the type system already guarantees.
- No default branches for exhaustively-handled enums.

## 5. Consistent naming
- One entity = one name everywhere (`customer`, not `userData`/`userObj`/
  `profile`/`account`). Pick the word and reuse it.

## 6. Architecture approval first
- Before writing code for a non-trivial task, state: how many files, each
  file's responsibility, and what abstractions you introduce. Wait for approval.

## 7. Commits
- Small, focused commits with intent in the message
  ("add item catalog table", not "update"). Never one giant 500-line dump.

## 8. Comments explain WHY, not WHAT
- `// rate-limit 5 — audit Q3 required NIST 800-63B` not `// check attempts`.
- No section-header banners (`// ===== AUTH =====`). No TODO you won't fix.

## 9. Design tokens only
- All colors/fonts/radii come from `DESIGN.md` via CSS variables. No hardcoded
  `bg-green-700`, no inline hex.
- Never use Inter/Poppins/Geist, `transition-all`, `rounded-2xl`, or emoji
  icons. They fail the anti-slop guard.

## 10. Tests & verification
- Core flow (add item → pay → receipt) has a Playwright E2E test.
- Run the build + anti-slop lint before declaring done.

## 11. Offline-first mindset
- Cashier must work without network. Persist in-flight orders to localStorage.
  Backend is a sync target, not a hard dependency for the UI to function.

## 12. Dev vs Production server (akses jauh)
- `pnpm dev` (Next.js dev) membuka **WebSocket HMR** ke `/_next/webpack-hmr`.
  Tunnel/reverse-proxy (cloudflared, Tailscale funnel) sering gagal teruskan WS
  → halaman tampil tapi klik/tap mati ("tampil aja, nggak bisa dipakai").
- Untuk diakses dari jauh (Tailscale / cloudflared) PAKAI production:
  `pnpm build` lalu `pnpm start` (port 3000). Production TIDAK pakai WS → stabil di tunnel.
- Harian ngoding di lokal: `pnpm dev` (auto-reload). Mau demo/akses jauh: switch ke
  `pnpm build && pnpm start`. Production = statis, jadi tiap ubah kode harus rebuild.
- Cloudflared: `cloudflared tunnel --url http://localhost:3000` (tambah
  `--http-host-header localhost:3000` kalau host header bermasalah).
