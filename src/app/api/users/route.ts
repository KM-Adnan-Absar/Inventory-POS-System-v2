import { NextResponse } from "next/server";
import prisma from "@/src/lib/prisma";
import { authorize } from "@/src/lib/guard";
import { AppError, handleApiError } from "@/src/lib/errors";
import { createUserWithPassword } from "@/src/lib/create-user";
import { createActivityLog } from "@/src/lib/create-activity-log";
import { createUserSchema } from "@/src/lib/validations/user";

export async function GET() {
  try {
    const access = await authorize("manageUsers");
    if (access.response) return access.response;

    const users = await prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ total: users.length, users });
  } catch (error) {
    return handleApiError(error, "GET USERS ERROR");
  }
}

/** Admin creates a staff account (public sign up is disabled). */
export async function POST(request: Request) {
  try {
    const access = await authorize("manageUsers");
    if (access.response) return access.response;

    const currentUser = access.user;
    const input = createUserSchema.parse(await request.json());

    if (input.role === "SUPER_ADMIN" && currentUser.role !== "SUPER_ADMIN") {
      throw new AppError("Only SUPER_ADMIN can create this role.", 403);
    }

    const user = await createUserWithPassword(input);

    await createActivityLog({
      userId: currentUser.id,
      action: "CREATE",
      entity: "USER",
      entityId: user.id,
      description: `Created user: ${user.name}`,
      metadata: { email: user.email, role: user.role ?? "CASHIER" },
    });

    return NextResponse.json(
      { message: "User created successfully.", user },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error, "CREATE USER ERROR");
  }
}
