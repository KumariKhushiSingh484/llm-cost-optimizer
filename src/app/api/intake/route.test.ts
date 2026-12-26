
import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
  afterEach,
} from "vitest";

import { POST } from "./route";
import { checkRateLimit } from "@/lib/rate-limit";

import {
  reserveDailyBudget,
  settleDailyBudget,
  releaseDailyBudget,
} from "@/lib/ai-budget";

vi.mock("@/lib/rate-limit", () => ({
  checkRateLimit: vi.fn(),
}));

vi.mock("@/lib/ai-budget", () => ({
  reserveDailyBudget: vi.fn(),
  settleDailyBudget: vi.fn(),
  releaseDailyBudget: vi.fn(),
}));

const mockedCheckRateLimit = vi.mocked(checkRateLimit);
const mockedReserveDailyBudget = vi.mocked(reserveDailyBudget);
const mockedSettleDailyBudget = vi.mocked(settleDailyBudget);
const mockedReleaseDailyBudget = vi.mocked(releaseDailyBudget);

const testReservation = {
  reservationId: "test-reservation",
  budgetDate: "2026-12-26",
  reservedMicros: 10_000,
};

function createRequest(
  body: unknown = {
    text: "We use Gemini for customer support chat.",
  }
) {
  return new Request("http://localhost/api/intake", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body:
      typeof body === "string"
        ? body
        : JSON.stringify(body),
  });
}

function validWorkloadResponse() {
  return {
    workloads: [
      {
        provider: "Google Gemini",
        model: "",
        requests: 100,
        inputTokens: 100,
        outputTokens: 50,
        taskType: "Chat",
        quality: "Good enough is fine",
        cacheShare: 0,
        batchShare: 0,
        inferredFields: ["model"],
      },
    ],
  };
}

function mockCloudflareSuccess(
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  }
) {
  const result: Record<string, unknown> = {
    response: JSON.stringify(validWorkloadResponse()),
  };

  if (usage) {
    result.usage = usage;
  }

  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          result,
        }),
        {
          status: 200,
          headers: {
            "Content-Type": "application/json",
          },
        }
      )
    )
  );
}

function enableAiForTest() {
  vi.stubEnv("METERLINE_AI_INTAKE_ENABLED", "true");
  vi.stubEnv("CLOUDFLARE_ACCOUNT_ID", "test-account");
  vi.stubEnv("CLOUDFLARE_API_TOKEN", "test-token");
  vi.stubEnv(
    "CLOUDFLARE_AI_MODEL",
    "@cf/google/gemma-4-26b-a4b-it"
  );
}

