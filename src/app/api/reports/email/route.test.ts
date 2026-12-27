import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const mocks = vi.hoisted(() => ({
  getReport: vi.fn(),
  saveLead: vi.fn(),
  updateLead: vi.fn(),
  runTransaction: vi.fn(),
  sendEmail: vi.fn(),
  transactionGet: vi.fn(),
  transactionSet: vi.fn(),
}));

vi.mock("@/lib/firebase-admin", () => ({
  adminDb: {
    collection: vi.fn((name: string) => ({
      doc: vi.fn(() => {
        if (name === "publicReports") {
          return { get: mocks.getReport };
        }
        if (name === "reportLeads") {
          return { set: mocks.saveLead, update: mocks.updateLead };
        }
        return {};
      }),
    })),
    runTransaction: mocks.runTransaction,
  },
}));

vi.mock("firebase-admin/firestore", () => ({
  FieldValue: {
    serverTimestamp: vi.fn(() => "TEST_TIMESTAMP"),
  },
}));

vi.mock("resend", () => ({
  Resend: class {
    emails = { send: mocks.sendEmail };
    constructor(key: string) { void key; }
  },
}));

import { POST } from "./route";
import { NextRequest } from "next/server";

const validBody = {
  reportId: "12345678901234567890",
  email: "customer@example.com",
  company: "Test Company",
  role: "Developer",
  spendBand: "$100-$500",
};

function createRequest(body: unknown = validBody) {
  return new NextRequest("http://localhost:3000/api/reports/email", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-forwarded-for": "127.0.0.1",
    },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

describe("POST /api/reports/email", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    vi.stubEnv("RESEND_API_KEY", "test-api-key");
    vi.stubEnv("RESEND_FROM_EMAIL", "onboarding@resend.dev");

    mocks.runTransaction.mockImplementation(async (callback) =>
      callback({
        get: mocks.transactionGet,
        set: mocks.transactionSet,
      })
    );

    mocks.transactionGet.mockResolvedValue({
      get: vi.fn(() => 0),
    });

    mocks.getReport.mockResolvedValue({
      exists: true,
      data: () => ({
        currentMonthlyCost: 100,
        optimizedMonthlyCost: 60,
        monthlySavings: 40,
        annualSavings: 480,
      }),
    });

    mocks.saveLead.mockResolvedValue(undefined);
    mocks.updateLead.mockResolvedValue(undefined);
    mocks.sendEmail.mockResolvedValue({
      data: { id: "test-email-id" },
      error: null,
    });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("returns 503 when email configuration is missing", async () => {
    vi.stubEnv("RESEND_API_KEY", "");

    const response = await POST(createRequest());

    expect(response.status).toBe(503);
    expect(mocks.sendEmail).not.toHaveBeenCalled();
  });

  it("rejects an invalid email address", async () => {
    const response = await POST(
      createRequest({ ...validBody, email: "invalid-email" })
    );

    expect(response.status).toBe(400);
    expect(mocks.sendEmail).not.toHaveBeenCalled();
  });

  it("rejects malformed JSON", async () => {
    const response = await POST(createRequest("{invalid-json"));

    expect(response.status).toBe(400);
  });

  it("returns 429 when the email rate limit is exceeded", async () => {
    mocks.transactionGet.mockResolvedValue({
      get: vi.fn((field: string) =>
        field === "windowStart" ? Date.now() - (Date.now() % 600000) : 3
      ),
    });

    const response = await POST(createRequest());

    expect(response.status).toBe(429);
    expect(mocks.getReport).not.toHaveBeenCalled();
    expect(mocks.sendEmail).not.toHaveBeenCalled();
  });

  it("returns 404 when the report does not exist", async () => {
    mocks.getReport.mockResolvedValue({ exists: false });

    const response = await POST(createRequest());

    expect(response.status).toBe(404);
    expect(mocks.sendEmail).not.toHaveBeenCalled();
  });

  it("saves the lead and sends the report email successfully", async () => {
    const response = await POST(createRequest());
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(mocks.saveLead).toHaveBeenCalledOnce();
    expect(mocks.sendEmail).toHaveBeenCalledOnce();
    expect(mocks.updateLead).toHaveBeenCalledWith(
      expect.objectContaining({
        emailStatus: "sent",
        resendEmailId: "test-email-id",
      })
    );
  });

  it("returns 502 and marks the lead failed when Resend fails", async () => {
    mocks.sendEmail.mockResolvedValue({
      data: null,
      error: { message: "Test delivery failure" },
    });

    const response = await POST(createRequest());

    expect(response.status).toBe(502);
    expect(mocks.updateLead).toHaveBeenCalledWith(
      expect.objectContaining({
        emailStatus: "failed",
      })
    );
  });
});
