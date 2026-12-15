import type { Express, Request } from "express";
import { timingSafeEqual } from "node:crypto";
import { rateLimiter } from "../middleware/rateLimiter";
import { authMiddleware } from "../middleware/auth";
import type { AuthenticatedRequest } from "../middleware/auth";
import * as userController from "../modules/users/controller";
import * as sourceController from "../modules/sources/controller";
import * as datasetService from "../modules/datasets/service";
import * as indicatorService from "../modules/indicators/service";
import * as analysisService from "../modules/analyses/service";
import * as scenarioService from "../modules/scenarios/service";
import * as reportService from "../modules/reports/service";
import * as authService from "../modules/auth/service";
import * as auditService from "../modules/audit/service";
import * as forecastService from "../modules/forecasts/service";
import * as modelRegistryService from "../modules/model-registry/service";
import * as notificationService from "../modules/notifications/service";
import { fiscalScenarioInputSchema } from "../modules/fiscal-balance/schema";
import { analyzeFiscalBalance, getFiscalDataset } from "../modules/fiscal-balance/service";
import * as newsService from "../modules/news/service";
import type { NewsTopic } from "../modules/news/service";
import { scrapeConfiguredSources } from "../modules/news/scraper";
import * as pipelineService from "../modules/pipeline/service";
import * as intelligenceService from "../modules/intelligence/service";
import * as aviationService from "../modules/aviation/service";
import { getAircraftPositions } from "../modules/aviation/opensky";
import { listCountries, parseBboxParam, resolveCountry } from "../modules/countries/catalog";
import { getMaritimeSnapshot } from "../modules/maritime/service";
import { listNavigationalWarnings } from "../modules/maritime/nga-warnings";
import { getCountryHeadlines } from "../modules/news/gdelt";
import { mentionsCountry } from "../modules/news/country-mention";
import { runAnalysisSchema } from "../modules/analyses/schema";
import { createForecastSchema } from "../modules/forecasts/schema";
import { createReportSchema } from "../modules/reports/schema";
import { createScenarioSchema } from "../modules/scenarios/schema";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function validCronToken(req: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret || secret.length < 32) return false;
  const authorization = req.get("authorization") ?? "";
  if (!authorization.startsWith("Bearer ")) return false;
  const provided = Buffer.from(authorization.slice(7));
  const expected = Buffer.from(secret);
  return provided.length === expected.length && timingSafeEqual(provided, expected);
}

