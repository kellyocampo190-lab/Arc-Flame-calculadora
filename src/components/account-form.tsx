"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function AccountForm({ register = false }: { register?: boolean }) {
  const router = useRouter();
  const [errorMessage, setErrorMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [awaitingConfirmation, setAwaitingConfirmation] = useState(false);

  const actionLabel = register ? "Create account" : "Sign in";
  const progressLabel = register ? "Creating account…" : "Signing in…";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");

    if (register && formData.get("confirmPassword") !== password) {
      setErrorMessage("The passwords do not match.");
      return;
    }

    setIsLoading(true);
    try {
      const supabase = createClient();
      if (register) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: new URL("/auth/confirm", window.location.origin).href },
        });
        if (error) {
          setErrorMessage(error.code === "weak_password"
            ? "Please choose a stronger password."
            : "We could not complete the registration. Please try again later.");
          return;
        }
        if (!data.session) {
          setAwaitingConfirmation(true);
          return;
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) {
          setErrorMessage(error.code === "email_not_confirmed"
            ? "Confirm your email address before signing in."
            : "The email address or password is incorrect.");
          return;
        }
      }
      router.replace("/dashboard");
      router.refresh();
    } catch {
      setErrorMessage("Unable to connect. Check your connection and try again.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-stone-950 px-6 py-12 text-stone-100">
      <section className="w-full max-w-md rounded-3xl border border-amber-700/30 bg-stone-900 p-8 shadow-2xl shadow-amber-950/20">
        <header className="mb-8 text-center">
          <div className="mb-4 text-3xl text-amber-500">✦</div>

          <h1 className="font-serif text-3xl tracking-wide text-amber-100">
            Arc &amp; Flame
          </h1>

          <p className="mt-2 text-sm text-stone-400">
            {register ? "Create your account" : "Costing & Quotation Platform"}
          </p>
        </header>

        {awaitingConfirmation ? (
          <p className="rounded-xl border border-amber-700/40 p-4 text-sm" role="status">
            Check your inbox for the confirmation link. After confirming your email address, return here to sign in.
          </p>
        ) : (
          <form className="space-y-5" onSubmit={handleSubmit}>
            <div>
              <label
                className="mb-2 block text-sm font-medium text-stone-300"
                htmlFor="email"
              >
                Email address
              </label>

              <input
                className="w-full rounded-xl border border-stone-700 bg-stone-950 px-4 py-3 text-stone-100 outline-none transition focus:border-amber-600 focus:ring-2 focus:ring-amber-600/20"
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
              />
            </div>

            <div>
              <label
                className="mb-2 block text-sm font-medium text-stone-300"
                htmlFor="password"
              >
                Password
              </label>

              <input
                className="w-full rounded-xl border border-stone-700 bg-stone-950 px-4 py-3 text-stone-100 outline-none transition focus:border-amber-600 focus:ring-2 focus:ring-amber-600/20"
                id="password"
                name="password"
                type="password"
                autoComplete={register ? "new-password" : "current-password"}
                minLength={register ? 8 : undefined}
                required
              />
            </div>

            {register && (
              <div>
                <label htmlFor="confirmPassword" className="mb-2 block text-sm font-medium text-stone-300">
                  Confirm password
                </label>
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  required
                  className="w-full rounded-xl border border-stone-700 bg-stone-950 px-4 py-3 text-stone-100 outline-none focus:border-amber-600"
                />
                <p className="mt-2 text-xs text-stone-400">Use at least eight characters.</p>
              </div>
            )}

            {errorMessage && (
              <p
                className="rounded-xl border border-red-900/50 bg-red-950/40 px-4 py-3 text-sm text-red-200"
                role="alert"
              >
                {errorMessage}
              </p>
            )}

            <button
              className="w-full rounded-xl bg-amber-700 px-4 py-3 font-semibold text-white transition hover:bg-amber-600 disabled:cursor-not-allowed disabled:opacity-60"
              type="submit"
              disabled={isLoading}
            >
              {isLoading ? progressLabel : actionLabel}
            </button>
          </form>
        )}

        <p className="mt-6 text-center text-sm">
          <Link className="text-amber-300 underline underline-offset-4" href={register ? "/login" : "/register"}>
            {register ? "Sign in to your account" : "Create an account"}
          </Link>
        </p>

        <p className="mt-7 text-center text-xs text-stone-500">
          Private business management tool
        </p>
      </section>
    </main>
  );
}
