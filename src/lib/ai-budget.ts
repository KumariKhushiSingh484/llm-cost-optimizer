import "server-only";

import { randomUUID } from "node:crypto";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase-admin";

const DAILY_LIMIT_USD = 5;
const USD_TO_MICROS = 1_000_000;
const DAILY_LIMIT_MICROS = DAILY_LIMIT_USD * USD_TO_MICROS;

const BUDGET_COLLECTION = "meterline_ai_daily_budgets";

export type BudgetReservation = {
  reservationId: string;
  budgetDate: string;
  reservedMicros: number;
};

export type BudgetResult =
  | {
      allowed: true;
      reservation: BudgetReservation;
    }
  | {
      allowed: false;
      reason: "DAILY_LIMIT_REACHED";
      remainingUsd: number;
    };

function getUtcDateKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function toMicros(usd: number): number {
  if (!Number.isFinite(usd) || usd <= 0) {
    throw new Error("Estimated AI cost must be a positive number.");
  }

  const micros = Math.ceil(usd * USD_TO_MICROS);

  if (!Number.isSafeInteger(micros) || micros <= 0) {
    throw new Error("Estimated AI cost is outside the supported range.");
  }

  return micros;
}

function readNonNegativeInteger(
  value: unknown,
  fieldName: string,
  fallback = 0
): number {
  const parsed = value === undefined ? fallback : Number(value);

  if (!Number.isSafeInteger(parsed) || parsed < 0) {
    throw new Error(`AI budget data is invalid. Field: ${fieldName}`);
  }

  return parsed;
}

function validateReservation(reservation: BudgetReservation): void {
  if (
    !reservation ||
    typeof reservation.reservationId !== "string" ||
    reservation.reservationId.trim().length === 0 ||
    typeof reservation.budgetDate !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(reservation.budgetDate) ||
    !Number.isSafeInteger(reservation.reservedMicros) ||
    reservation.reservedMicros <= 0
  ) {
    throw new Error("AI budget reservation is invalid.");
  }
}

/**
 * Reserves estimated AI spend before an API request.
 * Firestore transaction makes the daily cap check atomic.
 */
