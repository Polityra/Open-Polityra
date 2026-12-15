"use client";

/* eslint-disable react-hooks/set-state-in-effect */

// Maritime tracking surface: live AIS vessels (country/type filtered),
// chokepoint gate activity and NGA navigational warnings. Tracking logic
// adapted from the worldmonitor open-source project (AGPL-3.0).
import { useCallback, useEffect, useMemo, useState } from "react";
import { Anchor, RefreshCw, Ship, TriangleAlert } from "lucide-react";
import {
  api,
  type ChokepointActivity,
  type Country,
  type NavigationalWarning,
  type VesselSnapshot,
} from "@polityra-atlas/api-client";
import TrackingMap, { type TrackingPoint } from "@/components/dashboard/TrackingMap";
import {
  Badge,
  EmptyState,
  ErrorNote,
  InfoNote,
  LoadingBlock,
  PageHeader,
  StatCard,
  btnGhost,
  inputClass,
  panel,
  sectionTitle,
  th,
} from "@/components/dashboard/kit";

const REFRESH_MS = 120_000;
const TYPES: { id: "" | "tanker" | "cargo" | "other"; label: string }[] = [
  { id: "", label: "All vessels" },
  { id: "tanker", label: "Tankers" },
  { id: "cargo", label: "Cargo" },
  { id: "other", label: "Other" },
];

