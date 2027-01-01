"use client";
import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Mode = "login" | "signup";

const inputCls = "w-full px-4 py-3 text-sm border bg-white outline-none focus:border-[var(--primary)]";

export function AuthForm({ initialMode, confirmNotice }: { initialMode: Mode; confirmNotice: boolean }) {
  const [mode, setMode] = useState<Mode>(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState<"form" | "demo" | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(confirmNotice ? "If you just confirmed your email, log in below." : "");

  const isSignup = mode === "signup";

  // A full page load, so nothing cached from a previous account survives.
  const enter = () => window.location.assign("/");

  const switchMode = (next: Mode) => { setMode(next); setError(""); setNotice(""); };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy("form");
    setError("");
    setNotice("");
    try {
      const supabase = createClient();
      if (isSignup) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
        });
        if (error) throw error;
        if (data.session) return enter();
        setNotice(`Check ${email} for a confirmation link, then log in.`);
        setMode("login");
        setPassword("");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        return enter();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    }
    setBusy(null);
  };

  const startDemo = async () => {
    setBusy("demo");
    setError("");
    try {
      const res = await fetch("/api/auto-login", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Couldn't start the demo.");
      enter();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't start the demo.");
      setBusy(null);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12" style={{ background: "var(--background)" }}>
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <Link href="/" className="atelier-wordmark">Wardrobe</Link>
          <h1 className="font-display text-4xl mt-8" style={{ color: "var(--text)" }}>{isSignup ? "Create your closet" : "Welcome back"}</h1>
        </div>

        <div className="flex justify-center gap-8 mb-6" role="group" aria-label="Log in or sign up">
          {(["login", "signup"] as const).map((m) => (
            <button key={m} type="button" onClick={() => switchMode(m)} aria-pressed={mode === m} className={`atelier-link ${mode === m ? "atelier-link-on" : ""}`}>
              {m === "login" ? "Log in" : "Sign up"}
            </button>
          ))}
        </div>

        {notice && <p role="status" className="mb-4 border p-3 text-sm text-center" style={{ borderColor: "var(--text)" }}>{notice}</p>}
        {error && <p role="alert" className="mb-4 border border-red-200 bg-red-50 text-red-700 p-3 text-sm text-center">{error}</p>}

        <form onSubmit={submit} className="space-y-3">
          <input type="email" required autoComplete="email" placeholder="Email" aria-label="Email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} style={{ borderColor: "var(--border)" }} />
          <input type="password" required minLength={isSignup ? 6 : undefined} autoComplete={isSignup ? "new-password" : "current-password"} placeholder={isSignup ? "Password (6 characters or more)" : "Password"} aria-label="Password" value={password} onChange={(e) => setPassword(e.target.value)} className={inputCls} style={{ borderColor: "var(--border)" }} />
          <button type="submit" disabled={busy !== null} className="flex items-center justify-center gap-2 w-full px-6 py-3.5 text-[11px] uppercase tracking-[0.22em] disabled:opacity-60" style={{ background: "var(--primary)", color: "#fff" }}>
            {busy === "form" ? <Loader2 className="w-4 h-4 animate-spin" /> : <>{isSignup ? "Create account" : "Log in"} <ArrowRight className="w-3.5 h-3.5" /></>}
          </button>
        </form>

        <div className="text-center mt-8 border-t pt-6" style={{ borderColor: "var(--border)" }}>
          <button type="button" onClick={startDemo} disabled={busy !== null} className="atelier-link inline-flex items-center gap-2 disabled:opacity-60">
            {busy === "demo" && <Loader2 className="w-3.5 h-3.5 animate-spin" />} View live demo
          </button>
          <p className="text-xs mt-2" style={{ color: "var(--text-muted)" }}>A shared account: anything you add there is visible to other visitors.</p>
        </div>
      </div>
    </div>
  );
}
