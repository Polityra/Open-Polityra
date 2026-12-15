// Navigational warnings from the NGA (Notice to Mariners / Broadcast Warnings).
//
// Adapted from the worldmonitor open-source project (AGPL-3.0),
// server/worldmonitor/maritime/v1/list-navigational-warnings.ts.
// NGA broadcasts update daily, so responses are cached in-process for an hour.
const NGA_URL =
  "https://msi.nga.mil/api/publications/broadcast-warn?output=json&status=A";
const CACHE_TTL_MS = 3_600_000;
const FETCH_TIMEOUT_MS = 15_000;

export interface NavigationalWarning {
  id: string;
  title: string;
  text: string;
  area: string;
  navArea: string;
  issuedAt: number;
  authority: string;
}

interface NgaWarning {
  navArea?: string;
  subregion?: string;
  msgNumber?: string;
  msgYear?: string;
  text?: string;
  issueDate?: string;
  authority?: string;
}

let cached: { warnings: NavigationalWarning[]; fetchedAt: number } | null = null;

const MONTHS: Record<string, number> = {
  JAN: 0, FEB: 1, MAR: 2, APR: 3, MAY: 4, JUN: 5,
  JUL: 6, AUG: 7, SEP: 8, OCT: 9, NOV: 10, DEC: 11,
};

/** Parse the NGA date format "081653Z MAY 2024" into epoch ms. */
export function parseNgaDate(dateStr: unknown): number {
  if (!dateStr || typeof dateStr !== "string") return 0;
  const match = dateStr.match(/(\d{2})(\d{4})Z\s+([A-Z]{3})\s+(\d{4})/i);
  if (!match) return Date.parse(dateStr) || 0;
  const day = parseInt(match[1], 10);
  const hours = parseInt(match[2].slice(0, 2), 10);
  const minutes = parseInt(match[2].slice(2, 4), 10);
  const month = MONTHS[match[3].toUpperCase()];
  if (month === undefined) return 0;
  const year = parseInt(match[4], 10);
  return Date.UTC(year, month, day, hours, minutes);
}

async function fetchWarnings(): Promise<NavigationalWarning[]> {
  const response = await fetch(NGA_URL, {
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    headers: {
      Accept: "application/json",
      "User-Agent": "polityra-atlas/1.0 (research prototype)",
    },
  });
  if (!response.ok) {
    throw new Error(`NGA responded with HTTP ${response.status}`);
  }
  const body = (await response.json()) as { results?: unknown } | null;
  const results = Array.isArray(body?.results) ? body.results : [];
  return (results as NgaWarning[]).map((w) => ({
    id: `${w.navArea ?? ""}-${w.msgYear ?? ""}-${w.msgNumber ?? ""}`,
    title: `NAVAREA ${w.navArea ?? ""} ${w.msgNumber ?? ""}/${w.msgYear ?? ""}`,
    text: w.text ?? "",
    area: `${w.navArea ?? ""}${w.subregion ? " " + w.subregion : ""}`.trim(),
    navArea: String(w.navArea ?? ""),
    issuedAt: parseNgaDate(w.issueDate),
    authority: w.authority ?? "",
  }));
}

export async function listNavigationalWarnings(
  area?: string,
): Promise<{ warnings: NavigationalWarning[]; fetchedAt: number; fromCache: boolean }> {
  const now = Date.now();
  if (!cached || now - cached.fetchedAt >= CACHE_TTL_MS) {
    try {
      const warnings = await fetchWarnings();
      cached = { warnings, fetchedAt: now };
    } catch {
      if (cached) {
        // Keep serving the stale snapshot when NGA is unreachable.
        cached.fetchedAt = now;
      } else {
        return { warnings: [], fetchedAt: 0, fromCache: false };
      }
    }
  }
  const query = (area ?? "").toLowerCase();
  const warnings = query
    ? cached.warnings.filter(
        (w) => w.area.toLowerCase().includes(query) || w.text.toLowerCase().includes(query),
      )
    : cached.warnings;
  return { warnings, fetchedAt: cached.fetchedAt, fromCache: true };
}

/** Test helper: drop the cached snapshot. */
export function resetNgaCache(): void {
  cached = null;
}
