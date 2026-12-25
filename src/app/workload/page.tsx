
"use client";

import {
  useMemo,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react";
import Link from "next/link";

import {
  PROVIDERS,
  getModelsByProvider,
} from "@/lib/models";

import {
  intakeResponseSchema,
  type IntakeWorkload,
} from "@/lib/intake-schema";

type Workload = {
  id: string;
  provider: string;
  model: string;
  requests: string;
  inputTokens: string;
  outputTokens: string;
  taskType: string;
  quality: string;
  cacheShare: string;
  batchShare: string;
  inferredFields?: IntakeWorkload["inferredFields"];
};

const STORAGE_KEY = "meterline-workloads";

const TASK_TYPES = [
  "Chat",
  "Classification / Extraction",
  "Summarisation",
  "Code Generation",
  "RAG / Q&A",
  "Agentic / Multi-step",
];

const QUALITY_OPTIONS = [
  "Must stay frontier",
  "Good enough is fine",
  "Cheapest that works",
];

const INFERRED_LABELS: Record<string, string> = {
  provider: "Provider",
  model: "Model",
  requests: "Monthly requests",
  inputTokens: "Input tokens",
  outputTokens: "Output tokens",
  taskType: "Task type",
  quality: "Quality requirement",
  cacheShare: "Repeated prefix share",
  batchShare: "Batch eligible share",
};

function createWorkload(): Workload {
  return {
    id: crypto.randomUUID(),
    provider: PROVIDERS[0],
    model: "",
    requests: "",
    inputTokens: "",
    outputTokens: "",
    taskType: "Chat",
    quality: "Good enough is fine",
    cacheShare: "0",
    batchShare: "0",
  };
}

const DEFAULT_SNAPSHOT = JSON.stringify([
  {
    id: "initial-workload",
    provider: PROVIDERS[0],
    model: "",
    requests: "",
    inputTokens: "",
    outputTokens: "",
    taskType: "Chat",
    quality: "Good enough is fine",
    cacheShare: "0",
    batchShare: "0",
  },
]);

const listeners = new Set<() => void>();

function subscribe(callback: () => void) {
  listeners.add(callback);

  function handleStorage(event: StorageEvent) {
    if (event.key === STORAGE_KEY || event.key === null) {
      callback();
    }
  }

  window.addEventListener("storage", handleStorage);

  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", handleStorage);
  };
}

function getSnapshot(): string {
  try {
    return localStorage.getItem(STORAGE_KEY) ?? DEFAULT_SNAPSHOT;
  } catch {
    return DEFAULT_SNAPSHOT;
  }
}

function getServerSnapshot() {
  return DEFAULT_SNAPSHOT;
}

function saveSnapshot(workloads: Workload[]) {
  const value = JSON.stringify(workloads);
  localStorage.setItem(STORAGE_KEY, value);
  listeners.forEach((listener) => listener());
}

function isValidWorkload(value: unknown): value is Workload {
  if (!value || typeof value !== "object") return false;

  const item = value as Record<string, unknown>;

  return (
    typeof item.id === "string" &&
    typeof item.provider === "string" &&
    typeof item.model === "string" &&
    typeof item.requests === "string" &&
    typeof item.inputTokens === "string" &&
    typeof item.outputTokens === "string" &&
    typeof item.taskType === "string" &&
    typeof item.quality === "string" &&
    typeof item.cacheShare === "string" &&
    typeof item.batchShare === "string"
  );
}

function parseWorkloads(snapshot: string): Workload[] {
  try {
    const parsed: unknown = JSON.parse(snapshot);

    if (
      Array.isArray(parsed) &&
      parsed.length > 0 &&
      parsed.every(isValidWorkload)
    ) {
      return parsed;
    }
  } catch {
    // Invalid saved data falls back to the default workload.
  }

  return JSON.parse(DEFAULT_SNAPSHOT) as Workload[];
}

