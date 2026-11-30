import {
  BarChart3,
  Boxes,
  DollarSign,
  History,
  LayoutDashboard,
  Package,
  ShoppingCart,
  Truck,
  Users,
  Wallet,
  Warehouse,
  type LucideIcon,
} from "lucide-react";
import type { Permission } from "./permissions";

export type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  permission?: Permission;
};

export type NavGroup = {
  title: string;
  items: NavItem[];
};

export const navigation: NavGroup[] = [
  {
    title: "Overview",
    items: [{ label: "Dashboard", href: "/dashboard", icon: LayoutDashboard }],
  },
  {
    title: "Sell",
    items: [
      {
        label: "POS & Sales",
        href: "/dashboard/sales",
        icon: ShoppingCart,
        permission: "createSale",
      },
    ],
  },
  {
    title: "Stock",
    items: [
      {
        label: "Products",
        href: "/dashboard/products",
        icon: Package,
        permission: "manageProducts",
      },
      {
        label: "Inventory",
        href: "/dashboard/inventory",
        icon: Warehouse,
        permission: "manageInventory",
      },
      {
        label: "Purchases",
        href: "/dashboard/purchases",
        icon: Wallet,
        permission: "manageInventory",
      },
      {
        label: "Suppliers",
        href: "/dashboard/suppliers",
        icon: Truck,
        permission: "manageProducts",
      },
    ],
  },
  {
    title: "Finance",
    items: [
      {
        label: "Expenses",
        href: "/dashboard/expenses",
        icon: DollarSign,
        permission: "manageInventory",
      },
      {
        label: "Reports",
        href: "/dashboard/reports",
        icon: BarChart3,
        permission: "viewReports",
      },
    ],
  },
  {
    title: "Administration",
    items: [
      {
        label: "Users",
        href: "/dashboard/users",
        icon: Users,
        permission: "manageUsers",
      },
      {
        label: "Activity Logs",
        href: "/dashboard/activity-logs",
        icon: History,
        permission: "manageUsers",
      },
    ],
  },
];

export const brandIcon = Boxes;

export function findNavItem(pathname: string) {
  const all = navigation.flatMap((group) => group.items);

  return (
    all
      .filter((item) =>
        item.href === "/dashboard"
          ? pathname === "/dashboard"
          : pathname === item.href || pathname.startsWith(`${item.href}/`)
      )
      .sort((a, b) => b.href.length - a.href.length)[0] ?? null
  );
}
