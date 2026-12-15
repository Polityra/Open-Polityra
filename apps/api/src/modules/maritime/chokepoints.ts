// Chokepoint transit gates for counting vessel transits from AIS positions.
//
// Gate geometry adapted from the worldmonitor open-source project
// (AGPL-3.0), shared/chokepoint-transit-gates.js. A transit is a vessel seen
// in a gate on one side of the narrows and later in a gate on the other side.
// Each side's circles span the shipping lanes and keep clear of nearby ports
// and anchorages, so port calls, anchorage moves and ferries that stay on one
// side are not counted.
//
// Circles are [lat, lon, radiusDegrees].
export interface ChokepointGate {
  lat: number;
  lon: number;
  radiusDeg: number;
}

export interface ChokepointDefinition {
  name: string;
  a: ChokepointGate[];
  b: ChokepointGate[];
}

type RawGates = Record<string, { a: number[][]; b: number[][] }>;

const RAW_GATES: RawGates = {
  "Strait of Hormuz": { a: [[26.45, 55.95, 0.25]], b: [[26.2, 56.85, 0.3]] },
  "Suez Canal": { a: [[30.95, 32.31, 0.12]], b: [[30.15, 32.57, 0.12]] },
  "Bab el-Mandeb Strait": { a: [[13.0, 43.1, 0.25]], b: [[12.3, 43.75, 0.3]] },
  "Panama Canal": { a: [[9.22, -79.88, 0.07]], b: [[9.02, -79.62, 0.06]] },
  "Malacca Strait": { a: [[3.6, 100.6, 0.4]], b: [[1.55, 102.85, 0.3]] },
  "Taiwan Strait": { a: [[25.2, 120.3, 0.35]], b: [[23.9, 119.0, 0.35]] },
  "Cape of Good Hope": { a: [[-34.5, 17.8, 0.5]], b: [[-35.2, 20.5, 0.6]] },
  "Gibraltar Strait": { a: [[35.92, -5.67, 0.07]], b: [[36.0, -5.0, 0.2]] },
  "Bosporus Strait": { a: [[41.2, 29.11, 0.05]], b: [[41.065, 29.05, 0.02]] },
  "Korea Strait": {
    a: [[34.2, 128.5, 0.35], [33.7, 129.5, 0.35]],
    b: [[35.0, 129.6, 0.3], [34.3, 130.3, 0.35]],
  },
  "Dover Strait": { a: [[50.82, 1.25, 0.2]], b: [[51.2, 1.75, 0.2]] },
  "Kerch Strait": { a: [[45.45, 36.6, 0.06]], b: [[45.08, 36.45, 0.08]] },
  "Lombok Strait": { a: [[-8.35, 115.88, 0.12]], b: [[-9.0, 115.75, 0.15]] },
};

function toGates(circles: number[][]): ChokepointGate[] {
  return circles.map(([lat, lon, radiusDeg]) => ({ lat, lon, radiusDeg }));
}

export const CHOKEPOINTS: ChokepointDefinition[] = Object.entries(RAW_GATES).map(
  ([name, gates]) => ({ name, a: toGates(gates.a), b: toGates(gates.b) }),
);

/** Great-circle-ish distance in degrees (equirectangular approximation). */
export function gateDistanceDeg(lat: number, lon: number, gate: ChokepointGate): number {
  const dLat = lat - gate.lat;
  const dLon = (lon - gate.lon) * Math.cos(((gate.lat + lat) / 2) * (Math.PI / 180));
  return Math.sqrt(dLat * dLat + dLon * dLon);
}

export function isInGate(lat: number, lon: number, gates: ChokepointGate[]): boolean {
  return gates.some((gate) => gateDistanceDeg(lat, lon, gate) <= gate.radiusDeg);
}

/** Bounding box covering a chokepoint's gates, for map framing. */
export function chokepointBBox(chokepoint: ChokepointDefinition): {
  swLat: number;
  swLon: number;
  neLat: number;
  neLon: number;
} {
  const all = [...chokepoint.a, ...chokepoint.b];
  const lats = all.map((g) => g.lat);
  const lons = all.map((g) => g.lon);
  const pad = Math.max(...all.map((g) => g.radiusDeg));
  return {
    swLat: Math.min(...lats) - pad,
    swLon: Math.min(...lons) - pad,
    neLat: Math.max(...lats) + pad,
    neLon: Math.max(...lons) + pad,
  };
}
