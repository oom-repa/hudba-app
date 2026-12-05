"use client";

import { useSyncExternalStore } from "react";

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}

/** Hodnota uložená v localStorage (na serveru vrací výchozí hodnotu). */
export function useStored(key: string, fallback: string): [string, (value: string) => void] {
  const value = useSyncExternalStore(subscribe, () => localStorage.getItem(key) ?? fallback, () => fallback);
  function set(next: string) {
    localStorage.setItem(key, next);
    window.dispatchEvent(new StorageEvent("storage", { key }));
  }
  return [value, set];
}
