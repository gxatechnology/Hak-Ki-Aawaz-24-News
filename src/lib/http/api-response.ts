import { NextResponse } from "next/server";
import { AuthError } from "@/lib/security/session";
import { ZodError } from "zod";

export function handleApiError(err: unknown) {
  if (err instanceof AuthError) {
    return NextResponse.json({ error: err.message }, { status: err.status });
  }
  if (err instanceof ZodError) {
    return NextResponse.json(
      { error: "Validation failed", issues: err.issues },
      { status: 400 }
    );
  }
  console.error("[api] Unhandled error:", err);
  return NextResponse.json({ error: "Internal server error" }, { status: 500 });
}
