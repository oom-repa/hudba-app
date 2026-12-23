"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { FEEDBACK_KINDS, type FeedbackKind } from "@/lib/feedback";

type Context = Record<string, string | number | boolean>;
type Preset = { kind?: FeedbackKind; message?: string };

const OPEN_EVENT = "feedback:open";
let lastError = "";

/** Otevře panel zpětné vazby (např. s předvyplněným textem). */
export function openFeedback(preset: Preset = {}) {
  window.dispatchEvent(new CustomEvent<Preset>(OPEN_EVENT, { detail: preset }));
}

/** Pošle zpětnou vazbu; stránku, okno a poslední chybu z konzole přiloží samo. Účet, verzi a prohlížeč doplní server. */
async function sendFeedback(data: { kind: FeedbackKind; message: string; rating?: "up" | "down"; who?: string; context?: Context }) {
  const res = await fetch("/api/feedback", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ...data,
      who: data.who ?? localStorage.getItem("feedbackWho") ?? "",
      url: location.pathname + location.search,
      viewport: `${window.innerWidth}×${window.innerHeight}`,
      lastError,
    }),
  });
  if (!res.ok) throw new Error(res.status === 429 ? ((await res.json().catch(() => null)) as { error?: string } | null)?.error : "Odeslání se nepovedlo, zkuste to znovu.");
}

/** Jednou v layoutu: zachytává chyby z konzole, ukládá `?od=jmeno` do cookie a vykresluje panel. */
export function FeedbackRoot() {
  const [preset, setPreset] = useState<Preset | null>(null);

  useEffect(() => {
    const od = new URLSearchParams(location.search).get("od");
    if (od) document.cookie = `od=${encodeURIComponent(od)}; path=/; max-age=31536000; samesite=lax`;

    const remember = (text: string) => (lastError = text.slice(0, 1000));
    const onError = (e: ErrorEvent) => remember(e.message);
    const onRejection = (e: PromiseRejectionEvent) => remember(String(e.reason));
    const original = console.error;
    console.error = (...args: unknown[]) => {
      remember(args.map((a) => (a instanceof Error ? a.message : String(a))).join(" "));
      original(...args);
    };
    const onOpen = (e: Event) => setPreset((e as CustomEvent<Preset>).detail ?? {});
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => {
      console.error = original;
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
      window.removeEventListener(OPEN_EVENT, onOpen);
    };
  }, []);

  return preset ? <FeedbackPanel preset={preset} onClose={() => setPreset(null)} /> : null;
}

/** Tlačítko v hlavičce; v režimu hraní (koncert, živá session) se schová, ať nepřekáží akordům. */
export function FeedbackButton() {
  const pathname = usePathname();
  if (pathname.startsWith("/play") || pathname.startsWith("/live/")) return null;
  return (
    <button className="text-sm text-zinc-300 hover:text-amber-400" onClick={() => openFeedback()}>
      💬 Zpětná vazba
    </button>
  );
}

/** Odkaz u písničky: hlášení chyby s předvyplněným názvem. */
export function SongErrorLink({ title, artist }: { title: string; artist: string }) {
  return (
    <button
      className="text-sm text-zinc-400 underline hover:text-amber-400"
      onClick={() => openFeedback({ kind: "chyba", message: `Chyba v akordech / textu: „${title}“${artist ? ` (${artist})` : ""}\n` })}
    >
      Chyba v akordech / textu?
    </button>
  );
}

function Modal({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-3 sm:items-center" onClick={onClose}>
      <div className="w-full max-w-md space-y-3 rounded-xl border border-zinc-700 bg-zinc-900 p-4 text-zinc-100" onClick={(e) => e.stopPropagation()}>
        {children}
      </div>
    </div>
  );
}

