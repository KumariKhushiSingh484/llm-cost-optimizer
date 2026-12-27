
import { notFound } from "next/navigation";
import { adminDb } from "@/lib/firebase-admin";

import type { Metadata } from "next";

export async function generateMetadata({
  params,
}: ReportPageProps): Promise<Metadata> {
  const { id } = await params;

  const title = "SpendLens | AI Cost Optimization Report";
  const description =
    "View this public AI infrastructure cost optimization report and estimated savings.";

  if (!/^[a-zA-Z0-9]{20}$/.test(id)) {
    return { title, description };
  }

  try {
    const snapshot = await adminDb
      .collection("publicReports")
      .doc(id)
      .get();

    if (!snapshot.exists) {
      return { title, description };
    }

    const report = snapshot.data();

    if (!report) {
      return { title, description };
    }

    const monthlySavings = Number(report.monthlySavings) || 0;

    return {
      title,
      description: `Estimated monthly AI cost savings: $${monthlySavings.toFixed(2)}. View the public SpendLens optimization report.`,
      openGraph: {
        type: "website",
        title,
        description,
        images: [
          {
            url: `/report/${id}/opengraph-image`,
            width: 1200,
            height: 630,
            alt: "SpendLens cost optimization report",
          },
        ],
      },
      twitter: {
        card: "summary_large_image",
        title,
        description,
        images: [`/report/${id}/opengraph-image`],
      },
      robots: {
        index: false,
        follow: false,
      },
    };
  } catch (error) {
    console.error("Report metadata generation failed:", error);
    return { title, description };
  }
}


export const dynamic = "force-dynamic";

type ReportPageProps = {
  params: Promise<{ id: string }>;
};

type BreakdownItem = {
  workloadId: string;
  currentModel: string;
  recommendedModel: string;
  currentMonthlyCost: number;
  optimizedMonthlyCost: number;
  annualSavings: number;
  reasons?: string[];
};

export default async function PublicReportPage({
  params,
}: ReportPageProps) {
  const { id } = await params;

  if (!/^[a-zA-Z0-9]{20}$/.test(id)) {
    notFound();
  }

  let report;

  try {
    const snapshot = await adminDb
      .collection("publicReports")
      .doc(id)
      .get();

    if (!snapshot.exists) {
      notFound();
    }

    report = snapshot.data();
  } catch (error) {
    console.error("Public report retrieval failed:", error);
    notFound();
  }

  if (!report) {
    notFound();
  }

  const money = (value: number) =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 2,
    }).format(value);

  const breakdown = report.breakdown as BreakdownItem[];

  return (
    <main className="min-h-screen bg-slate-950 px-4 py-12 text-white">
      <div className="mx-auto max-w-4xl">
        <p className="text-sm font-semibold uppercase tracking-widest text-blue-400">
          SpendLens
        </p>

        <h1 className="mt-3 text-3xl font-bold sm:text-4xl">
          AI Cost Optimization Report
        </h1>

        <p className="mt-2 text-slate-400">
          Public report - Private contact information is not displayed.
        </p>

        <section className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Metric
            label="Current monthly cost"
            value={money(report.currentMonthlyCost)}
          />
          <Metric
            label="Optimized monthly cost"
            value={money(report.optimizedMonthlyCost)}
          />
          <Metric
            label="Monthly savings"
            value={money(report.monthlySavings)}
          />
          <Metric
            label="Annual savings"
            value={money(report.annualSavings)}
          />
        </section>

        <section className="mt-6 rounded-2xl border border-slate-800 bg-slate-900 p-6">
          <h2 className="text-xl font-semibold">Estimated savings</h2>
          <p className="mt-2 text-3xl font-bold text-green-400">
            {Number(report.savingsPercentage).toFixed(1)}%
          </p>
        </section>

        <section className="mt-8">
          <h2 className="text-2xl font-bold">Workload breakdown</h2>

          <div className="mt-4 space-y-4">
            {breakdown.map((item, index) => (
              <article
                key={`${item.workloadId}-${index}`}
                className="rounded-2xl border border-slate-800 bg-slate-900 p-5"
              >
                <p className="text-sm text-slate-400">
                  Workload {index + 1}
                </p>

                <h3 className="mt-2 font-semibold">
                  {item.currentModel} → {item.recommendedModel}
                </h3>

                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  <div>
                    <p className="text-xs text-slate-400">Current</p>
                    <p className="mt-1 font-semibold">
                      {money(item.currentMonthlyCost)}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-slate-400">Optimized</p>
                    <p className="mt-1 font-semibold">
                      {money(item.optimizedMonthlyCost)}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-slate-400">Annual savings</p>
                    <p className="mt-1 font-semibold text-green-400">
                      {money(item.annualSavings)}
                    </p>
                  </div>
                </div>

                {item.reasons?.length ? (
                  <ul className="mt-4 list-disc space-y-1 pl-5 text-sm text-slate-300">
                    {item.reasons.map((reason, reasonIndex) => (
                      <li key={reasonIndex}>{reason}</li>
                    ))}
                  </ul>
                ) : null}
              </article>
            ))}
          </div>
        </section>

        <footer className="mt-12 border-t border-slate-800 pt-6 text-sm text-slate-500">
          SpendLens by Meterline - Estimated costs are based on the assumptions shown in
          the original analysis.
        </footer>
      </div>
    </main>
  );
}

function Metric({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
      <p className="text-sm text-slate-400">{label}</p>
      <p className="mt-2 text-xl font-bold">{value}</p>
    </div>
  );
}