describe("POST /api/intake", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    vi.stubEnv("METERLINE_AI_INTAKE_ENABLED", "false");
    vi.stubEnv("CLOUDFLARE_ACCOUNT_ID", "");
    vi.stubEnv("CLOUDFLARE_API_TOKEN", "");

    mockedCheckRateLimit.mockResolvedValue({
      allowed: true,
      remaining: 4,
      retryAfterSeconds: 0,
    });

    mockedReserveDailyBudget.mockResolvedValue({
      allowed: true,
      reservation: testReservation,
    });

    mockedSettleDailyBudget.mockResolvedValue(undefined);
    mockedReleaseDailyBudget.mockResolvedValue(undefined);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("returns 503 when AI intake is disabled", async () => {
    const response = await POST(createRequest());
    const data = await response.json();

    expect(response.status).toBe(503);
    expect(data.error).toBe("AI_INTAKE_DISABLED");
    expect(data.fallback).toBe("manual");
    expect(mockedCheckRateLimit).toHaveBeenCalledOnce();
    expect(mockedReserveDailyBudget).not.toHaveBeenCalled();
  });

  it("rejects an empty description", async () => {
    const response = await POST(
      createRequest({ text: "" })
    );

    expect(response.status).toBe(400);
  });

  it("rejects a description that is too short", async () => {
    const response = await POST(
      createRequest({ text: "short" })
    );

    expect(response.status).toBe(400);
  });

  it("rejects an input longer than 4000 characters", async () => {
    const response = await POST(
      createRequest({ text: "a".repeat(4001) })
    );

    expect(response.status).toBe(400);
  });

  it("rejects an unexpected request field", async () => {
    const response = await POST(
      createRequest({
        text: "We use Gemini for customer support chat.",
        admin: true,
      })
    );

    expect(response.status).toBe(400);
  });

  it("rejects a malformed JSON request", async () => {
    const response = await POST(
      createRequest("{invalid-json")
    );

    expect(response.status).toBe(400);
  });

  it("returns 429 when the rate limit is exceeded", async () => {
    mockedCheckRateLimit.mockResolvedValue({
      allowed: false,
      remaining: 0,
      retryAfterSeconds: 30,
    });

    const response = await POST(createRequest());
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

    const response = await POST(createRequest());
    const data = await response.json();

    expect(response.status).toBe(503);
    expect(data.error).toBe("RATE_LIMIT_UNAVAILABLE");
  });

  it("rejects oversized request bodies before rate limiting", async () => {
    const request = new Request(
      "http://localhost/api/intake",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Content-Length": "25000",
        },
        body: JSON.stringify({
          text: "We use Gemini for customer support chat.",
        }),
      }
    );

    const response = await POST(request);

    expect(response.status).toBe(413);
    expect(mockedCheckRateLimit).not.toHaveBeenCalled();
  });

  it("returns 503 when Cloudflare configuration is missing", async () => {
    vi.stubEnv("METERLINE_AI_INTAKE_ENABLED", "true");

    const response = await POST(createRequest());
    const data = await response.json();

    expect(response.status).toBe(503);
    expect(data.error).toBe("AI_CONFIGURATION_MISSING");
    expect(mockedReserveDailyBudget).not.toHaveBeenCalled();
  });

  it("blocks the request when the daily budget is exhausted", async () => {
    enableAiForTest();

    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    mockedReserveDailyBudget.mockResolvedValue({
      allowed: false,
      reason: "DAILY_LIMIT_REACHED",
      remainingUsd: 0,
    });

    const response = await POST(createRequest());
    const data = await response.json();

    expect(response.status).toBe(429);
    expect(data.error).toBe("DAILY_AI_BUDGET_REACHED");
    expect(mockedReserveDailyBudget).toHaveBeenCalledOnce();
    expect(mockedSettleDailyBudget).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("calculates actual cost from valid provider token usage", async () => {
    enableAiForTest();

    mockCloudflareSuccess({
      prompt_tokens: 1000,
      completion_tokens: 100,
      total_tokens: 1100,
    });

    const response = await POST(createRequest());
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);

    // Input: 1000 × $0.10 / 1M = $0.0001
    // Output: 100 × $0.30 / 1M = $0.00003

    expect(mockedSettleDailyBudget).toHaveBeenCalledOnce();

    const settlementCall =
      mockedSettleDailyBudget.mock.calls[0];

    expect(settlementCall[0]).toEqual(testReservation);
    expect(settlementCall[1]).toBeCloseTo(0.00013, 10);

    expect(mockedReserveDailyBudget).toHaveBeenCalledWith(0.01);
    expect(mockedReleaseDailyBudget).not.toHaveBeenCalled();
  });

  it("uses the full reserved amount when provider usage is missing", async () => {
    enableAiForTest();

    mockCloudflareSuccess();

    const response = await POST(createRequest());

    expect(response.status).toBe(200);

    expect(mockedSettleDailyBudget).toHaveBeenCalledWith(
      testReservation,
      0.01
    );
  });

  it("returns manual fallback for invalid AI output", async () => {
    enableAiForTest();

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            success: true,
            result: {
              response: JSON.stringify({
                workloads: [
                  {
                    provider: "Google Gemini",
                    model: "",
                    requests: 100,
                    inputTokens: 100,
                    outputTokens: 50,
                    taskType: "Chat",
                    quality: "Production",
                    cacheShare: 0,
                    batchShare: 0,
                    inferredFields: [],
                  },
                ],
              }),
              usage: {
                prompt_tokens: 100,
                completion_tokens: 50,
                total_tokens: 150,
              },
            },
          }),
          {
            status: 200,
            headers: {
              "Content-Type": "application/json",
            },
          }
        )
      )
    );

    const response = await POST(createRequest());
    const data = await response.json();

    expect(response.status).toBe(422);
    expect(data.error).toBe("AI_VALIDATION_FAILED");
    expect(data.fallback).toBe("manual");
    expect(mockedSettleDailyBudget).toHaveBeenCalledOnce();
  });

  it("settles the reserved amount when the provider request fails", async () => {
    enableAiForTest();

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            success: false,
            errors: [{ message: "Provider unavailable" }],
          }),
          { status: 500 }
        )
      )
    );

    const response = await POST(createRequest());
    const data = await response.json();

    expect(response.status).toBe(502);
    expect(data.error).toBe("AI_PROVIDER_ERROR");

    expect(mockedSettleDailyBudget).toHaveBeenCalledWith(
      testReservation,
      0.01
    );
  });

  it("settles the reserved amount when the provider request throws", async () => {
    enableAiForTest();

    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(
        new Error("Network failure")
      )
    );

    const response = await POST(createRequest());
    const data = await response.json();

    expect(response.status).toBe(503);
    expect(data.error).toBe("AI_INTAKE_FAILED");

    expect(mockedSettleDailyBudget).toHaveBeenCalledWith(
      testReservation,
      0.01
    );

    expect(mockedReleaseDailyBudget).not.toHaveBeenCalled();
  });
});
