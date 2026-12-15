// Live AIS vessel collection via the aisstream.io WebSocket feed.
//
// The relay/subscription design is adapted from the worldmonitor open-source
// project (AGPL-3.0), scripts/ais-relay.cjs. aisstream.io requires an API key
// (free personal tier available); when AISSTREAM_API_KEY is unset the collector
// stays idle and the maritime surface reports "unavailable" rather than faking
// positions. Positions are held in a bounded in-memory map, refreshed on each
// message and expired after a staleness window.
import WebSocket from "ws";
import { classifyVesselType, type VesselTypeBucket } from "./vessel-type";

const AISSTREAM_URL = "wss://stream.aisstream.io/v0/stream";
const STALE_MS = 30 * 60_000; // drop vessels silent for 30 min
const MAX_VESSELS = 50_000;
const RECONNECT_BASE_MS = 5_000;
const RECONNECT_MAX_MS = 120_000;

export interface VesselSnapshot {
  mmsi: string;
  name: string;
  lat: number;
  lon: number;
  shipType: number;
  type: VesselTypeBucket;
  headingDeg: number | null;
  speedKts: number | null;
  courseDeg: number | null;
  timestamp: number;
}

interface PositionMessage {
  MetaData?: { MMSI?: number; shipname?: string; vessel_type?: number };
  Message?: {
    PositionReport?: {
      Latitude?: number;
      Longitude?: number;
      NavigationalStatus?: number;
      Rot?: number;
      Sog?: number;
      Cog?: number;
      TimeStamp?: string;
    };
  };
}

let vessels = new Map<string, VesselSnapshot>();
let socket: WebSocket | null = null;
let reconnectAttempt = 0;
let reconnectTimer: NodeJS.Timeout | null = null;
let started = false;
let lastError: string | null = null;

function apiKey(): string | undefined {
  const key = process.env.AISSTREAM_API_KEY?.trim();
  return key || undefined;
}

export function isAisConfigured(): boolean {
  return Boolean(apiKey());
}

function recordPosition(msg: PositionMessage): void {
  const meta = msg.MetaData;
  const report = msg.Message?.PositionReport;
  if (!meta || !report) return;
  const mmsi = meta.MMSI;
  const lat = report.Latitude;
  const lon = report.Longitude;
  if (typeof mmsi !== "number" || typeof lat !== "number" || typeof lon !== "number") return;
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return;
  if (Math.abs(lat) > 90 || Math.abs(lon) > 180) return;
  const shipType = typeof meta.vessel_type === "number" ? meta.vessel_type : 0;
  vessels.set(String(mmsi), {
    mmsi: String(mmsi),
    name: (meta.shipname ?? "").trim(),
    lat,
    lon,
    shipType,
    type: classifyVesselType(shipType),
    headingDeg: typeof report.Cog === "number" ? Math.round(report.Cog) : null,
    speedKts: typeof report.Sog === "number" ? Math.round(report.Sog * 10) / 10 : null,
    courseDeg: typeof report.Cog === "number" ? Math.round(report.Cog) : null,
    timestamp: Date.now(),
  });
  if (vessels.size > MAX_VESSELS) {
    // Evict the oldest-timestamp vessel to keep the map bounded.
    let oldestKey: string | null = null;
    let oldest = Infinity;
    for (const [key, v] of vessels) {
      if (v.timestamp < oldest) {
        oldest = v.timestamp;
        oldestKey = key;
      }
    }
    if (oldestKey) vessels.delete(oldestKey);
  }
}

function subscribe(socket: WebSocket): void {
  socket.send(
    JSON.stringify({
      APIKey: apiKey(),
      BoundingBoxes: [[[-90, -180], [90, 180]]],
      FilterMessageTypes: ["PositionReport"],
    }),
  );
}

function scheduleReconnect(): void {
  if (reconnectTimer) return;
  const delay = Math.min(RECONNECT_BASE_MS * 2 ** reconnectAttempt, RECONNECT_MAX_MS);
  reconnectAttempt += 1;
  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    connect();
  }, delay);
  if (typeof reconnectTimer.unref === "function") reconnectTimer.unref();
}

export function startAisCollector(): void {
  if (started || !isAisConfigured()) return;
  started = true;
  connect();
}

function connect(): void {
  const key = apiKey();
  if (!key) return;
  try {
    socket = new WebSocket(AISSTREAM_URL);
  } catch (error) {
    lastError = error instanceof Error ? error.message : "websocket error";
    scheduleReconnect();
    return;
  }
  socket.on("open", () => {
    reconnectAttempt = 0;
    lastError = null;
    subscribe(socket as WebSocket);
  });
  socket.on("message", (data: Buffer) => {
    try {
      const parsed = JSON.parse(data.toString()) as PositionMessage;
      recordPosition(parsed);
    } catch {
      /* ignore malformed frame */
    }
  });
  socket.on("error", (error: Error) => {
    lastError = error.message;
  });
  socket.on("close", () => {
    socket = null;
    if (started) scheduleReconnect();
  });
}

export interface AisStatus {
  configured: boolean;
  connected: boolean;
  vessels: number;
  lastError: string | null;
}

export function getAisStatus(): AisStatus {
  return {
    configured: isAisConfigured(),
    connected: socket !== null && socket.readyState === WebSocket.OPEN,
    vessels: vessels.size,
    lastError,
  };
}

export interface VesselQuery {
  bbox?: { swLat: number; swLon: number; neLat: number; neLon: number } | null;
  type?: VesselTypeBucket;
  limit?: number;
}

export function queryVessels(query: VesselQuery): VesselSnapshot[] {
  const now = Date.now();
  const result: VesselSnapshot[] = [];
  for (const vessel of vessels.values()) {
    if (now - vessel.timestamp > STALE_MS) continue;
    if (query.type && vessel.type !== query.type) continue;
    const bbox = query.bbox;
    if (bbox) {
      if (
        vessel.lat < bbox.swLat || vessel.lat > bbox.neLat ||
        vessel.lon < bbox.swLon || vessel.lon > bbox.neLon
      ) {
        continue;
      }
    }
    result.push(vessel);
  }
  result.sort((a, b) => b.timestamp - a.timestamp);
  return query.limit ? result.slice(0, query.limit) : result;
}

/** Test helper: reset in-memory collector state. */
export function resetAisCollector(): void {
  vessels = new Map();
  reconnectAttempt = 0;
  lastError = null;
}
