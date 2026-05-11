"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function StartupForm() {
  const router = useRouter();
  const [incubateeName, setIncubateeName] = useState("");
  const [slNo, setSlNo] = useState(1);
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);

    const response = await fetch("/api/startups", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slNo, incubateeName, isOperational: true }),
    });

    setLoading(false);

    if (response.ok) {
      router.push("/startups");
      router.refresh();
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4 rounded-lg border bg-white p-4">
      <h2 className="text-base font-semibold">Create Startup</h2>
      <div>
        <label className="mb-1 block text-sm">SL No</label>
        <input
          type="number"
          value={slNo}
          onChange={(event) => setSlNo(Number(event.target.value))}
          className="w-full rounded border px-3 py-2"
          required
        />
      </div>
      <div>
        <label className="mb-1 block text-sm">Incubatee Name</label>
        <input
          value={incubateeName}
          onChange={(event) => setIncubateeName(event.target.value)}
          className="w-full rounded border px-3 py-2"
          required
        />
      </div>
      <button
        type="submit"
        disabled={loading}
        className="rounded bg-slate-900 px-4 py-2 text-white disabled:opacity-60"
      >
        {loading ? "Creating..." : "Create"}
      </button>
    </form>
  );
}
