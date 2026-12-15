"use client";

import { useFormStatus } from "react-dom";

// A submit button that shows progress and can't be pressed twice.
export default function SubmitButton({ children, pending = "Working…", className = "btn btn-brand" }) {
  const status = useFormStatus();
  return (
    <button type="submit" className={className} disabled={status.pending} aria-disabled={status.pending}>
      {status.pending ? pending : children}
    </button>
  );
}
