
/* eslint-disable react-hooks/set-state-in-effect */

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowUpRight,
  ChevronDown,
  GitBranch,
  Menu,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { REPO_URL } from "@/lib/site";
import { AtlasLogo } from "@/components/brand/AtlasLogo";

type SiteLink = {
  label: string;
  href: string;
  description: string;
  external?: boolean;
};

const MENUS: { label: string; links: SiteLink[] }[] = [
  {
    label: "Platform",
    links: [
      { label: "Overview", href: "/dashboard", description: "Explore the Atlas research workspace." },
      { label: "Economics", href: "/dashboard/economy", description: "Economic indicators and fiscal analysis." },
      { label: "Geopolitics", href: "/dashboard/geopolitics", description: "International developments and relationships." },
      { label: "Security", href: "/dashboard/news", description: "Public-source security monitoring." },
      { label: "Resilience", href: "/dashboard/resilience", description: "Explore interconnected systems." },
    ],
  },
  {
    label: "Research",
    links: [
      { label: "Research areas", href: "/research", description: "Browse the topics Atlas investigates." },
      { label: "Data sources", href: "/dashboard/sources", description: "Inspect public data and source material." },
      { label: "Featured research", href: "/dashboard/economy", description: "Explore the Finland fiscal prototype." },
    ],
  },
  {
    label: "Resources",
    links: [
      { label: "Methodology", href: "/methodology", description: "Understand methods, assumptions, and limitations." },
      { label: "About Atlas", href: "/about", description: "Learn about the project and its objectives." },
    ],
  },
];

