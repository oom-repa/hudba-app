"use client";

import { useState, useTransition } from "react";
import { regenerateDemoData } from "@/app/actions";

/** Tlačítko „Přegenerovat demo data“ s potvrzením. */
export function DemoReset() {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState("");

  function reset() {
    if (!confirm("Smazat všechna demo data (kapela Pod Lípou, playlisty, poznámky a písničky demo účtů) a nahrát výchozí sadu znovu?")) return;
    setMessage("");
    startTransition(async () => {
      try {
        await regenerateDemoData();
        setMessage("Hotovo: demo je ve výchozím stavu.");
      } catch {
        setMessage("Přegenerování se nepovedlo. Zkuste to prosím znovu.");
      }
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button type="button" className="btn" disabled={pending} onClick={reset}>
        {pending ? "Přegenerovávám…" : "🔄 Přegenerovat demo data"}
      </button>
      {message && <span className="text-sm text-green-400">{message}</span>}
    </div>
  );
}
