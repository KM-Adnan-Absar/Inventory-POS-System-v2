export const ROLES = {
  SUPER_ADMIN: "SUPER_ADMIN",
  ADMIN: "ADMIN",
  MANAGER: "MANAGER",
  CASHIER: "CASHIER",
  STAFF: "STAFF",
} as const;

export type Role = (typeof ROLES)[keyof typeof ROLES];

export const ALL_ROLES = Object.values(ROLES) as Role[];

export const PERMISSIONS = {
  manageUsers: ["SUPER_ADMIN", "ADMIN"],

  manageProducts: ["SUPER_ADMIN", "ADMIN", "MANAGER"],

  manageInventory: ["SUPER_ADMIN", "ADMIN", "MANAGER"],

  createSale: ["SUPER_ADMIN", "ADMIN", "MANAGER", "CASHIER"],

  viewReports: ["SUPER_ADMIN", "ADMIN", "MANAGER"],
} as const;

export type Permission = keyof typeof PERMISSIONS;

export function hasPermission(role: string, permission: Permission) {
  return (PERMISSIONS[permission] as readonly string[]).includes(role);
}
