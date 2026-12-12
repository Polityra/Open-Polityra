
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Activity,
  BarChart3,
  Building2,
  Globe2,
  Ship,
  Shield,
  Database,
  GitBranch,
  Check,
} from "lucide-react";
import Navbar from "@/components/navigation/Navbar";
import Footer from "@/components/navigation/Footer";
import HeroBackground from "@/components/landing/HeroBackground";
import { createPageMetadata, REPO_URL } from "@/lib/site";

export const metadata = createPageMetadata({
  title: "Polityra Atlas Research Areas: Economics, Geopolitics & Security",
  description:
    "Explore Polityra Atlas research areas, including economics and public finance, geopolitics, security and cybersecurity, resilience, public services, and international trade.",
  path: "/research",
});

const areas = [
  {
    icon: BarChart3,
    number: "01",
    title: "Economics & public finance",
    description:
      "Explore public economic data, fiscal indicators, and transparent scenario calculations.",
    focus: ["Fiscal balance", "Public data", "Scenarios"],
    href: "/dashboard/economy",
    status: "Working prototype",
    featured: true,
  },
  {
    icon: Globe2,
    number: "02",
    title: "Geopolitics",
    description:
      "Examine international developments, institutions, and relationships through public information.",
    focus: ["International affairs", "Institutions"],
    href: "/dashboard/geopolitics",
    status: "Exploratory dashboard",
  },
  {
    icon: Shield,
    number: "03",
    title: "Security & cyber",
    description:
      "Follow configured public reporting on security topics, with publisher attribution and verification caveats.",
    focus: ["Security news", "Cybersecurity"],
    href: "/dashboard/news",
    status: "News monitor",
  },
  {
    icon: Activity,
    number: "04",
    title: "Resilience",
    description:
      "Consider how public services, infrastructure, and connected systems may respond to disruption.",
    focus: ["Infrastructure", "System resilience"],
    href: "/dashboard/resilience",
    status: "Exploratory dashboard",
  },
  {
    icon: Building2,
    number: "05",
    title: "Public services",
    description:
      "Study service capacity, access, and outcomes using documented public evidence.",
    focus: ["Service delivery", "Capacity"],
    href: `${REPO_URL}/tree/main/research/domains/public-services`,
    status: "Research scope",
    external: true,
  },
  {
    icon: Ship,
    number: "06",
    title: "International trade",
    description:
      "Explore trade patterns, supply chains, and how external shocks can affect connected economies.",
    focus: ["Trade flows", "Supply chains"],
    href: `${REPO_URL}/tree/main/research/domains`,
    status: "Research scope",
    external: true,
  },
];

const researchPrinciples = [
  {
    icon: Database,
    title: "Public evidence",
    description:
      "Work with documented public information, statistics, and research.",
  },
  {
    icon: GitBranch,
    title: "Traceable methods",
    description:
      "Make assumptions, transformations, and calculations inspectable.",
  },
  {
    icon: Check,
    title: "Clear limitations",
    description:
      "Communicate uncertainty and distinguish prototypes from established capabilities.",
  },
];

