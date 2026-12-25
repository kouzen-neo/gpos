import { NextRequest } from "next/server";

// Tunnel-safe proxy: frontend only ever talks to its own origin (/api/*),
// and the server forwards to the Rust backend. This avoids hardcoding
// localhost:8080 in the browser (which breaks behind cloudflared/Tailscale).
const BACKEND = process.env.GPOS_BACKEND ?? "http://localhost:8080";

async function proxy(req: NextRequest, path: string) {
  const url = `${BACKEND}${path}${req.nextUrl.search ?? ""}`;
  const body =
    req.method === "GET" || req.method === "DELETE"
      ? undefined
      : await req.text();
  let res: Response;
  try {
    res = await fetch(url, {
      method: req.method,
      headers: { "Content-Type": "application/json" },
      body,
    });
  } catch {
    // Backend is down: 502 tells the cashier app to queue the order offline.
    return Response.json({ error: "Server kasir tidak terjangkau" }, { status: 502 });
  }
  const text = await res.text();
  return new Response(text || null, {
    status: res.status,
    headers: { "Content-Type": "application/json" },
  });
}

export const GET = (r: NextRequest) => proxy(r, r.nextUrl.pathname.replace(/^\/api/, ""));
export const POST = (r: NextRequest) => proxy(r, r.nextUrl.pathname.replace(/^\/api/, ""));
export const PUT = (r: NextRequest) => proxy(r, r.nextUrl.pathname.replace(/^\/api/, ""));
export const DELETE = (r: NextRequest) => proxy(r, r.nextUrl.pathname.replace(/^\/api/, ""));
