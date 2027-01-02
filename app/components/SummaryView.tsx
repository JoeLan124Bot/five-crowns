"use client";

import { useMemo } from "react";
import {
  TOTAL_ROUNDS,
  leaders,
  roundRows,
  totals,
  type GameState,
} from "@/lib/game";

type Props = {
  game: GameState;
  onBack: () => void;
  onReopen: () => void;
  onNewGame: () => void;
};

export default function SummaryView({ game, onBack, onReopen, onNewGame }: Props) {
  const { players } = game;
  const sums = useMemo(() => totals(game), [game]);
  const rows = useMemo(() => roundRows(game), [game]);
  const winners = useMemo(() => leaders(game), [game]);
  const played = game.scores.length;
  const maxEntries = players.length * TOTAL_ROUNDS;

  const ranked = [...players].sort((a, b) => (sums[a.id] ?? 0) - (sums[b.id] ?? 0));
  const bestPerRound = rows
    .filter((row) => row.complete)
    .reduce<Record<number, number>>((acc, row) => {
      acc[row.round] = Math.min(...players.map((p) => row.scores[p.id] ?? Infinity));
      return acc;
    }, {});

  return (
    <div className="space-y-6 lg:mx-auto lg:max-w-md lg:pt-4">
      <header className="flex items-center justify-between pt-1">
        <h1 className="text-xl font-bold">Auswertung</h1>
        <button
          type="button"
          onClick={onBack}
          className="rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-sm font-semibold active:scale-95 dark:border-stone-700 dark:bg-stone-900"
        >
          Zurück
        </button>
      </header>

      <p className="text-sm text-stone-900 dark:text-stone-100">
        {played} von {maxEntries} Einträgen · {game.finished ? "Spiel beendet" : "Spiel läuft noch"}
      </p>

      <section className="space-y-3">
        {ranked.map((player, index) => {
          const isWinner = game.finished && winners.includes(player.id);
          const share =
            index === 0 ? 100 : Math.round(((sums[ranked[0].id] ?? 1) / Math.max(1, sums[player.id] ?? 1)) * 100);
          return (
            <div
              key={player.id}
              className={[
                "rounded-2xl border p-4",
                isWinner
                  ? "border-emerald-400 bg-emerald-50 dark:border-emerald-500/50 dark:bg-emerald-500/10"
                  : "border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900",
              ].join(" ")}
            >
              <div className="flex items-baseline justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-lg font-bold">
                    {player.name}
                    {isWinner && (
                      <span className="ml-2 align-middle rounded-full bg-emerald-600 px-2 py-0.5 text-xs font-semibold text-white">
                        1. Platz
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-stone-900 dark:text-stone-100">
                    Platz {index + 1} von {ranked.length}
                  </p>
                </div>
                <p className="text-3xl font-bold tabular-nums">{sums[player.id] ?? 0}</p>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-stone-100 dark:bg-stone-800">
                <div
                  className="h-full rounded-full bg-amber-500"
                  style={{ width: `${Math.max(4, Math.min(100, share))}%` }}
                />
              </div>
            </div>
          );
        })}
      </section>

      <section>
        <h2 className="mb-2 text-sm font-bold uppercase tracking-wide text-stone-900 dark:text-stone-100">
          Runden
        </h2>
        <div className="overflow-x-auto rounded-2xl border border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="bg-stone-800 text-left text-xs uppercase tracking-wide text-stone-100 dark:bg-stone-200 dark:text-stone-900">
                <th className="px-2 py-2">Runde</th>
                {players.map((p) => (
                  <th key={p.id} className="px-2 py-2 text-right">
                    {p.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.round} className="border-t border-stone-200 dark:border-stone-800">
                  <td className="px-2 py-2 font-semibold tabular-nums">{row.round}</td>
                  {players.map((p) => {
                    const value = row.scores[p.id];
                    const best = bestPerRound[row.round];
                    return (
                      <td
                        key={p.id}
                        className={[
                          "px-2 py-2 text-right tabular-nums",
                          value !== undefined && row.complete && value === best
                            ? "font-bold text-emerald-700 dark:text-emerald-400"
                            : "",
                        ].join(" ")}
                      >
                        {value ?? "–"}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-stone-300 bg-stone-50 font-bold dark:border-stone-700 dark:bg-stone-800/60">
                <td className="px-2 py-3">Summe</td>
                {players.map((p) => (
                  <td key={p.id} className="px-2 py-3 text-right text-base tabular-nums">
                    {sums[p.id] ?? 0}
                  </td>
                ))}
              </tr>
            </tfoot>
          </table>
        </div>
        <p className="mt-2 text-xs text-stone-900 dark:text-stone-100">
          Niedrigste Gesamtpunktzahl gewinnt. Grün = bester Wert der Runde.
        </p>
      </section>

      <div className="space-y-2">
        {!game.finished && (
          <button
            type="button"
            onClick={onReopen}
            className="w-full rounded-2xl bg-amber-500 px-5 py-3 text-base font-bold text-white active:scale-95"
          >
            Weiterspielen
          </button>
        )}
        {game.finished && (
          <button
            type="button"
            onClick={onReopen}
            className="w-full rounded-2xl border border-stone-300 bg-white px-5 py-3 text-sm font-semibold active:scale-95 dark:border-stone-700 dark:bg-stone-900"
          >
            Korrektur / weiterspielen
          </button>
        )}
        <button
          type="button"
          onClick={onNewGame}
          className="w-full rounded-2xl border border-stone-300 bg-white px-5 py-3 text-sm font-semibold active:scale-95 dark:border-stone-700 dark:bg-stone-900"
        >
          Neues Spiel
        </button>
      </div>
    </div>
  );
}
