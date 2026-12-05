"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BarChart3, Bell, Bookmark, Check, FileText, Loader2, Menu, Search, X } from "lucide-react";
import Image from "next/image";
import {
  api,
  type AnalysisRow,
  type NotificationRow,
  type ReportRow,
  type SourceRow,
} from "@open-polityra/api-client";

interface DashboardHeaderProps {
  userMenu?: React.ReactNode;
  mobileMenu?: (closeMenu: () => void) => React.ReactNode;
}

export default function DashboardHeader({ userMenu, mobileMenu }: DashboardHeaderProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [searchData, setSearchData] = useState<{
    sources: SourceRow[];
    analyses: AnalysisRow[];
    reports: ReportRow[];
  }>({ sources: [], analyses: [], reports: [] });
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [notifications, setNotifications] = useState<NotificationRow[]>([]);
  const [unread, setUnread] = useState(0);
  const [notificationsLoading, setNotificationsLoading] = useState(false);
  const [notificationError, setNotificationError] = useState<string | null>(null);
  const [updatingNotification, setUpdatingNotification] = useState<string | null>(null);
  const headerRef = useRef<HTMLElement>(null);
  const searchRequest = useRef<Promise<void> | null>(null);
  const router = useRouter();

  const closePanels = useCallback(() => {
    setSearchOpen(false);
    setNotificationsOpen(false);
    setMenuOpen(false);
  }, []);

  const loadSearchData = useCallback(() => {
    if (searchRequest.current) return searchRequest.current;
    setSearchLoading(true);
    setSearchError(null);
    searchRequest.current = Promise.all([
      api.sources.list({ limit: 100 }),
      api.analyses.list({ limit: 200 }),
      api.reports.list({ limit: 100 }),
    ])
      .then(([sourceResult, analysisResult, reportResult]) => {
        setSearchData({
          sources: sourceResult.sources,
          analyses: analysisResult.analyses,
          reports: reportResult.reports,
        });
      })
      .catch((cause) => {
        setSearchError(cause instanceof Error ? cause.message : "Search is unavailable.");
      })
      .finally(() => {
        setSearchLoading(false);
        searchRequest.current = null;
      });
    return searchRequest.current;
  }, []);

  const loadNotifications = useCallback(async () => {
    setNotificationsLoading(true);
    setNotificationError(null);
    try {
      const result = await api.notifications.list({ limit: 20 });
      setNotifications(result.notifications);
      setUnread(result.unread);
    } catch (cause) {
      setNotificationError(
        cause instanceof Error ? cause.message : "Notifications are unavailable.",
      );
    } finally {
      setNotificationsLoading(false);
    }
  }, []);

  useEffect(() => {
    const initialLoad = window.setTimeout(() => void loadNotifications(), 0);
    const refresh = () => void loadNotifications();
    window.addEventListener("focus", refresh);
    return () => {
      window.clearTimeout(initialLoad);
      window.removeEventListener("focus", refresh);
    };
  }, [loadNotifications]);

  useEffect(() => {
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (!headerRef.current?.contains(event.target as Node)) closePanels();
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") closePanels();
    };
    document.addEventListener("mousedown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("mousedown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [closePanels]);

  const searchTerm = query.trim().toLowerCase();
  const searchResults = useMemo(() => {
    if (!searchTerm) return [];
    return [
      ...searchData.sources
        .filter((source) =>
          `${source.name} ${source.publisher ?? ""} ${source.category}`
            .toLowerCase()
            .includes(searchTerm),
        )
        .map((source) => ({
          id: `source-${source.id}`,
          title: source.name,
          detail: source.publisher ?? source.category,
          kind: "Source",
          href: "/dashboard/sources",
          icon: Bookmark,
        })),
      ...searchData.analyses
        .filter((analysis) =>
          `${analysis.title} ${String(analysis.parameters?.topic ?? "")}`
            .toLowerCase()
            .includes(searchTerm),
        )
        .map((analysis) => ({
          id: `analysis-${analysis.id}`,
          title:
            typeof analysis.parameters?.topic === "string"
              ? analysis.parameters.topic
              : analysis.title,
          detail: analysis.status,
          kind: "Analysis",
          href: `/dashboard/analyses/${analysis.id}`,
          icon: BarChart3,
        })),
      ...searchData.reports
        .filter((report) => report.title.toLowerCase().includes(searchTerm))
        .map((report) => ({
          id: `report-${report.id}`,
          title: report.title,
          detail: report.status,
          kind: "Report",
          href: "/dashboard/reports",
          icon: FileText,
        })),
    ].slice(0, 8);
  }, [searchData, searchTerm]);

  async function openNotification(notification: NotificationRow) {
    setUpdatingNotification(notification.id);
    setNotificationError(null);
    try {
      if (!notification.is_read) {
        await api.notifications.markAsRead(notification.id);
        setNotifications((current) =>
          current.map((item) => (item.id === notification.id ? { ...item, is_read: true } : item)),
        );
        setUnread((current) => Math.max(0, current - 1));
      }
      const type = notification.type.toLowerCase();
      const href = type.includes("analysis")
        ? "/dashboard/analyses"
        : type.includes("report")
          ? "/dashboard/reports"
          : type.includes("workflow")
            ? "/ai-workflow"
            : type.includes("source")
              ? "/dashboard/sources"
              : "/dashboard";
      closePanels();
      router.push(href);
    } catch (cause) {
      setNotificationError(
        cause instanceof Error ? cause.message : "Could not open this notification.",
      );
    } finally {
      setUpdatingNotification(null);
    }
  }

  async function markAllRead() {
    setUpdatingNotification("all");
    setNotificationError(null);
    try {
      await api.notifications.markAllAsRead();
      setNotifications((current) => current.map((item) => ({ ...item, is_read: true })));
      setUnread(0);
    } catch (cause) {
      setNotificationError(
        cause instanceof Error ? cause.message : "Could not mark notifications as read.",
      );
    } finally {
      setUpdatingNotification(null);
    }
  }

  const inputClass =
    "h-10 w-full rounded-lg border border-neutral-200 bg-neutral-50 pl-10 pr-4 text-sm text-neutral-900 placeholder:text-neutral-400 outline-none transition-colors focus:border-neutral-400 focus:bg-white focus:ring-2 focus:ring-neutral-200";

  const iconButtonClass =
    "rounded-lg p-2 text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-900";

  return (
    <header
      ref={headerRef}
      className="fixed inset-x-0 top-0 z-[1000] block h-16 w-full min-w-0 border-b border-neutral-200 bg-white/95 backdrop-blur"
    >
      <div className="flex h-full w-full min-w-0 items-center justify-between gap-3 px-4 sm:px-6">
        <Link href="/" aria-label="Open Polityra dashboard" className="flex shrink-0 items-center">
          <Image
            src="/images/logo-dark.png"
            alt="Open Polityra"
            width={1040}
            height={312}
            priority
            className="h-9 w-auto"
          />
        </Link>

        {/* Desktop Search */}
        <div className="mx-6 hidden min-w-0 max-w-xl flex-1 md:block">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
            <input
              type="search"
              role="combobox"
              aria-label="Search"
              aria-expanded={Boolean(searchTerm)}
              aria-autocomplete="list"
              aria-controls="dashboard-search-results"
              placeholder="Search sources, reports, analyses..."
              value={query}
              onFocus={() => void loadSearchData()}
              onChange={(event) => {
                setQuery(event.target.value);
                void loadSearchData();
                setNotificationsOpen(false);
              }}
              className={inputClass}
            />
            {searchTerm && (
              <SearchResults
                id="dashboard-search-results"
                results={searchResults}
                loading={searchLoading}
                error={searchError}
                query={query}
                onNavigate={closePanels}
              />
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
          <button
            type="button"
            aria-label="Search"
            aria-expanded={searchOpen}
            onClick={() => {
              setSearchOpen(!searchOpen);
              setNotificationsOpen(false);
              setMenuOpen(false);
              if (!searchOpen) void loadSearchData();
            }}
            className={`${iconButtonClass} md:hidden`}
          >
            {searchOpen ? <X className="h-5 w-5" /> : <Search className="h-5 w-5" />}
          </button>

          <button
            type="button"
            aria-label="Notifications"
            aria-expanded={notificationsOpen}
            aria-controls="notification-panel"
            onClick={() => {
              setNotificationsOpen(!notificationsOpen);
              setSearchOpen(false);
              setMenuOpen(false);
              if (!notificationsOpen) void loadNotifications();
            }}
            className={`relative ${iconButtonClass}`}
          >
            <Bell className="h-5 w-5" />
            {unread > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex min-h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold leading-none text-white">
                {unread > 99 ? "99+" : unread}
              </span>
            )}
          </button>
          {notificationsOpen && (
            <div
              id="notification-panel"
              role="region"
              aria-label="Notifications"
              className="absolute right-3 top-14 w-[min(24rem,calc(100vw-1.5rem))] overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl sm:right-20"
            >
              <div className="flex items-center justify-between border-b border-neutral-200 px-4 py-3">
                <div>
                  <h2 className="text-sm font-semibold text-neutral-950">Notifications</h2>
                  <p className="text-xs text-neutral-500">{unread} unread</p>
                </div>
                {unread > 0 && (
                  <button
                    type="button"
                    onClick={() => void markAllRead()}
                    disabled={updatingNotification === "all"}
                    className="text-xs font-medium text-neutral-600 hover:text-neutral-950 disabled:opacity-50"
                  >
                    {updatingNotification === "all" ? "Marking…" : "Mark all read"}
                  </button>
                )}
              </div>
              {notificationError && (
                <p className="border-b border-red-100 bg-red-50 px-4 py-2 text-xs text-red-700">
                  {notificationError}
                </p>
              )}
              <div className="max-h-96 overflow-y-auto">
                {notificationsLoading && notifications.length === 0 ? (
                  <div className="flex items-center justify-center gap-2 px-4 py-8 text-sm text-neutral-500">
                    <Loader2 className="h-4 w-4 animate-spin" /> Loading notifications…
                  </div>
                ) : notifications.length === 0 ? (
                  <div className="px-4 py-8 text-center text-sm text-neutral-500">
                    You are all caught up.
                  </div>
                ) : (
                  notifications.map((notification) => (
                    <button
                      key={notification.id}
                      type="button"
                      onClick={() => void openNotification(notification)}
                      disabled={updatingNotification === notification.id}
                      className={`flex w-full gap-3 border-b border-neutral-100 px-4 py-3 text-left transition-colors last:border-b-0 hover:bg-neutral-50 disabled:opacity-60 ${
                        notification.is_read ? "" : "bg-neutral-50/70"
                      }`}
                    >
                      <span
                        className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                          notification.is_read ? "bg-transparent" : "bg-neutral-900"
                        }`}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-medium text-neutral-950">
                          {notification.title}
                        </span>
                        <span className="mt-1 block text-xs leading-5 text-neutral-600">
                          {notification.message}
                        </span>
                        <span className="mt-1 block text-[11px] text-neutral-400">
                          {new Date(notification.created_at).toLocaleString()}
                        </span>
                      </span>
                      {notification.is_read && (
                        <Check className="mt-1 h-3.5 w-3.5 text-neutral-400" />
                      )}
                    </button>
                  ))
                )}
              </div>
            </div>
          )}

          {userMenu && (
            <div className="hidden border-l border-neutral-200 pl-3 lg:block">{userMenu}</div>
          )}

          {mobileMenu && (
            <button
              type="button"
              aria-label={menuOpen ? "Close navigation" : "Open navigation"}
              aria-expanded={menuOpen}
              onClick={() => {
                setMenuOpen(!menuOpen);
                setSearchOpen(false);
                setNotificationsOpen(false);
              }}
              className={`${iconButtonClass} lg:hidden`}
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          )}
        </div>
      </div>

      {/* Mobile Search */}
      {searchOpen && (
        <div className="w-full border-t border-neutral-200 bg-white p-3 md:hidden">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
            <input
              type="search"
              role="combobox"
              aria-label="Search sources, reports, and analyses"
              aria-expanded={Boolean(searchTerm)}
              aria-autocomplete="list"
              aria-controls="mobile-dashboard-search-results"
              placeholder="Search sources, reports, analyses..."
              value={query}
              onFocus={() => void loadSearchData()}
              onChange={(event) => {
                setQuery(event.target.value);
                void loadSearchData();
              }}
              className={inputClass}
            />
            {searchTerm && (
              <SearchResults
                id="mobile-dashboard-search-results"
                results={searchResults}
                loading={searchLoading}
                error={searchError}
                query={query}
                onNavigate={closePanels}
              />
            )}
          </div>
        </div>
      )}

      {/* Mobile Navigation */}
      {menuOpen && mobileMenu && (
        <div className="max-h-[calc(100dvh-64px)] w-full overflow-y-auto border-t border-neutral-200 bg-white p-4 lg:hidden">
          {userMenu && (
            <div className="mb-4 border-b border-neutral-200 pb-4 lg:hidden">{userMenu}</div>
          )}

          {mobileMenu(closePanels)}
        </div>
      )}
    </header>
  );
}

interface SearchResultsProps {
  id: string;
  results: {
    id: string;
    title: string;
    detail: string;
    kind: string;
    href: string;
    icon: typeof Bookmark;
  }[];
  loading: boolean;
  error: string | null;
  query: string;
  onNavigate: () => void;
}

function SearchResults({ id, results, loading, error, query, onNavigate }: SearchResultsProps) {
  return (
    <div
      id={id}
      className="absolute inset-x-0 top-12 z-50 overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl"
    >
      {loading ? (
        <div className="flex items-center justify-center gap-2 px-4 py-8 text-sm text-neutral-500">
          <Loader2 className="h-4 w-4 animate-spin" /> Searching…
        </div>
      ) : error ? (
        <p className="px-4 py-6 text-sm text-red-700">{error}</p>
      ) : results.length === 0 ? (
        <p className="px-4 py-6 text-sm text-neutral-500">
          No results for &ldquo;{query.trim()}&rdquo;.
        </p>
      ) : (
        <ul className="max-h-96 overflow-y-auto">
          {results.map(({ id: resultId, title, detail, kind, href, icon: Icon }) => (
            <li key={resultId}>
              <Link
                href={href}
                onClick={onNavigate}
                className="flex items-center gap-3 border-b border-neutral-100 px-4 py-3 last:border-b-0 hover:bg-neutral-50"
              >
                <span className="rounded-lg border border-neutral-200 bg-neutral-50 p-2">
                  <Icon className="h-4 w-4 text-neutral-600" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-neutral-950">
                    {title}
                  </span>
                  <span className="mt-0.5 block truncate text-xs capitalize text-neutral-500">
                    {kind} · {detail}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