export default function MaritimeClient() {
  const [countries, setCountries] = useState<Country[]>([]);
  const [country, setCountry] = useState("");
  const [type, setType] = useState<"" | "tanker" | "cargo" | "other">("");
  const [vessels, setVessels] = useState<VesselSnapshot[]>([]);
  const [chokepoints, setChokepoints] = useState<ChokepointActivity[]>([]);
  const [warnings, setWarnings] = useState<NavigationalWarning[]>([]);
  const [aisConfigured, setAisConfigured] = useState(true);
  const [aisConnected, setAisConnected] = useState(false);
  const [vesselCount, setVesselCount] = useState(0);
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
      const [vesselResult, chokepointResult, warningResult] = await Promise.all([
        api.maritime.vessels({ country: country || undefined, type: type || undefined, limit: 1000 }),
        api.maritime.chokepoints(),
        api.maritime.warnings(),
      ]);
      setVessels(vesselResult.vessels);
      setAisConfigured(vesselResult.ais.configured);
      setAisConnected(vesselResult.ais.connected);
      setVesselCount(vesselResult.ais.vesselCount);
      setUpdatedAt(vesselResult.updatedAt);
      setChokepoints(
        chokepointResult.chokepoints.filter((item) => item.vesselsInGates > 0).slice(0, 13),
      );
      setWarnings(warningResult.warnings.slice(0, 25));
      setError(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Maritime data is unavailable.");
    } finally {
      setLoading(false);
    }
  }, [country, type]);

  useEffect(() => {
    void load();
    const timer = setInterval(() => void load(), REFRESH_MS);
    return () => clearInterval(timer);
  }, [load]);

  const points = useMemo<TrackingPoint[]>(() => {
    const vesselPoints: TrackingPoint[] = vessels.map((vessel) => ({
      lat: vessel.lat,
      lon: vessel.lon,
      kind: "vessel" as const,
      label: `${vessel.name || vessel.mmsi} · ${vessel.type} · ${vessel.speedKts ?? "?"} kts`,
    }));
    const chokepointPoints: TrackingPoint[] = chokepoints.map((chokepoint) => ({
      lat: (chokepoint.bbox.swLat + chokepoint.bbox.neLat) / 2,
      lon: (chokepoint.bbox.swLon + chokepoint.bbox.neLon) / 2,
      kind: "chokepoint" as const,
      label: `${chokepoint.name} · ${chokepoint.vesselsInGates} in gates`,
    }));
    return [...chokepointPoints, ...vesselPoints];
  }, [vessels, chokepoints]);

  const tankers = vessels.filter((vessel) => vessel.type === "tanker").length;

  return (
    <div className="space-y-8">
      <PageHeader
        title="Maritime"
        accent="Tracking"
        description="Live AIS vessel positions, chokepoint gate activity and NGA navigational warnings. Vessel tracking is adapted from open tracking logic and requires an AIS feed."
      />
      {error ? <ErrorNote>{error}</ErrorNote> : null}
      {!aisConfigured ? (
        <InfoNote tone="warning">
          Live vessel positions need an AIS feed: set <code>AISSTREAM_API_KEY</code> in the API
          environment (a free aisstream.io key works) and restart the API. Chokepoint gates and NGA
          navigational warnings work without it.
        </InfoNote>
      ) : !aisConnected ? (
        <InfoNote tone="warning">
          AIS feed is configured but not connected yet — positions will appear once the stream
          delivers its first messages.
        </InfoNote>
      ) : null}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="Vessels in feed"
          value={aisConfigured ? vesselCount : "—"}
          icon={Ship}
          sub="Live AIS stream"
        />
        <StatCard
          label="In current view"
          value={vessels.length}
          icon={Anchor}
          sub={country ? `Filtered: ${country}` : "Global"}
        />
        <StatCard label="Tankers in view" value={tankers} icon={Ship} sub="ITU type 80–89" />
        <StatCard
          label="Nav warnings"
          value={warnings.length}
          icon={TriangleAlert}
          sub="NGA active broadcasts"
        />
      </div>

      <section className={panel}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 px-6 py-4">
          <h2 className={sectionTitle}>Vessel map</h2>
          <div className="flex items-center gap-2">
            <select
              value={country}
              onChange={(event) => setCountry(event.target.value)}
              className={inputClass}
              aria-label="Filter vessels by country"
            >
              <option value="">Global view</option>
              {countries.map((item) => (
                <option key={item.iso2} value={item.iso2}>
                  {item.name}
                </option>
              ))}
            </select>
            <select
              value={type}
              onChange={(event) => setType(event.target.value as typeof type)}
              className={inputClass}
              aria-label="Filter vessels by type"
            >
              {TYPES.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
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
        <div className="px-6 py-5">
          {loading && vessels.length === 0 ? (
            <LoadingBlock label="Loading vessel positions…" />
          ) : points.length === 0 ? (
            <EmptyState
              icon={Ship}
              title="No vessels in view"
              text={
                aisConfigured
                  ? "The AIS stream has not delivered positions for this area yet."
                  : "Configure AISSTREAM_API_KEY to enable live vessel positions."
              }
            />
          ) : (
            <>
              <div className="mb-3 flex flex-wrap gap-x-6 gap-y-1 font-mono text-[10px] tracking-wider text-neutral-500">
                <span>AIS {aisConnected ? "CONNECTED" : "IDLE"}</span>
                <span>UPDATED {updatedAt ? new Date(updatedAt).toLocaleTimeString() : "—"}</span>
              </div>
              <TrackingMap points={points} height={440} />
            </>
          )}
        </div>
      </section>

      <section className={panel}>
        <div className="border-b border-neutral-200 px-6 py-4">
          <h2 className={sectionTitle}>Chokepoint activity</h2>
        </div>
        {chokepoints.length === 0 ? (
          <div className="px-6 py-10 text-center text-xs text-neutral-500">
            {aisConfigured
              ? "No vessels are currently inside chokepoint transit gates."
              : "Chokepoint activity appears once the AIS feed is configured."}
          </div>
        ) : (
          <div className="grid gap-px bg-neutral-200 sm:grid-cols-2 lg:grid-cols-3">
            {chokepoints.map((chokepoint) => (
              <div key={chokepoint.name} className="flex items-center justify-between bg-white p-4">
                <span className="text-xs font-medium">{chokepoint.name}</span>
                <Badge tone={chokepoint.vesselsInGates > 20 ? "warning" : "neutral"}>
                  {chokepoint.vesselsInGates} in gates
                </Badge>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className={panel}>
        <div className="flex items-center justify-between border-b border-neutral-200 px-6 py-4">
          <h2 className={sectionTitle}>Navigational warnings</h2>
          <span className="font-mono text-[10px] tracking-wider text-neutral-500">NGA · ACTIVE</span>
        </div>
        {warnings.length === 0 ? (
          <div className="px-6 py-10 text-center text-xs text-neutral-500">
            No active NGA broadcast warnings were retrieved.
          </div>
        ) : (
          <div className="max-h-96 overflow-auto">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-neutral-50">
                <tr>
                  <th className={th}>Warning</th>
                  <th className={th}>Area</th>
                  <th className={th}>Issued</th>
                  <th className={th}>Detail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {warnings.map((warning) => (
                  <tr key={warning.id} className="bg-white align-top">
                    <td className="px-3 py-2 font-mono font-medium">{warning.title}</td>
                    <td className="px-3 py-2">{warning.area || "—"}</td>
                    <td className="px-3 py-2 font-mono text-neutral-500">
                      {warning.issuedAt ? new Date(warning.issuedAt).toISOString().slice(0, 10) : "—"}
                    </td>
                    <td className="max-w-xl px-3 py-2 text-neutral-600">{warning.text.slice(0, 240)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
