"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
export default function LoginPage() {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <form
        className="w-full max-w-sm space-y-5 rounded-xl border border-border bg-card p-8"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError("");
          const password = new FormData(e.currentTarget).get("password");
          try {
            const res = await fetch("/api/auth/login", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                password,
                next: new URLSearchParams(location.search).get("next"),
              }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error);
            location.assign(data.next);
          } catch (err) {
            setError(err instanceof Error ? err.message : "Unable to sign in.");
          } finally {
            setBusy(false);
          }
        }}
      >
        <div>
          <h1 className="font-heading text-2xl">Marketing Director</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Sign in to the SLE & NWL dashboard.
          </p>
        </div>
        <label className="block text-sm">
          Password
          <Input
            name="password"
            type="password"
            autoComplete="current-password"
            required
            autoFocus
            className="mt-2"
          />
        </label>
        {error && (
          <p role="alert" className="text-sm text-red-400">
            {error}
          </p>
        )}
        <Button type="submit" disabled={busy} className="w-full">
          {busy ? "Signing in…" : "Sign in"}
        </Button>
      </form>
    </div>
  );
}
