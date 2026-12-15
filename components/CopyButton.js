"use client";

import { useState } from "react";

export default function CopyButton({ text, label = "Copy", className = "btn btn-line" }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const area = document.createElement("textarea");
      area.value = text;
      document.body.appendChild(area);
      area.select();
      document.execCommand("copy");
      area.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <button type="button" className={className} onClick={copy} aria-live="polite">
      <svg width="16" height="16" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
        {copied ? <path d="M2 7.5l3 3 7-7" /> : (<><rect x="5" y="5" width="8" height="8" rx="1.5" /><path d="M10.5 3H3.5A1 1 0 0 0 2.5 4v7" /></>)}
      </svg>
      {copied ? "Copied" : label}
    </button>
  );
}
