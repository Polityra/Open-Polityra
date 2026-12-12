"use client";

import Link from "next/link";
import { useState } from "react";
import { GitBranch, Menu, X } from "lucide-react";

import { REPO_URL } from "@/lib/site";
import { AtlasLogo } from "@/components/brand/AtlasLogo";

const links = [
  { href: "/dashboard", label: "Platform" },
  { href: "/research", label: "Research" },
  { href: "/methodology", label: "Methodology" },
  { href: "/about", label: "About" },
  { href: "/dashboard/sources", label: "Data sources" },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);

  return (
    <header className="relative z-[1100] w-full border-b border-[#E1E8E4] bg-white/95 backdrop-blur">
      <nav
        aria-label="Main"
        className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6 lg:px-8"
      >
        <AtlasLogo markClassName="h-8 w-8" />

        {/* Desktop links */}
        <ul className="hidden items-center gap-1 md:flex">
          {links.map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                className="rounded-md px-3 py-2 text-sm font-medium text-[#647471] transition-colors hover:bg-[#E7F0EC] hover:text-[#176B67]"
              >
                {l.label}
              </Link>
            </li>
          ))}
          <li className="ml-3">
            <a
              href={REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-lg bg-[#176B67] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#125A56] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176B67]"
            >
              <GitBranch className="h-4 w-4" />
              GitHub
            </a>
          </li>
        </ul>

        {/* Mobile toggle */}
        <button
          type="button"
          className="rounded-md p-2 text-[#647471] transition-colors hover:bg-[#E7F0EC] hover:text-[#176B67] md:hidden"
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </nav>

      {/* Mobile menu */}
      {open && (
        <div
          id="mobile-menu"
          className="border-t border-[#E1E8E4] bg-white px-6 pb-6 pt-2 md:hidden"
        >
          <ul className="flex flex-col">
            {links.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  onClick={() => setOpen(false)}
                  className="block rounded-md py-3 text-base text-[#647471] transition-colors hover:text-[#176B67]"
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>

          <a
            href={REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#176B67] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#125A56]"
          >
            <GitBranch className="h-4 w-4" />
            GitHub
          </a>
        </div>
      )}
    </header>
  );
}