function validateWorkloads(workloads: Workload[]): string | null {
  if (workloads.length === 0) {
    return "Add at least one workload before continuing.";
  }

  for (let index = 0; index < workloads.length; index++) {
    const item = workloads[index];
    const label = `Workload ${index + 1}`;

    if (!PROVIDERS.includes(item.provider as (typeof PROVIDERS)[number])) {
      return `${label}: Please select a valid provider.`;
    }

    const models = getModelsByProvider(item.provider);
    const selectedModel = models.find(
      (model) => model.id === item.model
    );

    if (!selectedModel) {
      return `${label}: Please select a valid model for ${item.provider}.`;
    }

    const numericFields = [
      { name: "Monthly requests", value: item.requests, min: 1 },
      { name: "Input tokens", value: item.inputTokens, min: 0 },
      { name: "Output tokens", value: item.outputTokens, min: 0 },
      { name: "Repeated prefix share", value: item.cacheShare, min: 0, max: 100 },
      { name: "Batch eligible share", value: item.batchShare, min: 0, max: 100 },
    ];

    for (const field of numericFields) {
      if (field.value.trim() === "") {
        return `${label}: ${field.name} is required.`;
      }

      const number = Number(field.value);

      if (!Number.isFinite(number) || number < field.min) {
        return `${label}: ${field.name} must be a valid non-negative number.`;
      }

      if (field.max !== undefined && number > field.max) {
        return `${label}: ${field.name} cannot exceed ${field.max}.`;
      }

      if (
        ["Monthly requests", "Input tokens", "Output tokens"].includes(field.name) &&
        !Number.isSafeInteger(number)
      ) {
        return `${label}: ${field.name} must be a whole number.`;
      }
    }

    if (!TASK_TYPES.includes(item.taskType)) {
      return `${label}: Please select a valid task type.`;
    }

    if (!QUALITY_OPTIONS.includes(item.quality)) {
      return `${label}: Please select a valid quality requirement.`;
    }
  }

  return null;
}

function toFormWorkload(item: IntakeWorkload): Workload {
  return {
    id: crypto.randomUUID(),
    provider: item.provider,
    model: item.model,
    requests: String(item.requests),
    inputTokens: String(item.inputTokens),
    outputTokens: String(item.outputTokens),
    taskType: item.taskType,
    quality: item.quality,
    cacheShare: String(item.cacheShare),
    batchShare: String(item.batchShare),
    inferredFields: item.inferredFields,
  };
}

