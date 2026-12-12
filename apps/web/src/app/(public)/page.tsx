
import Link from "next/link";
import { connection } from "next/server";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Check,
  Database,
  GitBranch,
  Globe2,
  HeartHandshake,
  Lightbulb,
  Shield,
  ShieldCheck,
  TrendingUp,
  Users,
  Layers3,
  Network,
  FileSearch,
  ChartNoAxesCombined,
} from "lucide-react";

import { createPageMetadata, REPO_URL } from "@/lib/site";
import Navbar from "@/components/navigation/Navbar";
import Footer from "@/components/navigation/Footer";
import { AtlasLogo } from "@/components/brand/AtlasLogo";

export const metadata = createPageMetadata({
  title: "Polityra Atlas — Open Research & Strategic Analysis",
  description:
    "Explore Polityra Atlas, an open-source research platform for economics, geopolitics, security, and resilience.",
  path: "/",
});

export const instant = false;

const researchAreas = [
  {
    icon: TrendingUp,
    number: "01",
    title: "Economics",
    description:
      "Public finance, macroeconomic indicators, trade, and fiscal scenarios.",
    href: "/dashboard/economy",
    status: "Prototype available",
    color: "bg-[#176B67]",
    tint: "bg-[#E7F0EC]",
  },
  {
    icon: Globe2,
    number: "02",
    title: "Geopolitics",
    description:
      "International relationships, developments, and competing perspectives.",
    href: "/dashboard/geopolitics",
    status: "Research area",
    color: "bg-[#6688A0]",
    tint: "bg-[#EAF0F4]",
  },
  {
    icon: Shield,
    number: "03",
    title: "Security",
    description:
      "Public-source context for security and cyber developments.",
    href: "/dashboard/news",
    status: "Monitor available",
    color: "bg-[#B28B52]",
    tint: "bg-[#F8F0E2]",
  },
  {
    icon: Activity,
    number: "04",
    title: "Resilience",
    description:
      "How interconnected systems respond to disruption and change.",
    href: "/dashboard/resilience",
    status: "Research area",
    color: "bg-[#82918A]",
    tint: "bg-[#EDF0ED]",
  },
];

const principles = [
  {
    icon: Database,
    title: "Trace every input",
    text: "Sources, retrieval dates, and data definitions stay beside the analysis.",
  },
  {
    icon: Lightbulb,
    title: "Show the assumptions",
    text: "Separate observed data from estimates, scenarios, and interpretations.",
  },
  {
    icon: HeartHandshake,
    title: "Keep people accountable",
    text: "Tools inform decisions. Responsibility remains with people.",
  },
];

const workflow = [
  {
    number: "01",
    icon: Lightbulb,
    title: "Frame the question",
    text: "Define the scope, timeframe, and context behind the research.",
  },
  {
    number: "02",
    icon: Database,
    title: "Trace the evidence",
    text: "Record sources, coverage, definitions, and retrieval context.",
  },
  {
    number: "03",
    icon: BarChart3,
    title: "Inspect the analysis",
    text: "Distinguish observations from assumptions and scenario outputs.",
  },
  {
    number: "04",
    icon: Users,
    title: "Invite scrutiny",
    text: "Make limitations visible and allow others to challenge the results.",
  },
];

function Container({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`mx-auto w-full max-w-7xl px-6 lg:px-8 ${className}`}>
      {children}
    </div>
  );
}

function SectionHeading({
  eyebrow,
  title,
  description,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
}) {
  return (
    <div className="max-w-2xl">
      {eyebrow && (
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#82918A]">
          {eyebrow}
        </p>
      )}
      <h2 className="mt-4 font-display text-3xl font-semibold leading-tight tracking-[-0.035em] text-[#172B32] sm:text-4xl">
        {title}
      </h2>
      {description && (
        <p className="mt-4 max-w-xl text-[15px] leading-7 text-[#647471]">
          {description}
        </p>
      )}
    </div>
  );
}

