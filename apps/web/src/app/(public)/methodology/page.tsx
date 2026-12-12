
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Check,
  CircleHelp,
  Database,
  FileCheck2,
  GitBranch,
  Scale,
  ShieldAlert,
  Search,
  Workflow,
} from "lucide-react";
import Navbar from "@/components/navigation/Navbar";
import Footer from "@/components/navigation/Footer";
import HeroBackground from "@/components/landing/HeroBackground";
import { createPageMetadata, REPO_URL } from "@/lib/site";

export const metadata = createPageMetadata({
  title: "Polityra Atlas — Research Methodology and Standards",
  description:
    "Explore Polityra Atlas’ working principles for documenting public sources, explaining methods and assumptions, representing uncertainty, and communicating research limitations.",
  path: "/methodology",
});

const steps = [
  {
    icon: CircleHelp,
    number: "01",
    title: "Define the question",
    text: "Establish the subject, scope, timeframe, and intended use before choosing a research method.",
  },
  {
    icon: Database,
    number: "02",
    title: "Document the evidence",
    text: "Record the source, coverage, definitions, retrieval date, and any known data gaps.",
  },
  {
    icon: GitBranch,
    number: "03",
    title: "Make the method reproducible",
    text: "Describe transformations, calculations, scenario assumptions, and relevant code or data.",
  },
  {
    icon: FileCheck2,
    number: "04",
    title: "Review and communicate",
    text: "Check outputs, preserve uncertainty, explain caveats, and make independent scrutiny possible.",
  },
];

const standards = [
  {
    icon: BookOpen,
    number: "01",
    title: "Source context",
    text: "Primary records, official statistics, research, and reporting have different strengths. Provenance and context matter more than a simple source count.",
  },
  {
    icon: Scale,
    number: "02",
    title: "Fair interpretation",
    text: "Separate source claims from analysis. Represent meaningful disagreement and avoid presenting one interpretation as settled fact.",
  },
  {
    icon: ShieldAlert,
    number: "03",
    title: "Responsible use",
    text: "Public information can still be sensitive or misused. Minimize unnecessary data and avoid publishing operationally harmful detail.",
  },
];

const principles = [
  "Source provenance should be documented.",
  "Assumptions should be explicit.",
  "Estimates should not be presented as facts.",
  "Scenarios should not be confused with predictions.",
  "Limitations should be visible alongside results.",
];

