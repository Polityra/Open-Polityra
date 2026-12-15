// Per-country geopolitical headlines from the GDELT DOC 2.0 API.
//
// Query construction and sanitization adapted from the worldmonitor
// open-source project (AGPL-3.0), scripts/_conflict-gdelt.mjs. The GDELT DOC
// API is free and keyless; it is rate limited, so per-country responses are
// cached in-process for 30 minutes.
import { resolveCountry } from "../countries/catalog";

const GDELT_DOC_API = "https://api.gdeltproject.org/api/v2/doc/doc";
const CONFLICT_TERMS = "(clashes OR airstrike OR shelling OR militants OR offensive OR killed)";
const MAX_RECORDS = 75;
const CACHE_TTL_MS = 30 * 60_000;
const FETCH_TIMEOUT_MS = 15_000;

export interface CountryHeadline {
  title: string;
  url: string;
  domain: string;
  language: string;
  seenAt: string;
}

interface GdeltArticle {
  title?: string;
  url?: string;
  domain?: string;
  language?: string;
  seendate?: string;
}

interface CacheSlot {
  headlines: CountryHeadline[];
  fetchedAt: number;
}

const cache = new Map<string, CacheSlot>();

function sanitizeHeadline(value: unknown): string {
  return String(value ?? "")
    .replace(/<[^>]+>/g, " ")
    .replace(/[\u0000-\u001f\u007f]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 300);
}

function canonicalUrl(value: unknown): string {
  try {
    const url = new URL(String(value ?? "").trim());
    if (url.protocol !== "https:" && url.protocol !== "http:") return "";
    return url.toString();
  } catch {
    return "";
  }
}

function buildQueryUrl(countryName: string): string {
  const query = `"${countryName}" ${CONFLICT_TERMS}`;
  return (
    `${GDELT_DOC_API}?query=${encodeURIComponent(query)}` +
    `&mode=artlist&maxrecords=${MAX_RECORDS}&format=json&timespan=3d&sort=datedesc`
  );
}

async function fetchHeadlines(countryName: string): Promise<CountryHeadline[]> {
  const response = await fetch(buildQueryUrl(countryName), {
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    headers: { "User-Agent": "polityra-atlas/1.0 (research prototype)" },
  });
  if (!response.ok) {
    throw new Error(`GDELT responded with HTTP ${response.status}`);
  }
  const body = (await response.json()) as { articles?: GdeltArticle[] };
  const seen = new Set<string>();
  const headlines: CountryHeadline[] = [];
  for (const article of body.articles ?? []) {
    const title = sanitizeHeadline(article.title);
    const url = canonicalUrl(article.url);
    if (!title || !url) continue;
    if (seen.has(url)) continue;
    seen.add(url);
    headlines.push({
      title,
      url,
      domain: String(article.domain ?? ""),
      language: String(article.language ?? ""),
      seenAt: String(article.seendate ?? ""),
    });
    if (headlines.length >= MAX_RECORDS) break;
  }
  return headlines;
}

/**
 * Recent conflict-related headlines mentioning a country, via GDELT.
 * Accepts an ISO2 code or country name; returns null when the country is
 * unknown or the upstream feed fails without a cached snapshot.
 */
export async function getCountryHeadlines(
  codeOrName: string,
): Promise<{ country: string; headlines: CountryHeadline[]; fetchedAt: number; fromCache: boolean } | null> {
  const country = resolveCountry(codeOrName);
  if (!country) return null;
  const now = Date.now();
  let slot = cache.get(country.iso2);
  if (slot && now - slot.fetchedAt < CACHE_TTL_MS) {
    return { country: country.iso2, headlines: slot.headlines, fetchedAt: slot.fetchedAt, fromCache: true };
  }
  try {
    const headlines = await fetchHeadlines(country.name);
    slot = { headlines, fetchedAt: now };
    cache.set(country.iso2, slot);
    return { country: country.iso2, headlines, fetchedAt: now, fromCache: false };
  } catch {
    if (slot) {
      return { country: country.iso2, headlines: slot.headlines, fetchedAt: slot.fetchedAt, fromCache: true };
    }
    return null;
  }
}

/** Test helper: drop cached headlines. */
export function resetGdeltCache(): void {
  cache.clear();
}
