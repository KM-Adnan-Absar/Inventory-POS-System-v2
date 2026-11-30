import { NextResponse } from "next/server";
import { ZodError } from "zod";

/** An error whose message is safe to show to the client. */
export class AppError extends Error {
  status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.name = "AppError";
    this.status = status;
  }
}

/**
 * Convert any thrown value into a JSON response.
 * Only AppError and validation errors expose their details;
 * everything else is logged and returned as a generic 500.
 */
export function handleApiError(error: unknown, label: string) {
  if (error instanceof AppError) {
    return NextResponse.json({ message: error.message }, { status: error.status });
  }

  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        message: error.issues[0]?.message ?? "Invalid request data.",
        errors: error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      },
      { status: 400 }
    );
  }

  console.error(`${label}:`, error);

  return NextResponse.json(
    { message: "Something went wrong. Please try again." },
    { status: 500 }
  );
}