export default function WorkloadPage() {
  const snapshot = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );

  const workloads = useMemo(
    () => parseWorkloads(snapshot),
    [snapshot]
  );

  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const [description, setDescription] = useState("");
  const [isExtracting, setIsExtracting] = useState(false);
  const [intakeMessage, setIntakeMessage] = useState("");
  const [reviewWorkloads, setReviewWorkloads] = useState<IntakeWorkload[]>([]);

  function updateWorkload<K extends keyof Workload>(
    id: string,
    field: K,
    value: Workload[K]
  ) {
    const updated = workloads.map((item) =>
      item.id === id ? { ...item, [field]: value } : item
    );

    try {
      saveSnapshot(updated);
      setError("");
      setSuccess(false);
    } catch {
      setError(
        "Your browser could not save the form data. Please check browser storage."
      );
      setSuccess(false);
    }
  }

  function addWorkload() {
    try {
      saveSnapshot([...workloads, createWorkload()]);
      setError("");
      setSuccess(false);
    } catch {
      setError("Unable to save the new workload. Please check browser storage.");
      setSuccess(false);
    }
  }

  function removeWorkload(id: string) {
    try {
      saveSnapshot(workloads.filter((item) => item.id !== id));
      setError("");
      setSuccess(false);
    } catch {
      setError("Unable to update saved workloads. Please check browser storage.");
      setSuccess(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const validationError = validateWorkloads(workloads);

    if (validationError) {
      setError(validationError);
      setSuccess(false);
      return;
    }

    try {
      saveSnapshot(workloads);
      setError("");
      setSuccess(true);
    } catch {
      setError("Unable to save your workload. Please check browser storage.");
      setSuccess(false);
    }
  }

  function clearAll() {
    const confirmed = window.confirm(
      "Are you sure you want to clear all workload information?"
    );

    if (!confirmed) return;

    try {
      saveSnapshot([createWorkload()]);
      setError("");
      setSuccess(false);
    } catch {
      setError("Unable to clear and save the workload. Please check browser storage.");
      setSuccess(false);
    }
  }

  async function handleExtract() {
    setIntakeMessage("");
    setReviewWorkloads([]);

    if (description.trim().length < 10) {
      setIntakeMessage(
        "Please describe your workload in at least 10 characters."
      );
      return;
    }

    if (description.length > 4000) {
      setIntakeMessage(
        "Your description is too long. Please keep it within 4,000 characters."
      );
      return;
    }

    setIsExtracting(true);

    try {
      const response = await fetch("/api/intake", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          text: description.trim(),
        }),
      });

      const result: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        const message =
          result &&
          typeof result === "object" &&
          "message" in result &&
          typeof result.message === "string"
            ? result.message
            : "AI intake is unavailable. Please use the manual workload form.";

        setIntakeMessage(
          `${message} Your existing manual workload form is still available below.`
        );
        return;
      }

      const parsed = intakeResponseSchema.safeParse(result);

      if (!parsed.success) {
        setIntakeMessage(
          "The AI response could not be validated. Please use the manual workload form."
        );
        return;
      }

      setReviewWorkloads(parsed.data.workloads);

      setIntakeMessage(
        "Workload details extracted. Review and edit every field before applying them."
      );
    } catch {
      setIntakeMessage(
        "Unable to connect to AI intake. Please check your connection and use the manual workload form."
      );
    } finally {
      setIsExtracting(false);
    }
  }

  function updateReviewWorkload<K extends keyof IntakeWorkload>(
    index: number,
    field: K,
    value: IntakeWorkload[K]
  ) {
    setReviewWorkloads((current) =>
      current.map((item, itemIndex) =>
        itemIndex === index
          ? { ...item, [field]: value }
          : item
      )
    );
  }

  function applyReviewedWorkloads() {
    if (reviewWorkloads.length === 0) {
      setIntakeMessage("There are no extracted workloads to apply.");
      return;
    }

    const converted = reviewWorkloads.map(toFormWorkload);
    const validationError = validateWorkloads(converted);

    if (validationError) {
      setIntakeMessage(
        `Please correct the reviewed information: ${validationError}`
      );
      return;
    }

    try {
      saveSnapshot(converted);
      setReviewWorkloads([]);
      setIntakeMessage(
        "Reviewed workloads have been added to the manual form. You can continue editing them below."
      );
      setError("");
      setSuccess(false);
    } catch {
      setIntakeMessage(
        "Unable to save the reviewed workloads. Please check browser storage."
      );
    }
  }

  const inputClass =
    "mt-2 block w-full rounded-xl border border-white/10 bg-[#0B1220] px-4 py-3 text-sm text-white outline-none transition placeholder:text-gray-500 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20";

  const labelClass = "block text-sm font-medium text-gray-300";

  return (
    <main className="min-h-screen bg-[#080D19] px-4 py-10 text-white sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <header>
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm text-cyan-400 hover:text-cyan-300"
          >
            ← Back to home
          </Link>

          <p className="mt-8 text-sm font-semibold uppercase tracking-[0.2em] text-cyan-400">
            Meterline · LLM Cost Optimizer
          </p>

          <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
            Tell us about your AI workload.
          </h1>

          <p className="mt-4 max-w-2xl leading-7 text-gray-400">
            Describe the models your team currently uses, your monthly
            usage, and your quality requirements. We will use this
            information to identify potential optimization opportunities.
          </p>
        </header>

        <section
          aria-labelledby="plain-english-heading"
          className="mt-10 rounded-2xl border border-cyan-400/20 bg-[#111A2B] p-5 shadow-xl sm:p-8"
        >
          <p className="text-xs font-semibold uppercase tracking-widest text-cyan-400">
            AI-assisted workload setup
          </p>

          <h2
            id="plain-english-heading"
            className="mt-2 text-xl font-bold"
          >
            Describe your workload in plain English
          </h2>

          <p className="mt-2 text-sm leading-6 text-gray-400">
            Explain how your team uses LLMs. The intake assistant can
            extract workload details for you to review before using them.
          </p>

          <label
            htmlFor="workload-description"
            className="mt-6 block text-sm font-medium text-gray-300"
          >
            Your workload description
          </label>

          <textarea
            id="workload-description"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            maxLength={4000}
            rows={5}
            placeholder="Example: We run a customer support chatbot using an OpenAI model. We process around 40,000 requests per month, with about 2,000 input tokens and 500 output tokens per request."
            className={inputClass}
            aria-describedby="description-help"
          />

          <div
            id="description-help"
            className="mt-2 flex flex-wrap justify-between gap-2 text-xs text-gray-500"
          >
            <span>Do not include API keys, passwords, or private customer data.</span>
            <span>{description.length}/4000</span>
          </div>

          <button
            type="button"
            onClick={handleExtract}
            disabled={isExtracting}
            className="mt-5 rounded-xl bg-cyan-400 px-6 py-3 font-bold text-[#080D19] transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isExtracting ? "Processing description..." : "Extract workload details"}
          </button>

          {intakeMessage && (
            <div
              role="status"
              aria-live="polite"
              className="mt-5 rounded-xl border border-cyan-400/20 bg-cyan-400/5 p-4 text-sm leading-6 text-cyan-100"
            >
              {intakeMessage}
            </div>
          )}

          {reviewWorkloads.length > 0 && (
            <div className="mt-8 space-y-6">
              <div>
                <h3 className="text-lg font-bold">
                  Review extracted workloads
                </h3>
                <p className="mt-2 text-sm leading-6 text-gray-400">
                  Check every value before applying it. Fields marked
                  “AI inferred” were estimated from your description.
                  Correct them if necessary.
                </p>
              </div>

              {reviewWorkloads.map((item, index) => (
                <section
                  key={index}
                  className="rounded-xl border border-white/10 bg-[#0B1220] p-4 sm:p-6"
                >
                  <h4 className="mb-5 font-semibold">
                    Extracted workload {index + 1}
                  </h4>

                  <div className="grid gap-5 md:grid-cols-2">
                    <label className={labelClass}>
                      Current provider
                      {item.inferredFields.includes("provider") && (
                        <span className="ml-2 text-xs text-amber-300">
                          AI inferred
                        </span>
                      )}
                      <select
                        className={inputClass}
                        value={item.provider}
                        onChange={(event) => {
                          const provider = event.target.value as IntakeWorkload["provider"];
                          const models = getModelsByProvider(provider);

                          setReviewWorkloads((current) =>
                            current.map((workload, itemIndex) =>
                              itemIndex === index
                                ? {
                                    ...workload,
                                    provider,
                                    model: "",
                                    inferredFields: workload.inferredFields.filter(
                                      (field) => field !== "provider" && field !== "model"
                                    ),
                                  }
                                : workload
                            )
                          );

                          void models;
                        }}
                      >
                        {PROVIDERS.map((provider) => (
                          <option key={provider} value={provider}>
                            {provider}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className={labelClass}>
                      Current model
                      {item.inferredFields.includes("model") && (
                        <span className="ml-2 text-xs text-amber-300">
                          AI inferred
                        </span>
                      )}
                      <select
                        className={inputClass}
                        value={item.model}
                        onChange={(event) =>
                          updateReviewWorkload(index, "model", event.target.value)
                        }
                      >
                        <option value="">Select a model</option>
                        {getModelsByProvider(item.provider).map((model) => (
                          <option key={model.id} value={model.id}>
                            {model.name} — {model.tier}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className={labelClass}>
                      Monthly requests
                      {item.inferredFields.includes("requests") && (
                        <span className="ml-2 text-xs text-amber-300">
                          AI inferred
                        </span>
                      )}
                      <input
                        type="number"
                        min="1"
                        step="1"
                        className={inputClass}
                        value={item.requests}
                        onChange={(event) =>
                          updateReviewWorkload(index, "requests", Number(event.target.value))
                        }
                      />
                    </label>

                    <label className={labelClass}>
                      Average input tokens
                      {item.inferredFields.includes("inputTokens") && (
                        <span className="ml-2 text-xs text-amber-300">
                          AI inferred
                        </span>
                      )}
                      <input
                        type="number"
                        min="0"
                        step="1"
                        className={inputClass}
                        value={item.inputTokens}
                        onChange={(event) =>
                          updateReviewWorkload(index, "inputTokens", Number(event.target.value))
                        }
                      />
                    </label>

                    <label className={labelClass}>
                      Average output tokens
                      {item.inferredFields.includes("outputTokens") && (
                        <span className="ml-2 text-xs text-amber-300">
                          AI inferred
                        </span>
                      )}
                      <input
                        type="number"
                        min="0"
                        step="1"
                        className={inputClass}
                        value={item.outputTokens}
                        onChange={(event) =>
                          updateReviewWorkload(index, "outputTokens", Number(event.target.value))
                        }
                      />
                    </label>

                    <label className={labelClass}>
                      Task type
                      {item.inferredFields.includes("taskType") && (
                        <span className="ml-2 text-xs text-amber-300">
                          AI inferred
                        </span>
                      )}
                      <select
                        className={inputClass}
                        value={item.taskType}
                        onChange={(event) =>
                          updateReviewWorkload(index, "taskType", event.target.value as IntakeWorkload["taskType"])
                        }
                      >
                        {TASK_TYPES.map((task) => (
                          <option key={task} value={task}>
                            {task}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className={labelClass}>
                      Quality requirement
                      {item.inferredFields.includes("quality") && (
                        <span className="ml-2 text-xs text-amber-300">
                          AI inferred
                        </span>
                      )}
                      <select
                        className={inputClass}
                        value={item.quality}
                        onChange={(event) =>
                          updateReviewWorkload(index, "quality", event.target.value as IntakeWorkload["quality"])
                        }
                      >
                        {QUALITY_OPTIONS.map((quality) => (
                          <option key={quality} value={quality}>
                            {quality}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className={labelClass}>
                      Repeated prefix share (%)
                      {item.inferredFields.includes("cacheShare") && (
                        <span className="ml-2 text-xs text-amber-300">
                          AI inferred
                        </span>
                      )}
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="any"
                        className={inputClass}
                        value={item.cacheShare}
                        onChange={(event) =>
                          updateReviewWorkload(index, "cacheShare", Number(event.target.value))
                        }
                      />
                    </label>

                    <label className={labelClass}>
                      Batch eligible share (%)
                      {item.inferredFields.includes("batchShare") && (
                        <span className="ml-2 text-xs text-amber-300">
                          AI inferred
                        </span>
                      )}
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="any"
                        className={inputClass}
                        value={item.batchShare}
                        onChange={(event) =>
                          updateReviewWorkload(index, "batchShare", Number(event.target.value))
                        }
                      />
                    </label>
                  </div>

                  <div className="mt-5 rounded-lg border border-amber-400/20 bg-amber-400/5 p-3">
                    <p className="text-xs font-semibold text-amber-200">
                      AI-inferred fields
                    </p>
                    <p className="mt-1 text-sm text-gray-300">
                      {item.inferredFields.length > 0
                        ? item.inferredFields
                            .map((field) => INFERRED_LABELS[field])
                            .join(", ")
                        : "No fields marked as inferred."}
                    </p>
                  </div>
                </section>
              ))}

              <button
                type="button"
                onClick={applyReviewedWorkloads}
                className="rounded-xl bg-emerald-400 px-6 py-3 font-bold text-[#07130D] transition hover:bg-emerald-300"
              >
                Apply reviewed workloads
              </button>
            </div>
          )}
        </section>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="mt-10 space-y-6"
        >
          <div>
            <h2 className="text-xl font-bold">
              Manual workload configuration
            </h2>
            <p className="mt-2 text-sm text-gray-400">
              You can always enter or edit your workload details manually.
            </p>
          </div>

          {workloads.map((item, index) => {
            const availableModels = getModelsByProvider(item.provider);
            const selectedModel = availableModels.find(
              (model) => model.id === item.model
            );

            return (
              <section
                key={item.id}
                className="rounded-2xl border border-white/10 bg-[#111A2B] p-5 shadow-xl sm:p-8"
              >
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-widest text-cyan-400">
                      Workload configuration
                    </p>
                    <h2 className="mt-2 text-xl font-bold">
                      Workload {index + 1}
                    </h2>
                    <p className="mt-1 text-sm text-gray-400">
                      Configure your current LLM API usage.
                    </p>
                  </div>

                  {workloads.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeWorkload(item.id)}
                      className="rounded-lg border border-red-400/30 px-4 py-2 text-sm font-medium text-red-400 transition hover:bg-red-400/10"
                      aria-label={`Remove workload ${index + 1}`}
                    >
                      Remove
                    </button>
                  )}
                </div>

                {item.inferredFields && item.inferredFields.length > 0 && (
                  <div className="mt-5 rounded-lg border border-amber-400/20 bg-amber-400/5 p-3">
                    <p className="text-xs font-semibold text-amber-200">
                      Originally inferred by AI
                    </p>
                    <p className="mt-1 text-sm text-gray-300">
                      {item.inferredFields
                        .map((field) => INFERRED_LABELS[field])
                        .join(", ")}
                    </p>
                  </div>
                )}

                <div className="mt-8 grid gap-6 md:grid-cols-2">
                  <label className={labelClass}>
                    Current provider *
                    <select
                      required
                      className={inputClass}
                      value={item.provider}
                      onChange={(event) => {
                        updateWorkload(item.id, "provider", event.target.value);
                        updateWorkload(item.id, "model", "");
                      }}
                    >
                      {PROVIDERS.map((provider) => (
                        <option key={provider} value={provider}>
                          {provider}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className={labelClass}>
                    Current model *
                    <select
                      required
                      className={inputClass}
                      value={item.model}
                      onChange={(event) =>
                        updateWorkload(item.id, "model", event.target.value)
                      }
                    >
                      <option value="">Select a model</option>
                      {availableModels.map((model) => (
                        <option key={model.id} value={model.id}>
                          {model.name} — {model.tier}
                          {!model.pricingVerified ? " (pricing unverified)" : ""}
                        </option>
                      ))}
                    </select>

                    {selectedModel && (
                      <span className="mt-2 block text-xs text-gray-500">
                        {selectedModel.pricingVerified
                          ? "Pricing marked verified in catalogue. Final source audit is still required."
                          : "Pricing is not verified. This model must not be used for cost calculations."}
                      </span>
                    )}
                  </label>

                  <label className={labelClass}>
                    Monthly requests *
                    <input
                      required
                      type="number"
                      min="1"
                      step="1"
                      inputMode="numeric"
                      className={inputClass}
                      placeholder="e.g. 100000"
                      value={item.requests}
                      onChange={(event) =>
                        updateWorkload(item.id, "requests", event.target.value)
                      }
                    />
                  </label>

                  <label className={labelClass}>
                    Average input tokens per request *
                    <input
                      required
                      type="number"
                      min="0"
                      step="1"
                      inputMode="numeric"
                      className={inputClass}
                      placeholder="e.g. 2000"
                      value={item.inputTokens}
                      onChange={(event) =>
                        updateWorkload(item.id, "inputTokens", event.target.value)
                      }
                    />
                  </label>

                  <label className={labelClass}>
                    Average output tokens per request *
                    <input
                      required
                      type="number"
                      min="0"
                      step="1"
                      inputMode="numeric"
                      className={inputClass}
                      placeholder="e.g. 500"
                      value={item.outputTokens}
                      onChange={(event) =>
                        updateWorkload(item.id, "outputTokens", event.target.value)
                      }
                    />
                  </label>

                  <label className={labelClass}>
                    Task type *
                    <select
                      required
                      className={inputClass}
                      value={item.taskType}
                      onChange={(event) =>
                        updateWorkload(item.id, "taskType", event.target.value)
                      }
                    >
                      {TASK_TYPES.map((task) => (
                        <option key={task} value={task}>
                          {task}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className={labelClass}>
                    Quality requirement *
                    <select
                      required
                      className={inputClass}
                      value={item.quality}
                      onChange={(event) =>
                        updateWorkload(item.id, "quality", event.target.value)
                      }
                    >
                      {QUALITY_OPTIONS.map((quality) => (
                        <option key={quality} value={quality}>
                          {quality}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className={labelClass}>
                    Repeated prefix share (%)
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="any"
                      inputMode="decimal"
                      className={inputClass}
                      value={item.cacheShare}
                      onChange={(event) =>
                        updateWorkload(item.id, "cacheShare", event.target.value)
                      }
                    />
                    <span className="mt-2 block text-xs leading-5 text-gray-500">
                      Percentage of input tokens that repeat across requests,
                      such as shared system prompts and context.
                    </span>
                  </label>

                  <label className={labelClass}>
                    Requests eligible for batch (%)
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="any"
                      inputMode="decimal"
                      className={inputClass}
                      value={item.batchShare}
                      onChange={(event) =>
                        updateWorkload(item.id, "batchShare", event.target.value)
                      }
                    />
                    <span className="mt-2 block text-xs leading-5 text-gray-500">
                      Percentage of requests that can wait up to 24 hours
                      for batch processing.
                    </span>
                  </label>
                </div>
              </section>
            );
          })}

          <button
            type="button"
            onClick={addWorkload}
            className="w-full rounded-xl border border-dashed border-cyan-400/40 bg-cyan-400/[0.03] px-5 py-4 font-semibold text-cyan-400 transition hover:border-cyan-400 hover:bg-cyan-400/10"
          >
            + Add another workload
          </button>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-400/30 bg-red-400/10 p-4 text-sm text-red-300"
            >
              {error}
            </div>
          )}

          {success && (
            <div
              role="status"
              className="rounded-xl border border-emerald-400/30 bg-emerald-400/10 p-4 text-sm text-emerald-300"
            >
              Your workload information has been validated and saved in
              this browser.
            </div>
          )}

          <div className="flex flex-col gap-3 sm:flex-row">
            <button
              type="submit"
              className="rounded-xl bg-cyan-400 px-7 py-4 font-bold text-[#080D19] transition hover:bg-cyan-300 focus:outline-none focus:ring-2 focus:ring-cyan-300 focus:ring-offset-2 focus:ring-offset-[#080D19]"
            >
              Validate and save workload →
            </button>

            <button
              type="button"
              onClick={clearAll}
              className="rounded-xl border border-white/15 px-7 py-4 font-semibold text-gray-300 transition hover:bg-white/5"
            >
              Clear all
            </button>
          </div>

          <p className="text-xs leading-5 text-gray-500">
            Your current workload form is saved locally in this browser.
            It is not yet stored in a cloud database or shared with anyone.
          </p>
        </form>
      </div>
    </main>
  );
}
