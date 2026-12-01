"use client";

import { useEffect } from "react";

const KEY = "ce-leidas";
const DAY_MS = 24 * 3600000;
/** segundos con la nota a la vista para que cuente como lectura */
const READ_S = 5;

function recent(): Record<string, number> {
  try {
    const all = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Record<string, number>;
    return Object.fromEntries(Object.entries(all).filter(([, t]) => Date.now() - t < DAY_MS));
  } catch {
    return {};
  }
}

/** Cuenta una lectura real: 5 segundos con la pestaña visible y una sola vez por día y navegador. */
export function ViewBeacon({ id }: { id: string }) {
  useEffect(() => {
    if (recent()[id] || navigator.webdriver) return;
    let left = READ_S;
    const t = setInterval(() => {
      if (document.visibilityState !== "visible" || --left > 0) return;
      clearInterval(t);
      try {
        localStorage.setItem(KEY, JSON.stringify({ ...recent(), [id]: Date.now() }));
      } catch {
        /* sin almacenamiento: queda el control del servidor */
      }
      fetch("/api/view", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id }), keepalive: true }).catch(() => undefined);
    }, 1000);
    return () => clearInterval(t);
  }, [id]);
  return null;
}