function FeedbackPanel({ preset, onClose }: { preset: Preset; onClose: () => void }) {
  const [kind, setKind] = useState<FeedbackKind>(preset.kind ?? "chyba");
  const [message, setMessage] = useState(preset.message ?? "");
  const [who, setWho] = useState(() => localStorage.getItem("feedbackWho") ?? "");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [error, setError] = useState("");
  const dictation = useDictation((text) => setMessage((m) => (m ? `${m} ${text}` : text)));

  async function submit() {
    setState("sending");
    localStorage.setItem("feedbackWho", who);
    try {
      await sendFeedback({ kind, message, who });
      setState("sent");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Odeslání se nepovedlo, zkuste to znovu.");
      setState("error");
    }
  }

  if (state === "sent") {
    return (
      <Modal onClose={onClose}>
        <p>Díky, zpětná vazba dorazila. 🙏</p>
        <button className="btn-primary w-full" onClick={onClose}>
          Zavřít
        </button>
      </Modal>
    );
  }

  return (
    <Modal onClose={onClose}>
      <div className="flex items-center justify-between">
        <h2 className="font-bold">Zpětná vazba</h2>
        <button className="text-zinc-400" onClick={onClose} aria-label="Zavřít">
          ✕
        </button>
      </div>
      <div className="flex gap-2">
        {(Object.keys(FEEDBACK_KINDS) as FeedbackKind[]).map((k) => (
          <button key={k} className={kind === k ? "btn-primary flex-1" : "btn flex-1"} onClick={() => setKind(k)}>
            {FEEDBACK_KINDS[k]}
          </button>
        ))}
      </div>
      <div className="relative">
        <textarea
          className="input pr-12"
          rows={5}
          autoFocus
          placeholder="Co nefunguje, co chybí, jak se vám s tím hraje…"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />
        {dictation.supported && (
          <button
            type="button"
            className={`absolute top-2 right-2 rounded-full px-2 py-1 ${dictation.listening ? "bg-red-600" : "bg-zinc-800"}`}
            onClick={dictation.toggle}
            aria-label="Diktovat"
            title="Diktovat"
          >
            🎤
          </button>
        )}
      </div>
      <input className="input" placeholder="Kdo jste? (nepovinné)" value={who} onChange={(e) => setWho(e.target.value)} />
      {state === "error" && <p className="text-sm text-red-400">{error}</p>}
      <button className="btn-primary w-full" disabled={!message.trim() || state === "sending"} onClick={submit}>
        {state === "sending" ? "Odesílám…" : "Odeslat"}
      </button>
    </Modal>
  );
}

/** Zeptá se jen jednou za návštěvu (záložku prohlížeče). */
export function shouldAskQuestion() {
  if (sessionStorage.getItem("feedbackAsked")) return false;
  sessionStorage.setItem("feedbackAsked", "1");
  return true;
}

/** Otázka po dohrání: palec nahoru/dolů a nepovinná věta; kontext (počet písniček, režim spojení…) se přiloží. */
export function FeedbackQuestion({ question, context, onClose }: { question: string; context: Context; onClose: () => void }) {
  const [rating, setRating] = useState<"up" | "down" | null>(null);
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);

  async function submit() {
    if (!rating) return;
    setSent(true);
    await sendFeedback({ kind: "dojem", rating, message, context }).catch(() => {});
  }

  return (
    <Modal onClose={onClose}>
      {sent ? (
        <>
          <p>Díky! 🙏</p>
          <button className="btn-primary w-full" onClick={onClose}>
            Zavřít
          </button>
        </>
      ) : (
        <>
          <div className="flex items-center justify-between">
            <h2 className="font-bold">{question}</h2>
            <button className="text-zinc-400" onClick={onClose} aria-label="Zavřít">
              ✕
            </button>
          </div>
          <div className="flex gap-2">
            <button className={`flex-1 text-3xl ${rating === "up" ? "btn-primary" : "btn"}`} onClick={() => setRating("up")} aria-label="Ano">
              👍
            </button>
            <button className={`flex-1 text-3xl ${rating === "down" ? "btn-primary" : "btn"}`} onClick={() => setRating("down")} aria-label="Ne">
              👎
            </button>
          </div>
          <input className="input" placeholder="Chcete něco dodat? (nepovinné)" value={message} onChange={(e) => setMessage(e.target.value)} />
          <button className="btn-primary w-full" disabled={!rating} onClick={submit}>
            Odeslat
          </button>
        </>
      )}
    </Modal>
  );
}

type Recognition = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  onresult: (e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void;
  onend: () => void;
};

/** Diktování přes Web Speech API (Chrome, Safari); jinde se tlačítko neukáže. */
function useDictation(onText: (text: string) => void) {
  const [listening, setListening] = useState(false);
  const recognition = useRef<Recognition | null>(null);
  const [Ctor] = useState(() => {
    const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
    return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
  });

  useEffect(() => () => recognition.current?.stop(), []);

  function toggle() {
    if (!Ctor) return;
    if (listening) {
      recognition.current?.stop();
      return;
    }
    const r = new Ctor();
    r.lang = "cs-CZ";
    r.interimResults = false;
    r.continuous = true;
    r.onresult = (e) => {
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) onText(e.results[i][0].transcript.trim());
      }
    };
    r.onend = () => setListening(false);
    recognition.current = r;
    r.start();
    setListening(true);
  }

  return { supported: Boolean(Ctor), listening, toggle };
}