export function registerRoutes(app: Express): void {
  // Apply rate limiter to all /api/v1 routes
  app.use("/api/v1", rateLimiter());

  // Public-source, deterministic research prototype; it does not depend on the database.
  app.get("/api/v1/research/fiscal-balance/data", async (_req, res) => {
    const dataset = await getFiscalDataset();
    res.json({ ok: true, data: dataset, meta: { timestamp: new Date().toISOString() } });
  });
  app.post("/api/v1/research/fiscal-balance/analyze", async (req, res) => {
    const parsed = fiscalScenarioInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        error: { code: "validation_error", message: parsed.error.message },
        meta: { timestamp: new Date().toISOString() },
      });
      return;
    }
    const result = await analyzeFiscalBalance(parsed.data);
    res.json({
      ok: true,
      data: result,
      meta: { requestId: req.id ?? "", timestamp: new Date().toISOString() },
    });
  });

  // ---- Authentication routes ----
  app.post("/api/v1/auth/login", userController.login);
  app.post("/api/v1/auth/register", userController.register);

  // Protected: /users
  app.get("/api/v1/users", authMiddleware(), async (req: AuthenticatedRequest, res) => {
    const result = await userController.listUsers(req, res);
    return result;
  });
  app.get("/api/v1/users/:id", authMiddleware(), userController.getUser);
  app.patch("/api/v1/users/me", authMiddleware(), userController.updateMe);
  app.post("/api/v1/users/me/password", authMiddleware(), userController.changeMyPassword);

  // Protected: /sources
  app.get("/api/v1/sources", authMiddleware(), sourceController.listSources);
  app.post("/api/v1/sources", authMiddleware(), sourceController.createSource);
  app.post("/api/v1/sources/discover-feed", authMiddleware(), sourceController.discoverSourceFeed);
  app.get("/api/v1/sources/:id", authMiddleware(), sourceController.getSource);
  app.patch("/api/v1/sources/:id", authMiddleware(), sourceController.updateSource);
  app.delete("/api/v1/sources/:id", authMiddleware(), sourceController.deleteSource);

  app.get("/api/v1/pipeline/jobs", authMiddleware(), async (req, res) => {
    const limit = Number.parseInt(String(req.query.limit ?? "50"), 10);
    const jobs = await pipelineService.listPipelineJobs(
      Number.isFinite(limit) ? limit : 50,
      typeof req.query.status === "string" ? req.query.status : undefined,
    );
    res.json({
      ok: true,
      data: { jobs },
      meta: { requestId: req.id ?? "", timestamp: new Date().toISOString() },
    });
  });

  app.get("/api/v1/pipeline/workers", authMiddleware(), async (req, res) => {
    const workers = await pipelineService.listPipelineWorkers();
    res.json({
      ok: true,
      data: { workers },
      meta: { requestId: req.id ?? "", timestamp: new Date().toISOString() },
    });
  });

  app.post("/api/v1/pipeline/sources/:id/enqueue", authMiddleware(), async (req, res) => {
    if (!["admin", "editor", "analyst"].includes((req as AuthenticatedRequest).userRole ?? "")) {
      res.status(403).json({
        ok: false,
        error: { code: "forbidden", message: "Insufficient permissions" },
        meta: { timestamp: new Date().toISOString() },
      });
      return;
    }
    const job = await pipelineService.enqueueSourceFetch(String(req.params.id));
    res.status(202).json({
      ok: true,
      data: { job },
      meta: { requestId: req.id ?? "", timestamp: new Date().toISOString() },
    });
  });

  app.post("/api/v1/pipeline/jobs/:id/retry", authMiddleware(), async (req, res) => {
    if (!["admin", "editor"].includes((req as AuthenticatedRequest).userRole ?? "")) {
      res.status(403).json({
        ok: false,
        error: { code: "forbidden", message: "Insufficient permissions" },
        meta: { timestamp: new Date().toISOString() },
      });
      return;
    }
    const job = await pipelineService.retryPipelineJob(String(req.params.id));
    if (!job) {
      res.status(404).json({
        ok: false,
        error: { code: "not_found", message: "Retryable pipeline job not found" },
        meta: { timestamp: new Date().toISOString() },
      });
      return;
    }
    res.status(202).json({
      ok: true,
      data: { job },
      meta: { requestId: req.id ?? "", timestamp: new Date().toISOString() },
    });
  });

  app.get("/api/v1/pipeline/schedule", async (req, res) => {
    if (!process.env.CRON_SECRET || process.env.CRON_SECRET.length < 32) {
      res.status(503).json({
        ok: false,
        error: { code: "cron_secret_missing", message: "CRON_SECRET is not configured" },
        meta: { timestamp: new Date().toISOString() },
      });
      return;
    }
    if (!validCronToken(req)) {
      res.status(401).json({
        ok: false,
        error: { code: "unauthorized", message: "A valid cron token is required" },
        meta: { timestamp: new Date().toISOString() },
      });
      return;
    }
    const scheduled = await pipelineService.scheduleEnabledSources();
    res.status(202).json({
      ok: true,
      data: { scheduled },
      meta: { requestId: req.id ?? "", timestamp: new Date().toISOString() },
    });
  });

  app.get("/api/v1/intelligence/documents", authMiddleware(), async (req, res) => {
    const limit = Number.parseInt(String(req.query.limit ?? "50"), 10);
    const offset = Number.parseInt(String(req.query.offset ?? "0"), 10);

    const result = await intelligenceService.listDocuments(
      Number.isFinite(limit) ? limit : 50,
      Number.isFinite(offset) ? offset : 0,
      typeof req.query.sourceId === "string" ? req.query.sourceId : undefined,
      typeof req.query.sourceStableId === "string"
        ? req.query.sourceStableId
        : undefined,
    );

    res.json({
      ok: true,
      data: {
        documents: result.items,
        meta: { total: result.total, limit, offset },
      },
      meta: { requestId: req.id ?? "", timestamp: new Date().toISOString() },
    });
  });

  // Aviation
  app.get("/api/v1/aviation/latest", authMiddleware(), async (req, res) => {
    const snapshot = await aviationService.getLatestAviationAggregate();

    res.json({
      ok: true,
      data: snapshot,
      meta: { requestId: req.id ?? "", timestamp: new Date().toISOString() },
    });
  });

  // Live aircraft positions (OpenSky), filtered by country bbox or raw bbox.
  app.get("/api/v1/aviation/positions", authMiddleware(), async (req, res) => {
    let bbox = null;
    let country = null;
    if (typeof req.query.country === "string" && req.query.country.trim()) {
      country = resolveCountry(req.query.country);
      if (!country) {
        res.status(400).json({
          ok: false,
          error: { code: "validation_error", message: "Unknown country filter" },
          meta: { timestamp: new Date().toISOString() },
        });
        return;
      }
      bbox = country.bbox;
    } else if (typeof req.query.bbox === "string" && req.query.bbox.trim()) {
      bbox = parseBboxParam(req.query.bbox);
      if (!bbox) {
        res.status(400).json({
          ok: false,
          error: {
            code: "validation_error",
            message: "bbox must be swLat,swLon,neLat,neLon within the lat/lon domain",
          },
          meta: { timestamp: new Date().toISOString() },
        });
        return;
      }
    } else {
      res.status(400).json({
        ok: false,
        error: { code: "validation_error", message: "A country or bbox filter is required" },
        meta: { timestamp: new Date().toISOString() },
      });
      return;
    }

    const requestedLimit = Number.parseInt((req.query.limit as string) ?? "1000", 10);
    const limit = Number.isFinite(requestedLimit) ? Math.min(5000, Math.max(1, requestedLimit)) : 1000;
    const result = await getAircraftPositions(bbox);
    res.json({
      ok: true,
      data: {
        positions: result.positions.slice(0, limit),
        total: result.positions.length,
        source: result.source,
        country: country?.iso2 ?? null,
        bbox,
        updatedAt: new Date(result.updatedAt).toISOString(),
        fromCache: result.fromCache,
      },
      meta: { requestId: req.id ?? "", timestamp: new Date().toISOString() },
    });
  });

  // Countries catalog (ISO2 + name + bbox) used by the tracking filters.
  app.get("/api/v1/countries", authMiddleware(), async (req, res) => {
    res.json({
      ok: true,
      data: { countries: listCountries() },
      meta: { requestId: req.id ?? "", timestamp: new Date().toISOString() },
    });
  });

  // Maritime: live AIS vessels within a bbox / country / type filter.
  app.get("/api/v1/maritime/vessels", authMiddleware(), async (req, res) => {
    let bbox = null;
    let country = null;
    if (typeof req.query.country === "string" && req.query.country.trim()) {
      country = resolveCountry(req.query.country);
      if (!country) {
        res.status(400).json({
          ok: false,
          error: { code: "validation_error", message: "Unknown country filter" },
          meta: { timestamp: new Date().toISOString() },
        });
        return;
      }
      bbox = country.bbox;
    } else if (typeof req.query.bbox === "string" && req.query.bbox.trim()) {
      bbox = parseBboxParam(req.query.bbox);
      if (!bbox) {
        res.status(400).json({
          ok: false,
          error: {
            code: "validation_error",
            message: "bbox must be swLat,swLon,neLat,neLon within the lat/lon domain",
          },
          meta: { timestamp: new Date().toISOString() },
        });
        return;
      }
    }
    const typeParam = typeof req.query.type === "string" ? req.query.type : undefined;
    if (typeParam && !["tanker", "cargo", "other"].includes(typeParam)) {
      res.status(400).json({
        ok: false,
        error: { code: "validation_error", message: "type must be tanker, cargo or other" },
        meta: { timestamp: new Date().toISOString() },
      });
      return;
    }
    const requestedLimit = Number.parseInt((req.query.limit as string) ?? "500", 10);
    const limit = Number.isFinite(requestedLimit) ? Math.min(2000, Math.max(1, requestedLimit)) : 500;
    const snapshot = await getMaritimeSnapshot({
      bbox,
      type: typeParam as "tanker" | "cargo" | "other" | undefined,
      limit,
    });
    res.json({
      ok: true,
      data: {
        status: snapshot.status,
        ais: snapshot.ais,
        vessels: snapshot.vessels,
        country: country?.iso2 ?? null,
        bbox,
        updatedAt: new Date(snapshot.updatedAt).toISOString(),
      },
      meta: { requestId: req.id ?? "", timestamp: new Date().toISOString() },
    });
  });

  // Maritime: chokepoint registry with live in-gate vessel counts.
  app.get("/api/v1/maritime/chokepoints", authMiddleware(), async (req, res) => {
    const snapshot = await getMaritimeSnapshot({ limit: 2000 });
    res.json({
      ok: true,
      data: {
        status: snapshot.status,
        chokepoints: snapshot.chokepoints,
        updatedAt: new Date(snapshot.updatedAt).toISOString(),
      },
      meta: { requestId: req.id ?? "", timestamp: new Date().toISOString() },
    });
  });

  // Maritime: NGA navigational warnings.
  app.get("/api/v1/maritime/warnings", authMiddleware(), async (req, res) => {
    const area = typeof req.query.area === "string" ? req.query.area : undefined;
    const result = await listNavigationalWarnings(area);
    res.json({
      ok: true,
      data: {
        warnings: result.warnings,
        fetchedAt: result.fetchedAt ? new Date(result.fetchedAt).toISOString() : null,
        fromCache: result.fromCache,
      },
      meta: { requestId: req.id ?? "", timestamp: new Date().toISOString() },
    });
  });

  // News: recent conflict-related headlines per country via GDELT.
  app.get("/api/v1/news/country-headlines", authMiddleware(), async (req, res) => {
    const country = typeof req.query.country === "string" ? req.query.country.trim() : "";
    if (!country) {
      res.status(400).json({
        ok: false,
        error: { code: "validation_error", message: "A country code or name is required" },
        meta: { timestamp: new Date().toISOString() },
      });
      return;
    }
    const result = await getCountryHeadlines(country);
    if (!result) {
      res.status(404).json({
        ok: false,
        error: {
          code: "not_found",
          message: "Unknown country or the headline feed is temporarily unavailable",
        },
        meta: { timestamp: new Date().toISOString() },
      });
      return;
    }
    res.json({
      ok: true,
      data: {
        country: result.country,
        headlines: result.headlines,
        fetchedAt: new Date(result.fetchedAt).toISOString(),
        fromCache: result.fromCache,
      },
      meta: { requestId: req.id ?? "", timestamp: new Date().toISOString() },
    });
  });

  app.get("/api/v1/intelligence/documents/:id", authMiddleware(), async (req, res) => {
    const document = await intelligenceService.getDocument(String(req.params.id));
    if (!document) {
      res.status(404).json({
        ok: false,
        error: { code: "not_found", message: "Document not found" },
        meta: { timestamp: new Date().toISOString() },
      });
      return;
    }
    res.json({
      ok: true,
      data: { document },
      meta: { requestId: req.id ?? "", timestamp: new Date().toISOString() },
    });
  });

  app.get("/api/v1/intelligence/claims", authMiddleware(), async (req, res) => {
    const limit = Number.parseInt(String(req.query.limit ?? "50"), 10);
    const offset = Number.parseInt(String(req.query.offset ?? "0"), 10);
    const claims = await intelligenceService.listClaims(
      Number.isFinite(limit) ? limit : 50,
      Number.isFinite(offset) ? offset : 0,
      typeof req.query.status === "string" ? req.query.status : undefined,
    );
    res.json({
      ok: true,
      data: { claims },
      meta: { requestId: req.id ?? "", timestamp: new Date().toISOString() },
    });
  });

  app.get("/api/v1/intelligence/claims/:id", authMiddleware(), async (req, res) => {
    const claim = await intelligenceService.getClaim(String(req.params.id));
    if (!claim) {
      res.status(404).json({
        ok: false,
        error: { code: "not_found", message: "Claim not found" },
        meta: { timestamp: new Date().toISOString() },
      });
      return;
    }
    res.json({
      ok: true,
      data: { claim },
      meta: { requestId: req.id ?? "", timestamp: new Date().toISOString() },
    });
  });

  app.post("/api/v1/intelligence/claims/:id/review", authMiddleware(), async (req, res) => {
    const request = req as AuthenticatedRequest;
    if (!["admin", "editor", "analyst"].includes(request.userRole ?? "")) {
      res.status(403).json({
        ok: false,
        error: { code: "forbidden", message: "Insufficient permissions" },
        meta: { timestamp: new Date().toISOString() },
      });
      return;
    }
    const allowed = [
      "unverified",
      "supported",
      "corroborated",
      "contradicted",
      "disputed",
      "insufficient_evidence",
      "under_review",
    ];
    if (
      !isRecord(req.body) ||
      typeof req.body.status !== "string" ||
      !allowed.includes(req.body.status) ||
      typeof req.body.note !== "string" ||
      req.body.note.length > 4000
    ) {
      res.status(400).json({
        ok: false,
        error: { code: "validation_error", message: "A valid status and review note are required" },
        meta: { timestamp: new Date().toISOString() },
      });
      return;
    }
    const verification = await intelligenceService.reviewClaim(
      String(req.params.id),
      request.userId ?? "",
      req.body.status,
      req.body.note,
    );
    if (!verification) {
      res.status(404).json({
        ok: false,
        error: { code: "not_found", message: "Claim not found" },
        meta: { timestamp: new Date().toISOString() },
      });
      return;
    }
    res.json({
      ok: true,
      data: { verification },
      meta: { requestId: req.id ?? "", timestamp: new Date().toISOString() },
    });
  });

  app.get("/api/v1/intelligence/events", authMiddleware(), async (req, res) => {
    const limit = Number.parseInt(String(req.query.limit ?? "50"), 10);
    const offset = Number.parseInt(String(req.query.offset ?? "0"), 10);
    const events = await intelligenceService.listEvents(
      Number.isFinite(limit) ? limit : 50,
      Number.isFinite(offset) ? offset : 0,
      typeof req.query.eventType === "string" ? req.query.eventType : undefined,
    );
    res.json({
      ok: true,
      data: { events },
      meta: { requestId: req.id ?? "", timestamp: new Date().toISOString() },
    });
  });

  app.get("/api/v1/intelligence/sources/:id/fetch-runs", authMiddleware(), async (req, res) => {
    const limit = Number.parseInt(String(req.query.limit ?? "50"), 10);
    const fetchRuns = await intelligenceService.listFetchRuns(
      String(req.params.id),
      Number.isFinite(limit) ? limit : 50,
    );
    res.json({
      ok: true,
      data: { fetchRuns },
      meta: { requestId: req.id ?? "", timestamp: new Date().toISOString() },
    });
  });

  // Protected: /news
  app.get("/api/v1/news", authMiddleware(), async (req, res) => {
    const requestedLimit = Number.parseInt((req.query.limit as string) ?? "50", 10);
    const requestedOffset = Number.parseInt((req.query.offset as string) ?? "0", 10);
    const limit = Number.isFinite(requestedLimit) ? Math.min(200, Math.max(1, requestedLimit)) : 50;
    const offset = Number.isFinite(requestedOffset) ? Math.max(0, requestedOffset) : 0;
    const category = req.query.category as string | undefined;
    const topic = req.query.topic as NewsTopic | undefined;
    const search = req.query.search as string | undefined;
    const country = typeof req.query.country === "string" ? req.query.country.trim() : undefined;
    if (country && !resolveCountry(country)) {
      res.status(400).json({
        ok: false,
        error: { code: "validation_error", message: "Unknown country filter" },
        meta: { timestamp: new Date().toISOString() },
      });
      return;
    }
    const result = await newsService.listNews({
      limit: country ? 500 : limit,
      offset: country ? 0 : offset,
      category,
      topic,
      search,
    });
    let items = result.rows;
    let total = result.total;
    if (country) {
      // Country filtering happens in the API layer: match the normalized
      // title/summary against the country's mention terms.
      const iso2 = resolveCountry(country)?.iso2 ?? "";
      const matched = result.rows.filter((item) =>
        mentionsCountry(`${item.title} ${item.summary ?? ""}`, iso2),
      );
      total = matched.length;
      items = matched.slice(0, limit);
    }
    res.json({
      ok: true,
      data: { items, meta: { total, limit, offset } },
      meta: { requestId: req.id ?? "", timestamp: new Date().toISOString() },
    });
  });
  app.post("/api/v1/news/sync", authMiddleware(), async (req, res) => {
    const result = await scrapeConfiguredSources();
    res.json({
      ok: true,
      data: result,
      meta: { requestId: req.id ?? "", timestamp: new Date().toISOString() },
    });
  });
  app.get("/api/v1/news/sync", async (req, res) => {
    const cronSecret = process.env.CRON_SECRET;
    if (!cronSecret || cronSecret.length < 32) {
      res.status(503).json({
        ok: false,
        error: {
          code: "cron_secret_missing",
          message:
            "CRON_SECRET must be configured with at least 32 characters to run scheduled news syncs",
        },
        meta: { timestamp: new Date().toISOString() },
      });
      return;
    }

    if (!validCronToken(req)) {
      res.status(401).json({
        ok: false,
        error: { code: "unauthorized", message: "A valid cron authorization token is required" },
        meta: { timestamp: new Date().toISOString() },
      });
      return;
    }

    const result = await scrapeConfiguredSources();
    res.json({
      ok: true,
      data: result,
      meta: { requestId: req.id ?? "", timestamp: new Date().toISOString() },
    });
  });

  // Protected: /datasets
  app.get("/api/v1/datasets", authMiddleware(), async (req, res) => {
    const limit = parseInt((req.query.limit as string) ?? "50", 10);
    const offset = parseInt((req.query.offset as string) ?? "0", 10);
    const rows = await datasetService.listDatasets(
      req.query.sourceId as string | undefined,
      limit,
      offset,
    );
    res.json({
      ok: true,
      data: { datasets: rows },
      meta: { requestId: req.id ?? "", timestamp: new Date().toISOString() },
    });
  });

  // Protected: /indicators
  app.get("/api/v1/indicators", authMiddleware(), async (req, res) => {
    const limit = parseInt((req.query.limit as string) ?? "50", 10);
    const offset = parseInt((req.query.offset as string) ?? "0", 10);
    const category = req.query.category as string | undefined;
    const rows = await indicatorService.listIndicators(category, limit, offset);
    const total = await indicatorService.countIndicators(category);
    res.json({
      ok: true,
      data: { indicators: rows, meta: { total, limit, offset } },
      meta: { requestId: req.id ?? "", timestamp: new Date().toISOString() },
    });
  });

  // Protected: /analyses
  app.get("/api/v1/analyses", authMiddleware(), async (req: AuthenticatedRequest, res) => {
    if (!req.userId) {
      res.status(401).json({
        ok: false,
        error: { code: "unauthorized", message: "User ID required" },
        meta: { timestamp: new Date().toISOString() },
      });
      return;
    }
    const limit = Math.min(
      200,
      Math.max(1, Number.parseInt(String(req.query.limit ?? 50), 10) || 50),
    );
    const offset = Math.max(0, Number.parseInt(String(req.query.offset ?? 0), 10) || 0);
    const result = await analysisService.listAnalyses(req.userId, limit, offset);
    res.json({
      ok: true,
      data: { analyses: result.rows, meta: { total: result.total, limit, offset } },
      meta: { requestId: req.id ?? "", timestamp: new Date().toISOString() },
    });
  });
  app.post("/api/v1/analyses", authMiddleware(), async (req: AuthenticatedRequest, res) => {
    if (!req.userId) {
      res.status(401).json({
        ok: false,
        error: { code: "unauthorized", message: "User ID required" },
        meta: { timestamp: new Date().toISOString() },
      });
      return;
    }
    const parsed = runAnalysisSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        error: { code: "validation_error", message: parsed.error.message },
        meta: { timestamp: new Date().toISOString() },
      });
      return;
    }
    const analysis = await analysisService.queueAnalysis(req.userId, parsed.data);
    res.status(202).json({
      ok: true,
      data: { analysis },
      meta: { requestId: req.id ?? "", timestamp: new Date().toISOString() },
    });
  });
  app.get(
    "/api/v1/analyses/:id",
    authMiddleware(),
    async (req: Request<{ id: string }> & AuthenticatedRequest, res) => {
      if (!req.userId) {
        res.status(401).json({
          ok: false,
          error: { code: "unauthorized", message: "User ID required" },
          meta: { timestamp: new Date().toISOString() },
        });
        return;
      }
      const analysis = await analysisService.getAnalysisStatus(req.params.id, req.userId);
      if (!analysis) {
        res.status(404).json({
          ok: false,
          error: { code: "not_found", message: "Analysis not found" },
          meta: { timestamp: new Date().toISOString() },
        });
        return;
      }
      res.json({
        ok: true,
        data: { analysis },
        meta: { requestId: req.id ?? "", timestamp: new Date().toISOString() },
      });
    },
  );

  // Protected: /scenarios
  app.get("/api/v1/scenarios", authMiddleware(), async (req: AuthenticatedRequest, res) => {
    if (!req.userId) {
      res.status(401).json({
        ok: false,
        error: { code: "unauthorized", message: "User ID required" },
        meta: { timestamp: new Date().toISOString() },
      });
      return;
    }
    const limit = Math.min(
      200,
      Math.max(1, Number.parseInt(String(req.query.limit ?? 50), 10) || 50),
    );
    const offset = Math.max(0, Number.parseInt(String(req.query.offset ?? 0), 10) || 0);
    const result = await scenarioService.listScenarios(req.userId, limit, offset);
    res.json({
      ok: true,
      data: { scenarios: result.rows, meta: { total: result.total, limit, offset } },
      meta: { requestId: req.id ?? "", timestamp: new Date().toISOString() },
    });
  });
  app.post("/api/v1/scenarios", authMiddleware(), async (req: AuthenticatedRequest, res) => {
    if (!req.userId) {
      res.status(401).json({
        ok: false,
        error: { code: "unauthorized", message: "User ID required" },
        meta: { timestamp: new Date().toISOString() },
      });
      return;
    }
    const parsed = createScenarioSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        error: { code: "validation_error", message: parsed.error.message },
        meta: { timestamp: new Date().toISOString() },
      });
      return;
    }
    const scenario = await scenarioService.createScenario({
      ...parsed.data,
      createdBy: req.userId,
    });
    res.status(201).json({
      ok: true,
      data: { scenario },
      meta: { requestId: req.id ?? "", timestamp: new Date().toISOString() },
    });
  });

  // Protected: /reports
  app.get("/api/v1/reports", authMiddleware(), async (req: AuthenticatedRequest, res) => {
    if (!req.userId) {
      res.status(401).json({
        ok: false,
        error: { code: "unauthorized", message: "User ID required" },
        meta: { timestamp: new Date().toISOString() },
      });
      return;
    }
    const limit = parseInt((req.query.limit as string) ?? "50", 10);
    const offset = parseInt((req.query.offset as string) ?? "0", 10);
    const result = await reportService.listReports(
      req.userId,
      req.query.status as string | undefined,
      limit,
      offset,
    );
    res.json({
      ok: true,
      data: {
        reports: result.rows,
        meta: { total: result.total, limit, offset },
      },
      meta: { requestId: req.id ?? "", timestamp: new Date().toISOString() },
    });
  });
  app.post("/api/v1/reports", authMiddleware(), async (req: AuthenticatedRequest, res) => {
    if (!req.userId) {
      res.status(401).json({
        ok: false,
        error: { code: "unauthorized", message: "User ID required" },
        meta: { timestamp: new Date().toISOString() },
      });
      return;
    }
    const parsed = createReportSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        error: { code: "validation_error", message: parsed.error.message },
        meta: { timestamp: new Date().toISOString() },
      });
      return;
    }
    const report = await reportService.createReport({
      userId: req.userId,
      title: parsed.data.title,
      content: parsed.data.content,
    });
    res.status(201).json({
      ok: true,
      data: { report },
      meta: { requestId: req.id ?? "", timestamp: new Date().toISOString() },
    });
  });
  app.get(
    "/api/v1/reports/:id",
    authMiddleware(),
    async (req: Request<{ id: string }> & AuthenticatedRequest, res) => {
      if (!req.userId) {
        res.status(401).json({
          ok: false,
          error: { code: "unauthorized", message: "User ID required" },
          meta: { timestamp: new Date().toISOString() },
        });
        return;
      }
      const report = await reportService.getReportById(req.params.id, req.userId);
      if (!report) {
        res.status(404).json({
          ok: false,
          error: { code: "not_found", message: "Report not found" },
          meta: { timestamp: new Date().toISOString() },
        });
        return;
      }
      res.json({
        ok: true,
        data: { report },
        meta: { requestId: req.id ?? "", timestamp: new Date().toISOString() },
      });
    },
  );

  // ---- Protected: /notifications ----
  app.get("/api/v1/notifications", authMiddleware(), async (req: AuthenticatedRequest, res) => {
    if (!req.userId) {
      res.status(401).json({
        ok: false,
        error: { code: "unauthorized", message: "User ID required" },
        meta: { timestamp: new Date().toISOString() },
      });
      return;
    }
    const limit = parseInt((req.query.limit as string) ?? "50", 10);
    const offset = parseInt((req.query.offset as string) ?? "0", 10);
    const result = await notificationService.listNotifications(req.userId, limit, offset);
    res.json({
      ok: true,
      data: { notifications: result.rows, unread: result.unread },
      meta: { requestId: req.id ?? "", timestamp: new Date().toISOString() },
    });
  });
  app.patch(
    "/api/v1/notifications/:id/read",
    authMiddleware(),
    async (req: Request<{ id: string }> & AuthenticatedRequest, res) => {
      if (!req.userId) {
        res.status(401).json({
          ok: false,
          error: { code: "unauthorized", message: "User ID required" },
          meta: { timestamp: new Date().toISOString() },
        });
        return;
      }
      const ok = await notificationService.markAsRead(req.params.id, req.userId);
      if (!ok) {
        res.status(404).json({
          ok: false,
          error: { code: "not_found", message: "Notification not found" },
          meta: { timestamp: new Date().toISOString() },
        });
        return;
      }
      res.json({
        ok: true,
        data: null,
        meta: { requestId: req.id ?? "", timestamp: new Date().toISOString() },
      });
    },
  );
  app.patch(
    "/api/v1/notifications/read-all",
    authMiddleware(),
    async (req: AuthenticatedRequest, res) => {
      if (!req.userId) {
        res.status(401).json({
          ok: false,
          error: { code: "unauthorized", message: "User ID required" },
          meta: { timestamp: new Date().toISOString() },
        });
        return;
      }
      const updated = await notificationService.markAllAsRead(req.userId);
      res.json({
        ok: true,
        data: { updated },
        meta: { requestId: req.id ?? "", timestamp: new Date().toISOString() },
      });
    },
  );

  // ---- Protected: /audit (admin only) ----
  app.get("/api/v1/audit", authMiddleware(), async (req: AuthenticatedRequest, res) => {
    if ((req.userRole ?? "") !== "admin") {
      res.status(403).json({
        ok: false,
        error: { code: "forbidden", message: "Admin access required" },
        meta: { timestamp: new Date().toISOString() },
      });
      return;
    }
    const limit = parseInt((req.query.limit as string) ?? "50", 10);
    const offset = parseInt((req.query.offset as string) ?? "0", 10);
    const rows = await auditService.getAuditLogs(
      limit,
      offset,
      req.query.resourceType as string | undefined,
    );
    res.json({
      ok: true,
      data: { audit_logs: rows },
      meta: { requestId: req.id ?? "", timestamp: new Date().toISOString() },
    });
  });

  // ---- Protected: /forecasts ----
  app.get("/api/v1/forecasts", authMiddleware(), async (req, res) => {
    const limit = parseInt((req.query.limit as string) ?? "50", 10);
    const offset = parseInt((req.query.offset as string) ?? "0", 10);
    const userId = (req as AuthenticatedRequest).userId;
    if (!userId) {
      res.status(401).json({
        ok: false,
        error: { code: "unauthorized", message: "User ID required" },
        meta: { timestamp: new Date().toISOString() },
      });
      return;
    }
    const result = await forecastService.listForecasts(
      req.query.analysisId as string | undefined,
      limit,
      offset,
      userId,
    );
    res.json({
      ok: true,
      data: { forecasts: result.rows, meta: { total: result.total, limit, offset } },
      meta: { requestId: req.id ?? "", timestamp: new Date().toISOString() },
    });
  });
  app.post("/api/v1/forecasts", authMiddleware(), async (req: AuthenticatedRequest, res) => {
    if (!req.userId) {
      res.status(401).json({
        ok: false,
        error: { code: "unauthorized", message: "User ID required" },
        meta: { timestamp: new Date().toISOString() },
      });
      return;
    }
    const parsed = createForecastSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        error: { code: "validation_error", message: parsed.error.message },
        meta: { timestamp: new Date().toISOString() },
      });
      return;
    }

    const analysis = await analysisService.executeAnalysis(req.userId, {
      title: `Forecast: ${parsed.data.target}`,
      topic: parsed.data.target,
      context: parsed.data.context,
      sourceIds: parsed.data.sourceIds,
      indicatorIds: parsed.data.indicatorIds,
      reportIds: [],
      scenarioIds: [],
      observations: parsed.data.observations,
      time_horizon: parsed.data.horizon,
      methodology: "forecasting",
      enable_ai_synthesis: true,
      scope: "topic",
    });
    const result = isRecord(analysis.result) ? analysis.result : null;
    const projection = result && isRecord(result.forecast) ? result.forecast : null;
    const projectedValues = projection?.projected_values;
    if (!projection || !Array.isArray(projectedValues) || projectedValues.length === 0) {
      res.status(502).json({
        ok: false,
        error: { code: "forecast_missing", message: "The analysis worker returned no forecast." },
        meta: { timestamp: new Date().toISOString() },
      });
      return;
    }
    const forecastPoints = projectedValues.filter(isRecord);
    const lowerBounds = forecastPoints
      .map((point) => point.lower_bound)
      .filter((value): value is number => typeof value === "number");
    const upperBounds = forecastPoints
      .map((point) => point.upper_bound)
      .filter((value): value is number => typeof value === "number");
    const forecast = await forecastService.createForecast({
      analysisId: analysis.id,
      target: parsed.data.target,
      method: "moving-average",
      values: {
        period_days: projection.period_days,
        trend_direction: projection.trend_direction,
        projected_values: projectedValues,
      },
      confidenceLower: lowerBounds.length ? Math.min(...lowerBounds) : undefined,
      confidenceUpper: upperBounds.length ? Math.max(...upperBounds) : undefined,
    });
    res.status(201).json({
      ok: true,
      data: { forecast, analysis },
      meta: { requestId: req.id ?? "", timestamp: new Date().toISOString() },
    });
  });

  // ---- Protected: /model-registry ----
  app.get("/api/v1/model-registry", authMiddleware(), async (req, res) => {
    const limit = parseInt((req.query.limit as string) ?? "50", 10);
    const offset = parseInt((req.query.offset as string) ?? "0", 10);
    const isActive = req.query.active === "true";
    const rows = await modelRegistryService.listModels(isActive, limit, offset);
    res.json({
      ok: true,
      data: { models: rows },
      meta: { requestId: req.id ?? "", timestamp: new Date().toISOString() },
    });
  });
  app.get(
    "/api/v1/model-registry/:id",
    authMiddleware(),
    async (req: Request<{ id: string }>, res) => {
      const model = await modelRegistryService.getModelById(req.params.id);
      if (!model) {
        res.status(404).json({
          ok: false,
          error: { code: "not_found", message: "Model not found" },
          meta: { timestamp: new Date().toISOString() },
        });
        return;
      }
      res.json({
        ok: true,
        data: { model },
        meta: { requestId: req.id ?? "", timestamp: new Date().toISOString() },
      });
    },
  );

  // ---- AI Workflow (protected) ----
  app.get("/api/v1/ai-workflows", authMiddleware(), async (req, res) => {
    const userId = (req as AuthenticatedRequest).userId;
    if (!userId) {
      res.status(401).json({
        ok: false,
        error: { code: "unauthorized", message: "User ID required" },
        meta: { timestamp: new Date().toISOString() },
      });
      return;
    }
    const limit = parseInt((req.query.limit as string) ?? "50", 10);
    const offset = parseInt((req.query.offset as string) ?? "0", 10);
    const status = req.query.status as string | undefined;
    const type = req.query.type as string | undefined;

    const { AiWorkflowRepository } = await import("../modules/ai-workflow/repository.js");
    const repo = new AiWorkflowRepository();
    const data = await repo.findAll(userId, { status, type, limit, offset });

    res.json({
      ok: true,
      data: { workflows: data.rows, meta: { total: data.total, limit, offset } },
      meta: { requestId: req.id ?? "", timestamp: new Date().toISOString() },
    });
  });

  app.post("/api/v1/ai-workflows", authMiddleware(), async (req: AuthenticatedRequest, res) => {
    if (!req.userId) {
      res.status(401).json({
        ok: false,
        error: { code: "unauthorized", message: "User ID required" },
        meta: { timestamp: new Date().toISOString() },
      });
      return;
    }

    const { createWorkflowSchema } = await import("../modules/ai-workflow/schema.js");
    const parsed = createWorkflowSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        error: { code: "validation_error", message: parsed.error.message },
        meta: { timestamp: new Date().toISOString() },
      });
      return;
    }

    const aiWorkflowService = await import("../modules/ai-workflow/service.js");
    const result = await aiWorkflowService.executeWorkflow(req.userId, parsed.data);

    const { AiWorkflowRepository, WorkflowTaskRepository } =
      await import("../modules/ai-workflow/repository.js");
    const repo = new AiWorkflowRepository();
    const workflow = await repo.findById(result.workflowId);
    const taskRepo = new WorkflowTaskRepository();
    const tasks = await taskRepo.findByWorkflow(result.workflowId);

    res.status(201).json({
      ok: true,
      data: { workflow, tasks, result },
      meta: { requestId: req.id ?? "", timestamp: new Date().toISOString() },
    });
  });

  app.get(
    "/api/v1/ai-workflows/:id",
    authMiddleware(),
    async (req: Request<{ id: string }>, res) => {
      const userId = (req as AuthenticatedRequest).userId;
      if (!userId) {
        res.status(401).json({
          ok: false,
          error: { code: "unauthorized", message: "User ID required" },
          meta: { timestamp: new Date().toISOString() },
        });
        return;
      }

      const { AiWorkflowRepository, WorkflowTaskRepository } =
        await import("../modules/ai-workflow/repository.js");
      const repo = new AiWorkflowRepository();
      const workflow = await repo.findById(req.params.id);

      if (!workflow || workflow.user_id !== userId) {
        res.status(404).json({
          ok: false,
          error: { code: "not_found", message: "Workflow not found" },
          meta: { timestamp: new Date().toISOString() },
        });
        return;
      }

      const taskRepo = new WorkflowTaskRepository();
      const tasks = await taskRepo.findByWorkflow(workflow.id);

      res.json({
        ok: true,
        data: { workflow, tasks },
        meta: { requestId: req.id ?? "", timestamp: new Date().toISOString() },
      });
    },
  );

  app.post(
    "/api/v1/ai-workflows/:id/review",
    authMiddleware(),
    async (req: Request<{ id: string }>, res) => {
      const userId = (req as AuthenticatedRequest).userId;
      if (!userId) {
        res.status(401).json({
          ok: false,
          error: { code: "unauthorized", message: "User ID required" },
          meta: { timestamp: new Date().toISOString() },
        });
        return;
      }

      const { reviewWorkflowSchema } = await import("../modules/ai-workflow/schema.js");
      const parsed = reviewWorkflowSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          ok: false,
          error: { code: "validation_error", message: parsed.error.message },
          meta: { timestamp: new Date().toISOString() },
        });
        return;
      }

      const aiWorkflowService = await import("../modules/ai-workflow/service.js");
      const workflow = await aiWorkflowService.reviewWorkflow(req.params.id, userId, parsed.data);

      res.json({
        ok: true,
        data: { workflow },
        meta: { requestId: req.id ?? "", timestamp: new Date().toISOString() },
      });
    },
  );

  app.delete(
    "/api/v1/ai-workflows/:id",
    authMiddleware(),
    async (req: Request<{ id: string }>, res) => {
      const userId = (req as AuthenticatedRequest).userId;
      if (!userId) {
        res.status(401).json({
          ok: false,
          error: { code: "unauthorized", message: "User ID required" },
          meta: { timestamp: new Date().toISOString() },
        });
        return;
      }

      const aiWorkflowService = await import("../modules/ai-workflow/service.js");
      try {
        const deleted = await aiWorkflowService.cancelWorkflow(req.params.id, userId);
        if (!deleted) {
          res.status(404).json({
            ok: false,
            error: { code: "not_found", message: "Workflow not found" },
            meta: { timestamp: new Date().toISOString() },
          });
          return;
        }
      } catch (err) {
        const errMsg = err instanceof Error ? err.message : String(err);
        if (errMsg.includes("forbidden")) {
          res.status(403).json({
            ok: false,
            error: { code: "forbidden", message: "Not authorized" },
            meta: { timestamp: new Date().toISOString() },
          });
          return;
        }
        res.status(404).json({
          ok: false,
          error: { code: "not_found", message: "Workflow not found" },
          meta: { timestamp: new Date().toISOString() },
        });
        return;
      }

      res.json({
        ok: true,
        data: { message: "Workflow cancelled and deleted" },
        meta: { requestId: req.id ?? "", timestamp: new Date().toISOString() },
      });
    },
  );

  // ---- AI Service Health (unauthenticated) ----
  app.get("/api/v1/ai-health", async (req, res) => {
    const { checkOllamaStatus, listModels } = await import("../services/ollamaService.js");
    const status = await checkOllamaStatus();
    const models = await listModels();

    res.json({
      ok: true,
      data: { ...status, available_models: models },
      meta: { requestId: req.id ?? "", timestamp: new Date().toISOString() },
    });
  });

  // ---- Auth logout (unauthenticated) ----
  app.post("/api/v1/auth/logout", authMiddleware(), async (req: AuthenticatedRequest, res) => {
    const token = (req.headers.authorization ?? "").slice(7);
    if (token) await authService.invalidateSession(token);
    res.json({
      ok: true,
      data: { message: "Logged out" },
      meta: { requestId: req.id ?? "", timestamp: new Date().toISOString() },
    });
  });
}
