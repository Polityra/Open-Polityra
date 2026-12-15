"use client";

import { useEffect, useState } from "react";
import { Clock3, Plane, Radio, ShieldCheck } from "lucide-react";
import { api, type AviationAggregate } from "@polityra-atlas/api-client";
import LiveRadar from "./LiveRadar";
import {
  ErrorNote,
  InfoNote,
  LoadingBlock,
  PageHeader,
  StatCard,
  panel,
  sectionTitle,
} from "@/components/dashboard/kit";

export default function AviationClient() {
  const [aggregate, setAggregate] = useState<AviationAggregate | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void api.aviation.latest().then(
      (result) => {
        setAggregate(result.aggregate);
        setLoading(false);
      },
      (cause) => {
        console.error("[Aviation] Failed to load aggregate:", cause);

        setError(
          cause instanceof Error
            ? cause.message
            : JSON.stringify(cause)
        );

        setLoading(false);
      },
    );
  }, []);

  const positioned =
    typeof aggregate?.metadata.positioned_aircraft === "number"
      ? aggregate.metadata.positioned_aircraft
      : 0;

  return (
    <div className="space-y-8">
      <PageHeader
        title="Aviation"
        accent="Overview"
        description="A delayed public aviation snapshot from ADSB.lol plus a live OpenSky radar view with country filtering. Aggregate cells retain coarse positions without identifiers; the live radar shows callsigns for aircraft currently in view."
      />
      <InfoNote>
        Coverage is uneven and this source represents its military-labelled response subset. Counts
        describe what the provider reported at one instant, not all aircraft or verified activity.
      </InfoNote>
      {error ? <ErrorNote>{error}</ErrorNote> : null}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="Reported aircraft"
          value={aggregate?.total_aircraft ?? "—"}
          icon={Plane}
          sub="Provider response"
        />
        <StatCard
          label="Airborne"
          value={aggregate?.airborne_aircraft ?? "—"}
          icon={Radio}
          sub="Reported non-ground state"
        />
        <StatCard
          label="On ground"
          value={aggregate?.ground_aircraft ?? "—"}
          icon={ShieldCheck}
          sub="Reported ground state"
        />
        <StatCard
          label="Positioned"
          value={aggregate ? positioned : "—"}
          icon={Clock3}
          sub="Rounded into 10° cells"
        />
      </div>
      <section className={panel}>
        <div className="flex items-center justify-between border-b border-neutral-200 px-6 py-4">
          <h2 className={sectionTitle}>Coarse regional density</h2>
          <span className="font-mono text-[10px] tracking-wider text-neutral-500">
            10° × 10° CELLS
          </span>
        </div>
        {loading ? (
          <LoadingBlock label="Loading aviation aggregate…" />
        ) : !aggregate ? (
          <div className="px-6 py-14 text-center">
            <Plane className="mx-auto h-7 w-7 text-neutral-400" />
            <p className="mt-4 text-sm font-medium">Aviation aggregate is on standby</p>
            <p className="mx-auto mt-1 max-w-lg text-xs leading-6 text-neutral-500">
              Apply migration 011, activate the ADSB.lol source, and let the Rust pipeline fetch it.
              The app intentionally does not fabricate aircraft data.
            </p>
          </div>
        ) : (
          <div className="grid gap-px bg-neutral-200 sm:grid-cols-2 lg:grid-cols-3">
            {aggregate.cells
              .toSorted((a, b) => b.count - a.count)
              .map((cell) => (
                <div key={`${cell.latitude}:${cell.longitude}`} className="bg-white p-5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs text-neutral-500">
                      {Math.abs(cell.latitude)}°{cell.latitude >= 0 ? "N" : "S"} /{" "}
                      {Math.abs(cell.longitude)}°{cell.longitude >= 0 ? "E" : "W"}
                    </span>
                    <strong className="text-xl font-semibold">{cell.count}</strong>
                  </div>
                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-neutral-100">
                    <div
                      className="h-full rounded-full bg-neutral-800"
                      style={{
                        width: `${Math.max(4, (cell.count / Math.max(...aggregate.cells.map((item) => item.count))) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
          </div>
        )}
      </section>
      {aggregate ? (
        <p className="font-mono text-[10px] tracking-wide text-neutral-500">
          SOURCE {aggregate.source_name} · OBSERVED{" "}
          {new Date(aggregate.observed_at).toLocaleString()} · ODbL-1.0
        </p>
      ) : null}
      <LiveRadar />
    </div>
  );
}
