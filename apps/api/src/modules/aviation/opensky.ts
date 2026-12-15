// Live aircraft positions from the OpenSky Network public API.
//
// Parsing/validation logic adapted from the worldmonitor open-source project
// (AGPL-3.0), server/worldmonitor/aviation/v1/track-aircraft.ts.
//
// OpenSky states/all array layout (index: field):
//   0 icao24, 1 callsign, 2 origin_country, 5 longitude (deg),
//   6 latitude (deg), 7 baro altitude (m), 8 onGround (bool),
//   9 velocity (m/s), 10 true track (deg), 11 vertical rate (m/s),
//   12 sensors, 13 baro moment, 14 geo moment, 15 echos, 17 time_position (unix s)
//
// The anonymous tier is rate limited (~10 requests/min), so responses are
// cached in-process for 120s keyed by a bbox quantized to 1 degree, with
// single-flight dedup so a burst of viewers triggers at most one upstream
// fetch per slot.
import type { CountryBBox } from "../countries/catalog";

const OPENSKY_STATES_URL = "https://opensky-network.org/api/states/all";
const CACHE_TTL_MS = 120_000;
const CACHE_MAX_SLOTS = 64;
const FETCH_TIMEOUT_MS = 8_000;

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

export interface AviationPositionsResult {
  positions: AircraftPosition[];
  source: "opensky" | "none";
  updatedAt: number;
  fromCache: boolean;
}

interface CacheSlot {
  positions: AircraftPosition[];
  fetchedAt: number;
  inFlight: Promise<AircraftPosition[]> | null;
}

const cache = new Map<string, CacheSlot>();

function quantize(value: number): number {
  return Math.floor(value);
}

function cacheKeyFor(bbox: CountryBBox): string {
  const { swLat, swLon, neLat, neLon } = bbox;
  return `${quantize(swLat)},${quantize(swLon)},${quantize(neLat)},${quantize(neLon)}`;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * Parse OpenSky "states" rows into validated positions. Rows with a
 * malformed icao24/callsign or non-finite coordinates are dropped; latitude
 * and longitude are clamped into the valid domain.
 */
export function parseOpenSkyStates(states: unknown[]): AircraftPosition[] {
  const now = Date.now();
  const positions: AircraftPosition[] = [];
  for (const state of states) {
    if (!Array.isArray(state)) continue;
    const icao24 = String(state[0] ?? "").toLowerCase();
    if (!/^[0-9a-f]{6}$/.test(icao24)) continue;
    const rawCallsign = String(state[1] ?? "").trim().toUpperCase();
    if (rawCallsign && !/^[A-Z0-9]{1,8}$/.test(rawCallsign)) continue;
    // OpenSky sends null for aircraft without a recent position fix.
    if (state[5] == null || state[6] == null) continue;
    const lonRaw = Number(state[5]);
    const latRaw = Number(state[6]);
    if (!Number.isFinite(lonRaw) || !Number.isFinite(latRaw)) continue;
    const lon = clamp(lonRaw, -180, 180);
    const lat = clamp(latRaw, -90, 90);
    const timePositionSec = Number(state[17] ?? state[4]);
    const observedAt = Number.isFinite(timePositionSec) && timePositionSec > 0
      ? timePositionSec * 1000
      : now;
    const velocityMs = Number(state[9]);
    positions.push({
      icao24,
      callsign: rawCallsign,
      originCountry: String(state[2] ?? ""),
      lat,
      lon,
      altitudeFt: Math.round(Number(state[7] ?? 0) * 3.28084),
      groundSpeedKts: Number.isFinite(velocityMs) ? Math.round(velocityMs * 1.944) : 0,
      trackDeg: Math.round(Number(state[10] ?? 0)),
      verticalRateMs: Number(state[11] ?? 0),
      onGround: Boolean(state[8]),
      observedAt,
    });
  }
  return positions;
}

async function fetchStates(bbox: CountryBBox): Promise<AircraftPosition[]> {
  const url =
    `${OPENSKY_STATES_URL}?lamin=${bbox.swLat}&lomin=${bbox.swLon}` +
    `&lamax=${bbox.neLat}&lomax=${bbox.neLon}`;
  const response = await fetch(url, {
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    headers: { "User-Agent": "polityra-atlas/1.0 (research prototype)" },
  });
  if (!response.ok) {
    throw new Error(`OpenSky responded with HTTP ${response.status}`);
  }
  const body = (await response.json()) as { states?: unknown[] } | null;
  return parseOpenSkyStates(Array.isArray(body?.states) ? body.states : []);
}

function evictIfNeeded(): void {
  if (cache.size < CACHE_MAX_SLOTS) return;
  for (const [key, slot] of cache) {
    if (slot.inFlight === null) {
      cache.delete(key);
      return;
    }
  }
}

/** Fetch live positions for a bbox, honoring the in-process cache. */
export async function getAircraftPositions(
  bbox: CountryBBox,
): Promise<AviationPositionsResult> {
  const key = cacheKeyFor(bbox);
  let slot = cache.get(key);
  const now = Date.now();
  if (slot && now - slot.fetchedAt < CACHE_TTL_MS) {
    return {
      positions: slot.positions,
      source: slot.positions.length ? "opensky" : "none",
      updatedAt: slot.fetchedAt,
      fromCache: true,
    };
  }
  if (!slot) {
    evictIfNeeded();
    slot = { positions: [], fetchedAt: 0, inFlight: null };
    cache.set(key, slot);
  }
  if (slot.inFlight) {
    const positions = await slot.inFlight;
    return {
      positions,
      source: positions.length ? "opensky" : "none",
      updatedAt: slot.fetchedAt,
      fromCache: true,
    };
  }
  slot.inFlight = fetchStates(bbox);
  try {
    const positions = await slot.inFlight;
    slot.positions = positions;
    slot.fetchedAt = Date.now();
    return {
      positions,
      source: positions.length ? "opensky" : "none",
      updatedAt: slot.fetchedAt,
      fromCache: false,
    };
  } catch {
    // Serve a stale snapshot rather than nothing when the upstream fails.
    slot.inFlight = null;
    if (slot.fetchedAt > 0 && Date.now() - slot.fetchedAt < 30 * 60_000) {
      return {
        positions: slot.positions,
        source: slot.positions.length ? "opensky" : "none",
        updatedAt: slot.fetchedAt,
        fromCache: true,
      };
    }
    slot.fetchedAt = Date.now();
    return { positions: [], source: "none", updatedAt: slot.fetchedAt, fromCache: false };
  } finally {
    slot.inFlight = null;
  }
}

/** Test helper: drop all cached slots. */
export function resetOpenSkyCache(): void {
  cache.clear();
}
