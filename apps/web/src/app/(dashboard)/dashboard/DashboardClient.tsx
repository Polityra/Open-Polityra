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
    <div className="-m-4 min-h-screen bg-[#F5F6F2] p-4 text-[#172B32] sm:-m-6 sm:p-6 lg:-m-8 lg:p-8 [&_:focus-visible]:outline-[#176B67]">
      <div className="mx-auto max-w-[1700px]">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-5">
          <div>
            <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-[#82918A]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#176B67]" /> POLITYRA ATLAS{" "}
              <span className="text-[#A2B2AA]">/</span> INTELLIGENCE WORKSPACE
            </div>
            <h1 className="mt-4 font-display text-4xl font-semibold leading-[1.05] tracking-[-0.035em] sm:text-5xl">
              World overview<span className="text-[#176B67]">.</span>
            </h1>
            <p className="mt-1 text-sm text-[#647471]">
              Public-source context for a changing world.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden items-center gap-2 text-xs text-[#647471] sm:flex">
              <CircleDot size={13} /> Stored source data
            </span>
            <button
              type="button"
              className="inline-flex items-center gap-2 rounded-full border border-[#E1E8E4] bg-white px-4 py-2 text-xs font-semibold text-[#435A58] transition hover:border-[#B8CEC7] hover:bg-[#F5F6F2] disabled:opacity-60"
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
            className="mb-4 rounded-2xl border border-[#EBD9B8] bg-[#F8F0E2] px-4 py-3 text-sm text-[#A9782F]"
            role="alert"
          >
            Could not load {failures.join(", ")}. Check the API connection and try refreshing.
          </div>
        )}

        <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_340px]">
          <section
            className="overflow-hidden rounded-3xl border border-[#E1E8E4] bg-[#F8F9F6]"
            aria-labelledby="world-title"
          >
            <div className="flex items-start justify-between gap-3 px-5 pt-5 sm:px-6 sm:pt-6">
              <div>
                <div className="font-mono text-[10px] tracking-[.14em] text-[#647471]">
                  01 / GLOBAL PICTURE
                </div>
                <h2 id="world-title" className="mt-2 text-xl font-semibold tracking-tight">
                  The world at a glance
                </h2>
              </div>
              <span className="flex items-center gap-1.5 rounded border border-[#E1E8E4] px-2 py-1 font-mono text-[10px] tracking-wider text-[#647471]">
                <Globe2 size={14} /> GLOBAL
              </span>
            </div>
            <div className="relative min-h-[370px] overflow-hidden bg-[radial-gradient(ellipse_at_center,#F1F4F0_0%,#F8F9F6_65%)] sm:min-h-[490px]">
              <InteractiveGlobe aggregate={snapshot?.aviation ?? null} />
              <div className="absolute bottom-4 left-4 right-4 flex max-w-sm items-start gap-3 rounded-2xl border border-[#E1E8E4]/70 bg-white/95 p-3.5 sm:bottom-6 sm:left-6">
                <span className="mt-0.5 text-[#176B67]">
                  <Layers3 size={15} />
                </span>
                <div>
                  <strong className="text-xs font-medium">
                    {snapshot?.aviation ? "Reported aircraft positions" : "Aviation on standby"}
                  </strong>
                  <p className="mt-1 text-xs leading-5 text-[#647471]">
                    {snapshot?.aviation?.positions != null
                      ? `${snapshot.aviation.positions.length} positions reported ${new Date(snapshot.aviation.observed_at).toLocaleString()} by ${snapshot.aviation.source_name} (ODbL-1.0). Delayed military-labelled subset; icons do not indicate heading.`
                      : snapshot?.aviation
                        ? "Precise positions are not available in this snapshot. Apply migration 012 and wait for the next fetch."
                        : "No aviation snapshot is available yet. Check the source and ingestion pipeline."}
                  </p>
                </div>
              </div>
              <div
                className="absolute bottom-6 right-6 hidden text-right font-mono text-[10px] leading-5 tracking-wider text-[#647471] md:block"
                aria-hidden="true"
              >
                25° E <span className="text-[#A2B2AA]">/</span> 18° N<br />
                DRAG TO ROTATE · SCROLL TO ZOOM
              </div>
            </div>
            <div className="flex flex-wrap justify-between gap-2 border-t border-[#E1E8E4] px-5 py-3 font-mono text-[10px] tracking-wide text-[#647471] sm:px-6">
              <span>
                <span className="mr-2 inline-block h-1.5 w-1.5 rounded-full bg-[#34866B]" /> BASEMAP{" "}
                <b className="font-normal text-[#647471]">Natural Earth</b>
              </span>
              <span>Interactive 3D projection · source-backed layers</span>
            </div>
          </section>

          <aside className="flex flex-col gap-3">
            <section className="flex-1 rounded-3xl border border-[#E1E8E4] bg-white p-6">
              <div className="font-mono text-[10px] tracking-[.14em] text-[#647471]">
                02 / COVERAGE
              </div>
              <h2 className="mt-2 text-xl font-semibold tracking-tight">Connected picture</h2>
              <p className="mt-2 text-xs leading-5 text-[#647471]">
                What this workspace can show from your configured sources.
              </p>
              <div className="mt-5 divide-y divide-[#E1E8E4] border-y border-[#E1E8E4]">
                <div className="flex items-center gap-3 py-4">
                  <span className="rounded-xl bg-[#E7F0EC] p-2.5 text-[#176B67]">
                    <Radio size={16} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <strong className="block text-xs font-medium">Public reporting</strong>
                    <small className="mt-1 block text-[11px] text-[#647471]">
                      RSS &amp; Atom archive
                    </small>
                  </div>
                  <span className="text-[10px] text-[#34866B]">
                    {loading ? "Loading" : snapshot?.news ? "Available" : "Unavailable"}
                  </span>
                </div>
                <div className="flex items-center gap-3 py-4">
                  <span className="rounded-xl bg-[#F1F4F0] p-2.5 text-[#647471]">
                    <ShieldAlert size={16} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <strong className="block text-xs font-medium">Conflict reporting</strong>
                    <small className="mt-1 block text-[11px] text-[#647471]">
                      Sourced headlines, not verified incidents
                    </small>
                  </div>
                  <span className="font-mono text-[9px] text-[#647471]">NEWS</span>
                </div>
                <Link
                  href="/dashboard/aviation"
                  className="flex items-center gap-3 py-4 hover:bg-[#F8F9F6]"
                >
                  <span className="rounded-xl bg-[#F1F4F0] p-2.5 text-[#647471]">
                    <Plane size={16} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <strong className="block text-xs font-medium">Aircraft tracking</strong>
                    <small className="mt-1 block text-[11px] text-[#647471]">
                      {snapshot?.aviation?.positions != null
                        ? "Latest reported positions"
                        : "No position snapshot available"}
                    </small>
                  </div>
                  <span className="font-mono text-[9px] text-[#647471]">
                    {snapshot?.aviation ? "ACTIVE" : "STANDBY"}
                  </span>
                </Link>
                <div className="flex items-center gap-3 py-4">
                  <span className="rounded-xl bg-[#F1F4F0] p-2.5 text-[#647471]">
                    <Activity size={16} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <strong className="block text-xs font-medium">
                      Cyber vulnerability catalog
                    </strong>
                    <small className="mt-1 block text-[11px] text-[#647471]">
                      CISA KEV; no live attack telemetry
                    </small>
                  </div>
                  <span className="font-mono text-[9px] text-[#647471]">
                    {snapshot?.cyber?.length ? "ACTIVE" : "STANDBY"}
                  </span>
                </div>
              </div>
              <Link
                href="/dashboard/sources"
                className="mt-5 inline-flex items-center gap-2 text-xs font-medium text-[#176B67] hover:text-[#125A56]"
              >
                Explore sources <ArrowRight size={14} />
              </Link>
            </section>
            <section className="flex gap-3 rounded-3xl border border-[#E1E8E4] bg-[#F5F6F2] p-6">
              <span className="mt-0.5 text-[#176B67]">
                <Database size={16} />
              </span>
              <div>
                <strong className="text-xs font-medium text-[#125A56]">
                  Evidence before conclusions.
                </strong>
                <p className="mt-1 text-xs leading-5 text-[#647471]">
                  Reporting is publisher-supplied and is not independently verified. AI analysis
                  requires human review.
                </p>
              </div>
            </section>
          </aside>
        </div>

        <div className="mt-4 grid grid-cols-2 overflow-hidden rounded-3xl border border-[#E1E8E4] bg-white xl:grid-cols-4 [&>*]:border-[#E1E8E4] [&>*]:p-6 [&>*:nth-child(odd)]:border-r [&>*:nth-child(-n+2)]:border-b xl:[&>*:nth-child(-n+2)]:border-b-0 xl:[&>*:not(:last-child)]:border-r [&_small]:mt-1 [&_small]:block [&_small]:text-xs [&_small]:text-[#647471] [&_span]:font-mono [&_span]:text-[10px] [&_span]:tracking-wider [&_span]:text-[#647471] [&_strong]:mt-3 [&_strong]:block [&_strong]:font-display [&_strong]:text-[26px] [&_strong]:font-semibold">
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
          <Link href="/dashboard/reviews" className="transition hover:bg-[#F1F4F0]">
            <span>RESEARCH WORKFLOW</span>
            <strong className="!flex items-center justify-between !text-base">
              Human review <ArrowDownRight size={19} />
            </strong>
            <small>Inspect evidence and claims</small>
          </Link>
        </div>

        <section className="mt-3 rounded-3xl border border-[#E1E8E4] bg-white p-6 sm:p-7">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="font-mono text-[10px] tracking-[.14em] text-[#647471]">
                03 / CYBER EXPOSURE
              </div>
              <h2 className="mt-2 text-xl font-semibold tracking-tight">
                Known exploited vulnerabilities
              </h2>
              <p className="mt-1 text-xs leading-5 text-neutral-500">
                CISA catalog entries, not live attacks or incident locations.
              </p>
            </div>
            <Link
              href="/dashboard/sources"
              className="text-xs font-medium text-[#176B67] hover:text-[#125A56]"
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
                  className="flex items-start justify-between gap-4 py-4 text-sm font-medium text-neutral-800 hover:text-[#176B67]"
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
          className="mt-4 rounded-3xl border border-[#E1E8E4] bg-white p-6 sm:p-7"
          aria-labelledby="feed-title"
        >
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="font-mono text-[10px] tracking-[.14em] text-[#647471]">
                04 / SOURCE MONITOR
              </div>
              <h2 id="feed-title" className="mt-2 text-xl font-semibold tracking-tight">
                Latest reporting
              </h2>
              <p className="mt-1 text-xs leading-5 text-[#647471]">
                Recent items from your configured public feeds. Topic labels reflect feed
                configuration.
              </p>
            </div>
            <Link
              href="/dashboard/news"
              className="inline-flex items-center gap-2 text-xs font-medium text-[#176B67] hover:text-[#125A56]"
            >
              Open news monitor <ArrowRight size={15} />
            </Link>
          </div>
          <div
            className="mt-5 flex flex-wrap items-center gap-2 border-b border-[#E1E8E4] pb-4"
            aria-label="Filter reporting by topic"
          >
            {filters.map((filter) => (
              <button
                type="button"
                key={filter.label}
                aria-pressed={topic === filter.topic}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${topic === filter.topic ? "bg-[#176B67] text-white" : "text-[#647471] hover:bg-[#E7F0EC] hover:text-[#176B67]"}`}
                onClick={() => setTopic(filter.topic)}
              >
                {filter.label}
              </button>
            ))}
            <span className="ml-auto text-[11px] text-[#647471]">
              Filtering the latest 50 items
            </span>
          </div>
          {loading && !snapshot ? (
            <p className="py-10 text-sm text-[#647471]" role="status">
              Loading reporting…
            </p>
          ) : !snapshot?.news ? (
            <p className="py-10 text-sm text-[#647471]">
              Reporting is unavailable. Refresh to try again.
            </p>
          ) : items.length === 0 ? (
            <p className="py-10 text-sm text-[#647471]">
              No matching items in the latest reporting. Add or sync feeds in{" "}
              <Link href="/dashboard/sources" className="underline">
                Sources
              </Link>
              .
            </p>
          ) : (
            <div className="grid gap-x-6 md:grid-cols-2 xl:grid-cols-3">
              {items.slice(0, 6).map((item) => (
                <article key={item.id} className="border-b border-[#E1E8E4] py-5">
                  <div className="flex justify-between gap-2 text-[11px] text-[#647471]">
                    <span>{item.publisher || item.source_name}</span>
                    <span className="shrink-0">{dateLabel(item.published_at)}</span>
                  </div>
                  <a
                    className="mt-3 flex items-start justify-between gap-2 text-sm font-medium leading-6 text-[#172B32] hover:text-[#176B67]"
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {item.title} <ExternalLink className="mt-1 shrink-0 text-[#82918A]" size={14} />
                  </a>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {item.topics.length ? (
                      item.topics.map((tag) => (
                        <span
                          className="rounded-full border border-[#E1E8E4] bg-[#F8F9F6] px-2.5 py-0.5 font-mono text-[10px] text-[#647471]"
                          key={tag}
                        >
                          {tag}
                        </span>
                      ))
                    ) : (
                      <span className="rounded-full border border-[#E1E8E4] bg-[#F8F9F6] px-2.5 py-0.5 font-mono text-[10px] text-[#647471]">
                        {item.category}
                      </span>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
        <div className="flex flex-wrap justify-between gap-2 py-6 font-mono text-[10px] tracking-wider text-[#647471]">
          <span>
            POLITYRA ATLAS <b className="text-[#A2B2AA]">/</b> RESEARCH WORKSPACE
          </span>
          <span>Public information. Human judgment.</span>
        </div>
      </div>
    </div>
  );
}
