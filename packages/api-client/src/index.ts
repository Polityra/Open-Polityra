/**
 * Typed API client for Polityra Atlas backend services.
 */

export interface ApiClientOptions {
  baseUrl?: string;
  token?: string;
  timeout?: number;
  onUnauthorized?: () => void;
}

interface ResolvedApiClientOptions {
  baseUrl: string;
  token: string | undefined;
  timeout: number;
  onUnauthorized: (() => void) | undefined;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function resolveApiBaseUrl(
  configuredUrl: string | undefined,
  isProduction: boolean,
): string {
  const configured = configuredUrl?.trim();
  if (!isProduction) return configured || "http://localhost:4000";
  if (!configured) return "";

  try {
    const hostname = new URL(configured).hostname.toLowerCase();
    if (
      hostname === "localhost" ||
      hostname.endsWith(".localhost") ||
      hostname === "127.0.0.1" ||
      hostname === "[::1]"
    ) {
      return "";
    }
  } catch {
    return configured;
  }

  return configured;
}

const defaultOptions: ResolvedApiClientOptions = {
  baseUrl:
    typeof process !== "undefined"
      ? resolveApiBaseUrl(process.env.NEXT_PUBLIC_API_URL, process.env.NODE_ENV === "production")
      : "",
  token: undefined,
  timeout: 30_000,
  onUnauthorized: undefined,
};

export class ApiClient {
  private baseUrl: string;
  private token?: string;
  private timeout: number;
  private onUnauthorized?: () => void;

  constructor(options: ApiClientOptions = {}) {
    const opts = { ...defaultOptions, ...options };
    let baseUrlEnd = opts.baseUrl.length;
    while (baseUrlEnd > 0 && opts.baseUrl.charCodeAt(baseUrlEnd - 1) === 47) {
      baseUrlEnd -= 1;
    }
    this.baseUrl = opts.baseUrl.slice(0, baseUrlEnd);
    this.token = opts.token;
    this.timeout = opts.timeout;
    this.onUnauthorized = opts.onUnauthorized;
  }

  private buildHeaders(extra?: Record<string, string>): Record<string, string> {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Accept: "application/json",
      ...extra,
    };
    if (this.token) {
      headers["Authorization"] = "Bearer " + this.token;
    }
    return headers;
  }

  private async request<T>(path: string, init?: RequestInit): Promise<T> {
    const url = this.baseUrl + path;
    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), this.timeout);

    try {
      const res = await fetch(url, {
        ...init,
        headers: this.buildHeaders(init?.headers as Record<string, string>),
        signal: controller.signal,
      });
      clearTimeout(id);

      const body: unknown = await res.json().catch(() => null);

      if (!res.ok) {
        const response = isRecord(body) ? body : {};
        const error = isRecord(response.error) ? response.error : response;
        if (res.status === 401 && this.token && error.code === "unauthorized") {
          this.onUnauthorized?.();
        }
        throw new ApiError(
          typeof error.code === "string" ? error.code : "api_error",
          typeof error.message === "string" ? error.message : "Request failed",
          res.status,
        );
      }

      if (isRecord(body) && body.ok === true && "data" in body) {
        return body.data as T;
      }

      return body as T;
    } catch (err: unknown) {
      clearTimeout(id);
      if (err instanceof ApiError) throw err;
      if (err instanceof Error && err.name === "AbortError") {
        throw new ApiError("timeout", "Request timed out", 0);
      }
      throw new ApiError("network_error", (err as Error).message ?? "Network error", 0);
    }
  }

  get<T>(path: string): Promise<T> {
    return this.request<T>(path);
  }

  post<T, B>(path: string, body: B): Promise<T> {
    return this.request<T>(path, {
      method: "POST",
      body: JSON.stringify(body),
    });
  }

  patch<T, B>(path: string, body: B): Promise<T> {
    return this.request<T>(path, {
      method: "PATCH",
      body: JSON.stringify(body),
    });
  }

  delete<T>(path: string): Promise<T> {
    return this.request<T>(path, { method: "DELETE" });
  }

  listDocuments(params: { limit?: number; offset?: number; sourceId?: string } = {}) {
    const query = new URLSearchParams();
    if (params.limit !== undefined) query.set("limit", String(params.limit));
    if (params.offset !== undefined) query.set("offset", String(params.offset));
    if (params.sourceId) query.set("sourceId", params.sourceId);
    return this.get<{ documents: IntelligenceDocument[]; meta: { total: number } }>(
      `/api/v1/intelligence/documents?${query}`,
    );
  }

  getDocument(id: string) {
    return this.get<{ document: IntelligenceDocument }>(`/api/v1/intelligence/documents/${id}`);
  }

  listClaims(params: { limit?: number; offset?: number; status?: ClaimStatus } = {}) {
    const query = new URLSearchParams();
    if (params.limit !== undefined) query.set("limit", String(params.limit));
    if (params.offset !== undefined) query.set("offset", String(params.offset));
    if (params.status) query.set("status", params.status);
    return this.get<{ claims: IntelligenceClaim[] }>(`/api/v1/intelligence/claims?${query}`);
  }

  getClaim(id: string) {
    return this.get<{ claim: IntelligenceClaim }>(`/api/v1/intelligence/claims/${id}`);
  }

  listPipelineJobs(params: { limit?: number; status?: string } = {}) {
    const query = new URLSearchParams();
    if (params.limit !== undefined) query.set("limit", String(params.limit));
    if (params.status) query.set("status", params.status);
    return this.get<{ jobs: PipelineJob[] }>(`/api/v1/pipeline/jobs?${query}`);
  }

  listPipelineWorkers() {
    return this.get<{ workers: PipelineWorker[] }>("/api/v1/pipeline/workers");
  }
}