export async function reserveDailyBudget(
  estimatedCostUsd: number
): Promise<BudgetResult> {
  const estimatedMicros = toMicros(estimatedCostUsd);
  const budgetDate = getUtcDateKey();

  const budgetRef = adminDb
    .collection(BUDGET_COLLECTION)
    .doc(budgetDate);

  const reservationId = randomUUID();

  const reservationRef = budgetRef
    .collection("reservations")
    .doc(reservationId);

  return adminDb.runTransaction(async (transaction) => {
    const budgetSnapshot = await transaction.get(budgetRef);

    const spentMicros = budgetSnapshot.exists
      ? readNonNegativeInteger(
          budgetSnapshot.get("spentMicros"),
          "spentMicros"
        )
      : 0;

    const reservedMicros = budgetSnapshot.exists
      ? readNonNegativeInteger(
          budgetSnapshot.get("reservedMicros"),
          "reservedMicros"
        )
      : 0;

    const totalCommitted = spentMicros + reservedMicros;

    if (!Number.isSafeInteger(totalCommitted)) {
      throw new Error("AI budget data is invalid.");
    }

    if (totalCommitted + estimatedMicros > DAILY_LIMIT_MICROS) {
      return {
        allowed: false,
        reason: "DAILY_LIMIT_REACHED",
        remainingUsd: Math.max(
          0,
          (DAILY_LIMIT_MICROS - totalCommitted) / USD_TO_MICROS
        ),
      };
    }

    transaction.set(
      budgetRef,
      {
        date: budgetDate,
        limitMicros: DAILY_LIMIT_MICROS,
        spentMicros,
        reservedMicros: reservedMicros + estimatedMicros,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

    transaction.set(reservationRef, {
      reservationId,
      estimatedMicros,
      status: "reserved",
      createdAt: FieldValue.serverTimestamp(),
    });

    return {
      allowed: true,
      reservation: {
        reservationId,
        budgetDate,
        reservedMicros: estimatedMicros,
      },
    };
  });
}

/**
 * Settles a reservation using actual provider usage.
 * Actual cost is recorded transparently, including overruns.
 */
export async function settleDailyBudget(
  reservation: BudgetReservation,
  actualCostUsd: number
): Promise<void> {
  validateReservation(reservation);

  if (!Number.isFinite(actualCostUsd) || actualCostUsd < 0) {
    throw new Error("Actual AI cost must be a non-negative number.");
  }

  const actualMicros = Math.ceil(actualCostUsd * USD_TO_MICROS);

  if (!Number.isSafeInteger(actualMicros)) {
    throw new Error("Actual AI cost is outside the supported range.");
  }

  const budgetRef = adminDb
    .collection(BUDGET_COLLECTION)
    .doc(reservation.budgetDate);

  const reservationRef = budgetRef
    .collection("reservations")
    .doc(reservation.reservationId);

  await adminDb.runTransaction(async (transaction) => {
    const [budgetSnapshot, reservationSnapshot] =
      await Promise.all([
        transaction.get(budgetRef),
        transaction.get(reservationRef),
      ]);

    if (!budgetSnapshot.exists || !reservationSnapshot.exists) {
      throw new Error("AI budget reservation was not found.");
    }

    if (reservationSnapshot.get("status") !== "reserved") {
      return;
    }

    const storedReservationMicros = readNonNegativeInteger(
      reservationSnapshot.get("estimatedMicros"),
      "estimatedMicros"
    );

    if (
      storedReservationMicros <= 0 ||
      storedReservationMicros !== reservation.reservedMicros
    ) {
      throw new Error("AI budget reservation does not match.");
    }

    const currentReserved = readNonNegativeInteger(
      budgetSnapshot.get("reservedMicros"),
      "reservedMicros"
    );

    const currentSpent = readNonNegativeInteger(
      budgetSnapshot.get("spentMicros"),
      "spentMicros"
    );

    if (currentReserved < storedReservationMicros) {
      throw new Error("AI budget data is invalid. Settlement blocked.");
    }

    const newSpent = currentSpent + actualMicros;

    if (!Number.isSafeInteger(newSpent)) {
      throw new Error("AI budget total is outside the supported range.");
    }

    const overrunMicros = Math.max(
      0,
      actualMicros - storedReservationMicros
    );

    transaction.update(budgetRef, {
      reservedMicros: currentReserved - storedReservationMicros,
      spentMicros: newSpent,
      budgetExceeded: newSpent > DAILY_LIMIT_MICROS,
      updatedAt: FieldValue.serverTimestamp(),
    });

    transaction.update(reservationRef, {
      status: "settled",
      actualMicros,
      overrunMicros,
      settledAt: FieldValue.serverTimestamp(),
    });
  });
}

/**
 * Releases an unused reservation.
 * Call only when no billable provider usage occurred.
 */
export async function releaseDailyBudget(
  reservation: BudgetReservation
): Promise<void> {
  validateReservation(reservation);

  const budgetRef = adminDb
    .collection(BUDGET_COLLECTION)
    .doc(reservation.budgetDate);

  const reservationRef = budgetRef
    .collection("reservations")
    .doc(reservation.reservationId);

  await adminDb.runTransaction(async (transaction) => {
    const [budgetSnapshot, reservationSnapshot] =
      await Promise.all([
        transaction.get(budgetRef),
        transaction.get(reservationRef),
      ]);

    if (!budgetSnapshot.exists || !reservationSnapshot.exists) {
      throw new Error("AI budget reservation was not found.");
    }

    if (reservationSnapshot.get("status") !== "reserved") {
      return;
    }

    const storedReservationMicros = readNonNegativeInteger(
      reservationSnapshot.get("estimatedMicros"),
      "estimatedMicros"
    );

    if (
      storedReservationMicros <= 0 ||
      storedReservationMicros !== reservation.reservedMicros
    ) {
      throw new Error("AI budget reservation does not match.");
    }

    const currentReserved = readNonNegativeInteger(
      budgetSnapshot.get("reservedMicros"),
      "reservedMicros"
    );

    if (currentReserved < storedReservationMicros) {
      throw new Error("AI budget data is invalid. Release blocked.");
    }

    transaction.update(budgetRef, {
      reservedMicros: currentReserved - storedReservationMicros,
      updatedAt: FieldValue.serverTimestamp(),
    });

    transaction.update(reservationRef, {
      status: "released",
      releasedAt: FieldValue.serverTimestamp(),
    });
  });
}