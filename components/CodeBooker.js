"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

// Asks the server to book SportyBet codes for today's slips that have
// none, then reloads the page so the codes show.
export default function CodeBooker({ sport }) {
  const router = useRouter();
  const [state, setState] = useState("working");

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
          setState("none");
        }
      })
      .catch(() => !stopped && setState("none"));
    return () => {
      stopped = true;
    };
  }, [sport, router]);

  if (state === "done") return null;
  return (
    <p className="small muted" role="status" aria-live="polite">
      {state === "working"
        ? "Getting SportyBet codes for these slips. This takes a few seconds."
        : "SportyBet didn't give a code right now. Reload the page in a few minutes to try again."}
    </p>
  );
}