function Hero() {
  return (
    <section className="relative -mt-16 isolate overflow-hidden">
      <div
        aria-hidden
        className="hero-atmosphere animate-drift absolute -inset-x-[5%] inset-y-0 -z-10"
      />

      <div
        aria-hidden
        className="absolute inset-x-0 bottom-0 -z-10 h-1/5 bg-gradient-to-b from-transparent to-[#F5F6F2]"
      />

      <Container className="flex min-h-[720px] flex-col items-center pb-24 pt-40 text-center sm:min-h-[800px] sm:pt-48">
        <div className="inline-flex items-center gap-2 rounded-full border border-[#176B67]/15 bg-white/70 px-4 py-2 backdrop-blur">
          <span className="h-2 w-2 rounded-full bg-[#176B67]" />
          <span className="font-mono text-[10px] uppercase tracking-[0.17em] text-[#435A58]">
            Independent open research platform
          </span>
        </div>

        <h1 className="mt-8 max-w-4xl font-display text-[2.8rem] font-semibold leading-[1.02] tracking-[-0.05em] text-[#172B32] sm:text-7xl lg:text-[5.5rem]">
          Understand a world
          <br />
          <span className="text-[#176B67]">in motion.</span>
        </h1>

        <p className="mt-6 max-w-xl text-base leading-7 text-[#647471] sm:text-lg">
          Explore economics, geopolitics, security, and resilience
          through transparent research, public sources, and
          evidence-led analysis.
        </p>

        <div className="mt-9 flex flex-wrap justify-center gap-3">
          <a
            href={REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full bg-[#176B67] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#125A56]"
          >
            <GitBranch className="h-4 w-4" />
            Explore Atlas
          </a>

          <Link
            href="/research"
            className="inline-flex items-center gap-2 rounded-full border border-[#B8CEC7] bg-white/70 px-6 py-3 text-sm font-semibold text-[#172B32] transition hover:bg-[#E7F0EC]"
          >
            Explore research
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-20 w-full max-w-5xl">
          <ResearchPreview />
        </div>
      </Container>
    </section>
  );
}

function ResearchPreview() {
  return (
    <div className="overflow-hidden rounded-3xl border border-[#DCE5DF] bg-white/90 p-4 text-left shadow-[0_25px_80px_rgba(23,43,50,0.09)] backdrop-blur-xl sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E8EEEA] pb-4">
        <div className="flex items-center gap-3">
          <AtlasLogo markClassName="h-8 w-8" />
          <div>
            <p className="text-[10px] text-[#82918A]">
              Research workspace
            </p>
          </div>
        </div>

        <span className="rounded-full border border-[#176B67]/15 bg-[#E7F0EC] px-3 py-1.5 font-mono text-[9px] uppercase tracking-wider text-[#176B67]">
          Overview / 001
        </span>
      </div>

      <div className="grid gap-3 py-4 lg:grid-cols-5">
        <div className="rounded-2xl border border-[#E8EEEA] bg-[#F8FAF7] p-5 lg:col-span-3">
          <div className="flex items-center justify-between">
            <p className="font-mono text-[10px] uppercase tracking-widest text-[#82918A]">
              Research overview
            </p>
            <ChartNoAxesCombined className="h-4 w-4 text-[#176B67]" />
          </div>

          <h3 className="mt-4 text-xl font-semibold tracking-tight text-[#172B32]">
            Connected global systems
          </h3>

          <p className="mt-2 max-w-md text-xs leading-5 text-[#647471]">
            Examine relationships between public indicators,
            economic developments, and international events.
          </p>

          <div className="mt-8 flex h-28 items-end gap-2 border-b border-[#DCE5DF] pb-2">
            {[35, 48, 42, 65, 53, 78, 60, 88, 72, 96, 80, 100].map(
              (height, i) => (
                <div
                  key={i}
                  className="flex-1 rounded-t-sm bg-[#176B67]/60"
                  style={{ height: `${height}%` }}
                />
              )
            )}
          </div>

          <p className="mt-3 font-mono text-[9px] text-[#82918A]">
            ILLUSTRATIVE VISUALIZATION · NOT LIVE DATA
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:col-span-2 lg:grid-cols-1">
          {researchAreas.map((area) => (
            <Link
              key={area.title}
              href={area.href}
              className="flex items-center gap-3 rounded-2xl border border-[#E8EEEA] bg-white p-3.5 transition hover:border-[#B8CEC7] hover:bg-[#F8FAF7]"
            >
              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${area.tint}`}>
                <area.icon className="h-4 w-4 text-[#176B67]" />
              </span>

              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#172B32]">
                  {area.title}
                </p>
                <p className="mt-0.5 truncate text-[10px] text-[#82918A]">
                  {area.status}
                </p>
              </div>

              <ArrowRight className="ml-auto h-3.5 w-3.5 shrink-0 text-[#82918A]" />
            </Link>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E8EEEA] pt-4">
        <span className="font-mono text-[9px] uppercase tracking-widest text-[#82918A]">
          Open source · Evidence-led · Human accountable
        </span>
        <Link
          href="/methodology"
          className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#176B67]"
        >
          Inspect methodology <ArrowUpRight className="h-3 w-3" />
        </Link>
      </div>
    </div>
  );
}

function Intro() {
  return (
    <section className="py-24 sm:py-32">
      <Container>
        <div className="text-center">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#82918A]">
            One platform
          </p>

          <h2 className="mt-5 font-display text-3xl font-semibold tracking-[-0.04em] text-[#172B32] sm:text-5xl">
            Research without the black box.
          </h2>

          <p className="mx-auto mt-5 max-w-xl text-[15px] leading-7 text-[#647471]">
            A connected research environment built around transparency,
            reproducibility, and a clear distinction between evidence and interpretation.
          </p>
        </div>

        <div className="mt-14 grid gap-4 md:grid-cols-3">
          {[
            {
              icon: Database,
              title: "Open by design",
              text: "Code, methods, sources, and assumptions are inspectable.",
            },
            {
              icon: FileSearch,
              title: "Evidence-led",
              text: "Public sources and traceable data ground the work.",
            },
            {
              icon: HeartHandshake,
              title: "Human accountable",
              text: "Analysis supports decisions. It never makes them.",
            },
          ].map((item, index) => (
            <div
              key={item.title}
              className="rounded-3xl border border-[#E1E8E4] bg-white p-7 transition hover:-translate-y-1 hover:shadow-lg hover:shadow-[#172B32]/[0.04]"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#E7F0EC] text-[#176B67]">
                <item.icon className="h-5 w-5" />
              </div>

              <p className="mt-7 font-mono text-[10px] uppercase tracking-widest text-[#A2B2AA]">
                0{index + 1} / Principle
              </p>

              <h3 className="mt-2 text-lg font-semibold text-[#172B32]">
                {item.title}
              </h3>

              <p className="mt-2 text-sm leading-6 text-[#647471]">
                {item.text}
              </p>
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
}

function Tile({
  title,
  text,
  children,
  className = "",
  tone = "light",
}: {
  title: string;
  text: string;
  children?: React.ReactNode;
  className?: string;
  tone?: "light" | "green" | "dark";
}) {
  const tones = {
    light: "border-[#E1E8E4] bg-white text-[#172B32]",
    green: "border-[#D4E5DC] bg-[#E7F0EC] text-[#172B32]",
    dark: "border-[#304C4B] bg-[#172B32] text-white",
  };

  return (
    <div className={`flex flex-col overflow-hidden rounded-3xl border p-7 sm:p-8 ${tones[tone]} ${className}`}>
      <h3 className="text-xl font-semibold tracking-tight">{title}</h3>
      <p className={`mt-2 max-w-md text-sm leading-6 ${tone === "dark" ? "text-white/60" : "text-[#647471]"}`}>
        {text}
      </p>
      {children && <div className="mt-7 flex-1">{children}</div>}
    </div>
  );
}

function Capabilities() {
  return (
    <section id="research" className="pb-24 sm:pb-32">
      <Container>
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <SectionHeading
            eyebrow="Research domains"
            title="Explore the systems that shape our world."
            description="Four connected areas of research, each with its own questions, data, and analytical methods."
          />

          <Link
            href="/research"
            className="inline-flex shrink-0 items-center gap-2 text-sm font-semibold text-[#176B67] hover:text-[#125A56]"
          >
            All research areas <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-12 grid gap-4 lg:grid-cols-6">
          <Tile
            className="lg:col-span-4"
            title="Economics and public finance"
            text="Explore public indicators, fiscal developments, and transparent economic scenarios."
          >
            <div className="rounded-2xl border border-[#E1E8E4] bg-[#F8FAF7] p-4 sm:p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-[#82918A]">
                    Fiscal research
                  </p>
                  <p className="mt-1 text-lg font-semibold text-[#172B32]">
                    Finland · Public finance
                  </p>
                </div>
                <span className="rounded-full bg-[#E7F0EC] px-3 py-1 text-[10px] font-medium text-[#176B67]">
                  Prototype
                </span>
              </div>

              <div className="mt-6 grid grid-cols-3 gap-2">
                {[
                  ["01", "Data inputs"],
                  ["02", "Calculations"],
                  ["03", "Scenarios"],
                ].map(([number, label]) => (
                  <div key={number} className="rounded-xl border border-[#E1E8E4] bg-white p-3">
                    <p className="font-mono text-[10px] text-[#82918A]">{number}</p>
                    <p className="mt-2 text-xs font-semibold text-[#172B32]">{label}</p>
                  </div>
                ))}
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[#E1E8E4] pt-4">
                <span className="text-[10px] text-[#82918A]">
                  Documented inputs · Illustrative scenarios
                </span>
                <Link href="/dashboard/economy" className="text-xs font-semibold text-[#176B67]">
                  Open <ArrowUpRight className="inline h-3 w-3" />
                </Link>
              </div>
            </div>
          </Tile>

          <Tile
            className="lg:col-span-2"
            tone="green"
            title="Connected perspectives"
            text="Understand how events and decisions connect across borders."
          >
            <div className="flex h-full min-h-32 items-center justify-center">
              <div className="relative flex h-36 w-36 items-center justify-center">
                <div className="absolute h-32 w-32 rounded-full border border-[#176B67]/20" />
                <div className="absolute h-24 w-24 rounded-full border border-[#176B67]/30" />
                <div className="absolute h-14 w-14 rounded-full bg-[#176B67] shadow-lg shadow-[#176B67]/20" />
                <div className="absolute left-2 top-7 h-3 w-3 rounded-full bg-[#D6A85F]" />
                <div className="absolute right-2 top-10 h-3 w-3 rounded-full bg-[#6688A0]" />
                <div className="absolute bottom-3 left-10 h-3 w-3 rounded-full bg-[#82918A]" />
                <div className="absolute bottom-5 right-7 h-3 w-3 rounded-full bg-[#176B67]" />
              </div>
            </div>
          </Tile>

          {researchAreas.slice(1).map((area) => (
            <Link
              key={area.title}
              href={area.href}
              className="group flex min-h-56 flex-col rounded-3xl border border-[#E1E8E4] bg-white p-7 transition hover:-translate-y-1 hover:border-[#B8CEC7] hover:shadow-lg hover:shadow-[#172B32]/[0.04]"
            >
              <div className="flex items-center justify-between">
                <span className={`flex h-11 w-11 items-center justify-center rounded-2xl ${area.tint}`}>
                  <area.icon className="h-5 w-5 text-[#176B67]" />
                </span>
                <span className="font-mono text-xs text-[#A2B2AA]">
                  {area.number}
                </span>
              </div>

              <h3 className="mt-7 text-lg font-semibold text-[#172B32]">
                {area.title}
              </h3>
              <p className="mt-2 text-sm leading-6 text-[#647471]">
                {area.description}
              </p>

              <div className="mt-auto flex items-center justify-between pt-6">
                <span className="text-[10px] font-medium text-[#82918A]">
                  {area.status}
                </span>
                <ArrowUpRight className="h-4 w-4 text-[#176B67] transition-transform group-hover:translate-x-1 group-hover:-translate-y-1" />
              </div>
            </Link>
          ))}
        </div>
      </Container>
    </section>
  );
}

function Workflow() {
  return (
    <section className="border-y border-[#E1E8E4] bg-[#EDF1EC] py-24 sm:py-32">
      <Container>
        <div className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <SectionHeading
              eyebrow="The methodology"
              title="From question to insight."
              description="A useful result is more than a chart. It needs documented inputs, explainable choices, and enough context for someone else to challenge it."
            />

            <Link
              href="/methodology"
              className="mt-7 inline-flex items-center gap-2 text-sm font-semibold text-[#176B67] hover:text-[#125A56]"
            >
              Explore working standards <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {workflow.map((step) => (
              <article
                key={step.number}
                className="rounded-2xl border border-[#DCE5DF] bg-white p-6"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs text-[#82918A]">
                    {step.number}
                  </span>
                  <step.icon className="h-5 w-5 text-[#176B67]" />
                </div>
                <h3 className="mt-8 text-lg font-semibold text-[#172B32]">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-6 text-[#647471]">
                  {step.text}
                </p>
              </article>
            ))}
          </div>
        </div>
      </Container>
    </section>
  );
}

function FeaturedResearch() {
  return (
    <section className="py-24 sm:py-32">
      <Container>
        <div className="grid gap-4 lg:grid-cols-5">
          <Tile
            className="lg:col-span-3"
            title="Finland's fiscal balance, made inspectable."
            text="A worked example connecting a documented Eurostat snapshot to deterministic calculations and bounded illustrative scenarios."
            tone="green"
          >
            <div className="flex flex-wrap gap-2">
              {["Eurostat data", "Debt ratio", "Baseline scenario", "Stress scenario"].map((item) => (
                <span
                  key={item}
                  className="rounded-full border border-[#176B67]/15 bg-white/70 px-3 py-1.5 text-[10px] font-medium text-[#435A58]"
                >
                  {item}
                </span>
              ))}
            </div>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/dashboard/economy"
                className="inline-flex items-center gap-2 rounded-full bg-[#176B67] px-5 py-3 text-xs font-semibold text-white transition hover:bg-[#125A56]"
              >
                Open prototype <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/methodology"
                className="inline-flex items-center gap-2 rounded-full border border-[#B8CEC7] px-5 py-3 text-xs font-semibold text-[#172B32] transition hover:bg-white"
              >
                View assumptions
              </Link>
            </div>
          </Tile>

          <Tile
            className="lg:col-span-2"
            title="Inside the analysis"
            text="A transparent research process, with each component documented."
          >
            <div className="space-y-3">
              {[
                "Sourced annual observations",
                "Transparent calculations",
                "Baseline and stress scenarios",
                "Documented limitations",
              ].map((item) => (
                <div key={item} className="flex items-center gap-3 border-b border-[#E8EEEA] pb-3 text-sm text-[#435A58]">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#E7F0EC] text-[#176B67]">
                    <Check className="h-3 w-3" />
                  </span>
                  {item}
                </div>
              ))}
            </div>
          </Tile>
        </div>
      </Container>
    </section>
  );
}

function Principles() {
  return (
    <section className="pb-24 sm:pb-32">
      <Container>
        <SectionHeading
          eyebrow="Our principles"
          title="Trust is built into the work."
          description="Transparency is not an extra feature. It is part of how research should be presented."
        />

        <div className="mt-12 grid gap-4 md:grid-cols-3">
          {principles.map((principle) => (
            <article
              key={principle.title}
              className="rounded-3xl border border-[#E1E8E4] bg-white p-7"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#E7F0EC] text-[#176B67]">
                <principle.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-7 text-lg font-semibold text-[#172B32]">
                {principle.title}
              </h3>
              <p className="mt-2 text-sm leading-6 text-[#647471]">
                {principle.text}
              </p>
            </article>
          ))}
        </div>
      </Container>
    </section>
  );
}

function Context() {
  return (
    <section className="pb-24 sm:pb-32">
      <Container>
        <div className="grid gap-8 rounded-3xl border border-[#304C4B] bg-[#172B32] p-8 text-white sm:p-10 lg:grid-cols-[0.8fr_1.2fr] lg:items-center">
          <div>
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10">
              <ShieldCheck className="h-5 w-5 text-[#D6A85F]" />
            </span>
            <p className="mt-6 font-mono text-[10px] uppercase tracking-[0.2em] text-white/45">
              Important context
            </p>
            <h2 className="mt-3 max-w-sm text-3xl font-semibold leading-tight tracking-tight">
              A tool for inquiry, not authority.
            </h2>
          </div>

          <div className="space-y-4 text-sm leading-7 text-white/65">
            <p>
              Polityra Atlas is an independent early-stage project—not an
              official government system, public authority, or intelligence agency.
              Research features and governance arrangements may be incomplete or experimental.
            </p>
            <p>
              Outputs can be incomplete, incorrect, or outdated. Verify sources
              independently and do not use prototypes as the sole basis for
              financial, policy, security, or operational decisions.
            </p>
            <Link
              href="/about"
              className="inline-flex items-center gap-2 font-semibold text-[#D6A85F] hover:text-[#E5C98F]"
            >
              About the project <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </Container>
    </section>
  );
}

function FinalCta() {
  return (
    <section className="hero-atmosphere-dark relative isolate overflow-hidden py-24 text-center text-white sm:py-32">
      <Container>
        <div className="mx-auto max-w-2xl">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-white/15 bg-white/[0.06]">
            <Layers3 className="h-5 w-5 text-[#D6A85F]" />
          </div>

          <p className="mt-6 font-mono text-[10px] uppercase tracking-[0.2em] text-white/45">
            Open research, together
          </p>

          <h2 className="mt-5 text-3xl font-semibold leading-tight tracking-[-0.04em] sm:text-5xl">
            Help make complex questions easier to examine.
          </h2>

          <p className="mx-auto mt-5 max-w-lg text-sm leading-7 text-white/60">
            Explore the working prototype, read the methods, or contribute
            to an open project still taking shape.
          </p>

          <div className="mt-9 flex flex-wrap justify-center gap-3">
            <Link
              href="/research"
              className="inline-flex items-center gap-2 rounded-full bg-[#D6A85F] px-6 py-3 text-sm font-semibold text-[#172B32] transition hover:bg-[#E5C98F]"
            >
              Explore research <ArrowRight className="h-4 w-4" />
            </Link>

            <a
              href={REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-white/20 px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
            >
              <GitBranch className="h-4 w-4" />
              View source
            </a>
          </div>
        </div>
      </Container>
    </section>
  );
}

export default async function HomePage() {
  await connection();

  return (
    <div className="min-h-screen overflow-x-clip bg-[#F5F6F2] text-[#172B32]">
      <Navbar />

      <main>
        <Hero />
        <Intro />
        <Capabilities />
        <Workflow />
        <FeaturedResearch />
        <Principles />
        <Context />
        <FinalCta />
      </main>

      <Footer />
    </div>
  );
}
