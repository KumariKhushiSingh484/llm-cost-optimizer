import { NextResponse } from "next/server";
import { z } from "zod";

import { intakeResponseSchema } from "@/lib/intake-schema";
import { checkRateLimit } from "@/lib/rate-limit";


export const runtime = "nodejs";

const MAX_INPUT_LENGTH = 4000;

const requestSchema = z
  .object({
    text: z
      .string()
      .trim()
      .min(10, "Please describe your workload in more detail.")
      .max(MAX_INPUT_LENGTH, "Input is too long."),
  })
  .strict();

export async function POST(request: Request) {
  try {
    const contentLength = Number(
      request.headers.get("content-length") ?? 0
    );

    if (
      Number.isFinite(contentLength) &&
      contentLength > 20_000
    ) {
      return NextResponse.json(
        { error: "Request body is too large." },
        { status: 413 }
      );
    }

    // Check the IP-based rate limit before processing the request.
    let rateLimit;

    try {
      rateLimit = await checkRateLimit(request);
    } catch {
      return NextResponse.json(
        {
          error: "RATE_LIMIT_UNAVAILABLE",
          message:
            "The service is temporarily unavailable. Please try again later.",
        },
        { status: 503 }
      );
    }

    if (!rateLimit.allowed) {
      return NextResponse.json(
        {
          error: "RATE_LIMIT_EXCEEDED",
          message:
            "Too many requests. Please wait before trying again.",
          retryAfterSeconds: rateLimit.retryAfterSeconds,
        },
        {
          status: 429,
          headers: {
            "Retry-After": String(rateLimit.retryAfterSeconds),
          },
        }
      );
    }

    const body: unknown = await request.json();

    const parsedRequest = requestSchema.safeParse(body);

    if (!parsedRequest.success) {
      return NextResponse.json(
        {
          error: "Invalid workload description.",
          details: parsedRequest.error.flatten(),
        },
        { status: 400 }
      );
    }

    // AI remains disabled until strict cost reservation,
    // provider-side usage controls, and deployment security
    // are verified.
    const AI_INTAKE_ENABLED = false;

    if (!AI_INTAKE_ENABLED) {
      return NextResponse.json(
        {
          error: "AI_INTAKE_DISABLED",
          message:
            "AI intake is temporarily unavailable. Please use the manual workload form.",
          fallback: "manual",
        },
        { status: 503 }
      );
    }

    // Validate the expected response contract at the API boundary.
    // No provider call is made while AI intake is disabled.
    void intakeResponseSchema;
    void parsedRequest.data;

    return NextResponse.json(
      { error: "AI intake is not configured." },
      { status: 503 }
    );
  } catch {
    return NextResponse.json(
      {
        error: "INVALID_REQUEST",
        message: "Unable to process this request.",
      },
      { status: 400 }
    );
  }
}