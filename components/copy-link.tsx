"use client";

import { useState } from "react";

/** Odkaz k zkopírování (pozvánka do kapely). */
export function CopyLink({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex gap-2">
      <input readOnly value={url} className="input font-mono text-sm" onFocus={(e) => e.target.select()} />
      <button
        type="button"
        className="btn whitespace-nowrap"
        onClick={async () => {
          await navigator.clipboard.writeText(url);
          setCopied(true);
        }}
      >
        {copied ? "Zkopírováno ✓" : "Kopírovat"}
      </button>
    </div>
  );
}
