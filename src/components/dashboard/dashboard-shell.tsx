"use client";

import { ReactNode, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  ChevronDown,
  Menu,
  RefreshCw,
  X,
} from "lucide-react";

import LogoutButton from "../logout-button";
import ThemeToggle from "../theme-toggle";
import { Badge } from "@/components/ui/badge";
import { brandIcon as BrandIcon, findNavItem, navigation } from "@/src/lib/navigation";
import { hasPermission } from "@/src/lib/permissions";
import { cn } from "@/src/lib/utils";

type DashboardShellProps = {
  name: string;
  email: string;
  role: string;
  children: ReactNode;
};

interface LowStockProduct {
  id: number;
  name: string;
  sku: string;
  stock: number;
  reorderLevel: number;
}

const roleLabels: Record<string, string> = {
  SUPER_ADMIN: "Super Admin",
  ADMIN: "Admin",
  MANAGER: "Manager",
  CASHIER: "Cashier",
  STAFF: "Staff",
};

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

/* ------------------------------ Sidebar ------------------------------ */

function Sidebar({
  open,
  close,
  role,
}: {
  open: boolean;
  close: () => void;
  role: string;
}) {
  const pathname = usePathname();

  const groups = navigation
    .map((group) => ({
      ...group,
      items: group.items.filter(
        (item) => !item.permission || hasPermission(role, item.permission)
      ),
    }))
    .filter((group) => group.items.length > 0);

  return (
    <>
      {open && (
        <button
          aria-label="Close menu"
          onClick={close}
          className="fixed inset-0 z-[64] bg-black/50 backdrop-blur-[2px] lg:hidden"
        />
      )}

      <aside
        aria-label="Main navigation"
        className={cn(
          "fixed inset-y-0 left-0 z-[65] flex w-64 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-transform duration-300 lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="flex h-16 shrink-0 items-center justify-between px-5">
          <Link href="/dashboard" className="flex items-center gap-2.5" onClick={close}>
            <span className="flex size-9 items-center justify-center rounded-xl bg-sidebar-primary text-sidebar-primary-foreground shadow-lg shadow-primary/30">
              <BrandIcon size={19} />
            </span>
            <span className="text-lg font-semibold tracking-tight text-white">
              StockPilot
            </span>
          </Link>

          <button
            onClick={close}
            aria-label="Close menu"
            className="rounded-lg p-1.5 text-sidebar-foreground/60 transition hover:bg-sidebar-accent hover:text-white lg:hidden"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="scroll-thin flex-1 space-y-6 overflow-y-auto px-3 py-4">
          {groups.map((group) => (
            <div key={group.title}>
              <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-sidebar-foreground/40">
                {group.title}
              </p>

              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const active =
                    item.href === "/dashboard"
                      ? pathname === "/dashboard"
                      : pathname === item.href ||
                        pathname.startsWith(`${item.href}/`);

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={close}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition",
                        active
                          ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-md shadow-primary/25"
                          : "text-sidebar-foreground/75 hover:bg-sidebar-accent hover:text-white"
                      )}
                    >
                      <item.icon size={18} />
                      {item.label}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="shrink-0 border-t border-sidebar-border p-4">
          <div className="rounded-lg bg-sidebar-accent p-3">
            <p className="text-sm font-medium text-white">Need a hand?</p>
            <p className="mt-0.5 text-xs text-sidebar-foreground/60">
              Contact your administrator for access changes.
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}

/* --------------------------- Notifications --------------------------- */

function NotificationDropdown({
  products,
  loading,
  error,
  refresh,
  onClose,
}: {
  products: LowStockProduct[];
  loading: boolean;
  error: string;
  refresh: () => void;
  onClose: () => void;
}) {
  return (
    <div className="fixed right-3 top-[68px] z-[70] w-[min(360px,calc(100vw-24px))] overflow-hidden rounded-xl border border-border bg-popover shadow-xl sm:absolute sm:right-0 sm:top-12">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <div>
          <h3 className="font-semibold">Notifications</h3>
          <p className="text-xs text-muted-foreground">Stock alerts</p>
        </div>

        <button
          onClick={refresh}
          disabled={loading}
          aria-label="Refresh notifications"
          className="rounded-lg p-2 text-muted-foreground transition hover:bg-muted disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
        </button>
      </div>

      <div className="scroll-thin max-h-[min(360px,55vh)] overflow-y-auto">
        {loading && products.length === 0 ? (
          <p className="px-4 py-10 text-center text-sm text-muted-foreground">
            Loading...
          </p>
        ) : error ? (
          <div className="px-4 py-8 text-center">
            <AlertTriangle size={24} className="mx-auto mb-2 text-danger" />
            <p className="text-sm text-danger">{error}</p>
            <button onClick={refresh} className="mt-3 text-xs font-medium text-primary">
              Try again
            </button>
          </div>
        ) : products.length === 0 ? (
          <div className="px-4 py-10 text-center">
            <CheckCircle2 size={28} className="mx-auto mb-3 text-success" />
            <p className="text-sm font-medium">All caught up</p>
            <p className="mt-1 text-xs text-muted-foreground">
              No low stock notifications.
            </p>
          </div>
        ) : (
          <div>
            <div className="border-b border-border bg-warning-soft px-4 py-2">
              <p className="text-xs font-semibold text-warning">
                {products.length} low stock alert{products.length !== 1 ? "s" : ""}
              </p>
            </div>

            {products.map((product) => (
              <div
                key={product.id}
                className="flex gap-3 border-b border-border px-4 py-3 last:border-0"
              >
                <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-warning-soft text-warning">
                  <AlertTriangle size={17} />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{product.name}</p>
                  <p className="text-xs text-muted-foreground">SKU: {product.sku}</p>
                  <div className="mt-1.5 flex items-center gap-2">
                    <Badge variant="danger">Stock: {product.stock}</Badge>
                    <span className="text-xs text-muted-foreground">
                      Reorder at {product.reorderLevel}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="border-t border-border p-3">
        <Link
          href="/dashboard/inventory"
          onClick={onClose}
          className="block rounded-lg bg-primary/10 px-3 py-2 text-center text-sm font-medium text-primary transition hover:bg-primary/15"
        >
          Open inventory
        </Link>
      </div>
    </div>
  );
}

/* ------------------------------- Shell ------------------------------- */

export default function DashboardShell({
  name,
  email,
  role,
  children,
}: DashboardShellProps) {
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const [lowStock, setLowStock] = useState<LowStockProduct[]>([]);
  const [notificationLoading, setNotificationLoading] = useState(true);
  const [notificationError, setNotificationError] = useState("");

  const notificationRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  const currentPage = findNavItem(pathname);

  const loadNotifications = useCallback(async () => {
    try {
      setNotificationLoading(true);
      setNotificationError("");

      const response = await fetch("/api/dashboard/low-stock", {
        cache: "no-store",
      });
      const data = await response.json();

      if (!response.ok) throw new Error(data.message);
      if (!Array.isArray(data)) throw new Error("Invalid response");

      setLowStock(data);
    } catch {
      setNotificationError("Failed to load notifications.");
    } finally {
      setNotificationLoading(false);
    }
  }, []);

  // Initial load + refresh every minute
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadNotifications();
    const interval = setInterval(loadNotifications, 60000);
    return () => clearInterval(interval);
  }, [loadNotifications]);

  // Close menus on outside click / Escape
  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node;

      if (notificationRef.current && !notificationRef.current.contains(target)) {
        setNotificationOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(target)) {
        setUserMenuOpen(false);
      }
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setNotificationOpen(false);
        setUserMenuOpen(false);
        setSidebarOpen(false);
      }
    };

    document.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  // Lock body scroll while the mobile drawer is open
  useEffect(() => {
    if (!sidebarOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [sidebarOpen]);

  return (
    <div className="min-h-screen bg-background">
      <Sidebar open={sidebarOpen} close={() => setSidebarOpen(false)} role={role} />

      <div className="lg:pl-64">
        <header className="sticky top-0 z-40 flex h-16 items-center justify-between gap-3 border-b border-border bg-background/80 px-4 backdrop-blur sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
              className="inline-flex size-9 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition hover:bg-muted lg:hidden"
            >
              <Menu size={18} />
            </button>

            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">
                {currentPage?.label ?? "Dashboard"}
              </p>
              <p className="hidden text-xs text-muted-foreground sm:block">
                StockPilot workspace
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle />

            <div ref={notificationRef} className="relative">
              <button
                onClick={() => {
                  setNotificationOpen((value) => !value);
                  setUserMenuOpen(false);
                }}
                aria-label="Notifications"
                className="relative inline-flex size-9 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition hover:bg-muted hover:text-foreground"
              >
                <Bell size={17} />
                {lowStock.length > 0 && (
                  <span className="absolute -right-1 -top-1 flex min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-semibold text-white">
                    {lowStock.length > 9 ? "9+" : lowStock.length}
                  </span>
                )}
              </button>

              {notificationOpen && (
                <NotificationDropdown
                  products={lowStock}
                  loading={notificationLoading}
                  error={notificationError}
                  refresh={loadNotifications}
                  onClose={() => setNotificationOpen(false)}
                />
              )}
            </div>

            <div ref={userMenuRef} className="relative">
              <button
                onClick={() => {
                  setUserMenuOpen((value) => !value);
                  setNotificationOpen(false);
                }}
                className="flex items-center gap-2 rounded-lg border border-border bg-card py-1 pl-1 pr-2 transition hover:bg-muted"
              >
                <span className="flex size-7 items-center justify-center rounded-md bg-primary text-xs font-semibold text-primary-foreground">
                  {initials(name) || "U"}
                </span>
                <span className="hidden max-w-32 truncate text-sm font-medium sm:block">
                  {name}
                </span>
                <ChevronDown size={14} className="text-muted-foreground" />
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 top-12 z-[70] w-64 overflow-hidden rounded-xl border border-border bg-popover p-2 shadow-xl">
                  <div className="px-3 py-2">
                    <p className="truncate text-sm font-semibold">{name}</p>
                    <p className="truncate text-xs text-muted-foreground">{email}</p>
                    <Badge variant="primary" className="mt-2">
                      {roleLabels[role] ?? role}
                    </Badge>
                  </div>
                  <div className="my-1 border-t border-border" />
                  <LogoutButton />
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1400px] p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
