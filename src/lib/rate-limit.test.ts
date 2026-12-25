import { beforeEach, describe, expect, it, vi } from "vitest";

const { runTransactionMock } = vi.hoisted(() => ({
  runTransactionMock: vi.fn(),
}));

vi.mock("server-only", () => ({}));

vi.mock("@/lib/firebase-admin", () => ({
  adminDb: {
    collection: vi.fn((collectionName: string) => ({
      doc: vi.fn((documentId: string) => ({
        path: `${collectionName}/${documentId}`,
      })),
    })),
    runTransaction: runTransactionMock,
  },
}));

vi.mock("firebase-admin/firestore", () => ({
  FieldValue: {
    serverTimestamp: () => "SERVER_TIMESTAMP",
  },
}));

import { checkRateLimit } from "./rate-limit";

function createSnapshot(
  exists: boolean,
  data: Record<string, unknown> = {}
) {
  return {
    exists,
    get: (field: string) => data[field],
  };
}

function createTransaction(
  data: Record<string, unknown> = {},
  exists = false
) {
  return {
    get: vi.fn(async () => createSnapshot(exists, data)),
    set: vi.fn(),
  };
}

describe("AI rate limiter", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("blocks requests without a client IP", async () => {
    const request = new Request("http://localhost/api/intake", {
      method: "POST",
    });

    const result = await checkRateLimit(request);

    expect(result.allowed).toBe(false);
    expect(result.remaining).toBe(0);
    expect(runTransactionMock).not.toHaveBeenCalled();
  });

  it("allows a request within the rate limit", async () => {
    const transaction = createTransaction();

    runTransactionMock.mockImplementation(
      async (callback) => callback(transaction)
    );

    const request = new Request("http://localhost/api/intake", {
      method: "POST",
      headers: {
        "x-forwarded-for": "192.0.2.10",
      },
    });

    const result = await checkRateLimit(request);

    expect(result.allowed).toBe(true);
    expect(result.remaining).toBe(4);
    expect(transaction.set).toHaveBeenCalledTimes(1);
  });

  it("blocks requests after five requests in the same window", async () => {
    const now = Date.now();
    const windowStart = Math.floor(now / 60_000) * 60_000;

    const transaction = createTransaction(
      {
        windowStart,
        count: 5,
      },
      true
    );

    runTransactionMock.mockImplementation(
      async (callback) => callback(transaction)
    );

    const request = new Request("http://localhost/api/intake", {
      method: "POST",
      headers: {
        "x-forwarded-for": "192.0.2.10",
      },
    });

    const result = await checkRateLimit(request);

    expect(result.allowed).toBe(false);
    expect(result.remaining).toBe(0);
    expect(result.retryAfterSeconds).toBeGreaterThan(0);
    expect(transaction.set).not.toHaveBeenCalled();
  });

  it("resets the counter in a new time window", async () => {
    const oldWindowStart =
      Math.floor(Date.now() / 60_000) * 60_000 - 60_000;

    const transaction = createTransaction(
      {
        windowStart: oldWindowStart,
        count: 5,
      },
      true
    );

    runTransactionMock.mockImplementation(
      async (callback) => callback(transaction)
    );

    const request = new Request("http://localhost/api/intake", {
      method: "POST",
      headers: {
        "x-forwarded-for": "192.0.2.10",
      },
    });

    const result = await checkRateLimit(request);

    expect(result.allowed).toBe(true);
    expect(result.remaining).toBe(4);
    expect(transaction.set).toHaveBeenCalledTimes(1);
  });
});