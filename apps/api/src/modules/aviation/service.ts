import { getPool } from "../../config/database";

export interface AviationAggregate {
  id: string;
  source_id: string;
  source_name: string;
  observed_at: Date;
  fetched_at: Date;
  total_aircraft: number;
  airborne_aircraft: number;
  ground_aircraft: number;
  cells: { latitude: number; longitude: number; count: number }[];
  positions: { latitude: number; longitude: number }[] | null;
  metadata: Record<string, unknown>;
}

export async function getLatestAviationAggregate(): Promise<{
  aggregate: AviationAggregate | null;
  status: "ready" | "no_observations" | "migration_required";
}> {
  try {
    const result = await getPool().query(
      `SELECT a.*, s.name AS source_name
       FROM aviation_aggregates a
       JOIN sources s ON s.id = a.source_id
       WHERE s.is_active = true
       ORDER BY a.observed_at DESC, a.fetched_at DESC
       LIMIT 1`,
    );
    const aggregate = (result.rows[0] as AviationAggregate | undefined) ?? null;
    return { aggregate, status: aggregate ? "ready" : "no_observations" };
  } catch (error: unknown) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "42P01") {
      return { aggregate: null, status: "migration_required" };
    }
    throw error;
  }
}
