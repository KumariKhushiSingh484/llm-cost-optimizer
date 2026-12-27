import { NextRequest, NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { FieldValue } from "firebase-admin/firestore";
import { Resend } from "resend";
import { z } from "zod";
import { adminDb } from "@/lib/firebase-admin";

export const runtime = "nodejs";

const schema = z.object({
  reportId: z.string().regex(/^[a-zA-Z0-9]{20}$/),
  email: z.string().trim().email().max(254),
  company: z.string().trim().max(120).optional().default(""),
  role: z.string().trim().max(100).optional().default(""),
  spendBand: z.string().trim().max(50).optional().default(""),
}).strict();

const MAX_REQUESTS = 3;
const WINDOW_MS = 10 * 60 * 1000;

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;", "<": "&lt;", ">": "&gt;",
      '"': "&quot;", "'": "&#39;",
    };
    return entities[character] ?? character;
  });
}

async function checkEmailRateLimit(request: NextRequest) {
  const forwardedFor = request.headers.get("x-forwarded-for");
  const ip = forwardedFor?.split(",")[0]?.trim();

  if (!ip || ip.length > 100) return false;

  const id = createHash("sha256").update(ip).digest("hex");
  const ref = adminDb.collection("meterline_email_rate_limits").doc(id);
  const now = Date.now();
  const windowStart = Math.floor(now / WINDOW_MS) * WINDOW_MS;

  return adminDb.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(ref);
    const oldWindow = Number(snapshot.get("windowStart") ?? 0);
    const oldCount = Number(snapshot.get("count") ?? 0);
    const count = oldWindow === windowStart ? oldCount : 0;

    if (!Number.isSafeInteger(count) || count < 0) {
      throw new Error("Invalid email rate limit data.");
    }

    if (count >= MAX_REQUESTS) return false;

    transaction.set(ref, {
      windowStart,
      count: count + 1,
      updatedAt: FieldValue.serverTimestamp(),
    });

    return true;
  });
}

export async function POST(request: NextRequest) {
  try {
    const contentLength = Number(request.headers.get("content-length") || 0);

    if (contentLength > 5000) {
      return NextResponse.json(
        { error: "Request is too large." },
        { status: 413 }
      );
    }

    if (!process.env.RESEND_API_KEY || !process.env.RESEND_FROM_EMAIL) {
      return NextResponse.json(
        { error: "EMAIL_CONFIGURATION_MISSING" },
        { status: 503 }
      );
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
    }

    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please provide a valid email and report." },
        { status: 400 }
      );
    }

    let allowed: boolean;
    try {
      allowed = await checkEmailRateLimit(request);
    } catch (error) {
      console.error("Email rate limiter failed:", error);
      return NextResponse.json(
        { error: "RATE_LIMIT_UNAVAILABLE" },
        { status: 503 }
      );
    }

    if (!allowed) {
      return NextResponse.json(
        { error: "RATE_LIMIT_EXCEEDED" },
        { status: 429 }
      );
    }

    const { reportId, email, company, role, spendBand } = parsed.data;
    const reportRef = adminDb.collection("publicReports").doc(reportId);
    const reportSnapshot = await reportRef.get();

    if (!reportSnapshot.exists) {
      return NextResponse.json({ error: "Report not found." }, { status: 404 });
    }

    const report = reportSnapshot.data();
    if (!report) {
      return NextResponse.json({ error: "Report not found." }, { status: 404 });
    }

    const leadRef = adminDb.collection("reportLeads").doc();
    await leadRef.set({
      email,
      company,
      role,
      spendBand,
      reportId,
      emailStatus: "pending",
      createdAt: FieldValue.serverTimestamp(),
    });

    const reportUrl = `${request.nextUrl.origin}/report/${reportId}`;
    const money = (value: unknown) =>
      `$${(Number(value) || 0).toFixed(2)}`;

    const resend = new Resend(process.env.RESEND_API_KEY);
    const result = await resend.emails.send({
      from: process.env.RESEND_FROM_EMAIL,
      to: email,
      subject: "Your SpendLens AI Cost Optimization Report",
      html: `
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#172033">
          <h1>Your SpendLens Report</h1>
          <p>Your AI workload cost optimization report is ready.</p>
          <p><strong>Current monthly cost:</strong> ${money(report.currentMonthlyCost)}</p>
          <p><strong>Optimized monthly cost:</strong> ${money(report.optimizedMonthlyCost)}</p>
          <p><strong>Estimated monthly savings:</strong> ${money(report.monthlySavings)}</p>
          <p><strong>Estimated annual savings:</strong> ${money(report.annualSavings)}</p>
          <p><a href="${escapeHtml(reportUrl)}">View your full report</a></p>
          <p style="color:#64748b;font-size:12px">Estimates depend on the assumptions in your report.</p>
          <p>SpendLens by Meterline</p>
        </div>
      `,
    });

    if (result.error) {
      await leadRef.update({
        emailStatus: "failed",
        emailError: result.error.message.slice(0, 300),
      });
      console.error("Resend delivery failed:", result.error);
      return NextResponse.json(
        { error: "EMAIL_DELIVERY_FAILED" },
        { status: 502 }
      );
    }

    await leadRef.update({
      emailStatus: "sent",
      resendEmailId: result.data?.id ?? null,
      sentAt: FieldValue.serverTimestamp(),
    });

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error("Report email request failed:", error);
    return NextResponse.json(
      { error: "Unable to email report." },
      { status: 500 }
    );
  }
}
