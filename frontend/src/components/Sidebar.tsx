import Link from "next/link";
import { LayoutDashboard, ShoppingCart, Package, BarChart3 } from "lucide-react";

const links = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/kasir", label: "Kasir", icon: ShoppingCart },
  { href: "/item", label: "Item", icon: Package },
  { href: "/laporan", label: "Laporan", icon: BarChart3 },
];

// Desktop: fixed vertical left column (logo + menu grouped at top).
// Mobile: bottom nav bar (icon + small label) so it never overflows.
export function Sidebar() {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 flex h-14 border-t border-border bg-brand text-surface lg:static lg:inset-auto lg:h-screen lg:w-56 lg:flex-col lg:border-r lg:border-t-0">
      <span className="hidden px-4 py-4 font-display text-xl font-bold lg:block">
        gPOS
      </span>
      <div className="flex flex-1 flex-row lg:flex-col lg:flex-none">
        {links.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className="motion flex flex-1 flex-col items-center justify-center gap-0.5 py-1.5 text-surface/90 hover:bg-surface/15 lg:flex-none lg:flex-row lg:justify-start lg:gap-3 lg:px-4 lg:py-3"
          >
            <Icon size={18} />
            <span className="text-[10px] font-medium lg:text-sm">{label}</span>
          </Link>
        ))}
      </div>
    </nav>
  );
}
