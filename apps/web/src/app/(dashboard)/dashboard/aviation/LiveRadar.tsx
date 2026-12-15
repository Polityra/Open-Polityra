"use client";

/* eslint-disable react-hooks/set-state-in-effect */

// Live aircraft radar: OpenSky positions filtered by country bbox, plotted on
// the tracking map with an auto-refreshing table below. Tracking logic adapted
// from the worldmonitor open-source project (AGPL-3.0).
import { useCallback, useEffect, useMemo, useState } from "react";
import { Plane, RefreshCw } from "lucide-react";
import { api, type AircraftPosition, type Country } from "@polityra-atlas/api-client";
import TrackingMap, { type TrackingPoint } from "@/components/dashboard/TrackingMap";
import {
  EmptyState,
  ErrorNote,
  InfoNote,
  LoadingBlock,
  btnGhost,
  inputClass,
  panel,
  sectionTitle,
  th,
} from "@/components/dashboard/kit";

const REFRESH_MS = 120_000;

export default function LiveRadar() {
  const [countries, setCountries] = useState<Country[]>([]);
  const [country, setCountry] = useState("");
  const [positions, setPositions] = useState<AircraftPosition[]>([]);
  const [source, setSource] = useState<"opensky" | "none">("none");
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void api.countries
      .list()
      .then((result) => {
        if (active) setCountries(result.countries);
      })
      .catch(() => {
        if (active) setCountries([]);
      });
    return () => {
      active = false;
    };
  }, []);

  const load = useCallback(async () => {
    try {
      const result = await api.aviation.positions({
        country: country || undefined,
        limit: 2000,
      });
      setPositions(result.positions);
      setSource(result.source);
      setUpdatedAt(result.updatedAt);
      setError(null);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Live positions are unavailable right now.",
      );
    } finally {
      setLoading(false);
    }
  }, [country]);

  useEffect(() => {
    void load();
    const timer = setInterval(() => void load(), REFRESH_MS);
    return () => clearInterval(timer);
  }, [load]);

  const points = useMemo<TrackingPoint[]>(
    () =>
      positions.map((position) => ({
        lat: position.lat,
        lon: position.lon,
        kind: "aircraft" as const,
        label: `${position.callsign || position.icao24} · ${position.altitudeFt.toLocaleString()} ft · ${position.groundSpeedKts} kts${position.onGround ? " · on ground" : ""}`,
      })),
    [positions],
  );

  const airborne = positions.filter((position) => !position.onGround).length;

  return (
    <section className={panel}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 px-6 py-4">
        <h2 className={sectionTitle}>Live radar</h2>
        <div className="flex items-center gap-2">
          <select
            value={country}
            onChange={(event) => setCountry(event.target.value)}
            className={inputClass}
            aria-label="Filter by country"
          >
            <option value="">Global view</option>
            {countries.map((item) => (
              <option key={item.iso2} value={item.iso2}>
                {item.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              void load();
            }}
            className={btnGhost}
            disabled={loading}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </div>
      <div className="space-y-4 px-6 py-5">
        <InfoNote>
          Live positions from the OpenSky Network public feed, refreshed every two minutes. Selecting
          a country queries that country&apos;s bounding box; coverage is sparse outside major flight
          corridors.
        </InfoNote>
        {error ? <ErrorNote>{error}</ErrorNote> : null}
        {loading && positions.length === 0 ? (
          <LoadingBlock label="Loading live positions…" />
        ) : positions.length === 0 ? (
          <EmptyState
            icon={Plane}
            title="No aircraft in view"
            text="The feed returned no positions for this area. Try a different country or refresh."
          />
        ) : (
          <>
            <div className="flex flex-wrap gap-x-6 gap-y-1 font-mono text-[10px] tracking-wider text-neutral-500">
              <span>SOURCE {source.toUpperCase()}</span>
              <span>{positions.length} TRACKED · {airborne} AIRBORNE</span>
              <span>UPDATED {updatedAt ? new Date(updatedAt).toLocaleTimeString() : "—"}</span>
            </div>
            <TrackingMap points={points} height={420} />
            <div className="max-h-96 overflow-auto rounded-2xl border border-[#E1E8E4]">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 bg-neutral-50">
                  <tr>
                    <th className={th}>Callsign</th>
                    <th className={th}>ICAO24</th>
                    <th className={th}>Origin</th>
                    <th className={th}>Altitude</th>
                    <th className={th}>Speed</th>
                    <th className={th}>Track</th>
                    <th className={th}>State</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {positions.slice(0, 100).map((position) => (
                    <tr key={position.icao24} className="bg-white">
                      <td className="px-3 py-2 font-mono font-medium">
                        {position.callsign || "—"}
                      </td>
                      <td className="px-3 py-2 font-mono text-neutral-500">{position.icao24}</td>
                      <td className="px-3 py-2">{position.originCountry || "—"}</td>
                      <td className="px-3 py-2 font-mono">
                        {position.onGround ? "ground" : `${position.altitudeFt.toLocaleString()} ft`}
                      </td>
                      <td className="px-3 py-2 font-mono">{position.groundSpeedKts} kts</td>
                      <td className="px-3 py-2 font-mono">{position.trackDeg}°</td>
                      <td className="px-3 py-2">
                        {position.onGround ? "On ground" : "Airborne"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {positions.length > 100 ? (
              <p className="font-mono text-[10px] tracking-wide text-neutral-500">
                SHOWING FIRST 100 OF {positions.length} TRACKS
              </p>
            ) : null}
          </>
        )}
      </div>
    </section>
  );
}
