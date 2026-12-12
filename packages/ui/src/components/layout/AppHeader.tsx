"use client";

import { useState } from "react";
import Link from "next/link";
import { Bell, Menu, Search, X } from "lucide-react";

interface AppHeaderProps {
  renderUserMenu?: () => React.ReactNode;
  renderMobileMenu?: (closeMenu: () => void) => React.ReactNode;
}

const iconBtn = "rounded-lg p-2 text-[#647471] transition hover:bg-[#E7F0EC] hover:text-[#176B67]";
const searchInput =
  "h-10 w-full rounded-lg border border-[#E1E8E4] bg-[#F5F6F2] pl-10 pr-4 text-sm text-[#172B32] outline-none transition placeholder:text-[#82918A] focus:border-[#176B67] focus:bg-white focus:ring-2 focus:ring-[#176B67]/15";

function AtlasMark() {
  return (
    <svg viewBox="276 276 528 528" className="h-8 w-8 shrink-0" aria-hidden="true">
      <path fill="#D6A85F" d="M540 284 L600 540 L540 797 L480 540 Z M284 540 L540 480 L797 540 L540 600 Z" />
      <path fill="#176B67" d="M378 418 L540 398 L702 418 L702 661 L540 682 L378 661 Z" />
    </svg>
  );
}

export function AppHeader({ renderUserMenu, renderMobileMenu }: AppHeaderProps = {}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  function closeMobilePanels() {
    setMobileMenuOpen(false);
    setMobileSearchOpen(false);
  }

  return (
    <header className="fixed inset-x-0 top-0 z-[1000] w-full border-b border-[#E1E8E4] bg-white/95 backdrop-blur-md">
      <div className="flex h-16 w-full items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Link href="/dashboard" onClick={closeMobilePanels} aria-label="Polityra Atlas dashboard" className="flex shrink-0 items-center gap-2.5">
          <AtlasMark />
          <span className="text-[13px] font-semibold tracking-[0.13em] text-[#172B32]">POLITYRA <span className="font-medium">ATLAS</span></span>
        </Link>

        <div className="mx-auto hidden w-full max-w-xl px-8 md:block">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#82918A]" />
            <input type="search" aria-label="Search" placeholder="Search sources, reports, analyses..." className={searchInput} />
          </div>
        </div>

        <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
          <button type="button" aria-label={mobileSearchOpen ? "Close search" : "Open search"} aria-expanded={mobileSearchOpen} onClick={() => { setMobileSearchOpen((open) => !open); setMobileMenuOpen(false); }} className={`${iconBtn} md:hidden`}>
            {mobileSearchOpen ? <X className="h-5 w-5" /> : <Search className="h-5 w-5" />}
          </button>
          <button type="button" aria-label="Notifications" className={`relative ${iconBtn}`}>
            <Bell className="h-5 w-5" />
            <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-[#D6A85F]" />
          </button>
          {renderUserMenu && <div className="hidden border-l border-[#E1E8E4] pl-3 sm:block">{renderUserMenu()}</div>}
          {renderMobileMenu && (
            <button type="button" aria-label={mobileMenuOpen ? "Close menu" : "Open menu"} aria-expanded={mobileMenuOpen} onClick={() => { setMobileMenuOpen((open) => !open); setMobileSearchOpen(false); }} className={`${iconBtn} lg:hidden`}>
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          )}
        </div>
      </div>

      {mobileSearchOpen && (
        <div className="w-full border-t border-[#E1E8E4] px-4 py-3 md:hidden">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#82918A]" />
            <input type="search" placeholder="Search sources, reports, analyses..." aria-label="Search sources, reports, and analyses" className={searchInput} />
          </div>
        </div>
      )}

      {mobileMenuOpen && renderMobileMenu && (
        <div className="max-h-[calc(100dvh-4rem)] w-full overflow-y-auto border-t border-[#E1E8E4] bg-white px-4 py-4 lg:hidden">
          {renderUserMenu && <div className="mb-4 border-b border-[#E1E8E4] pb-4 sm:hidden">{renderUserMenu()}</div>}
          {renderMobileMenu(closeMobilePanels)}
        </div>
      )}
    </header>
  );
}