export default function ResearchPage() {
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
              Research domains
            </span>

            <h1 className="animate-fade-up mt-8 max-w-4xl text-[2.8rem] font-semibold leading-[1.04] tracking-[-0.045em] sm:text-6xl lg:text-7xl">
              Many systems.
              <br />
              <span className="text-neutral-400">One connected world.</span>
            </h1>

            <p className="animate-fade-up mt-7 max-w-2xl text-base leading-7 text-neutral-600 sm:text-lg sm:leading-8 [animation-delay:80ms]">
              Explore the systems shaping economies, international relations,
              security, and public resilience. Atlas organizes its research
              around connected public questions and documented evidence.
            </p>

            <div className="animate-fade-up mt-10 flex flex-wrap justify-center gap-3 [animation-delay:160ms]">
              <Link
                href="/methodology"
                className="inline-flex items-center gap-2 rounded-full bg-neutral-950 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-neutral-800"
              >
                Our research methodology
                <ArrowRight className="h-4 w-4" />
              </Link>

              <a
                href={`${REPO_URL}/tree/main/research/domains`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-black/10 bg-white/70 px-6 py-3.5 text-sm font-semibold text-neutral-900 backdrop-blur-md transition hover:bg-white"
              >
                Browse research notes
                <ArrowUpRight className="h-4 w-4" />
              </a>
            </div>

            <div className="mt-20 grid w-full max-w-3xl grid-cols-2 gap-3 sm:grid-cols-3">
              {[
                { label: "Research areas", value: "06 domains" },
                { label: "Approach", value: "Evidence-led" },
                { label: "Development", value: "Open source" },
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

        {/* Research areas */}
        <section className="py-24 sm:py-32">
          <div className="mx-auto max-w-7xl px-6 lg:px-8">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-sm font-medium text-[#176B67]">
                  Research landscape
                </p>
                <h2 className="mt-5 text-3xl font-semibold tracking-[-0.035em] sm:text-5xl">
                  Explore the domains.
                </h2>
                <p className="mt-5 max-w-xl text-base leading-7 text-neutral-600">
                  Six interconnected areas of research, each with a different
                  scope and level of development.
                </p>
              </div>

              <span className="mb-1 hidden rounded-full border border-black/10 px-4 py-2 text-xs font-medium text-neutral-500 sm:inline-flex">
                06 research domains
              </span>
            </div>

            <div className="mt-12 grid gap-4 lg:grid-cols-6">
              {areas.map(
                ({
                  icon: Icon,
                  number,
                  title,
                  description,
                  focus,
                  href,
                  status,
                  external,
                  featured,
                }) => {
                  const content = (
                    <>
                      <div className="flex items-start justify-between">
                        <div
                          className={`flex h-12 w-12 items-center justify-center rounded-2xl ${
                            featured
                              ? "bg-white/15"
                              : "bg-[#edf4f1]"
                          }`}
                        >
                          <Icon
                            className={`h-5 w-5 ${
                              featured ? "text-white" : "text-[#176B67]"
                            }`}
                          />
                        </div>

                        <span
                          className={`font-mono text-xs ${
                            featured ? "text-white/40" : "text-neutral-400"
                          }`}
                        >
                          {number}
                        </span>
                      </div>

                      <div className="mt-auto pt-12">
                        <h3
                          className={`text-xl font-semibold tracking-tight ${
                            featured ? "text-white" : "text-neutral-950"
                          }`}
                        >
                          {title}
                        </h3>

                        <p
                          className={`mt-3 text-sm leading-7 ${
                            featured ? "text-white/65" : "text-neutral-600"
                          }`}
                        >
                          {description}
                        </p>

                        <div className="mt-6 flex flex-wrap gap-2">
                          {focus.map((tag) => (
                            <span
                              key={tag}
                              className={`rounded-full border px-3 py-1 text-[11px] ${
                                featured
                                  ? "border-white/15 bg-white/[0.06] text-white/70"
                                  : "border-black/[0.07] bg-white/60 text-neutral-600"
                              }`}
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div
                        className={`mt-8 flex items-center justify-between border-t pt-5 ${
                          featured ? "border-white/15" : "border-black/[0.08]"
                        }`}
                      >
                        <span
                          className={`text-xs font-medium ${
                            featured ? "text-white/65" : "text-neutral-500"
                          }`}
                        >
                          {status}
                        </span>

                        <span
                          className={`flex h-9 w-9 items-center justify-center rounded-full ${
                            featured
                              ? "bg-white text-neutral-950"
                              : "bg-neutral-950 text-white"
                          }`}
                        >
                          {external ? (
                            <ArrowUpRight className="h-4 w-4" />
                          ) : (
                            <ArrowRight className="h-4 w-4" />
                          )}
                        </span>
                      </div>
                    </>
                  );

                  const className = `group flex min-h-[340px] flex-col overflow-hidden rounded-3xl border p-7 transition duration-300 sm:p-8 ${
                    featured
                      ? "border-neutral-950 bg-neutral-950 lg:col-span-4 lg:min-h-[380px]"
                      : "border-black/[0.07] bg-neutral-50 hover:border-[#c5d9d2] hover:bg-[#f5f8f6] lg:col-span-2"
                  }`;

                  return external ? (
                    <a
                      key={number}
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={className}
                    >
                      {content}
                    </a>
                  ) : (
                    <Link key={number} href={href} className={className}>
                      {content}
                    </Link>
                  );
                },
              )}
            </div>
          </div>
        </section>

        {/* Research approach */}
        <section className="border-y border-black/[0.07] bg-neutral-50 py-24 sm:py-32">
          <div className="mx-auto max-w-7xl px-6 lg:px-8">
            <div className="mx-auto max-w-3xl text-center">
              <p className="text-sm font-medium text-[#176B67]">
                How the domains connect
              </p>

              <h2 className="mt-5 text-3xl font-semibold tracking-[-0.035em] sm:text-5xl">
                Different perspectives.
                <span className="text-neutral-400"> Shared evidence.</span>
              </h2>

              <p className="mx-auto mt-6 max-w-2xl text-base leading-8 text-neutral-600">
                Economic, political, security, and infrastructure systems
                influence one another. Studying them together can provide
                useful context that isolated indicators may miss.
              </p>
            </div>

            <div className="mt-14 grid gap-4 md:grid-cols-3">
              {researchPrinciples.map(({ icon: Icon, title, description }) => (
                <article
                  key={title}
                  className="rounded-3xl border border-black/[0.07] bg-white p-8"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#edf4f1]">
                    <Icon className="h-5 w-5 text-[#176B67]" />
                  </div>

                  <h3 className="mt-7 text-lg font-semibold tracking-tight">
                    {title}
                  </h3>

                  <p className="mt-3 text-sm leading-7 text-neutral-600">
                    {description}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Status and maturity */}
        <section className="bg-neutral-950 py-24 text-white sm:py-32">
          <div className="mx-auto grid max-w-7xl items-center gap-14 px-6 lg:grid-cols-2 lg:px-8">
            <div>
              <p className="text-sm font-medium text-[#8bd0c0]">
                Project maturity
              </p>

              <h2 className="mt-5 max-w-xl text-3xl font-semibold leading-tight tracking-[-0.035em] sm:text-5xl">
                Scope is not the same as
                <span className="text-white/40"> capability.</span>
              </h2>

              <p className="mt-6 max-w-lg text-base leading-8 text-white/60">
                Atlas is actively developing its research tools. Some domains
                have working interfaces, while others are research directions
                that still require data, methods, and implementation.
              </p>

              <Link
                href="/methodology"
                className="mt-9 inline-flex items-center gap-2 rounded-full bg-white px-6 py-3.5 text-sm font-semibold text-neutral-950 transition hover:bg-neutral-200"
              >
                Read our methodology
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-6 sm:p-8">
              <div className="flex items-center justify-between border-b border-white/10 pb-5">
                <span className="text-sm font-semibold">
                  Current development status
                </span>
                <span className="rounded-full bg-[#8bd0c0]/10 px-3 py-1 text-xs font-medium text-[#8bd0c0]">
                  Early stage
                </span>
              </div>

              <div className="mt-6 space-y-5">
                {[
                  {
                    name: "Economics & public finance",
                    status: "Working prototype",
                    width: "w-full",
                  },
                  {
                    name: "Security & cyber",
                    status: "News monitor",
                    width: "w-3/4",
                  },
                  {
                    name: "Geopolitics",
                    status: "Exploratory",
                    width: "w-2/3",
                  },
                  {
                    name: "Resilience",
                    status: "Exploratory",
                    width: "w-2/3",
                  },
                  {
                    name: "Public services & trade",
                    status: "Research scope",
                    width: "w-1/3",
                  },
                ].map((item) => (
                  <div key={item.name}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-medium text-white/85">
                        {item.name}
                      </span>
                      <span className="text-xs text-white/40">
                        {item.status}
                      </span>
                    </div>

                    <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
                      <div
                        className={`h-full rounded-full bg-[#8bd0c0] ${item.width}`}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <p className="mt-7 text-xs leading-6 text-white/40">
                Status labels describe the current project scope. They are not
                quantitative completion measurements.
              </p>
            </div>
          </div>
        </section>

        {/* Disclaimer */}
        <section className="py-24 sm:py-32">
          <div className="mx-auto max-w-7xl px-6 lg:px-8">
            <div className="grid gap-10 rounded-[2rem] border border-[#dce9e5] bg-[#edf4f1] p-8 sm:p-12 lg:grid-cols-[1fr_auto] lg:items-center">
              <div>
                <p className="text-sm font-medium text-[#176B67]">
                  Responsible research
                </p>

                <h2 className="mt-5 max-w-2xl text-3xl font-semibold tracking-[-0.035em] sm:text-4xl">
                  Research is a starting point, not an official conclusion.
                </h2>

                <p className="mt-5 max-w-2xl text-sm leading-7 text-neutral-600">
                  The Finland fiscal-balance work is the clearest end-to-end
                  research prototype in the repository. The public news monitor
                  collects configured publisher feeds and does not
                  independently verify their claims. All outputs can be
                  incomplete or wrong. They are for research and exploration,
                  not official decisions or a substitute for expert review.
                </p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row lg:flex-col">
                <Link
                  href="/about"
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-neutral-950 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-neutral-800"
                >
                  About Polityra
                  <ArrowRight className="h-4 w-4" />
                </Link>

                <a
                  href={`${REPO_URL}/tree/main/research/domains`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-black/10 bg-white/70 px-6 py-3.5 text-sm font-semibold text-neutral-900 transition hover:bg-white"
                >
                  Research documentation
                  <ArrowUpRight className="h-4 w-4" />
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
