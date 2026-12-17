"use client";

import { useEffect, useRef } from "react";

/**
 * Lectores de código de barras USB/Bluetooth en modo teclado: escriben el código muy rápido y terminan con Enter.
 * Este hook los detecta cuando el foco NO está en un campo de texto (si lo está, el propio campo recibe el código).
 */
export function useKeyboardWedge(onScan: (code: string) => void, { enabled = true, maxGapMs = 60, minLength = 4 } = {}) {
  const cb = useRef(onScan);
  useEffect(() => {
    cb.current = onScan;
  }, [onScan]);

  useEffect(() => {
    if (!enabled) return;
    let buffer = "";
    let last = 0;
    const onKey = (e: KeyboardEvent) => {
      const el = document.activeElement;
      if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement || (el instanceof HTMLElement && el.isContentEditable)) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const now = performance.now();
      if (now - last > maxGapMs) buffer = "";
      last = now;
      if (e.key === "Enter") {
        if (buffer.length >= minLength) {
          e.preventDefault();
          cb.current(buffer);
        }
        buffer = "";
        return;
      }
      if (e.key.length === 1) buffer += e.key;
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [enabled, maxGapMs, minLength]);
}