function cn(...classes: (string | false | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

function MenuLink({
  link,
  onClick,
  active,
}: {
  link: SiteLink;
  onClick?: () => void;
  active?: boolean;
}) {
  const className =
    "group flex items-start gap-3 rounded-xl px-3 py-3 transition-colors hover:bg-[#E7F0EC] focus-visible:bg-[#E7F0EC] focus-visible:outline-none";

  const content = (
    <>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1 text-sm font-medium text-[#172B32]">
          {link.label}
          {link.external && (
            <ArrowUpRight className="h-3.5 w-3.5 text-[#82918A]" />
          )}
        </span>
        <span className="mt-0.5 block text-[13px] leading-5 text-[#82918A]">
          {link.description}
        </span>
      </span>

      {active && (
        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#176B67]" />
      )}
    </>
  );

  if (link.external) {
    return (
      <a href={link.href} target="_blank" rel="noreferrer" onClick={onClick} className={className}>
        {content}
      </a>
    );
  }

  return (
    <Link
      href={link.href}
      onClick={onClick}
      className={className}
      aria-current={active ? "page" : undefined}
    >
      {content}
    </Link>
  );
}

function NavDropdown({
  label,
  links,
  pathname,
}: {
  label: string;
  links: SiteLink[];
  pathname: string;
}) {
  const [open, setOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  function show() {
    if (timer.current) clearTimeout(timer.current);
    setOpen(true);
  }

  function hideSoon() {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setOpen(false), 120);
  }

  useEffect(() => {
    if (!open) return;

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    function onClick(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    window.addEventListener("keydown", onKey);
    window.addEventListener("mousedown", onClick);

    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("mousedown", onClick);
      if (timer.current) clearTimeout(timer.current);
    };
  }, [open]);

  const active = links.some(
    (link) => pathname === link.href || pathname.startsWith(`${link.href}/`)
  );

  return (
    <div
      ref={rootRef}
      className="relative"
      onMouseEnter={show}
      onMouseLeave={hideSoon}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((value) => !value)}
        className={cn(
          "inline-flex h-9 items-center gap-1 rounded-full px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#176B67]",
          open || active
            ? "bg-[#176B67]/[0.07] text-[#176B67]"
            : "text-[#647471] hover:text-[#172B32]"
        )}
      >
        {label}
        <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", open && "rotate-180")} />
      </button>

      {open && (
        <div className="absolute left-1/2 top-full z-50 w-[310px] -translate-x-1/2 pt-2">
          <div className="rounded-2xl border border-[#E1E8E4] bg-white/95 p-1.5 shadow-[0_16px_50px_rgba(23,43,50,0.12)] backdrop-blur-xl">
            <div className="px-3 pb-2 pt-2">
              <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-[#82918A]">
                Explore {label.toLowerCase()}
              </p>
            </div>

            {links.map((link) => (
              <MenuLink
                key={link.href}
                link={link}
                active={pathname === link.href || pathname.startsWith(`${link.href}/`)}
                onClick={() => setOpen(false)}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [expandedMenu, setExpandedMenu] = useState<string | null>("Platform");
  const [scrolled, setScrolled] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);


  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
    setExpandedMenu("Platform");
  }, [pathname]);

  useEffect(() => {
    if (!open) return;

    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    window.addEventListener("keydown", onKey);

    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function closeMenu() {
    setOpen(false);
  }

  return (
    <header
      className={cn(
        "sticky top-0 z-[9999] isolate w-full border-b transition-[background-color,border-color,backdrop-filter] duration-200",
        scrolled || open
          ? "border-[#E1E8E4] bg-[#F5F6F2]/95 backdrop-blur-xl"
          : "border-transparent bg-[#F5F6F2]/80"
      )}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-6 lg:px-8">
        <AtlasLogo
          href="/"
          markClassName="h-8 w-8"
          className="shrink-0"
        />

        {/* Desktop navigation */}
        <nav aria-label="Main navigation" className="hidden items-center gap-0.5 md:flex">
          {MENUS.map((menu) => (
            <NavDropdown
              key={menu.label}
              label={menu.label}
              links={menu.links}
              pathname={pathname}
            />
          ))}

          <Link
            href="/about"
            aria-current={pathname === "/about" ? "page" : undefined}
            className={cn(
              "inline-flex h-9 items-center rounded-full px-3 text-sm font-medium transition-colors",
              pathname === "/about"
                ? "text-[#176B67]"
                : "text-[#647471] hover:text-[#172B32]"
            )}
          >
            About
          </Link>
        </nav>

        {/* Desktop GitHub */}
        <div className="hidden items-center gap-2 md:flex">
          <a
            href={REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 items-center gap-2 rounded-full bg-[#176B67] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#125A56]"
          >
            <GitBranch className="h-3.5 w-3.5" />
            GitHub
            <ArrowUpRight className="h-3 w-3 opacity-70" />
          </a>
        </div>

        {/* Mobile hamburger */}
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          className="relative z-20 inline-flex h-10 w-10 items-center justify-center rounded-full text-[#172B32] transition-colors hover:bg-[#176B67]/[0.07] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#176B67] md:hidden"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          aria-controls="mobile-navigation"
        >
          {open ? (
            <X className="h-5 w-5" />
          ) : (
            <Menu className="h-5 w-5" />
          )}
        </button>
      </div>
      {mounted &&
        createPortal(
          <div
            id="mobile-navigation"
            aria-hidden={!open}
            className={cn(
              "fixed inset-x-0 bottom-0 top-16 z-[10000] overflow-y-auto overscroll-contain",
              "border-t border-[#E1E8E4] bg-[#F5F6F2] px-5 pb-10 pt-5",
              "shadow-[0_20px_40px_rgba(23,43,50,0.12)]",
              "transition-[opacity,visibility] duration-200 md:hidden",
              open
                ? "visible opacity-100"
                : "invisible pointer-events-none opacity-0"
            )}
          >
            <nav
              aria-label="Mobile navigation"
              className="mx-auto max-w-xl space-y-5"
            >
              {MENUS.map((menu) => {
                const expanded = expandedMenu === menu.label;

                const active = menu.links.some(
                  (link) =>
                    pathname === link.href ||
                    pathname.startsWith(`${link.href}/`)
                );

                return (
                  <section
                    key={menu.label}
                    className="border-b border-[#E1E8E4] pb-3"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedMenu(expanded ? null : menu.label)
                      }
                      aria-expanded={expanded}
                      className="flex w-full items-center justify-between rounded-xl px-3 py-4 text-left"
                    >
                      <span
                        className={cn(
                          "text-base font-semibold",
                          active ? "text-[#176B67]" : "text-[#172B32]"
                        )}
                      >
                        {menu.label}
                      </span>

                      <ChevronDown
                        className={cn(
                          "h-4 w-4 text-[#82918A] transition-transform duration-200",
                          expanded && "rotate-180"
                        )}
                      />
                    </button>

                    {expanded && (
                      <div className="space-y-1 px-1 pb-2">
                        {menu.links.map((link) => (
                          <MenuLink
                            key={link.href}
                            link={link}
                            onClick={closeMenu}
                            active={
                              pathname === link.href ||
                              pathname.startsWith(`${link.href}/`)
                            }
                          />
                        ))}
                      </div>
                    )}
                  </section>
                );
              })}

              <Link
                href="/about"
                onClick={closeMenu}
                className="flex items-center justify-between rounded-xl px-3 py-4 text-sm font-semibold text-[#172B32] hover:bg-[#E7F0EC]"
              >
                About
                <ArrowUpRight className="h-4 w-4 text-[#82918A]" />
              </Link>

              <div className="pt-3">
                <a
                  href={REPO_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 rounded-full bg-[#176B67] px-5 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#125A56]"
                >
                  <GitBranch className="h-4 w-4" />
                  View on GitHub
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </div>
            </nav>
          </div>,
          document.body
        )}

    </header>
  );
}
