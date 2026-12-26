
import { NextRequest, NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { z } from "zod";
import { adminDb } from "@/lib/firebase-admin";

export const runtime = "nodejs";

const breakdownSchema = z.object({
  workloadId: z.string().max(100),
  currentModel: z.string().max(150),
  recommendedModel: z.string().max(150),
  currentMonthlyCost: z.number().finite().nonnegative(),
  optimizedMonthlyCost: z.number().finite().nonnegative(),
  annualSavings: z.number().finite(),
  totalSavings: z.number().finite(),
  reasons: z.array(z.string().max(500)).max(10).optional(),
  assumptions: z.array(z.string().max(500)).max(10).optional(),
}).strict();

const reportSchema = z.object({
  currentMonthlyCost: z.number().finite().nonnegative(),
  optimizedMonthlyCost: z.number().finite().nonnegative(),
  monthlySavings: z.number().finite(),
  annualSavings: z.number().finite(),
  savingsPercentage: z.number().finite(),
  breakdown: z.array(breakdownSchema).max(10),
}).strict();

export async function POST(request: NextRequest) {
  try {
    const contentLength = Number(request.headers.get("content-length") || 0);

    if (contentLength > 16_000) {
      return NextResponse.json(
        { error: "Report is too large." },
        { status: 413 }
      );
    }

    const body = await request.json();
    const parsed = reportSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid report data." },
        { status: 400 }
      );
    }

    const reportRef = adminDb.collection("publicReports").doc();

    await reportRef.set({
      ...parsed.data,
      createdAt: FieldValue.serverTimestamp(),
    });

    return NextResponse.json(
      {
        id: reportRef.id,
        url: `/report/${reportRef.id}`,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Public report creation failed:", error);

    return NextResponse.json(
      { error: "Unable to create report." },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const id = request.nextUrl.searchParams.get("id");

    if (!id || !/^[a-zA-Z0-9]{20}$/.test(id)) {
      return NextResponse.json(
        { error: "Invalid report ID." },
        { status: 400 }
      );
    }

    const snapshot = await adminDb
      .collection("publicReports")
      .doc(id)
      .get();

    if (!snapshot.exists) {
      return NextResponse.json(
        { error: "Report not found." },
        { status: 404 }
      );
    }

    const data = snapshot.data();

    if (!data) {
      return NextResponse.json(
        { error: "Report not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      id: snapshot.id,
      currentMonthlyCost: data.currentMonthlyCost,
      optimizedMonthlyCost: data.optimizedMonthlyCost,
      monthlySavings: data.monthlySavings,
      annualSavings: data.annualSavings,
      savingsPercentage: data.savingsPercentage,
      breakdown: data.breakdown,
    });
  } catch (error) {
    console.error("Public report retrieval failed:", error);

    return NextResponse.json(
      { error: "Unable to retrieve report." },
      { status: 500 }
    );
  }
}
