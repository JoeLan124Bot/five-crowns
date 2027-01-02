"use client";

import { useEffect, useState } from "react";

export type HistoryGame = {
  gameNo: number;
  players: { name: string; total: number }[];
};

type HistoryState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; games: HistoryGame[] };

/**
 * Lädt die gespielten Partien aus der kleinen SQLite-Historie.
 * Rein optional: schlägt der Abruf fehl (offline, keine DB), bleibt die Liste
 * leer und die App funktioniert weiter wie bisher.
 */
export function useHistory(refreshKey?: number): HistoryState {
  const [state, setState] = useState<HistoryState>({ status: "loading" });

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    fetch("/api/games", { cache: "no-store", signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error(String(res.status));
        return res.json() as Promise<{ games?: HistoryGame[] }>;
      })
      .then((data) => {
        if (cancelled) return;
        setState({
          status: "ready",
          games: Array.isArray(data.games) ? data.games : [],
        });
      })
      .catch(() => {
        if (cancelled) return;
        setState({ status: "error" });
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [refreshKey]);

  return state;
}

/** Speichert ein beendetes Spiel; Fehler sind hier bewusst nicht fatal. */
export async function saveGameToHistory(
  id: string,
  players: { name: string; total: number }[],
): Promise<number | null> {
  try {
    const res = await fetch("/api/games", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, players }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { gameNo?: number };
    return typeof data.gameNo === "number" ? data.gameNo : null;
  } catch {
    return null;
  }
}
