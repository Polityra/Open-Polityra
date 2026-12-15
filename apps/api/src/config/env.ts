import { z } from "zod";

export const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().default(3001),
  DATABASE_URL: z.string().url(),
  DATABASE_NAME: z.string().default("polityra_atlas"),
  JWT_SECRET: z.string().min(32),
  JWT_EXPIRES_IN: z.string().default("7d"),
  PYTHON_SERVICE_URL: z.string().url().default("http://localhost:8000"),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().default(900000_000),
  RATE_LIMIT_MAX: z.coerce.number().default(9_999_999_999),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace"]).default("info"),

  // Local Ollama (development)
  OLLAMA_BASE_URL: z.string().url().default("http://localhost:11434"),
  AI_MODEL: z.string().default("beam"),

  // Ollama cloud (Vercel)
  OLLAMA_API_KEY: z.string().optional(),
  OLLAMA_CLOUD_BASE_URL: z.string().url().default("https://ollama.com"),
  OLLAMA_CLOUD_MODEL: z.string().default("gpt-oss:120b"),

  AI_ENABLED: z
    .enum(["true", "false", "1", "0"])
    .default("true")
    .transform((value) => value === "true" || value === "1"),

  // Live tracking sources (all optional; features degrade gracefully).
  // aisstream.io API key enables live AIS vessel positions.
  AISSTREAM_API_KEY: z.string().optional(),
});

export type Env = z.infer<typeof envSchema>;

let cached: Env | null = null;

export function getEnv(): Env {
  if (cached) return cached;
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const errors = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
    throw new Error(`Invalid environment variables: ${errors}`);
  }
  cached = parsed.data;
  return cached;
}

export interface OllamaConfig {
  isCloud: boolean;
  baseUrl: string;
  apiKey: string | undefined;
  model: string;
}

/** Cloud on Vercel, local Ollama everywhere else. */
export function getOllamaConfig(): OllamaConfig {
  const env = getEnv();
  const isCloud = process.env.VERCEL === "1";

  if (isCloud) {
    if (!env.OLLAMA_API_KEY) {
      throw new Error("OLLAMA_API_KEY is required when running on Vercel");
    }
    return {
      isCloud: true,
      baseUrl: env.OLLAMA_CLOUD_BASE_URL.replace(/\/+$/, ""),
      apiKey: env.OLLAMA_API_KEY,
      model: env.OLLAMA_CLOUD_MODEL,
    };
  }

  return {
    isCloud: false,
    baseUrl: env.OLLAMA_BASE_URL.replace(/\/+$/, ""),
    apiKey: undefined,
    model: env.AI_MODEL,
  };
}
