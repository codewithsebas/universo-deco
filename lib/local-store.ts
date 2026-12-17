"use client";

import { useSyncExternalStore } from "react";

// Pequeño store sobre localStorage, compatible con el render del servidor.
const listeners = new Map<string, Set<() => void>>();

export function readLocal(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeLocal(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {}
  listeners.get(key)?.forEach((l) => l());
}

function subscribe(key: string, cb: () => void) {
  if (!listeners.has(key)) listeners.set(key, new Set());
  listeners.get(key)!.add(cb);
  const onStorage = (e: StorageEvent) => e.key === key && cb();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.get(key)?.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

export function useLocal(key: string): string | null {
  return useSyncExternalStore(
    (cb) => subscribe(key, cb),
    () => readLocal(key),
    () => null,
  );
}
