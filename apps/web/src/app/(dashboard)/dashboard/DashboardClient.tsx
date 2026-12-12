"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  ArrowDownRight,
  ArrowRight,
  CircleDot,
  Database,
  ExternalLink,
  Globe2,
  Layers3,
  Plane,
  Radio,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";
import {
  api,
  type AnalysisRow,
  type AviationAggregate,
  type IntelligenceDocument,
  type NewsItem,
  type NewsTopic,
} from "@polityra-atlas/api-client";
import InteractiveGlobe from "@/components/dashboard/InteractiveGlobe";

type Snapshot = {
  news: { items: NewsItem[]; total: number } | null;
  analyses: AnalysisRow[] | null;
  sourcesTotal: number | null;
  cyber: IntelligenceDocument[] | null;
  aviation: AviationAggregate | null;
};

const filters: { label: string; topic: NewsTopic | null }[] = [
  { label: "All reporting", topic: null },
  { label: "Conflict", topic: "conflict" },
  { label: "Security", topic: "security" },
  { label: "Cyber", topic: "cybersecurity" },
];

function dateLabel(value: string | null) {
  if (!value) return "Date unavailable";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";
  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export default function DashboardClient() {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [failures, setFailures] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [topic, setTopic] = useState<NewsTopic | null>(null);

  const load = useCallback(async () => {
    const [news, analyses, sources, cyber, aviation] = await Promise.allSettled([
      api.news.list({ limit: 50 }),
      api.analyses.list({ limit: 100 }),
      api.sources.list({ limit: 1 }),
      api.intelligence.listDocuments({ limit: 5, sourceStableId: "cisa-kev" }),
      api.aviation.latest(),
    ]);
    setSnapshot({
      news:
        news.status === "fulfilled"
          ? { items: news.value.items, total: news.value.meta.total }
          : null,
      analyses: analyses.status === "fulfilled" ? analyses.value.analyses : null,
      sourcesTotal: sources.status === "fulfilled" ? sources.value.meta.total : null,
      cyber: cyber.status === "fulfilled" ? cyber.value.documents : null,
      aviation: aviation.status === "fulfilled" ? aviation.value.aggregate : null,
    });
    setFailures([
      ...(news.status === "rejected" ? ["reporting"] : []),
      ...(analyses.status === "rejected" ? ["analyses"] : []),
      ...(sources.status === "rejected" ? ["sources"] : []),
      ...(cyber.status === "rejected" ? ["cyber catalog"] : []),
      ...(aviation.status === "rejected" ? ["aviation"] : []),
    ]);
    setLoading(false);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const items = snapshot?.news?.items.filter((item) => !topic || item.topics.includes(topic)) ?? [];
  const running = snapshot?.analyses?.filter(
    (item) => item.status === "pending" || item.status === "running",
  ).length;
  return (
    <div className="-m-4 min-h-screen bg-[#fafafa] p-4 text-[#17211b] sm:-m-6 sm:p-6 lg:-m-8 lg:p-8 [&_:focus-visible]:outline-[#315e40]">
      <div className="mx-auto max-w-[1700px]">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-5">
          <div>
            <div className="flex items-center gap-2 font-mono text-[10px] tracking-[.16em] text-[#60786b]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#427a55]" /> POLITYRA ATLAS{" "}
              <span className="text-[#9ca9a0]">/</span> INTELLIGENCE WORKSPACE
            </div>
            <h1 className="mt-3 text-3xl font-medium tracking-[-.04em] sm:text-[38px]">
              World overview<span className="text-[#427a55]">.</span>
            </h1>
            <p className="mt-1 text-sm text-[#62756a]">
              Public-source context for a changing world.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden items-center gap-2 text-xs text-[#62756a] sm:flex">
              <CircleDot size={13} /> Stored source data
            </span>
            <button
              type="button"
              className="flex items-center gap-2 rounded-md border border-[#d9e0db] bg-[#ffffff] px-3 py-2 text-xs font-medium text-[#344e3d] transition hover:bg-[#f5f5f5] disabled:opacity-60"
              onClick={() => {
                setLoading(true);
                void load();
              }}
              disabled={loading}
            >
              <RefreshCw size={14} className={loading ? "animate-spin" : ""} />{" "}
              {loading ? "Refreshing" : "Refresh"}
            </button>
          </div>
        </div>

        {failures.length > 0 && (
          <div
            className="mb-4 rounded-md border border-[#e8ca9d] bg-[#fff8ed] px-4 py-3 text-sm text-[#79562d]"
            role="alert"
          >
            Could not load {failures.join(", ")}. Check the API connection and try refreshing.
          </div>
        )}

        <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_340px]">
          <section
            className="overflow-hidden rounded-lg border border-[#e4e9e6] bg-[#f8faf9]"
            aria-labelledby="world-title"
          >
            <div className="flex items-start justify-between gap-3 px-5 pt-5 sm:px-6 sm:pt-6">
              <div>
                <div className="font-mono text-[10px] tracking-[.14em] text-[#627c6e]">
                  01 / GLOBAL PICTURE
                </div>
                <h2 id="world-title" className="mt-2 text-xl font-medium tracking-tight">
                  The world at a glance
                </h2>
              </div>
              <span className="flex items-center gap-1.5 rounded border border-[#dce4df] px-2 py-1 font-mono text-[10px] tracking-wider text-[#52685b]">
                <Globe2 size={14} /> GLOBAL
              </span>
            </div>
            <div className="relative min-h-[370px] overflow-hidden bg-[radial-gradient(ellipse_at_center,#edf2f0_0%,#f8faf9_65%)] sm:min-h-[490px]">
              <InteractiveGlobe aggregate={snapshot?.aviation ?? null} />
              <div className="absolute bottom-4 left-4 right-4 flex max-w-sm items-start gap-3 rounded-md border border-[#d9e2dd]/60 bg-[#ffffff]/95 p-3 sm:bottom-6 sm:left-6">
                <span className="mt-0.5 text-[#648373]">
                  <Layers3 size={15} />
                </span>
                <div>
                  <strong className="text-xs font-medium">
                    {snapshot?.aviation ? "Reported aircraft positions" : "Aviation on standby"}
                  </strong>
                  <p className="mt-1 text-xs leading-5 text-[#62756a]">
                    {snapshot?.aviation?.positions != null
                      ? `${snapshot.aviation.positions.length} positions reported ${new Date(snapshot.aviation.observed_at).toLocaleString()} by ${snapshot.aviation.source_name} (ODbL-1.0). Delayed military-labelled subset; icons do not indicate heading.`
                      : snapshot?.aviation
                        ? "Precise positions are not available in this snapshot. Apply migration 012 and wait for the next fetch."
                        : "No aviation snapshot is available yet. Check the source and ingestion pipeline."}
                  </p>
                </div>
              </div>
              <div
                className="absolute bottom-6 right-6 hidden text-right font-mono text-[10px] leading-5 tracking-wider text-[#71877a] md:block"
                aria-hidden="true"
              >
                25° E <span className="text-[#9ca9a0]">/</span> 18° N<br />
                DRAG TO ROTATE · SCROLL TO ZOOM
              </div>
            </div>
            <div className="flex flex-wrap justify-between gap-2 border-t border-[#e4e9e6] px-5 py-3 font-mono text-[10px] tracking-wide text-[#60766a] sm:px-6">
              <span>
                <span className="mr-2 inline-block h-1.5 w-1.5 rounded-full bg-[#5b8765]" /> BASEMAP{" "}
                <b className="font-normal text-[#516b5c]">Natural Earth</b>
              </span>
              <span>Interactive 3D projection · source-backed layers</span>
            </div>
          </section>

          <aside className="flex flex-col gap-3">
            <section className="flex-1 rounded-lg border border-[#e5e7e5] bg-[#ffffff] p-5">
              <div className="font-mono text-[10px] tracking-[.14em] text-[#627c6e]">
                02 / COVERAGE
              </div>
              <h2 className="mt-2 text-xl font-medium tracking-tight">Connected picture</h2>
              <p className="mt-2 text-xs leading-5 text-[#62756a]">
                What this workspace can show from your configured sources.
              </p>
              <div className="mt-5 divide-y divide-[#e5e7e5] border-y border-[#e5e7e5]">
                <div className="flex items-center gap-3 py-4">
                  <span className="rounded-md border border-[#d4e5d7] bg-[#edf5ef] p-2 text-[#46775a]">
                    <Radio size={16} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <strong className="block text-xs font-medium">Public reporting</strong>
                    <small className="mt-1 block text-[11px] text-[#687b70]">
                      RSS &amp; Atom archive
                    </small>
                  </div>
                  <span className="text-[10px] text-[#426c50]">
                    {loading ? "Loading" : snapshot?.news ? "Available" : "Unavailable"}
                  </span>
                </div>
                <div className="flex items-center gap-3 py-4">
                  <span className="rounded-md border border-[#e5e7e5] bg-[#f5f5f5] p-2 text-[#687b70]">
                    <ShieldAlert size={16} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <strong className="block text-xs font-medium">Conflict reporting</strong>
                    <small className="mt-1 block text-[11px] text-[#687b70]">
                      Sourced headlines, not verified incidents
                    </small>
                  </div>
                  <span className="font-mono text-[9px] text-[#6b7b71]">NEWS</span>
                </div>
                <Link
                  href="/dashboard/aviation"
                  className="flex items-center gap-3 py-4 hover:bg-neutral-50"
                >
                  <span className="rounded-md border border-[#e5e7e5] bg-[#f5f5f5] p-2 text-[#687b70]">
                    <Plane size={16} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <strong className="block text-xs font-medium">Aircraft tracking</strong>
                    <small className="mt-1 block text-[11px] text-[#687b70]">
                      {snapshot?.aviation?.positions != null
                        ? "Latest reported positions"
                        : "No position snapshot available"}
                    </small>
                  </div>
                  <span className="font-mono text-[9px] text-[#6b7b71]">
                    {snapshot?.aviation ? "ACTIVE" : "STANDBY"}
                  </span>
                </Link>
                <div className="flex items-center gap-3 py-4">
                  <span className="rounded-md border border-[#e5e7e5] bg-[#f5f5f5] p-2 text-[#687b70]">
                    <Activity size={16} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <strong className="block text-xs font-medium">
                      Cyber vulnerability catalog
                    </strong>
                    <small className="mt-1 block text-[11px] text-[#687b70]">
                      CISA KEV; no live attack telemetry
                    </small>
                  </div>
                  <span className="font-mono text-[9px] text-[#6b7b71]">
                    {snapshot?.cyber?.length ? "ACTIVE" : "STANDBY"}
                  </span>
                </div>
              </div>
              <Link
                href="/dashboard/sources"
                className="mt-5 inline-flex items-center gap-2 text-xs font-medium text-[#315e40] hover:text-neutral-950"
              >
                Explore sources <ArrowRight size={14} />
              </Link>
            </section>
            <section className="flex gap-3 rounded-lg border border-[#e2e8e2] bg-[#f7f9f7] p-5">
              <span className="mt-0.5 text-[#5f8066]">
                <Database size={16} />
              </span>
              <div>
                <strong className="text-xs font-medium text-[#273d2e]">
                  Evidence before conclusions.
                </strong>
                <p className="mt-1 text-xs leading-5 text-[#65786a]">
                  Reporting is publisher-supplied and is not independently verified. AI analysis
                  requires human review.
                </p>
              </div>
            </section>
          </aside>
        </div>

        <div className="mt-3 grid grid-cols-2 overflow-hidden rounded-lg border border-[#e5e7e5] bg-[#ffffff] xl:grid-cols-4 [&>*]:border-[#e5e7e5] [&>*]:p-5 [&>*:nth-child(odd)]:border-r [&>*:nth-child(-n+2)]:border-b xl:[&>*:nth-child(-n+2)]:border-b-0 xl:[&>*:not(:last-child)]:border-r [&_small]:mt-1 [&_small]:block [&_small]:text-xs [&_small]:text-[#66766d] [&_span]:font-mono [&_span]:text-[10px] [&_span]:tracking-wider [&_span]:text-[#62766a] [&_strong]:mt-3 [&_strong]:block [&_strong]:text-2xl [&_strong]:font-medium">
          <div>
            <span>STORED REPORTING</span>
            <strong>{snapshot?.news?.total ?? "—"}</strong>
            <small>Items in the news archive</small>
          </div>
          <div>
            <span>REGISTERED SOURCES</span>
            <strong>{snapshot?.sourcesTotal ?? "—"}</strong>
            <small>In the source registry</small>
          </div>
          <div>
            <span>ANALYSES IN PROGRESS</span>
            <strong>{running ?? "—"}</strong>
            <small>Among the latest 100 analyses</small>
          </div>
          <Link href="/dashboard/reviews" className="transition hover:bg-[#f5f5f5]">
            <span>RESEARCH WORKFLOW</span>
            <strong className="!flex items-center justify-between !text-base">
              Human review <ArrowDownRight size={19} />
            </strong>
            <small>Inspect evidence and claims</small>
          </Link>
        </div>

        <section className="mt-3 rounded-xl border border-neutral-200 bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="font-mono text-[10px] tracking-[.14em] text-[#627c6e]">
                03 / CYBER EXPOSURE
              </div>
              <h2 className="mt-2 text-xl font-medium tracking-tight">
                Known exploited vulnerabilities
              </h2>
              <p className="mt-1 text-xs leading-5 text-neutral-500">
                CISA catalog entries, not live attacks or incident locations.
              </p>
            </div>
            <Link
              href="/dashboard/sources"
              className="text-xs font-medium text-[#315e40] hover:text-neutral-950"
            >
              Manage sources <ArrowRight className="ml-1 inline" size={14} />
            </Link>
          </div>
          {loading && !snapshot ? (
            <p className="py-8 text-sm text-neutral-500" role="status">
              Loading catalog…
            </p>
          ) : !snapshot?.cyber ? (
            <p className="py-8 text-sm text-neutral-500">The catalog could not be loaded.</p>
          ) : snapshot.cyber.length === 0 ? (
            <p className="py-8 text-sm leading-6 text-neutral-500">
              No catalog entries have been ingested. Apply the CISA source migration, activate the
              source, and run the scheduled Rust worker.
            </p>
          ) : (
            <div className="mt-5 divide-y divide-neutral-100 border-t border-neutral-100">
              {snapshot.cyber.map((document) => (
                <a
                  key={document.id}
                  href={document.canonical_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-start justify-between gap-4 py-4 text-sm font-medium text-neutral-800 hover:text-[#315e40]"
                >
                  <span>
                    {document.title}
                    <span className="mt-1 block text-xs font-normal text-neutral-500">
                      CISA · added {dateLabel(document.published_at)}
                    </span>
                  </span>
                  <ExternalLink size={15} className="mt-1 shrink-0 text-neutral-400" />
                </a>
              ))}
            </div>
          )}
        </section>

        <section
          className="mt-3 rounded-lg border border-[#e5e7e5] bg-[#ffffff] p-5 sm:p-6"
          aria-labelledby="feed-title"
        >
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="font-mono text-[10px] tracking-[.14em] text-[#627c6e]">
                04 / SOURCE MONITOR
              </div>
              <h2 id="feed-title" className="mt-2 text-xl font-medium tracking-tight">
                Latest reporting
              </h2>
              <p className="mt-1 text-xs leading-5 text-[#62756a]">
                Recent items from your configured public feeds. Topic labels reflect feed
                configuration.
              </p>
            </div>
            <Link
              href="/dashboard/news"
              className="inline-flex items-center gap-2 text-xs font-medium text-[#315e40] hover:text-neutral-950"
            >
              Open news monitor <ArrowRight size={15} />
            </Link>
          </div>
          <div
            className="mt-5 flex flex-wrap items-center gap-2 border-b border-[#e5e7e5] pb-4"
            aria-label="Filter reporting by topic"
          >
            {filters.map((filter) => (
              <button
                type="button"
                key={filter.label}
                aria-pressed={topic === filter.topic}
                className={`rounded-md px-3 py-1.5 text-xs transition ${topic === filter.topic ? "bg-neutral-900 text-white" : "text-[#62756a] hover:bg-[#f1f3f2] hover:text-neutral-950"}`}
                onClick={() => setTopic(filter.topic)}
              >
                {filter.label}
              </button>
            ))}
            <span className="ml-auto text-[11px] text-[#66766d]">
              Filtering the latest 50 items
            </span>
          </div>
          {loading && !snapshot ? (
            <p className="py-10 text-sm text-[#62756a]" role="status">
              Loading reporting…
            </p>
          ) : !snapshot?.news ? (
            <p className="py-10 text-sm text-[#62756a]">
              Reporting is unavailable. Refresh to try again.
            </p>
          ) : items.length === 0 ? (
            <p className="py-10 text-sm text-[#62756a]">
              No matching items in the latest reporting. Add or sync feeds in{" "}
              <Link href="/dashboard/sources" className="underline">
                Sources
              </Link>
              .
            </p>
          ) : (
            <div className="grid gap-x-6 md:grid-cols-2 xl:grid-cols-3">
              {items.slice(0, 6).map((item) => (
                <article key={item.id} className="border-b border-[#e5e7e5] py-5">
                  <div className="flex justify-between gap-2 text-[11px] text-[#62756a]">
                    <span>{item.publisher || item.source_name}</span>
                    <span className="shrink-0">{dateLabel(item.published_at)}</span>
                  </div>
                  <a
                    className="mt-3 flex items-start justify-between gap-2 text-sm font-medium leading-6 text-[#202c24] hover:text-[#315e40]"
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {item.title} <ExternalLink className="mt-1 shrink-0 text-[#77897e]" size={14} />
                  </a>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {item.topics.length ? (
                      item.topics.map((tag) => (
                        <span
                          className="rounded border border-[#d9e0db] px-2 py-0.5 font-mono text-[10px] text-[#657b6d]"
                          key={tag}
                        >
                          {tag}
                        </span>
                      ))
                    ) : (
                      <span className="rounded border border-[#d9e0db] px-2 py-0.5 font-mono text-[10px] text-[#657b6d]">
                        {item.category}
                      </span>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
        <div className="flex flex-wrap justify-between gap-2 py-6 font-mono text-[10px] tracking-wider text-[#6b7b71]">
          <span>
            POLITYRA ATLAS <b className="text-[#9ca9a0]">/</b> RESEARCH WORKSPACE
          </span>
          <span>Public information. Human judgment.</span>
        </div>
      </div>
    </div>
  );
}
