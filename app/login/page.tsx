"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import Footer from "@/components/Footer";

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const needAdmin = params.get("need") === "admin";
  const explicitNext = params.get("next");

  const [role, setRole] = useState<"staff" | "admin">(needAdmin ? "admin" : "staff");
  const [staffName, setStaffName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role, staffName, password }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || "Something went wrong");
        setLoading(false);
        return;
      }
      if (role === "staff") localStorage.setItem("onyx_staff_name", staffName.trim());
      // A specific "next" (set by middleware when redirecting from a
      // protected page) always wins. Otherwise, route by the role that
      // was actually granted - not just whichever tab was selected -
      // since typing the admin password on the Staff tab upgrades you.
      const dest = explicitNext || (data.role === "admin" ? "/admin" : "/events");
      router.push(dest);
      router.refresh();
    } catch {
      setError("Network error - try again");
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col justify-between px-6 safe-top safe-bottom">
      <div className="flex-1 flex flex-col justify-center max-w-sm w-full mx-auto">
        <div className="flex flex-col items-center mb-10">
          <div className="relative w-16 h-16 mb-4 rounded-2xl overflow-hidden ring-1 ring-onyx-border">
            <Image src="/icon-192.png" alt="Onyx" fill sizes="64px" />
          </div>
          <h1 className="font-display text-3xl font-semibold tracking-wide uppercase">
            Onyx <span className="text-onyx-red">Events</span>
          </h1>
          <p className="text-onyx-mute text-sm mt-1">Point of Sale</p>
        </div>

        <div className="flex bg-onyx-surface rounded-xl p-1 mb-6">
          <button
            type="button"
            onClick={() => setRole("staff")}
            className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition ${
              role === "staff" ? "bg-onyx-red text-white" : "text-onyx-mute"
            }`}
          >
            Staff
          </button>
          <button
            type="button"
            onClick={() => setRole("admin")}
            className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition ${
              role === "admin" ? "bg-onyx-red text-white" : "text-onyx-mute"
            }`}
          >
            Admin
          </button>
        </div>

        <form onSubmit={submit} className="space-y-4">
          {role === "staff" && (
            <div>
              <label className="text-xs text-onyx-mute uppercase tracking-wide mb-1.5 block">
                Your name
              </label>
              <input
                autoFocus
                value={staffName}
                onChange={(e) => setStaffName(e.target.value)}
                placeholder="e.g. Nimal"
                className="w-full bg-onyx-surface border border-onyx-border rounded-xl px-4 py-3.5 text-base outline-none focus:border-onyx-red transition"
              />
            </div>
          )}
          <div>
            <label className="text-xs text-onyx-mute uppercase tracking-wide mb-1.5 block">
              {role === "admin" ? "Admin password" : "Staff password"}
            </label>
            <input
              type="password"
              inputMode="text"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full bg-onyx-surface border border-onyx-border rounded-xl px-4 py-3.5 text-base outline-none focus:border-onyx-red transition"
            />
          </div>

          {error && <p className="text-onyx-red text-sm">{error}</p>}

          <button
            type="submit"
            disabled={loading || !password || (role === "staff" && !staffName.trim())}
            className="w-full bg-onyx-red text-white font-semibold rounded-xl py-3.5 mt-2 disabled:opacity-40 active:scale-[0.98] transition"
          >
            {loading ? "Signing in…" : "Continue"}
          </button>
        </form>
      </div>
      <Footer />
    </div>
  );
}
