/* eslint-disable react/no-unescaped-entities */

import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Eye,
  GitBranch,
  Scale,
  Users,
  Check,
  ShieldCheck,
  Globe2,
} from "lucide-react";
import Navbar from "@/components/navigation/Navbar";
import Footer from "@/components/navigation/Footer";
import HeroBackground from "@/components/landing/HeroBackground";
import { createPageMetadata, REPO_URL } from "@/lib/site";

export const metadata = createPageMetadata({
  title: "About Polityra Atlas: Mission & Principles",
  description:
    "Learn about Polityra Atlas, an independent open-source research platform focused on public evidence, transparent methods, uncertainty, and human accountability.",
  path: "/about",
});

const principles = [
  {
    icon: Eye,
    number: "01",
    title: "Visible evidence",
    text: "Sources, methods, assumptions, and limitations should be easy to inspect and independently question.",
    tone: "light",
  },
  {
    icon: Scale,
    number: "02",
    title: "Honest uncertainty",
    text: "Separate facts, estimates, interpretations, and scenarios instead of presenting everything as certainty.",
    tone: "cobalt",
  },
  {
    icon: Users,
    number: "03",
    title: "Human accountability",
    text: "Technology should support people, not replace democratic institutions or professional judgment.",
    tone: "light",
  },
  {
    icon: GitBranch,
    number: "04",
    title: "Open development",
    text: "Open-source development makes it possible to review the code, question decisions, and contribute.",
    tone: "ink",
  },
];

const commitments = [
  "Publicly inspectable source code",
  "Clear documentation of research methods",
  "Separation of evidence and interpretation",
  "Transparent limitations and uncertainty",
  "Human responsibility for decisions",
];

