import { getOllamaConfig } from "../config/env";
import type { OllamaConfig } from "../config/env";
import { AppError } from "../errors/appError";

export interface OllamaChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface OllamaGenerateOptions {
  model?: string;
  provider?: OllamaProvider;
  system?: string;
  stream?: boolean;
  format?: "json" | "text";
  template?: string;
}

export type OllamaProvider = "ollama";

export interface OllamaChatResponse {
  model: string;
  message: { role: string; content: string };
  created_at: string;
  done: boolean;
  total_duration?: number;
  prompt_eval_count?: number;
  eval_count?: number;
}

export interface OllamaModelInfo {
  name: string;
  model: string;
  size: number;
  digest: string;
  format: string;
  family: string;
  families: string[];
  parameter_size: string;
  quantization_level: string;
}

export interface OllamaListModelsResponse {
  models: OllamaModelInfo[];
}

function headers(cfg: OllamaConfig, json = true): Record<string, string> {
  return {
    ...(json ? { "Content-Type": "application/json" } : {}),
    ...(cfg.apiKey ? { Authorization: `Bearer ${cfg.apiKey}` } : {}),
  };
}

async function fetchModels(cfg: OllamaConfig): Promise<OllamaModelInfo[] | null> {
  try {
    const res = await fetch(`${cfg.baseUrl}/api/tags`, {
      headers: headers(cfg, false),
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) return null;
    const body: OllamaListModelsResponse = await res.json();
    return Array.isArray(body.models) ? body.models : null;
  } catch {
    return null;
  }
}

function hasModel(models: OllamaModelInfo[], model: string): boolean {
  return models.some((item) => item.model === model || item.name === model);
}

/**
 * Local: check that Ollama runs and the model is pulled.
 * Cloud: skip the model list check and let the API report errors.
 */
export async function checkOllamaStatus(requestedModel?: string): Promise<{
  available: boolean;
  models: string[];
  modelAvailable: boolean;
  provider: OllamaProvider | null;
  selectedModel: string | null;
}> {
  const cfg = getOllamaConfig();
  const model = requestedModel?.trim() || cfg.model;

  if (cfg.isCloud) {
    return {
      available: true,
      models: [model],
      modelAvailable: true,
      provider: "ollama",
      selectedModel: model,
    };
  }

  const localModels = await fetchModels(cfg);
  if (localModels && hasModel(localModels, model)) {
    return {
      available: true,
      models: localModels.map((item) => item.model),
      modelAvailable: true,
      provider: "ollama",
      selectedModel: model,
    };
  }

  return {
    available: false,
    models: localModels?.map((item) => item.model) ?? [],
    modelAvailable: false,
    provider: null,
    selectedModel: null,
  };
}

async function resolveModel(cfg: OllamaConfig, options: OllamaGenerateOptions): Promise<string> {
  const requested = options.model?.trim() || cfg.model;
  if (options.provider) return requested;

  const status = await checkOllamaStatus(options.model);
  if (!status.available || !status.selectedModel) {
    throw new AppError(
      503,
      "ollama_unavailable",
      `Local Ollama model ${requested} is unavailable. Start Ollama and pull the configured model.`,
    );
  }
  return status.selectedModel;
}

/** Chat endpoint with JSON mode support. */
export async function generateChat(
  messages: OllamaChatMessage[],
  options: OllamaGenerateOptions = {},
): Promise<{ content: string; model: string; durationMs: number }> {
  const cfg = getOllamaConfig();
  const { system, format = "text" } = options;
  const provider = options.provider ?? "ollama";
  const selectedModel = await resolveModel(cfg, options);

  const ollamaMessages = messages.filter((m) => m.content.trim());

  const body: Record<string, unknown> = {
    model: selectedModel,
    messages: system
      ? [
          { role: "system" as const, content: system },
          ...ollamaMessages.map((m) => ({ role: m.role as string, content: m.content })),
        ]
      : ollamaMessages.map((m) => ({ role: m.role as string, content: m.content })),
    format: format === "json" ? "json" : undefined,
    stream: false,
    options: {
      temperature: 0.7,
      num_predict: 2048,
      top_p: 0.9,
    },
  };

  const res = await fetch(`${cfg.baseUrl}/api/chat`, {
    method: "POST",
    headers: headers(cfg),
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(120_000),
  });

  if (!res.ok) {
    const bodyText = await res.text().catch(() => "");
    throw new AppError(
      res.status,
      "ollama_error",
      `Ollama ${provider} chat error (${res.status}): ${bodyText || "Unknown error"}`,
    );
  }

  const raw: OllamaChatResponse = await res.json();

  if (!raw.message?.content) {
    throw new AppError(502, "ollama_empty_response", "Ollama returned an empty response");
  }

  let content = raw.message.content;
  if (format === "json") {
    try {
      content = JSON.stringify(JSON.parse(content), null, 2);
    } catch {
      // Not valid JSON, keep as-is (model may have returned prose)
    }
  }

  return {
    content,
    model: raw.model,
    durationMs: Number(raw.total_duration ?? 0) / 1_000_000,
  };
}

/** Free-form text (no JSON constraint). */
export async function generateText(
  prompt: string,
  options: OllamaGenerateOptions = {},
): Promise<{ content: string; model: string; durationMs: number }> {
  const cfg = getOllamaConfig();
  const { system } = options;
  const provider = options.provider ?? "ollama";
  const selectedModel = await resolveModel(cfg, options);

  const res = await fetch(`${cfg.baseUrl}/api/generate`, {
    method: "POST",
    headers: headers(cfg),
    body: JSON.stringify({
      model: selectedModel,
      prompt,
      system,
      format: undefined,
      stream: false,
      options: { temperature: 0.7, num_predict: 2048, top_p: 0.9 },
    }),
    signal: AbortSignal.timeout(120_000),
  });

  if (!res.ok) {
    const bodyText = await res.text().catch(() => "");
    throw new AppError(
      res.status,
      "ollama_error",
      `Ollama ${provider} text error (${res.status}): ${bodyText || "Unknown error"}`,
    );
  }

  const raw: { response: string; model: string; total_duration?: number } = await res.json();

  if (!raw.response) {
    throw new AppError(502, "ollama_empty_response", "Ollama returned an empty response");
  }

  return {
    content: raw.response,
    model: raw.model,
    durationMs: Number(raw.total_duration ?? 0) / 1_000_000,
  };
}

/** List available models (local or cloud, depending on the environment). */
export async function listModels(): Promise<OllamaModelInfo[]> {
  try {
    return (await fetchModels(getOllamaConfig())) ?? [];
  } catch {
    return [];
  }
}

/** Pull a model. Only meaningful for local Ollama. */
export async function pullModel(
  modelName: string,
): Promise<{ status: string; progress?: { completed: number; total: number } }> {
  const cfg = getOllamaConfig();
  if (cfg.isCloud) {
    throw new AppError(400, "ollama_pull_unsupported", "Models cannot be pulled on Ollama cloud.");
  }

  const res = await fetch(`${cfg.baseUrl}/api/pull`, {
    method: "POST",
    headers: headers(cfg),
    body: JSON.stringify({ name: modelName, stream: false }),
    signal: AbortSignal.timeout(600_000),
  });

  if (!res.ok) {
    const bodyText = await res.text().catch(() => "");
    throw new AppError(
      res.status,
      "ollama_pull_error",
      `Failed to pull model ${modelName}: ${bodyText}`,
    );
  }

  return { status: "success" };
}
