
"use client";

import { useState, useCallback, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ShieldCheck,
  Eye,
  EyeOff,
  Loader2,
  AlertCircle,
  ArrowLeft,
  ArrowRight,
} from "lucide-react";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import HeroBackground from "@/components/landing/HeroBackground";

export default function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login, isLoading, isAuthenticated } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Redirect as soon as a session exists: covers "already logged in" and "just logged in"
  useEffect(() => {
    if (isLoading || !isAuthenticated) return;

    let safeRedirect = "/dashboard";
    try {
      const target = new URL(searchParams.get("redirect") ?? "/dashboard", window.location.origin);
      if (target.origin === window.location.origin) {
        safeRedirect = `${target.pathname}${target.search}${target.hash}`;
      }
    } catch {
      // Keep the default route when the supplied redirect is invalid.
    }

    router.replace(safeRedirect);
  }, [isLoading, isAuthenticated, searchParams, router]);

  const handleLogin = useCallback(
    async (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      setError(null);
      setSubmitting(true);

      try {
        await login(email, password);
        // The effect above performs the redirect. Keep `submitting` true meanwhile.
      } catch (err: unknown) {
        setError(
          err instanceof Error
            ? err.message || "Login failed. Check your credentials."
            : "Login failed. Please try again.",
        );
        setSubmitting(false);
      }
    },
    [email, password, login],
  );

  const inputClass =
    "h-12 w-full rounded-xl border border-[#E1E8E4] bg-white px-4 text-sm text-[#172B32] outline-none transition-colors placeholder:text-[#A0AAA5] focus:border-[#176B67] focus:ring-2 focus:ring-[#176B67]/10";

  return (
    <main className="relative grid min-h-screen overflow-hidden bg-[#F5F6F2] text-[#172B32] lg:grid-cols-[1fr_0.9fr]">
      {/* Brand panel */}
      <section className="relative hidden min-h-screen flex-col justify-between overflow-hidden px-12 py-10 lg:flex xl:px-20">
        <HeroBackground />



        <div className="relative mt-50 z-10 max-w-xl pb-12">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#176B67]/15 bg-white/70 px-4 py-2 text-[11px] font-medium uppercase tracking-[0.14em] text-[#176B67] backdrop-blur">
            <ShieldCheck className="h-3.5 w-3.5" />
            Research workspace
          </span>

          <h1 className="mt-8 font-display text-5xl font-light leading-[1.08] tracking-[-0.045em] text-[#172B32] xl:text-7xl">
            Bring evidence
            <br />
            into
            <br />
            <span className="text-[#176B67]">focus.</span>
          </h1>

          <p className="mt-7 max-w-md text-base leading-8 text-[#647471]">
            Explore public questions through transparent data, traceable
            methods and independent analysis.
          </p>

          <div className="mt-10 flex flex-wrap gap-2">
            {["Open source", "Public evidence", "Transparent methods"].map((item) => (
              <span
                key={item}
                className="rounded-full border border-[#DDE6E0] bg-white/60 px-3.5 py-2 text-xs text-[#647471]"
              >
                {item}
              </span>
            ))}
          </div>
        </div>

        <p className="relative z-10 text-[10px] uppercase tracking-[0.16em] text-[#8B9993]">
          Polityra Atlas · Independent research
        </p>
      </section>

      {/* Login panel */}
      <section className="relative flex min-h-screen items-center justify-center border-l border-[#E1E8E4] bg-white px-5 py-10 sm:px-8 lg:px-12">
        <div className="w-full max-w-[420px]">
          <Link
            href="/"
            className="mb-10 inline-flex items-center gap-2 text-sm text-[#647471] transition-colors hover:text-[#176B67]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to home
          </Link>


          <div className="mb-8">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#176B67]">
              Your workspace
            </p>

            <h2 className="mt-3 font-display text-4xl font-light tracking-[-0.04em] text-[#172B32]">
              Welcome back.
            </h2>

            <p className="mt-3 text-sm leading-7 text-[#647471]">
              Sign in to continue to the Polityra Atlas research workspace.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-6 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label htmlFor="email" className="mb-2 block text-sm font-medium text-[#344640]">
                Email address
              </label>

              <input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.org"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="password" className="mb-2 block text-sm font-medium text-[#344640]">
                Password
              </label>

              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className={`${inputClass} pr-12`}
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-[#8B9993] transition-colors hover:text-[#176B67]"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || isLoading}
              className="group inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#176B67] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#125A56] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176B67] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Signing in...
                </>
              ) : (
                <>
                  Sign in
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </>
              )}
            </button>
          </form>

          <div className="mt-8 border-t border-[#E8EDE9] pt-6 text-center">
            <p className="text-sm text-[#647471]">
              Don&apos;t have an account?{" "}
              <Link
                href="/register"
                className="font-semibold text-[#176B67] hover:text-[#125A56]"
              >
                Create one
              </Link>
            </p>
          </div>

          <p className="mt-6 text-center text-xs leading-6 text-[#98A39D]">
            Early-stage research software. Verify outputs independently.
          </p>
        </div>
      </section>
    </main>
  );
}
