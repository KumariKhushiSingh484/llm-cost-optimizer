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
        collection: vi.fn((subCollectionName: string) => ({
          doc: vi.fn((subDocumentId: string) => ({
            path: `${collectionName}/${documentId}/${subCollectionName}/${subDocumentId}`,
          })),
        })),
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

import {
  reserveDailyBudget,
  settleDailyBudget,
  releaseDailyBudget,
} from "./ai-budget";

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
  budgetData: Record<string, unknown> = {},
  reservationData: Record<string, unknown> = {},
  budgetExists = false,
  reservationExists = false
) {
  return {
    get: vi.fn(async (ref: { path: string }) => {
      if (ref.path.includes("/reservations/")) {
        return createSnapshot(reservationExists, reservationData);
      }

      return createSnapshot(budgetExists, budgetData);
    }),
    set: vi.fn(),
    update: vi.fn(),
  };
}

describe("AI daily budget", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects zero estimated cost", async () => {
    await expect(reserveDailyBudget(0)).rejects.toThrow(
      "Estimated AI cost must be a positive number."
    );

    expect(runTransactionMock).not.toHaveBeenCalled();
  });

  it("rejects negative estimated cost", async () => {
    await expect(reserveDailyBudget(-1)).rejects.toThrow(
      "Estimated AI cost must be a positive number."
    );

    expect(runTransactionMock).not.toHaveBeenCalled();
  });

  it("rejects non-finite estimated cost", async () => {
    await expect(
      reserveDailyBudget(Number.NaN)
    ).rejects.toThrow(
      "Estimated AI cost must be a positive number."
    );

    expect(runTransactionMock).not.toHaveBeenCalled();
  });

  it("allows a reservation within the daily limit", async () => {
    const transaction = createTransaction();

    runTransactionMock.mockImplementation(
      async (callback) => callback(transaction)
    );

    const result = await reserveDailyBudget(1);

    expect(result.allowed).toBe(true);

    if (result.allowed) {
      expect(result.reservation.reservedMicros).toBe(1_000_000);
      expect(result.reservation.reservationId).toBeTruthy();
    }

    expect(transaction.set).toHaveBeenCalledTimes(2);
  });

  it("blocks a reservation that exceeds the daily limit", async () => {
    const transaction = createTransaction(
      {
        spentMicros: 4_500_000,
        reservedMicros: 400_000,
      },
      {},
      true
    );

    runTransactionMock.mockImplementation(
      async (callback) => callback(transaction)
    );

    const result = await reserveDailyBudget(0.2);

    expect(result.allowed).toBe(false);

    if (!result.allowed) {
      expect(result.reason).toBe("DAILY_LIMIT_REACHED");
      expect(result.remainingUsd).toBeCloseTo(0.1);
    }

    expect(transaction.set).not.toHaveBeenCalled();
  });

  it("rejects corrupted existing budget data", async () => {
    const transaction = createTransaction(
      {
        spentMicros: -1_000_000,
        reservedMicros: 0,
      },
      {},
      true
    );

    runTransactionMock.mockImplementation(
      async (callback) => callback(transaction)
    );

    await expect(reserveDailyBudget(1)).rejects.toThrow(
      "AI budget data is invalid."
    );

    expect(transaction.set).not.toHaveBeenCalled();
  });

  it("rejects negative actual settlement cost", async () => {
    await expect(
      settleDailyBudget(
        {
          reservationId: "test-reservation",
          budgetDate: "2026-12-24",
          reservedMicros: 1_000_000,
        },
        -0.5
      )
    ).rejects.toThrow(
      "Actual AI cost must be a non-negative number."
    );

    expect(runTransactionMock).not.toHaveBeenCalled();
  });

  it("records actual cost when it exceeds the reservation", async () => {
    const transaction = createTransaction(
      {
        reservedMicros: 1_000_000,
        spentMicros: 0,
      },
      {
        status: "reserved",
        estimatedMicros: 1_000_000,
      },
      true,
      true
    );

    runTransactionMock.mockImplementation(
      async (callback) => callback(transaction)
    );

    await expect(
      settleDailyBudget(
        {
          reservationId: "test-reservation",
          budgetDate: "2026-12-24",
          reservedMicros: 1_000_000,
        },
        1.5
      )
    ).resolves.toBeUndefined();

    expect(transaction.update).toHaveBeenCalledTimes(2);

    expect(transaction.update).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        spentMicros: 1_500_000,
        budgetExceeded: false,
      })
    );

    expect(transaction.update).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        status: "settled",
        actualMicros: 1_500_000,
        overrunMicros: 500_000,
      })
    );
  });

  it("marks the daily budget exceeded when actual spend crosses $5", async () => {
    const transaction = createTransaction(
      {
        reservedMicros: 1_000_000,
        spentMicros: 4_500_000,
      },
      {
        status: "reserved",
        estimatedMicros: 1_000_000,
      },
      true,
      true
    );

    runTransactionMock.mockImplementation(
      async (callback) => callback(transaction)
    );

    await settleDailyBudget(
      {
        reservationId: "test-reservation",
        budgetDate: "2026-12-24",
        reservedMicros: 1_000_000,
      },
      1
    );

    expect(transaction.update).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        spentMicros: 5_500_000,
        budgetExceeded: true,
      })
    );
  });

  it("settles a reservation and updates the budget", async () => {
    const transaction = createTransaction(
      {
        reservedMicros: 2_000_000,
        spentMicros: 1_000_000,
      },
      {
        status: "reserved",
        estimatedMicros: 2_000_000,
      },
      true,
      true
    );

    runTransactionMock.mockImplementation(
      async (callback) => callback(transaction)
    );

    await expect(
      settleDailyBudget(
        {
          reservationId: "test-reservation",
          budgetDate: "2026-12-24",
          reservedMicros: 2_000_000,
        },
        1.5
      )
    ).resolves.toBeUndefined();

    expect(transaction.update).toHaveBeenCalledTimes(2);

    expect(transaction.update).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        reservedMicros: 0,
        spentMicros: 2_500_000,
      })
    );
  });

  it("releases an unused reservation", async () => {
    const transaction = createTransaction(
      {
        reservedMicros: 2_000_000,
        spentMicros: 1_000_000,
      },
      {
        status: "reserved",
        estimatedMicros: 2_000_000,
      },
      true,
      true
    );

    runTransactionMock.mockImplementation(
      async (callback) => callback(transaction)
    );

    await expect(
      releaseDailyBudget({
        reservationId: "test-reservation",
        budgetDate: "2026-12-24",
        reservedMicros: 2_000_000,
      })
    ).resolves.toBeUndefined();

    expect(transaction.update).toHaveBeenCalledTimes(2);

    expect(transaction.update).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        reservedMicros: 0,
      })
    );
  });

  it("does not release an already settled reservation", async () => {
    const transaction = createTransaction(
      {
        reservedMicros: 0,
        spentMicros: 1_000_000,
      },
      {
        status: "settled",
        estimatedMicros: 2_000_000,
      },
      true,
      true
    );

    runTransactionMock.mockImplementation(
      async (callback) => callback(transaction)
    );

    await releaseDailyBudget({
      reservationId: "test-reservation",
      budgetDate: "2026-12-24",
      reservedMicros: 2_000_000,
    });

    expect(transaction.update).not.toHaveBeenCalled();
  });

  it("does not release an already released reservation twice", async () => {
    const transaction = createTransaction(
      {
        reservedMicros: 0,
        spentMicros: 0,
      },
      {
        status: "released",
        estimatedMicros: 2_000_000,
      },
      true,
      true
    );

    runTransactionMock.mockImplementation(
      async (callback) => callback(transaction)
    );

    await releaseDailyBudget({
      reservationId: "test-reservation",
      budgetDate: "2026-12-24",
      reservedMicros: 2_000_000,
    });

    expect(transaction.update).not.toHaveBeenCalled();
  });
});