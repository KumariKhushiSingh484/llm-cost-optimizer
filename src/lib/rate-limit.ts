import "server-only";

import { createHash } from "node:crypto";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase-admin";

const RATE_LIMIT_COLLECTION = "meterline_ai_rate_limits";

const MAX_REQUESTS = 5;
const WINDOW_MS = 60_000;

export type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
};

function getClientIp(request: Request): string | null {
  // This header must be set/overwritten by the trusted hosting proxy.
  // Do not expose this endpoint directly without a trusted proxy.
  const forwardedFor = request.headers.get("x-forwarded-for");

  if (!forwardedFor) {
    return null;
  }

  const ip = forwardedFor.split(",")[0]?.trim();

  if (!ip || ip.length > 100) {
    return null;
  }

  return ip;
}

function hashIp(ip: string): string {
  return createHash("sha256").update(ip).digest("hex");
}

export async function checkRateLimit(
  request: Request
): Promise<RateLimitResult> {
  const ip = getClientIp(request);

  // Fail closed: never allow an unidentified client to call AI.
  if (!ip) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: 60,
    };
  }

  const ipHash = hashIp(ip);
  const documentRef = adminDb
    .collection(RATE_LIMIT_COLLECTION)
    .doc(ipHash);

  const now = Date.now();
  const windowStart = Math.floor(now / WINDOW_MS) * WINDOW_MS;

  return adminDb.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(documentRef);

    const storedWindowStart = snapshot.exists
      ? Number(snapshot.get("windowStart") ?? 0)
      : 0;

    const storedCount = snapshot.exists
      ? Number(snapshot.get("count") ?? 0)
      : 0;

    const sameWindow = storedWindowStart === windowStart;

    const currentCount = sameWindow ? storedCount : 0;

    if (
      !Number.isSafeInteger(currentCount) ||
      currentCount < 0
    ) {
      throw new Error("Rate limit data is invalid.");
    }

    if (currentCount >= MAX_REQUESTS) {
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds: Math.max(
          1,
          Math.ceil((windowStart + WINDOW_MS - now) / 1000)
        ),
      };
    }

    transaction.set(
      documentRef,
      {
        windowStart,
        count: currentCount + 1,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

    return {
      allowed: true,
      remaining: MAX_REQUESTS - currentCount - 1,
      retryAfterSeconds: 0,
    };
  });
}