"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

// Asks the server to book SportyBet codes for today's slips that have
// none, then reloads the page so the codes show.
export default function CodeBooker({ sport, quiet = false }) {
  const router = useRouter();
  const [state, setState] = useState("working");
  const [problems, setProblems] = useState([]);

  useEffect(() => {
    let stopped = false;
    fetch("/api/codes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sport }),
    })
      .then((r) => r.json())
      .then((result) => {
        if (stopped) return;
        if (result.booked > 0) {
          setState("done");
          router.refresh();
        } else {
          setProblems(result.problems || []);
          setState("none");
        }
      })
      .catch(() => !stopped && setState("none"));
    return () => {
      stopped = true;
    };
  }, [sport, router]);

  // Slips that already show a code: improve them silently.
  if (state === "done" || quiet) return null;
  return (
    <div className="small muted" role="status" aria-live="polite">
      <p>
        {state === "working"
          ? "Getting booking codes for these slips. This takes a few seconds."
          : "No booking code could be made right now. Reload the page in about 10 minutes to try again."}
      </p>
      {problems.length > 0 && (
        <ul style={{ margin: "6px 0 0", paddingLeft: 18 }}>
          {problems.map((p) => <li key={p}>{p}</li>)}
        </ul>
      )}
    </div>
  );
}