export class ApiError extends Error {
  constructor(
    public code: string,
    message: string,
    public status: number,
  ) {
    super(code + ": " + message);
    this.name = "ApiError";
  }
}

/* ── Backend Envelope Types ─────────────────────────────────── */

export interface ApiEnvelope<T> {
  ok: true;
  data: T;
  meta?: { requestId?: string; timestamp?: string };
}

export interface ApiErrorEnvelope {
  ok: false;
  error: { code: string; message: string; details?: unknown };
  meta?: { timestamp?: string };
}

/* ── Domain Types ───────────────────────────────────────────── */

export interface LoginPayload {
  email: string;
  password: string;
}
export interface RegisterPayload {
  email: string;
  password: string;
  name?: string;
  role?: "admin" | "editor" | "analyst" | "viewer";
}
export interface AuthResult {
  user: { id: string; email: string; name: string | null; role: string; is_active: boolean };
  token: string;
}

export interface UserRow {
  id: string;
  email: string;
  name: string | null;
  role: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface SourceRow {
  id: string;
  name: string;
  publisher: string | null;
  license: string | null;
  data_type: string;
  source_type?: string;
  category: string;
  canonical_url: string | null;
  geographic_scope?: string[];
  language?: string | null;
  source_classification?: string | null;
  reliability_metadata?: Record<string, unknown>;
  fetch_config?: Record<string, unknown>;
  last_successful_fetch?: string | null;
  last_failed_fetch?: string | null;
  metadata: Record<string, unknown> | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export type NewsTopic =
  "geopolitics" | "conflict" | "security" | "cybersecurity" | "terrorism" | "sanctions";
export interface NewsItem {
  id: string;
  source_id: string;
  source_name: string;
  publisher: string | null;
  category: string;
  title: string;
  summary: string | null;
  url: string;
  published_at: string | null;
  topics: NewsTopic[];
  fetched_at: string;
}

export interface DatasetRow {
  id: string;
  name: string;
  format: string;
  size_bytes: number | null;
  source_id: string;
  created_at: string;
}

export interface IndicatorRow {
  id: string;
  name: string;
  category: string;
  unit: string | null;
  frequency: string | null;
  description: string | null;
  source_id: string;
  created_at: string;
}

export type AnalysisStatus = "pending" | "running" | "completed" | "failed";
export interface AnalysisRow {
  id: string;
  user_id: string | null;
  title: string;
  status: AnalysisStatus;
  parameters: Record<string, unknown> | null;
  result: Record<string, unknown> | null;
  result_id: string | null;
  error_message: string | null;
  created_at: string;
  updated_at: string;
}

export interface ScenarioRow {
  id: string;
  name: string;
  description: string | null;
  assumptions: Record<string, unknown> | null;
  parameters: Record<string, unknown> | null;
  created_by: string | null;
  created_at: string;
}

export type ReportStatus = "draft" | "reviewing" | "published";
export interface ReportRow {
  id: string;
  user_id: string | null;
  title: string;
  status: ReportStatus;
  format: string;
  content: Record<string, unknown> | null;
  created_at: string;
}

export interface ForecastRow {
  id: string;
  analysis_id: string | null;
  target: string;
  method: string;
  values: Record<string, unknown> | null;
  confidence_lower: number | null;
  confidence_upper: number | null;
  created_at: string;
}

export type ClaimStatus =
  | "unverified"
  | "supported"
  | "corroborated"
  | "contradicted"
  | "disputed"
  | "insufficient_evidence"
  | "under_review";

export interface IntelligenceDocument {
  id: string;
  source_id: string;
  source_name?: string;
  canonical_url: string;
  title: string;
  document_type: string;
  language: string | null;
  content_hash: string;
  normalized_text: string | null;
  published_at: string | null;
  ingested_at: string;
  current_version: number;
  metadata: Record<string, unknown>;
  versions?: DocumentVersion[];
}

export interface AviationAggregate {
  id: string;
  source_id: string;
  source_name: string;
  observed_at: string;
  fetched_at: string;
  total_aircraft: number;
  airborne_aircraft: number;
  ground_aircraft: number;
  cells: { latitude: number; longitude: number; count: number }[];
  positions?: { latitude: number; longitude: number }[] | null;
  metadata: Record<string, unknown>;
}


/* ── Tracking (countries, aviation radar, maritime, news-by-country) ── */

export interface CountryBBox {
  swLat: number;
  swLon: number;
  neLat: number;
  neLon: number;
}

export interface Country {
  iso2: string;
  name: string;
  bbox: CountryBBox;
}

export interface AircraftPosition {
  icao24: string;
  callsign: string;
  originCountry: string;
  lat: number;
  lon: number;
  altitudeFt: number;
  groundSpeedKts: number;
  trackDeg: number;
  verticalRateMs: number;
  onGround: boolean;
  observedAt: number;
}

export interface AviationPositions {
  positions: AircraftPosition[];
  total: number;
  source: "opensky" | "none";
  country: string | null;
  bbox: CountryBBox;
  updatedAt: string;
  fromCache: boolean;
}

export interface VesselSnapshot {
  mmsi: string;
  name: string;
  lat: number;
  lon: number;
  shipType: number;
  type: "tanker" | "cargo" | "other";
  headingDeg: number | null;
  speedKts: number | null;
  courseDeg: number | null;
  timestamp: number;
}

export interface ChokepointActivity {
  name: string;
  vesselsInGates: number;
  bbox: CountryBBox;
}

export interface NavigationalWarning {
  id: string;
  title: string;
  text: string;
  area: string;
  navArea: string;
  issuedAt: number;
  authority: string;
}

export interface MaritimeVesselsResult {
  status: "ready" | "not_configured" | "no_vessels";
  ais: {
    configured: boolean;
    connected: boolean;
    vesselCount: number;
    lastError: string | null;
  };
  vessels: VesselSnapshot[];
  country: string | null;
  bbox: CountryBBox | null;
  updatedAt: string;
}

export interface MaritimeChokepointsResult {
  status: "ready" | "not_configured" | "no_vessels";
  chokepoints: ChokepointActivity[];
  updatedAt: string;
}

export interface NavigationalWarningsResult {
  warnings: NavigationalWarning[];
  fetchedAt: string | null;
  fromCache: boolean;
}

export interface CountryHeadline {
  title: string;
  url: string;
  domain: string;
  language: string;
  seenAt: string;
}

export interface CountryHeadlinesResult {
  country: string;
  headlines: CountryHeadline[];
  fetchedAt: string;
  fromCache: boolean;
}

export interface DocumentVersion {
  id: string;
  version: number;
  content_hash: string;
  ingested_at: string;
  metadata: Record<string, unknown>;
}

export interface IntelligenceClaim {
  id: string;
  document_id: string;
  document_title?: string;
  claim_text: string;
  claim_type: string;
  source_start: number;
  source_end: number;
  status: ClaimStatus;
  extraction_model: string;
  extraction_confidence: number;
  extracted_at: string;
  evidence?: EvidenceRecord[];
  verification_history?: VerificationRecord[];
}

export interface EvidenceRecord {
  id: string;
  claim_id: string;
  document_id: string;
  stance: "supports" | "contradicts" | "context";
  quote: string;
  source_start: number;
  source_end: number;
  relevance: number;
  dependency_root: string | null;
}

export interface VerificationRecord {
  id: string;
  claim_id: string;
  status: ClaimStatus;
  reasoning: string;
  created_at: string;
}

export interface PipelineJob {
  id: string;
  job_type: string;
  payload: Record<string, unknown>;
  status: string;
  priority: number;
  attempts: number;
  max_attempts: number;
  run_after: string;
  last_error: string | null;
  correlation_id: string;
  created_at: string;
  updated_at: string;
}

export interface PipelineWorker {
  worker_id: string;
  worker_type: string;
  status: string;
  started_at: string;
  last_heartbeat_at: string;
  healthy: boolean;
  metadata: Record<string, unknown>;
}

export interface ModelRegistryRow {
  id: string;
  name: string;
  provider: string;
  version: string;
  capabilities: Record<string, unknown> | null;
  limitations: string[] | null;
  license: string | null;
  is_active: boolean;
  created_at: string;
}

export interface NotificationRow {
  id: string;
  user_id: string;
  type: string;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

export interface AuditLogRow {
  id: string;
  user_id: string;
  action: string;
  resource_type: string;
  details: Record<string, unknown> | null;
  ip_address: string | null;
  created_at: string;
}

export interface FiscalObservation {
  year: number;
  balance_pct_gdp: number;
  debt_pct_gdp: number;
}
export interface FiscalDataset {
  dataset: string;
  title: string;
  source: {
    publisher: string;
    dataset_id: string;
    url: string;
    license: string;
    license_url: string;
    geography: string;
    frequency: string;
    unit: string;
    sector: string;
    retrieved_at: string;
    last_updated: string;
  };
  indicators: {
    balance_pct_gdp: { code: string; label: string; interpretation: string };
    debt_pct_gdp: { code: string; label: string };
  };
  observations: FiscalObservation[];
  limitations: string[];
}
export interface FiscalScenarioRequest {
  projectionYears: number;
  stressAnnualBalanceChange: number;
  stressNominalGdpGrowth: number;
  stressEffectiveInterest: number;
}
export interface FiscalScenario {
  id: "baseline" | "stress" | "improvement";
  name: string;
  description: string;
  assumptions: {
    annual_balance_change_pp: number;
    nominal_gdp_growth_percent: number;
    effective_interest_rate_percent: number;
  };
  values: FiscalObservation[];
}
export interface FiscalAnalysis {
  research_question: string;
  source: FiscalDataset["source"];
  indicators: FiscalDataset["indicators"];
  history: FiscalObservation[];
  latest: FiscalObservation;
  projection: { years: number; method: string; scenarios: FiscalScenario[] };
  limitations: string[];
  is_forecast: false;
}

export type AiWorkflowStatus = "pending" | "running" | "completed" | "failed" | "cancelled";
export type AiWorkflowType =
  | "fiscal-explanation"
  | "source-summary"
  | "economic-analysis"
  | "geopolitical-assessment"
  | "scenario-generation"
  | "text-summary"
  | "forecast"
  | "custom";

export interface AiWorkflowRow {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  type: AiWorkflowType;
  status: AiWorkflowStatus;
  model: string;
  provider: string;
  system_prompt: string | null;
  parameters: Record<string, unknown> | null;
  result: Record<string, unknown> | null;
  error_message: string | null;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface WorkflowTaskRow {
  id: string;
  workflow_id: string;
  title: string;
  description: string | null;
  step_order: number;
  status: "pending" | "running" | "completed" | "failed";
  prompt: string | null;
  response: string | Record<string, unknown> | null;
  metadata: Record<string, unknown> | null;
  error_message: string | null;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface OllamaHealthStatus {
  available: boolean;
  models: string[];
  modelAvailable: boolean;
  provider: "ollama" | null;
  selectedModel: string | null;
  available_models?: Array<{
    name: string;
    model: string;
    size: number;
    digest: string;
    format: string;
    family: string;
    parameter_size: string;
  }>;
}

export interface PaginatedMeta {
  total: number;
  limit: number;
  offset: number;
}

/* ── API Client Method Layer ────────────────────────────────── */

const _config: ResolvedApiClientOptions = {
  baseUrl: defaultOptions.baseUrl,
  token: undefined,
  timeout: defaultOptions.timeout,
  onUnauthorized: undefined,
};

function _buildClient(): ApiClient {
  return new ApiClient({
    baseUrl: _config.baseUrl,
    token: _config.token,
    timeout: _config.timeout,
    onUnauthorized: _config.onUnauthorized,
  });
}

export const api = {
  /* ── Auth ──────────────────────────────────────────────── */
  auth: {
    login(payload: LoginPayload) {
      return _buildClient().post<AuthResult, LoginPayload>("/api/v1/auth/login", payload);
    },
    register(payload: RegisterPayload) {
      return _buildClient().post<{ user: Omit<UserRow, "password_hash"> }, RegisterPayload>(
        "/api/v1/auth/register",
        payload,
      );
    },
    logout() {
      return _buildClient().post<{ message?: string }, {}>("/api/v1/auth/logout", {});
    },
  },

  /* ── Users ─────────────────────────────────────────────── */
  users: {
    list() {
      return _buildClient().get<{ users: UserRow[]; meta: PaginatedMeta }>("/api/v1/users");
    },
    byId(id: string) {
      return _buildClient().get<{ user: Omit<UserRow, "password_hash"> }>(`/api/v1/users/${id}`);
    },
    updateMe(payload: { name: string }) {
      return _buildClient().patch<{ user: Omit<UserRow, "password_hash"> }, typeof payload>(
        "/api/v1/users/me",
        payload,
      );
    },
    changePassword(payload: { currentPassword: string; newPassword: string }) {
      return _buildClient().post<{ message?: string }, typeof payload>(
        "/api/v1/users/me/password",
        payload,
      );
    },
  },

  /* ── Sources ───────────────────────────────────────────── */
  sources: {
    discoverFeed(canonicalUrl: string) {
      return _buildClient().post<{ feedUrl: string }, { canonicalUrl: string }>(
        "/api/v1/sources/discover-feed",
        { canonicalUrl },
      );
    },
    list(params?: { limit?: number; offset?: number; category?: string; topic?: NewsTopic }) {
      const qs = new URLSearchParams();
      if (params?.limit) qs.set("limit", String(params.limit));
      if (params?.offset) qs.set("offset", String(params.offset));
      if (params?.category) qs.set("category", params.category);
      if (params?.topic) qs.set("topic", params.topic);
      return _buildClient().get<{ sources: SourceRow[]; meta: PaginatedMeta }>(
        `/api/v1/sources?${qs}`,
      );
    },
    create(payload: {
      name: string;
      publisher?: string;
      license?: string;
      dataType: string;
      category: string;
      canonicalUrl?: string;
      feedUrl?: string;
      topics?: NewsTopic[];
      metadata?: Record<string, unknown>;
    }) {
      return _buildClient().post<{ source: SourceRow }, typeof payload>("/api/v1/sources", payload);
    },

    byId(id: string) {
      return _buildClient().get<{ source: SourceRow }>(`/api/v1/sources/${id}`);
    },
    update(
      id: string,
      updates: Partial<
        Pick<
          SourceRow,
          "name" | "publisher" | "license" | "canonical_url" | "metadata" | "is_active"
        >
      >,
    ) {
      return _buildClient().patch<{ source: SourceRow }, typeof updates>(
        `/api/v1/sources/${id}`,
        updates,
      );
    },
    remove(id: string) {
      return _buildClient().delete<{ data: null }>(`/api/v1/sources/${id}`);
    },
  },

  news: {
    list(params?: {
      limit?: number;
      offset?: number;
      category?: "geopolitical" | "security";
      topic?: NewsTopic;
      search?: string;
      country?: string;
    }) {
      const qs = new URLSearchParams();
      if (params?.limit) qs.set("limit", String(params.limit));
      if (params?.offset) qs.set("offset", String(params.offset));
      if (params?.category) qs.set("category", params.category);
      if (params?.topic) qs.set("topic", params.topic);
      if (params?.search) qs.set("search", params.search);
      if (params?.country) qs.set("country", params.country);
      return _buildClient().get<{ items: NewsItem[]; meta: PaginatedMeta }>(`/api/v1/news?${qs}`);
    },
    countryHeadlines(country: string) {
      const qs = new URLSearchParams();
      qs.set("country", country);
      return _buildClient().get<CountryHeadlinesResult>(
        `/api/v1/news/country-headlines?${qs}`,
      );
    },
    sync() {
      return _buildClient().post<
        {
          sources: number;
          itemsParsed: number;
          inserted: number;
          failures: { source: string; message: string }[];
        },
        Record<string, never>
      >("/api/v1/news/sync", {});
    },
  },

  /* ── Datasets ──────────────────────────────────────────── */
  datasets: {
    list(params?: { sourceId?: string; limit?: number; offset?: number }) {
      const qs = new URLSearchParams();
      if (params?.sourceId) qs.set("sourceId", params.sourceId);
      if (params?.limit) qs.set("limit", String(params.limit));
      if (params?.offset) qs.set("offset", String(params.offset));
      return _buildClient().get<{ datasets: DatasetRow[] }>(`/api/v1/datasets?${qs}`);
    },
  },

  /* ── Indicators ────────────────────────────────────────── */
  indicators: {
    list(params?: { category?: string; limit?: number; offset?: number }) {
      const qs = new URLSearchParams();
      if (params?.category) qs.set("category", params.category);
      if (params?.limit) qs.set("limit", String(params.limit));
      if (params?.offset) qs.set("offset", String(params.offset));
      return _buildClient().get<{ indicators: IndicatorRow[] }>(`/api/v1/indicators?${qs}`);
    },
  },

  /* ── Analyses ──────────────────────────────────────────── */
  analyses: {
    list(params?: { limit?: number; offset?: number }) {
      const qs = new URLSearchParams();
      if (params?.limit) qs.set("limit", String(params.limit));
      if (params?.offset) qs.set("offset", String(params.offset));
      return _buildClient().get<{ analyses: AnalysisRow[]; meta: PaginatedMeta }>(
        `/api/v1/analyses?${qs}`,
      );
    },
    create(payload: {
      title?: string;
      topic: string;
      context?: string;
      sourceIds?: string[];
      indicatorIds?: string[];
      reportIds?: string[];
      scenarioIds?: string[];
      observations?: number[];
      scope?: "global" | "regional" | "national" | "subnational" | "organization" | "topic";
      time_horizon?: number;
      methodology?: "descriptive" | "timeseries" | "forecasting" | "simulation" | "comprehensive";
      enable_ai_synthesis?: boolean;
    }) {
      return _buildClient().post<{ analysis: AnalysisRow }, typeof payload>(
        "/api/v1/analyses",
        payload,
      );
    },
    status(id: string) {
      return _buildClient().get<{ analysis: AnalysisRow }>(`/api/v1/analyses/${id}`);
    },
  },

  intelligence: {
    listDocuments(params?: { limit?: number; offset?: number; sourceStableId?: string }) {
      const qs = new URLSearchParams();
      if (params?.limit !== undefined) qs.set("limit", String(params.limit));
      if (params?.offset !== undefined) qs.set("offset", String(params.offset));
      if (params?.sourceStableId) qs.set("sourceStableId", params.sourceStableId);
      return _buildClient().get<{ documents: IntelligenceDocument[]; meta: PaginatedMeta }>(
        `/api/v1/intelligence/documents?${qs}`,
      );
    },

    listClaims(params?: { limit?: number; offset?: number; status?: ClaimStatus }) {
      const qs = new URLSearchParams();
      if (params?.limit) qs.set("limit", String(params.limit));
      if (params?.offset) qs.set("offset", String(params.offset));
      if (params?.status) qs.set("status", params.status);
      return _buildClient().get<{ claims: IntelligenceClaim[] }>(
        `/api/v1/intelligence/claims?${qs}`,
      );
    },
    claim(id: string) {
      return _buildClient().get<{ claim: IntelligenceClaim }>(
        `/api/v1/intelligence/claims/${encodeURIComponent(id)}`,
      );
    },
    review(id: string, payload: { status: ClaimStatus; note: string }) {
      return _buildClient().post<{ verification: VerificationRecord }, typeof payload>(
        `/api/v1/intelligence/claims/${encodeURIComponent(id)}/review`,
        payload,
      );
    },
  },

  aviation: {
    latest() {
      return _buildClient().get<{
        aggregate: AviationAggregate | null;
        status: "ready" | "no_observations" | "migration_required";
      }>("/api/v1/aviation/latest");
    },
    positions(params?: { country?: string; bbox?: string; limit?: number }) {
      const qs = new URLSearchParams();
      if (params?.country) qs.set("country", params.country);
      if (params?.bbox) qs.set("bbox", params.bbox);
      if (params?.limit) qs.set("limit", String(params.limit));
      return _buildClient().get<AviationPositions>(`/api/v1/aviation/positions?${qs}`);
    },
  },

  /* ── Countries (tracking filters) ─────────────────────── */
  countries: {
    list() {
      return _buildClient().get<{ countries: Country[] }>("/api/v1/countries");
    },
  },

  /* ── Maritime (AIS tracking) ──────────────────────────── */
  maritime: {
    vessels(params?: { country?: string; bbox?: string; type?: "tanker" | "cargo" | "other"; limit?: number }) {
      const qs = new URLSearchParams();
      if (params?.country) qs.set("country", params.country);
      if (params?.bbox) qs.set("bbox", params.bbox);
      if (params?.type) qs.set("type", params.type);
      if (params?.limit) qs.set("limit", String(params.limit));
      return _buildClient().get<MaritimeVesselsResult>(`/api/v1/maritime/vessels?${qs}`);
    },
    chokepoints() {
      return _buildClient().get<MaritimeChokepointsResult>("/api/v1/maritime/chokepoints");
    },
    warnings(params?: { area?: string }) {
      const qs = new URLSearchParams();
      if (params?.area) qs.set("area", params.area);
      return _buildClient().get<NavigationalWarningsResult>(`/api/v1/maritime/warnings?${qs}`);
    },
  },

  /* ── Scenarios ─────────────────────────────────────────── */
  scenarios: {
    list(params?: { limit?: number; offset?: number }) {
      const qs = new URLSearchParams();
      if (params?.limit) qs.set("limit", String(params.limit));
      if (params?.offset) qs.set("offset", String(params.offset));
      return _buildClient().get<{ scenarios: ScenarioRow[]; meta: PaginatedMeta }>(
        `/api/v1/scenarios?${qs}`,
      );
    },
    create(payload: {
      name: string;
      description?: string;
      assumptions?: Record<string, unknown>;
      parameters?: Record<string, unknown>;
    }) {
      return _buildClient().post<{ scenario: ScenarioRow }, typeof payload>(
        "/api/v1/scenarios",
        payload,
      );
    },
    byId(id: string) {
      return _buildClient().get<{ scenario: ScenarioRow }>(`/api/v1/scenarios/${id}`);
    },
  },

  /* ── Reports ───────────────────────────────────────────── */
  reports: {
    list(params?: { status?: string; limit?: number; offset?: number }) {
      const qs = new URLSearchParams();
      if (params?.status) qs.set("status", params.status);
      if (params?.limit) qs.set("limit", String(params.limit));
      if (params?.offset) qs.set("offset", String(params.offset));
      return _buildClient().get<{ reports: ReportRow[]; meta: PaginatedMeta }>(
        `/api/v1/reports?${qs}`,
      );
    },
    create(payload: { title: string; content?: Record<string, unknown> }) {
      return _buildClient().post<{ report: ReportRow }, typeof payload>("/api/v1/reports", payload);
    },
    byId(id: string) {
      return _buildClient().get<{ report: ReportRow }>(`/api/v1/reports/${id}`);
    },
  },

  /* ── Notifications ─────────────────────────────────────── */
  notifications: {
    list(params?: { limit?: number; offset?: number }) {
      const qs = new URLSearchParams();
      if (params?.limit) qs.set("limit", String(params.limit));
      if (params?.offset) qs.set("offset", String(params.offset));
      return _buildClient().get<{ notifications: NotificationRow[]; unread: number }>(
        `/api/v1/notifications?${qs}`,
      );
    },
    markAsRead(id: string) {
      return _buildClient().patch<{ data: null }, {}>(`/api/v1/notifications/${id}/read`, {});
    },
    markAllAsRead() {
      return _buildClient().patch<{ updated: number }, {}>("/api/v1/notifications/read-all", {});
    },
  },

  /* ── Audit (admin) ─────────────────────────────────────── */
  audit: {
    list(params?: { resourceType?: string; limit?: number; offset?: number }) {
      const qs = new URLSearchParams();
      if (params?.resourceType) qs.set("resourceType", params.resourceType);
      if (params?.limit) qs.set("limit", String(params.limit));
      if (params?.offset) qs.set("offset", String(params.offset));
      return _buildClient().get<{ audit_logs: AuditLogRow[] }>(`/api/v1/audit?${qs}`);
    },
  },

  /* ── Forecasts ─────────────────────────────────────────── */
  forecasts: {
    list(params?: { analysisId?: string; limit?: number; offset?: number }) {
      const qs = new URLSearchParams();
      if (params?.analysisId) qs.set("analysisId", params.analysisId);
      if (params?.limit) qs.set("limit", String(params.limit));
      if (params?.offset) qs.set("offset", String(params.offset));
      return _buildClient().get<{ forecasts: ForecastRow[]; meta: PaginatedMeta }>(
        `/api/v1/forecasts?${qs}`,
      );
    },
    create(payload: {
      target: string;
      observations: number[];
      horizon?: number;
      context?: string;
      sourceIds?: string[];
      indicatorIds?: string[];
      reportIds?: string[];
      scenarioIds?: string[];
    }) {
      return _buildClient().post<{ forecast: ForecastRow; analysis: AnalysisRow }, typeof payload>(
        "/api/v1/forecasts",
        payload,
      );
    },
  },

  /* ── Fiscal balance research prototype ─────────────────── */
  fiscalBalance: {
    data() {
      return _buildClient().get<FiscalDataset>("/api/v1/research/fiscal-balance/data");
    },
    analyze(payload: FiscalScenarioRequest) {
      return _buildClient().post<FiscalAnalysis, FiscalScenarioRequest>(
        "/api/v1/research/fiscal-balance/analyze",
        payload,
      );
    },
  },

  /* ── Model Registry ────────────────────────────────────── */
  models: {
    list(params?: { active?: boolean; limit?: number; offset?: number }) {
      const qs = new URLSearchParams();
      if (params?.active !== undefined) qs.set("active", String(params.active));
      if (params?.limit) qs.set("limit", String(params.limit));
      if (params?.offset) qs.set("offset", String(params.offset));
      return _buildClient().get<{ models: ModelRegistryRow[] }>(`/api/v1/model-registry?${qs}`);
    },
    byId(id: string) {
      return _buildClient().get<{ model: ModelRegistryRow }>(`/api/v1/model-registry/${id}`);
    },
  },

  /* ── AI Workflows ─────────────────────────────────────── */
  aiWorkflows: {
    list(params?: { status?: string; type?: AiWorkflowType; limit?: number; offset?: number }) {
      const qs = new URLSearchParams();
      if (params?.status) qs.set("status", params.status);
      if (params?.type) qs.set("type", params.type);
      if (params?.limit) qs.set("limit", String(params.limit));
      if (params?.offset) qs.set("offset", String(params.offset));
      return _buildClient().get<{ workflows: AiWorkflowRow[]; meta: PaginatedMeta }>(
        `/api/v1/ai-workflows?${qs}`,
      );
    },
    review(id: string, payload: { decision: "approved" | "rejected"; note?: string }) {
      return _buildClient().post<{ workflow: AiWorkflowRow }, typeof payload>(
        `/api/v1/ai-workflows/${id}/review`,
        payload,
      );
    },
    create(payload: {
      title: string;
      type: "fiscal-explanation" | "source-summary";
      parameters: Record<string, unknown>;
    }) {
      return _buildClient().post<
        {
          workflow: AiWorkflowRow;
          tasks: WorkflowTaskRow[];
          result: {
            workflowId: string;
            status: string;
            tasksCompleted: number;
            totalTasks: number;
          };
        },
        typeof payload
      >("/api/v1/ai-workflows", payload);
    },
    byId(id: string) {
      return _buildClient().get<{ workflow: AiWorkflowRow; tasks: WorkflowTaskRow[] }>(
        `/api/v1/ai-workflows/${id}`,
      );
    },
    cancel(id: string) {
      return _buildClient().delete<{ message: string }>(`/api/v1/ai-workflows/${id}`);
    },
  },

  /* ── AI Health ─────────────────────────────────────────── */
  aiHealth() {
    return _buildClient().get<OllamaHealthStatus>("/api/v1/ai-health");
  },

  /* ── Health ────────────────────────────────────────────── */
  health() {
    return _buildClient().get<{ status: string }>("/health");
  },
};

/**
 * Re-initialize the API client with new credentials or settings.
 * Call this after login to inject the auth token into all subsequent requests.
 */
export function init(options?: ApiClientOptions): void {
  if (options && Object.prototype.hasOwnProperty.call(options, "token")) {
    _config.token = options.token;
  }
  if (options?.baseUrl) _config.baseUrl = options.baseUrl;
  if (options?.timeout) _config.timeout = options.timeout;
  if (options && Object.prototype.hasOwnProperty.call(options, "onUnauthorized")) {
    _config.onUnauthorized = options.onUnauthorized;
  }
}
