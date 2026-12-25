import { describe, it, expect, vi, beforeEach } from "vitest";
import { POST } from "./route";
import { checkRateLimit } from "@/lib/rate-limit";

vi.mock("@/lib/rate-limit", () => ({
  checkRateLimit: vi.fn(),
}));

const mockedCheckRateLimit = vi.mocked(checkRateLimit);

describe("POST /api/intake", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    mockedCheckRateLimit.mockResolvedValue({
      allowed: true,
      remaining: 4,
      retryAfterSeconds: 0,
    });
  });

  it("returns 503 when AI intake is disabled", async () => {
    const request = new Request("http://localhost/api/intake", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        text: "We use Gemini for customer support chat.",
      }),
    });

    const response = await POST(request);
    const data = await response.json();

    expect(response.status).toBe(503);
    expect(data.error).toBe("AI_INTAKE_DISABLED");
    expect(data.fallback).toBe("manual");
    expect(mockedCheckRateLimit).toHaveBeenCalledOnce();
  });

  it("rejects an empty description", async () => {
    const request = new Request("http://localhost/api/intake", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        text: "",
      }),
    });

    const response = await POST(request);

    expect(response.status).toBe(400);
  });

  it("rejects a description that is too short", async () => {
    const request = new Request("http://localhost/api/intake", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        text: "short",
      }),
    });

    const response = await POST(request);

    expect(response.status).toBe(400);
  });

  it("rejects an input longer than 4000 characters", async () => {
    const request = new Request("http://localhost/api/intake", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        text: "a".repeat(4001),
      }),
    });

    const response = await POST(request);

    expect(response.status).toBe(400);
  });

  it("rejects an unexpected request field", async () => {
    const request = new Request("http://localhost/api/intake", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        text: "We use Gemini for customer support chat.",
        admin: true,
      }),
    });

    const response = await POST(request);

    expect(response.status).toBe(400);
  });

  it("rejects a malformed JSON request", async () => {
    const request = new Request("http://localhost/api/intake", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: "{invalid-json",
    });

    const response = await POST(request);

    expect(response.status).toBe(400);
  });

  it("returns 429 when the rate limit is exceeded", async () => {
    mockedCheckRateLimit.mockResolvedValue({
      allowed: false,
      remaining: 0,
      retryAfterSeconds: 30,
    });

    const request = new Request("http://localhost/api/intake", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        text: "We use Gemini for customer support chat.",
      }),
    });

    const response = await POST(request);
    const data = await response.json();

    expect(response.status).toBe(429);
    expect(data.error).toBe("RATE_LIMIT_EXCEEDED");
    expect(data.retryAfterSeconds).toBe(30);
    expect(response.headers.get("Retry-After")).toBe("30");
  });

  it("returns 503 when the rate limiter is unavailable", async () => {
    mockedCheckRateLimit.mockRejectedValue(
      new Error("Firestore unavailable")
    );

    const request = new Request("http://localhost/api/intake", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        text: "We use Gemini for customer support chat.",
      }),
    });

    const response = await POST(request);
    const data = await response.json();

    expect(response.status).toBe(503);
    expect(data.error).toBe("RATE_LIMIT_UNAVAILABLE");
  });

  it("rejects oversized request bodies before rate limiting", async () => {
    const request = new Request("http://localhost/api/intake", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Content-Length": "25000",
      },
      body: JSON.stringify({
        text: "We use Gemini for customer support chat.",
      }),
    });

    const response = await POST(request);

    expect(response.status).toBe(413);
    expect(mockedCheckRateLimit).not.toHaveBeenCalled();
  });
});