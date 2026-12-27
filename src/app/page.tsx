
import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen bg-[#080D19] text-white">
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-6">
      <Link href="/" className="text-2xl font-bold tracking-tight">
  Spend<span className="text-cyan-400">Lens</span>
</Link>

        <div className="hidden items-center gap-8 text-sm text-gray-400 md:flex">
          <a href="#how-it-works" className="hover:text-white">
            How it works
          </a>
          <a href="#benefits" className="hover:text-white">
            Benefits
          </a>
          <Link href="/workload" className="hover:text-white">
            Get started
          </Link>
        </div>

        <Link
          href="/workload"
          className="rounded-lg border border-cyan-400/40 px-4 py-2 text-sm font-semibold text-cyan-300 hover:bg-cyan-400/10"
        >
          Start free →
        </Link>
      </nav>

      <section className="mx-auto grid max-w-7xl items-center gap-14 px-6 py-24 md:grid-cols-2 md:py-32">
        <div>
          <div className="mb-7 inline-flex rounded-full border border-cyan-400/20 bg-cyan-400/10 px-4 py-2 text-sm text-cyan-300">
            ✦ Smarter AI spending starts here
          </div>

          <h1 className="text-5xl font-bold leading-tight tracking-tight md:text-6xl">
            Make AI cost less.
            <span className="mt-2 block text-cyan-400">
              Without losing quality.
            </span>
          </h1>

          <p className="mt-7 max-w-xl text-lg leading-8 text-gray-400">
            Discover smarter LLM models, optimize your API usage, and
            understand how much your team can save every month.
          </p>

          <div className="mt-9 flex flex-wrap gap-4">
            <Link
              href="/workload"
              className="rounded-xl bg-cyan-400 px-6 py-3.5 font-bold text-[#080D19] transition hover:bg-cyan-300"
            >
              Analyze my AI costs →
            </Link>

            <a
              href="#how-it-works"
              className="rounded-xl border border-white/15 px-6 py-3.5 font-semibold text-white hover:bg-white/5"
            >
              See how it works
            </a>
          </div>

          <p className="mt-6 text-sm text-gray-500">
            No login required · Free cost analysis
          </p>
        </div>

        <div className="rounded-3xl border border-white/10 bg-[#111A2B] p-7 shadow-2xl shadow-cyan-950/30">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-gray-300">
              AI Cost Overview
            </p>
            <span className="rounded-full bg-emerald-400/10 px-3 py-1 text-xs text-emerald-400">
              Optimization preview
            </span>
          </div>

          <div className="mt-8">
            <p className="text-sm text-gray-400">Current monthly spend</p>
            <p className="mt-2 text-4xl font-bold">$4,800</p>
          </div>

          <div className="my-7 h-px bg-white/10" />

          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400">Optimized monthly spend</p>
              <p className="mt-2 text-3xl font-bold text-cyan-400">$2,160</p>
            </div>
            <div className="rounded-xl bg-emerald-400/10 px-4 py-3 text-right">
              <p className="text-xs text-emerald-400">Potential savings</p>
              <p className="mt-1 text-xl font-bold text-emerald-400">55%</p>
            </div>
          </div>

          <div className="mt-8 space-y-4">
            {[
              ["Model downgrade", "25%"],
              ["Prompt caching", "15%"],
              ["Smart routing", "10%"],
              ["Batch processing", "5%"],
            ].map(([name, value]) => (
              <div key={name}>
                <div className="mb-2 flex justify-between text-sm">
                  <span className="text-gray-400">{name}</span>
                  <span className="text-white">{value}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-cyan-400"
                    style={{ width: value }}
                  />
                </div>
              </div>
            ))}
          </div>

          <p className="mt-6 text-xs text-gray-500">
            Illustrative preview only. Actual savings depend on your workload.
          </p>
        </div>
      </section>

      <section
        id="how-it-works"
        className="border-t border-white/10 bg-[#0B1220] px-6 py-20"
      >
        <div className="mx-auto max-w-7xl text-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-cyan-400">
            Simple process
          </p>
          <h2 className="mt-4 text-3xl font-bold md:text-4xl">
            Optimize your LLM costs in three steps
          </h2>

          <div className="mt-12 grid gap-6 text-left md:grid-cols-3">
            {[
              ["01", "Describe your workload", "Tell us which models your team uses and how much."],
              ["02", "Analyze opportunities", "Compare models and discover cost-saving opportunities."],
              ["03", "See your savings", "Get a detailed breakdown of potential monthly savings."],
            ].map(([number, title, description]) => (
              <div
                key={number}
                className="rounded-2xl border border-white/10 bg-[#111A2B] p-7"
              >
                <p className="text-3xl font-bold text-cyan-400">{number}</p>
                <h3 className="mt-5 text-xl font-semibold">{title}</h3>
                <p className="mt-3 leading-7 text-gray-400">{description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="benefits" className="px-6 py-16 text-center">
        <h2 className="text-3xl font-bold">Spend smarter on AI.</h2>
        <p className="mx-auto mt-4 max-w-xl text-gray-400">
          Find the right balance between model quality, performance and cost.
        </p>
      </section>

      <footer
        id="start"
        className="border-t border-white/10 px-6 py-10 text-center text-sm text-gray-500"
      >
        © 2026 SpendLens by Meterline. Built for smarter AI economics.
      </footer>
    </main>
  );
}
