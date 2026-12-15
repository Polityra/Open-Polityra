import { readFileSync, writeFileSync } from "node:fs";
const data = JSON.parse(readFileSync(new URL("../src/modules/countries/data/countries.json", import.meta.url), "utf8"));
const lines = data.map((e) => {
  const b = e.bbox;
  const name = e.name.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
  return `  { iso2: "${e.iso2}", name: "${name}", bbox: [${b[0]}, ${b[1]}, ${b[2]}, ${b[3]}] },`;
});
const header = `// Country catalog with bounding boxes for geo-filtering (tracking views).
//
// BBox data adapted from the worldmonitor open-source project (AGPL-3.0),
// derived from Natural Earth countries GeoJSON. BBoxes are
// [swLat, swLon, neLat, neLon] rounded to 2 decimals; antimeridian gaps are
// stripped so the box is always a simple lat/lon rectangle.
// Regenerate via scripts/gen-catalog.mjs from data/countries.json.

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

interface CatalogEntry {
  iso2: string;
  name: string;
  bbox: [number, number, number, number];
}

const RAW: CatalogEntry[] = [
`;
const tail = `];

const COUNTRIES: Country[] = RAW.map((entry) => ({
  iso2: entry.iso2,
  name: entry.name,
  bbox: {
    swLat: entry.bbox[0],
    swLon: entry.bbox[1],
    neLat: entry.bbox[2],
    neLon: entry.bbox[3],
  },
})).sort((a, b) => a.name.localeCompare(b.name));

const BY_ISO2 = new Map(COUNTRIES.map((country) => [country.iso2, country]));

export function listCountries(): Country[] {
  return COUNTRIES;
}

/** Resolve a country by ISO2 code or (case-insensitive) name. */
export function resolveCountry(codeOrName: string): Country | null {
  const query = codeOrName.trim();
  if (!query) return null;
  const upper = query.toUpperCase();
  if (/^[A-Z]{2}$/.test(upper)) {
    return BY_ISO2.get(upper) ?? null;
  }
  const lower = query.toLowerCase();
  return (
    COUNTRIES.find((c) => c.name.toLowerCase() === lower) ??
    COUNTRIES.find((c) => c.name.toLowerCase().includes(lower)) ??
    null
  );
}

/**
 * Parse a "swLat,swLon,neLat,neLon" bbox query parameter and validate it.
 * Returns null when the input is malformed or outside the lat/lon domain.
 */
export function parseBboxParam(raw: string): CountryBBox | null {
  const parts = raw.split(",").map((part) => Number(part.trim()));
  if (parts.length !== 4 || parts.some((n) => !Number.isFinite(n))) return null;
  const [swLat, swLon, neLat, neLon] = parts;
  if (
    Math.abs(swLat) > 90 || Math.abs(neLat) > 90 ||
    Math.abs(swLon) > 180 || Math.abs(neLon) > 180
  ) {
    return null;
  }
  if (swLat > neLat || swLon > neLon) return null;
  return { swLat, swLon, neLat, neLon };
}
`;
writeFileSync(new URL("../src/modules/countries/catalog.ts", import.meta.url), header + lines.join("\n") + "\n" + tail);
console.log("wrote catalog.ts entries:", data.length);