export default function MethodologyPage() {
  return (
    <div className="min-h-screen bg-white text-neutral-950">
      <Navbar />

      <main>
        {/* Hero */}
        <section className="relative -mt-16 isolate overflow-hidden">
          <HeroBackground />
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 -z-10 h-1/4 bg-gradient-to-b from-transparent to-white"
          />

          <div className="mx-auto flex min-h-[680px] max-w-7xl flex-col items-center px-6 pb-32 pt-44 text-center sm:min-h-[760px] sm:pt-52">
            <span className="animate-fade-up inline-flex items-center gap-2 rounded-full border border-black/10 bg-white/70 px-4 py-2 text-xs font-medium text-neutral-600 backdrop-blur-md">
              <span className="h-1.5 w-1.5 rounded-full bg-[#176B67]" />
              Research methodology
            </span>

            <h1 className="animate-fade-up mt-8 max-w-4xl text-[2.8rem] font-semibold leading-[1.04] tracking-[-0.045em] sm:text-6xl lg:text-7xl">
              Show the work.
              <br />
              <span className="text-neutral-400">Keep the uncertainty.</span>
            </h1>

            <p className="animate-fade-up mt-7 max-w-2xl text-base leading-7 text-neutral-600 sm:text-lg sm:leading-8 [animation-delay:80ms]">
              A transparent approach to public evidence, reproducible analysis,
              and responsible interpretation. These are the working principles
              Atlas aims to follow as the project develops.
            </p>

            <div className="animate-fade-up mt-10 flex flex-wrap justify-center gap-3 [animation-delay:160ms]">
              <a
                href={`${REPO_URL}/tree/main/research/methodology`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-neutral-950 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-neutral-800"
              >
                Browse research methods
                <ArrowRight className="h-4 w-4" />
              </a>

              <Link
                href="/research"
                className="inline-flex items-center gap-2 rounded-full border border-black/10 bg-white/70 px-6 py-3.5 text-sm font-semibold text-neutral-900 backdrop-blur-md transition hover:bg-white"
              >
                Explore research areas
              </Link>
            </div>

            <div className="mt-20 grid w-full max-w-3xl grid-cols-2 gap-3 sm:grid-cols-3">
              {[
                { label: "Evidence", value: "Documented" },
                { label: "Methods", value: "Reproducible" },
                { label: "Conclusions", value: "Qualified" },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-2xl border border-black/[0.07] bg-white/65 p-4 text-left backdrop-blur-md"
                >
                  <p className="text-xs text-neutral-500">{item.label}</p>
                  <p className="mt-2 text-sm font-semibold">{item.value}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Research workflow */}
        <section className="py-24 sm:py-32">
          <div className="mx-auto max-w-7xl px-6 lg:px-8">
            <div className="mx-auto max-w-3xl text-center">
              <p className="text-sm font-medium text-[#176B67]">
                Research workflow
              </p>
              <h2 className="mt-5 text-3xl font-semibold tracking-[-0.035em] sm:text-5xl">
                From a question to
                <span className="text-neutral-400"> an inspectable result.</span>
              </h2>
              <p className="mx-auto mt-6 max-w-2xl text-base leading-8 text-neutral-600">
                Each stage should leave a clear record. The goal is to make the
                reasoning between a question and a conclusion understandable
                and open to review.
              </p>
            </div>

            <div className="mt-16 grid gap-4 md:grid-cols-4">
              {steps.map(({ icon: Icon, number, title, text }, index) => (
                <article
                  key={number}
                  className={`relative flex min-h-[300px] flex-col rounded-3xl border p-7 ${
                    index === 1
                      ? "border-[#dce9e5] bg-[#edf4f1]"
                      : "border-black/[0.07] bg-neutral-50"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white shadow-sm">
                      <Icon className="h-5 w-5 text-[#176B67]" />
                    </div>
                    <span className="font-mono text-xs text-neutral-400">
                      {number}
                    </span>
                  </div>

                  <div className="mt-auto pt-12">
                    <h3 className="text-lg font-semibold tracking-tight">
                      {title}
                    </h3>
                    <p className="mt-3 text-sm leading-7 text-neutral-600">
                      {text}
                    </p>
                  </div>
                </article>
              ))}
            </div>

            <div className="mt-8 flex items-center justify-center gap-2 text-xs text-neutral-400">
              <Workflow className="h-4 w-4" />
              <span>A working framework, not a claim of full implementation.</span>
            </div>
          </div>
        </section>

        {/* Standards */}
        <section className="border-y border-black/[0.07] bg-neutral-50 py-24 sm:py-32">
          <div className="mx-auto max-w-7xl px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-sm font-medium text-[#176B67]">
                Research standards
              </p>
              <h2 className="mt-5 text-3xl font-semibold tracking-[-0.035em] sm:text-5xl">
                Good analysis is clear about what it knows.
              </h2>
              <p className="mt-5 max-w-xl text-base leading-7 text-neutral-600">
                Reliable research requires more than collecting information.
                It requires context, careful interpretation, and responsible
                communication.
              </p>
            </div>

            <div className="mt-12 grid gap-4 md:grid-cols-3">
              {standards.map(({ icon: Icon, number, title, text }) => (
                <article
                  key={number}
                  className="flex min-h-[280px] flex-col rounded-3xl border border-black/[0.07] bg-white p-7 sm:p-8"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#edf4f1]">
                      <Icon className="h-5 w-5 text-[#176B67]" />
                    </div>
                    <span className="font-mono text-xs text-neutral-400">
                      {number}
                    </span>
                  </div>

                  <div className="mt-auto pt-12">
                    <h3 className="text-xl font-semibold tracking-tight">
                      {title}
                    </h3>
                    <p className="mt-3 text-sm leading-7 text-neutral-600">
                      {text}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Principles dark section */}
        <section className="bg-neutral-950 py-24 text-white sm:py-32">
          <div className="mx-auto grid max-w-7xl items-center gap-14 px-6 lg:grid-cols-2 lg:px-8">
            <div>
              <p className="text-sm font-medium text-[#8bd0c0]">
                Analytical integrity
              </p>

              <h2 className="mt-5 max-w-xl text-3xl font-semibold leading-tight tracking-[-0.035em] sm:text-5xl">
                Confidence should
                <span className="text-white/40"> follow evidence.</span>
              </h2>

              <p className="mt-6 max-w-lg text-base leading-8 text-white/60">
                The way information is presented matters. Research should make
                distinctions between what is known, what is estimated, and what
                remains uncertain.
              </p>
            </div>

            <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-6 sm:p-8">
              <div className="flex items-center gap-3 border-b border-white/10 pb-5">
                <Check className="h-5 w-5 text-[#8bd0c0]" />
                <span className="text-sm font-semibold">
                  Working principles
                </span>
              </div>

              <ul className="mt-6 space-y-4">
                {principles.map((principle) => (
                  <li
                    key={principle}
                    className="flex items-start gap-3 text-sm leading-6 text-white/75"
                  >
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#8bd0c0]/15">
                      <Check className="h-3 w-3 text-[#8bd0c0]" />
                    </span>
                    {principle}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Example */}
        <section className="py-24 sm:py-32">
          <div className="mx-auto max-w-7xl px-6 lg:px-8">
            <div className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:items-center">
              <div>
                <p className="text-sm font-medium text-[#176B67]">
                  Applied example
                </p>
                <h2 className="mt-5 text-3xl font-semibold tracking-[-0.035em] sm:text-5xl">
                  Not every output is a forecast.
                </h2>
                <p className="mt-5 max-w-md text-base leading-8 text-neutral-600">
                  A practical example of how data, calculations, and
                  assumptions should be presented together.
                </p>
              </div>

              <div className="rounded-3xl border border-black/[0.07] bg-neutral-50 p-7 sm:p-10">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#edf4f1]">
                    <Database className="h-5 w-5 text-[#176B67]" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold">
                      Finland fiscal-balance prototype
                    </p>
                    <p className="mt-1 text-xs text-neutral-500">
                      Research implementation
                    </p>
                  </div>
                </div>

                <p className="mt-7 text-sm leading-7 text-neutral-600">
                  The Finland fiscal-balance work pairs a dated Eurostat data
                  snapshot with a deterministic debt-ratio calculation and
                  bounded scenarios. Scenario paths are illustrative, not
                  predictions or policy recommendations. They omit real-world
                  effects that would require additional data and expert review.
                </p>

                <Link
                  href="/dashboard/economy"
                  className="mt-8 inline-flex items-center gap-2 rounded-full bg-neutral-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-neutral-800"
                >
                  View fiscal prototype
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Limitations */}
        <section className="px-6 pb-24 sm:pb-32 lg:px-8">
          <div className="mx-auto max-w-7xl overflow-hidden rounded-[2rem] border border-[#dce9e5] bg-[#edf4f1] p-8 sm:p-12">
            <div className="grid gap-10 lg:grid-cols-[1fr_auto] lg:items-center">
              <div>
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white">
                  <Search className="h-5 w-5 text-[#176B67]" />
                </div>

                <p className="mt-7 text-sm font-medium text-[#176B67]">
                  Limitations and review
                </p>

                <h2 className="mt-4 max-w-2xl text-3xl font-semibold tracking-[-0.035em] sm:text-4xl">
                  Transparency does not guarantee correctness.
                </h2>

                <p className="mt-5 max-w-2xl text-sm leading-7 text-neutral-600">
                  Sources may be incomplete, methods may be unsuitable, and
                  results may be wrong. Independent domain review and human
                  judgment remain essential. The platform cannot substitute
                  for either.
                </p>
              </div>

              <a
                href={`${REPO_URL}/tree/main/docs`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-neutral-950 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-neutral-800"
              >
                Project documentation
                <ArrowRight className="h-4 w-4" />
              </a>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
