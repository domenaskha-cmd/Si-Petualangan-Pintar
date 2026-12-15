import { NextResponse } from "next/server";
import { DatabaseUnavailableError } from "@/db/bootstrap";

export interface ApiErrorBody {
  error: string;
  code: string;
  detail?: string;
}

/**
 * Single place that turns an exception into a useful response AND always logs
 * the real error with its stack. We never answer with an unexplained generic
 * message: `error` explains what happened to the user, `detail` carries the
 * underlying cause, and `console.error` prints the full object for the logs.
 */
export function apiErrorResponse(
  scope: string,
  err: unknown,
  userMessage: string
): NextResponse<ApiErrorBody> {
  if (err instanceof DatabaseUnavailableError) {
    console.error(`[api:${scope}] database tidak tersedia (${err.code}):`, err);
    return NextResponse.json<ApiErrorBody>(
      {
        error: `Penyimpanan online sedang tidak tersedia: ${err.message}.`,
        code: err.code,
        detail: err.message,
      },
      { status: 503 }
    );
  }

  const detail = err instanceof Error ? err.message : String(err);
  console.error(`[api:${scope}] gagal: ${detail}`, err);
  return NextResponse.json<ApiErrorBody>(
    { error: userMessage, code: "INTERNAL_ERROR", detail },
    { status: 500 }
  );
}

/** True when Postgres reports a unique constraint violation. */
export function isUniqueViolation(err: unknown): boolean {
  return (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    (err as { code?: unknown }).code === "23505"
  );
}
