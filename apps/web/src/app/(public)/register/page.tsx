
"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  ShieldCheck,
  Eye,
  EyeOff,
  Loader2,
  AlertCircle,
} from "lucide-react";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import HeroBackground from "@/components/landing/HeroBackground";

export default function RegisterPage() {
  const router = useRouter();
  const { register, isLoading } = useAuth();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleRegister = useCallback(
    async (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      setError(null);

      if (password !== confirmPassword) {
        setError("Passwords do not match");
        return;
      }

      if (password.length < 8) {
        setError("Password must be at least 8 characters long");
        return;
      }

      setSubmitting(true);

      try {
        await register(email, password, name || undefined, "analyst");
        router.push("/dashboard");
        router.refresh();
      } catch (err: unknown) {
        setError(
          err instanceof Error
            ? err.message || "Registration failed. Please try again."
            : "Registration failed. Please try again."
        );
      } finally {
        setSubmitting(false);
      }
    },
    [email, password, name, confirmPassword, register, router]
  );

  const inputClass =
    "h-12 w-full rounded-xl border border-[#E1E8E4] bg-white px-4 text-sm text-[#172B32] outline-none transition-colors placeholder:text-[#A0AAA5] focus:border-[#176B67] focus:ring-2 focus:ring-[#176B67]/10";

  return (
    <main className="relative grid min-h-screen overflow-hidden bg-[#F5F6F2] text-[#172B32] lg:grid-cols-[1fr_0.9fr]">
      {/* Brand panel */}
      <section className="relative hidden min-h-screen flex-col justify-between overflow-hidden px-12 py-10 lg:flex xl:px-20">
        <HeroBackground />


        <div className="relative z-10 max-w-xl pb-12">
          <span className="inline-flex mt-50 items-center gap-2 rounded-full border border-[#176B67]/15 bg-white/70 px-4 py-2 text-[11px] font-medium uppercase tracking-[0.14em] text-[#176B67] backdrop-blur">
            <ShieldCheck className="h-3.5 w-3.5" />
            Open research project
          </span>

          <h1 className="mt-8 font-display text-5xl font-light leading-[1.08] tracking-[-0.045em] text-[#172B32] xl:text-7xl">
            Better research
            <br />
            starts with
            <br />
            <span className="text-[#176B67]">openness.</span>
          </h1>

          <p className="mt-7 max-w-md text-base leading-8 text-[#647471]">
            Join an open research environment built around transparent data,
            traceable methods and independent exploration.
          </p>

          <div className="mt-10 flex flex-wrap gap-2">
            {["Open source", "Transparent methods", "Human accountable"].map((item) => (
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

      {/* Form panel */}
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
              Create an account
            </p>

            <h2 className="mt-3 font-display text-4xl font-light tracking-[-0.04em] text-[#172B32]">
              Get started.
            </h2>

            <p className="mt-3 text-sm leading-7 text-[#647471]">
              Create your account and join the Polityra Atlas research workspace.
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

          <form onSubmit={handleRegister} className="space-y-5">
            <div>
              <label htmlFor="name" className="mb-2 block text-sm font-medium text-[#344640]">
                Full name <span className="font-normal text-[#8B9993]">(optional)</span>
              </label>
              <input
                id="name"
                type="text"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="reg-email" className="mb-2 block text-sm font-medium text-[#344640]">
                Email address
              </label>
              <input
                id="reg-email"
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
              <label htmlFor="reg-password" className="mb-2 block text-sm font-medium text-[#344640]">
                Password
              </label>

              <div className="relative">
                <input
                  id="reg-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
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

            <div>
              <label htmlFor="confirm-password" className="mb-2 block text-sm font-medium text-[#344640]">
                Confirm password
              </label>
              <input
                id="confirm-password"
                type="password"
                autoComplete="new-password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repeat your password"
                className={inputClass}
              />
            </div>

            <button
              type="submit"
              disabled={submitting || isLoading}
              className="group inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#176B67] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#125A56] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176B67] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Creating account...
                </>
              ) : (
                <>
                  Create account
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </>
              )}
            </button>
          </form>

          <div className="mt-8 border-t border-[#E8EDE9] pt-6 text-center">
            <p className="text-sm text-[#647471]">
              Already have an account?{" "}
              <Link
                href="/login"
                className="font-semibold text-[#176B67] hover:text-[#125A56]"
              >
                Sign in
              </Link>
            </p>
          </div>

          <p className="mt-6 text-center text-xs leading-6 text-[#98A39D]">
            Research prototypes are for exploration and require independent verification.
          </p>
        </div>
      </section>
    </main>
  );
}
