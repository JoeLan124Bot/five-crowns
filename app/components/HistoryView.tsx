"use client";

import { useHistory } from "@/lib/history";

type Props = {
  refreshKey?: number;
  onBack: () => void;
};

export default function HistoryView({ refreshKey, onBack }: Props) {
  const state = useHistory(refreshKey);

  return (
    <div className="space-y-5 lg:mx-auto lg:max-w-md lg:pt-4">
      <header className="flex items-center justify-between pt-1">
        <h1 className="text-xl font-bold">Gespielte Partien</h1>
        <button
          type="button"
          onClick={onBack}
          className="rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-sm font-semibold active:scale-95 dark:border-stone-700 dark:bg-stone-900"
        >
          Zurück
        </button>
      </header>

      <p className="text-sm text-stone-900 dark:text-stone-100">
        Aus der kleinen SQLite-Historie: Spielnummer, Name und Gesamtpunkte am Spielende.
      </p>

      {state.status === "loading" && (
        <p className="text-sm text-stone-900 dark:text-stone-100">Lade Historie …</p>
      )}

      {state.status === "error" && (
        <p className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">
          Historie nicht erreichbar – die App läuft weiter, gespeicherte Partien können
          aber gerade nicht angezeigt werden.
        </p>
      )}

      {state.status === "ready" && state.games.length === 0 && (
        <p className="rounded-2xl border border-stone-200 bg-white px-4 py-6 text-center text-sm text-stone-900 dark:border-stone-800 dark:bg-stone-900 dark:text-stone-100">
          Noch keine Partie gespeichert. Sobald du ein Spiel zu Ende spielst, steht
          es hier.
        </p>
      )}

      {state.status === "ready" && state.games.length > 0 && (
        <ul className="space-y-3">
          {state.games.map((game) => (
            <li
              key={game.gameNo}
              className="rounded-2xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900"
            >
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="text-lg font-bold">Spiel Nr. {game.gameNo}</h2>
                <span className="text-xs font-medium text-stone-900 dark:text-stone-100">
                  {game.players.length} Spieler
                </span>
              </div>
              <ul className="mt-2 divide-y divide-stone-200 dark:divide-stone-800">
                {[...game.players]
                  .sort((a, b) => a.total - b.total)
                  .map((p) => (
                    <li key={p.name} className="flex items-center justify-between gap-3 py-2">
                      <span className="truncate text-base font-medium">{p.name}</span>
                      <span className="text-lg font-bold tabular-nums">{p.total}</span>
                    </li>
                  ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
