import { connection, NextResponse } from "next/server";
import { getCurrentUser } from "./require-auth";
import { hasPermission, PERMISSIONS } from "./permissions";

type Permission = keyof typeof PERMISSIONS;

/**
 * Shared API guard.
 *
 *   const access = await authorize("manageInventory");
 *   if (access.response) return access.response;
 *   const user = access.user;
 */
export async function authorize(permission?: Permission) {
  // Opt out of static prerendering: results depend on the session cookie.
  await connection();

  const user = await getCurrentUser();

  if (!user) {
    return {
      user: null,
      response: NextResponse.json(
        { message: "Unauthorized. Please login." },
        { status: 401 }
      ),
    } as const;
  }

  if (permission && !hasPermission(user.role ?? "", permission)) {
    return {
      user: null,
      response: NextResponse.json(
        { message: "You do not have permission to do this." },
        { status: 403 }
      ),
    } as const;
  }

  return { user, response: null } as const;
}
