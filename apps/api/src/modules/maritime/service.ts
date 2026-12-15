// Maritime surface: live AIS vessels, chokepoint transit activity and NGA
// navigational warnings, composed for the dashboard.
//
// Transit-gate tracking (vessel seen on side A then side B of a narrows) is
// adapted from the worldmonitor open-source project (AGPL-3.0).
import { CHOKEPOINTS, chokepointBBox, isInGate, type ChokepointDefinition } from "./chokepoints";
import { getAisStatus, queryVessels, type VesselSnapshot } from "./ais-collector";
import { classifyVesselType, type VesselTypeBucket } from "./vessel-type";

export interface ChokepointActivity {
  name: string;
  vesselsInGates: number;
  bbox: { swLat: number; swLon: number; neLat: number; neLon: number };
}

export interface MaritimeSnapshot {
  status: "ready" | "not_configured" | "no_vessels";
  ais: {
    configured: boolean;
    connected: boolean;
    vesselCount: number;
    lastError: string | null;
  };
  vessels: VesselSnapshot[];
  chokepoints: ChokepointActivity[];
  updatedAt: number;
}

export interface MaritimeSnapshotParams {
  bbox?: { swLat: number; swLon: number; neLat: number; neLon: number } | null;
  type?: VesselTypeBucket;
  limit?: number;
}

/** Count vessels currently sitting inside any chokepoint transit gate. */
export function summarizeChokepoints(vessels: VesselSnapshot[]): ChokepointActivity[] {
  return CHOKEPOINTS.map((chokepoint: ChokepointDefinition) => {
    let vesselsInGates = 0;
    for (const vessel of vessels) {
      if (isInGate(vessel.lat, vessel.lon, chokepoint.a) ||
          isInGate(vessel.lat, vessel.lon, chokepoint.b)) {
        vesselsInGates += 1;
      }
    }
    return {
      name: chokepoint.name,
      vesselsInGates,
      bbox: chokepointBBox(chokepoint),
    };
  }).sort((a, b) => b.vesselsInGates - a.vesselsInGates);
}

export async function getMaritimeSnapshot(
  params: MaritimeSnapshotParams = {},
): Promise<MaritimeSnapshot> {
  const ais = getAisStatus();
  if (!ais.configured) {
    return {
      status: "not_configured",
      ais: { configured: false, connected: false, vesselCount: 0, lastError: null },
      vessels: [],
      chokepoints: [],
      updatedAt: Date.now(),
    };
  }

  // Chokepoint activity is computed over the full live set (gate geometry is
  // global); the returned vessel list is the caller's filtered view.
  const allVessels = queryVessels({});
  const chokepoints = summarizeChokepoints(allVessels);
  const vessels = queryVessels({
    bbox: params.bbox ?? null,
    type: params.type,
    limit: params.limit ?? 500,
  });

  return {
    status: vessels.length > 0 ? "ready" : allVessels.length > 0 ? "no_vessels" : "no_vessels",
    ais: {
      configured: ais.configured,
      connected: ais.connected,
      vesselCount: ais.vessels,
      lastError: ais.lastError,
    },
    vessels,
    chokepoints,
    updatedAt: Date.now(),
  };
}

export { classifyVesselType };
export type { VesselTypeBucket, VesselSnapshot };
