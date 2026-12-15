// AIS ship-type code → transit bucket.
//
// Adapted from the worldmonitor open-source project (AGPL-3.0),
// shared/ais-vessel-type.js. Codes follow ITU-R M.1371 ship-and-cargo type:
// 70-79 cargo, 80-89 tanker. Everything else (passenger, fishing, tug, naval,
// unknown) is 'other'.
export type VesselTypeBucket = "tanker" | "cargo" | "other";

export function classifyVesselType(shipType: unknown): VesselTypeBucket {
  const code = Number(shipType);
  if (!Number.isFinite(code)) return "other";
  if (code >= 80 && code <= 89) return "tanker";
  if (code >= 70 && code <= 79) return "cargo";
  return "other";
}