export default function AboutPage() {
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
              About Polityra Atlas
            </span>

            <h1 className="animate-fade-up mt-8 max-w-4xl text-[2.8rem] font-semibold leading-[1.04] tracking-[-0.045em] text-neutral-950 sm:text-6xl lg:text-7xl">
              Understand the world.
              <br />
              <span className="text-neutral-400">Question the evidence.</span>
            </h1>

            <p className="animate-fade-up mt-7 max-w-2xl text-base leading-7 text-neutral-600 sm:text-lg sm:leading-8 [animation-delay:80ms]">
              An independent, open-source research project exploring how public
              information can support clearer analysis across economics,
              geopolitics, security, resilience, and governance.
            </p>

            <div className="animate-fade-up mt-10 flex flex-wrap justify-center gap-3 [animation-delay:160ms]">
              <Link
                href="/research"
                className="inline-flex items-center gap-2 rounded-full bg-neutral-950 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-neutral-800"
              >
                Explore research
                <ArrowRight className="h-4 w-4" />
              </Link>

              <a
                href={REPO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-black/10 bg-white/70 px-6 py-3.5 text-sm font-semibold text-neutral-900 backdrop-blur-md transition hover:bg-white"
              >
                <GitBranch className="h-4 w-4" />
                View source code
              </a>
            </div>

            <div className="mt-20 grid w-full max-w-3xl grid-cols-2 gap-3 sm:grid-cols-3">
              {[
                { label: "Development", value: "Open source" },
                { label: "Research approach", value: "Evidence-led" },
                { label: "Accountability", value: "Human-led" },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-2xl border border-black/[0.07] bg-white/65 p-4 text-left backdrop-blur-md"
                >
                  <p className="text-xs text-neutral-500">{item.label}</p>
                  <p className="mt-2 text-sm font-semibold text-neutral-900">
                    {item.value}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Introduction */}
        <section className="py-24 sm:py-32">
          <div className="mx-auto max-w-7xl px-6 lg:px-8">
            <div className="mx-auto max-w-3xl text-center">
              <p className="text-sm font-medium text-[#176B67]">
                Why Polityra Atlas exists
              </p>

              <h2 className="mt-5 text-3xl font-semibold leading-tight tracking-[-0.035em] text-neutral-950 sm:text-5xl">
                Complex questions deserve
                <span className="text-neutral-400"> better tools.</span>
              </h2>

              <p className="mx-auto mt-6 max-w-2xl text-base leading-8 text-neutral-600">
                Public decisions often depend on information scattered across
                datasets, research, and reporting. Atlas is an attempt to bring
                evidence and analytical context together in ways that can be
                examined, understood, and challenged.
              </p>
            </div>

            <div className="mt-16 grid gap-4 lg:grid-cols-3">
              <div className="rounded-3xl border border-black/[0.07] bg-neutral-50 p-8">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white shadow-sm">
                  <BookOpen className="h-5 w-5 text-[#176B67]" />
                </div>
                <h3 className="mt-7 text-xl font-semibold tracking-tight">
                  Understand context
                </h3>
                <p className="mt-3 text-sm leading-7 text-neutral-600">
                  Connect public information to the broader systems,
                  institutions, and events that give it meaning.
                </p>
              </div>

              <div className="rounded-3xl border border-[#dce9e5] bg-[#edf4f1] p-8">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white">
                  <Eye className="h-5 w-5 text-[#176B67]" />
                </div>
                <h3 className="mt-7 text-xl font-semibold tracking-tight">
                  Inspect the reasoning
                </h3>
                <p className="mt-3 text-sm leading-7 text-neutral-600">
                  Make it easier to understand where conclusions come from,
                  what assumptions were made, and where gaps remain.
                </p>
              </div>

              <div className="rounded-3xl border border-black/[0.07] bg-neutral-50 p-8">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white shadow-sm">
                  <Users className="h-5 w-5 text-[#176B67]" />
                </div>
                <h3 className="mt-7 text-xl font-semibold tracking-tight">
                  Support better decisions
                </h3>
                <p className="mt-3 text-sm leading-7 text-neutral-600">
                  Provide analytical context for people while keeping
                  responsibility and judgment in human hands.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Principles */}
        <section className="border-y border-black/[0.07] bg-neutral-50 py-24 sm:py-32">
          <div className="mx-auto max-w-7xl px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-sm font-medium text-[#176B67]">
                Our principles
              </p>
              <h2 className="mt-5 text-3xl font-semibold tracking-[-0.035em] sm:text-5xl">
                The foundation behind the project.
              </h2>
              <p className="mt-5 max-w-xl text-base leading-7 text-neutral-600">
                These principles guide the direction of Atlas and the standards
                we want the project to meet as it develops.
              </p>
            </div>

            <div className="mt-12 grid gap-4 sm:grid-cols-2">
              {principles.map(({ icon: Icon, number, title, text, tone }) => (
                <article
                  key={number}
                  className={`flex min-h-[260px] flex-col rounded-3xl border p-7 sm:p-9 ${
                    tone === "ink"
                      ? "border-neutral-800 bg-neutral-950 text-white"
                      : tone === "cobalt"
                        ? "border-[#dce9e5] bg-[#edf4f1]"
                        : "border-black/[0.07] bg-white"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className={`flex h-11 w-11 items-center justify-center rounded-2xl ${
                      tone === "ink" ? "bg-white/10" : "bg-white"
                    }`}>
                      <Icon className={`h-5 w-5 ${
                        tone === "ink" ? "text-[#8bd0c0]" : "text-[#176B67]"
                      }`} />
                    </div>
                    <span className={`font-mono text-xs ${
                      tone === "ink" ? "text-white/35" : "text-neutral-400"
                    }`}>
                      {number}
                    </span>
                  </div>

                  <div className="mt-auto pt-12">
                    <h3 className="text-xl font-semibold tracking-tight">
                      {title}
                    </h3>
                    <p className={`mt-3 max-w-md text-sm leading-7 ${
                      tone === "ink" ? "text-white/60" : "text-neutral-600"
                    }`}>
                      {text}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Ownership */}
        <section className="bg-neutral-950 py-24 text-white sm:py-32">
          <div className="mx-auto grid max-w-7xl items-center gap-14 px-6 lg:grid-cols-2 lg:px-8">
            <div>
              <p className="text-sm font-medium text-[#8bd0c0]">
                Open development
              </p>

              <h2 className="mt-5 max-w-xl text-3xl font-semibold leading-tight tracking-[-0.035em] sm:text-5xl">
                Built in the open.
                <br />
                <span className="text-white/40">Designed to be questioned.</span>
              </h2>

              <p className="mt-6 max-w-lg text-base leading-8 text-white/60">
                Open-source development makes it possible for others to inspect
                the implementation, understand technical decisions, identify
                problems, and contribute to improvements.
              </p>

              <a
                href={REPO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-9 inline-flex items-center gap-2 rounded-full bg-white px-6 py-3.5 text-sm font-semibold text-neutral-950 transition hover:bg-neutral-200"
              >
                Explore the repository
                <ArrowRight className="h-4 w-4" />
              </a>
            </div>

            <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-6 sm:p-8">
              <div className="flex items-center gap-3 border-b border-white/10 pb-5">
                <GitBranch className="h-5 w-5 text-[#8bd0c0]" />
                <span className="text-sm font-semibold">Project commitments</span>
              </div>

              <ul className="mt-6 space-y-4">
                {commitments.map((item) => (
                  <li key={item} className="flex items-center gap-3 text-sm text-white/75">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#8bd0c0]/15">
                      <Check className="h-3.5 w-3.5 text-[#8bd0c0]" />
                    </span>
                    {item}
                  </li>
                ))}
              </ul>

              <div className="mt-8 rounded-2xl border border-white/10 bg-black/20 p-5 font-mono text-xs leading-7 text-white/50">
                <p>$ git clone Polityra/Polityra-Atlas</p>
                <p>$ inspect the source</p>
                <p className="text-[#8bd0c0]">$ contribute to the project</p>
              </div>
            </div>
          </div>
        </section>

        {/* Status and accountability */}
        <section className="py-24 sm:py-32">
          <div className="mx-auto max-w-7xl px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-sm font-medium text-[#176B67]">
                Transparency and accountability
              </p>
              <h2 className="mt-5 text-3xl font-semibold tracking-[-0.035em] sm:text-5xl">
                Clear about what Atlas is.
                <span className="text-neutral-400"> And what it isn't.</span>
              </h2>
            </div>

            <div className="mt-12 grid gap-4 lg:grid-cols-2">
              <article className="rounded-3xl border border-black/[0.07] bg-neutral-50 p-8 sm:p-10">
                <BookOpen className="h-6 w-6 text-[#176B67]" />
                <h3 className="mt-7 text-xl font-semibold">An evolving project</h3>
                <p className="mt-3 text-sm leading-7 text-neutral-600">
                  Atlas is early-stage. The current repository includes working
                  software and a narrow fiscal-balance prototype. Broader
                  ambitions remain research directions rather than finished
                  capabilities.
                </p>
                <Link
                  href="/methodology"
                  className="mt-7 inline-flex items-center gap-2 text-sm font-semibold text-neutral-950 transition hover:text-[#176B67]"
                >
                  Read the methodology
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </article>

              <article className="rounded-3xl border border-[#dce9e5] bg-[#edf4f1] p-8 sm:p-10">
                <ShieldCheck className="h-6 w-6 text-[#176B67]" />
                <h3 className="mt-7 text-xl font-semibold">Not an official authority</h3>
                <p className="mt-3 text-sm leading-7 text-neutral-600">
                  Polityra Atlas is not a government system, public authority,
                  political party, or government commission. It does not make
                  or automate public decisions. Outputs should be independently
                  checked.
                </p>
                <a
                  href={`${REPO_URL}/blob/main/GOVERNANCE.md`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-7 inline-flex items-center gap-2 text-sm font-semibold text-neutral-950 transition hover:text-[#176B67]"
                >
                  Governance proposal
                  <ArrowRight className="h-4 w-4" />
                </a>
              </article>
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="px-6 pb-24 sm:pb-32 lg:px-8">
          <div className="mx-auto max-w-7xl overflow-hidden rounded-[2rem] bg-[#edf4f1] px-7 py-16 text-center sm:px-12 sm:py-24">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white">
              <Globe2 className="h-6 w-6 text-[#176B67]" />
            </div>
            <h2 className="mx-auto mt-7 max-w-2xl text-3xl font-semibold tracking-[-0.04em] sm:text-5xl">
              Explore the bigger picture.
            </h2>
            <p className="mx-auto mt-5 max-w-lg text-sm leading-7 text-neutral-600 sm:text-base">
              Discover the research areas, explore the available data, and
              examine how the platform approaches complex questions.
            </p>
            <Link
              href="/research"
              className="mt-9 inline-flex items-center gap-2 rounded-full bg-neutral-950 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-neutral-800"
            >
              Explore Atlas
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
