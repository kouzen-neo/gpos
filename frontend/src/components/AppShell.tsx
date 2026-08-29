import type { ReactNode } from "react";
import { Sidebar } from "./Sidebar";

// Shared shell: sidebar (left on desktop, bottom nav on mobile) + content.
// pb on content clears the mobile bottom nav (AGENTS.md: minimal, no dead code).
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      <Sidebar />
      <div className="flex flex-1 min-w-0 overflow-x-hidden flex-col pb-14 lg:pb-0">{children}</div>
    </div>
  );
}
