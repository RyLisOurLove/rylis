"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function ViewAsLisaButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function start() {
    setBusy(true); setError("");
    const response = await fetch("/api/impersonation", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
    setBusy(false);
    if (response.ok) router.push("/today");
    else setError("Could not open Lisa’s view.");
  }
  return <div>
    <button type="button" onClick={start} disabled={busy} className="btn-ghost">{busy ? "Opening…" : "View as Lisa"}</button>
    {error && <p role="alert" className="mt-2 text-xs text-rose-700">{error}</p>}
  </div>;
}
