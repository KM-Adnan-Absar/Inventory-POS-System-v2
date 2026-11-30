import { hashPassword } from "better-auth/crypto";
import prisma from "./prisma";
import { AppError } from "./errors";

type NewUser = {
  name: string;
  email: string;
  password: string;
  role: string;
};

/**
 * Creates a user with a credential account, the same shape Better Auth
 * creates for email + password. Used by the admin "create staff" API and
 * by the seed script (public sign up is disabled).
 */
export async function createUserWithPassword(input: NewUser) {
  const email = input.email.trim().toLowerCase();

  const existing = await prisma.user.findUnique({ where: { email } });

  if (existing) {
    throw new AppError("A user with this email already exists.", 409);
  }

  const passwordHash = await hashPassword(input.password);
  const id = crypto.randomUUID().replace(/-/g, "");

  return prisma.user.create({
    data: {
      id,
      name: input.name.trim(),
      email,
      emailVerified: true,
      role: input.role,
      accounts: {
        create: {
          id: crypto.randomUUID().replace(/-/g, ""),
          accountId: id,
          providerId: "credential",
          password: passwordHash,
        },
      },
    },
    select: { id: true, name: true, email: true, role: true, createdAt: true },
  });
}
