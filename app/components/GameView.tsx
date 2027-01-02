"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  CARDS_PER_ROUND,
  TOTAL_ROUNDS,
  addScore,
  currentEntry,
  editScore,
  entryIndexFor,
  entryPlayerIndex,
  leaders,
  parseScore,
  roundRows,
  totals,
  undoLastScore,
  type GameState,
  type Player,
} from "@/lib/game";

type Props = {
  game: GameState;
  onChange: (next: GameState) => void;
  onFinish: () => void;
  onNewGame: () => void;
};

const COLORS = [
  "bg-amber-500",
  "bg-sky-500",
  "bg-emerald-500",
  "bg-violet-500",
  "bg-rose-500",
  "bg-teal-500",
  "bg-indigo-500",
  "bg-orange-600",
];

function colorFor(players: Player[], id: string): string {
  const index = players.findIndex((p) => p.id === id);
  return COLORS[(index < 0 ? 0 : index) % COLORS.length];
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function GameView({ game, onChange, onFinish, onNewGame }: Props) {
  const { players } = game;
  const N = players.length;

  const entry = useMemo(() => currentEntry(game), [game]);
  const sums = useMemo(() => totals(game), [game]);
  const rows = useMemo(() => roundRows(game), [game]);
  const winners = useMemo(() => leaders(game), [game]);

  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  /** Index des Eintrags, der gerade korrigiert wird (null = neuer Eintrag) */
  const [editing, setEditing] = useState<number | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const currentRowRef = useRef<HTMLTableRowElement | null>(null);

  const lastEntryIndex = game.scores.length - 1;
  const editPlayer = useMemo(
    () => (editing === null ? undefined : players[entryPlayerIndex(game, editing)]),
    [editing, game, players],
  );

  // Aktuelle Zeile im Blick behalten, wenn eine Runde weitergezählt wird.
  useEffect(() => {
    currentRowRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [entry?.entryIndex, entry?.round]);

  function handleDigit(value: string) {
    setDraft(value.replace(/\D/g, "").slice(0, 3));
    if (error) setError("");
  }

  function submit() {
    const value = parseScore(draft);
    if (value === null) {
      setError(draft.trim() === "" ? "Bitte Punkte eingeben." : "Bitte 0 bis 999 eingeben.");
      return;
    }
    onChange(editing !== null ? editScore(game, editing, value) : addScore(game, value));
    setEditing(null);
    setDraft("");
    setError("");
    // Fokus halten, damit mehrere Werte schnell hintereinander gehen.
    requestAnimationFrame(() => inputRef.current?.focus({ preventScroll: true }));
  }

  function startEditing(entryIndex: number) {
    const score = game.scores[entryIndex];
    if (score === undefined) return;
    setDraft(String(score));
    setEditing(entryIndex);
    setError("");
    requestAnimationFrame(() => {
      inputRef.current?.focus({ preventScroll: true });
      inputRef.current?.select();
    });
  }

  function cancelEditing() {
    setEditing(null);
    setDraft("");
    setError("");
  }

  function undo() {
    if (editing !== null) {
      cancelEditing();
      return;
    }
    if (game.scores.length === 0) return;
    onChange(undoLastScore(game));
    setDraft("");
    setError("");
  }

  const activeRound = entry?.round ?? TOTAL_ROUNDS;
  const isRoundStart = !!entry && entry.entryIndex % N === 0;

  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start lg:gap-6">
      <div className="min-w-0 lg:col-start-1">
      <header className="flex items-center justify-between gap-2 pt-1 lg:pt-0">
        <div>
          <h1 className="text-xl font-bold leading-tight">Five Crowns</h1>
          <p className="text-xs font-medium text-stone-900 dark:text-stone-100">
            Runde {activeRound} von {TOTAL_ROUNDS} · {CARDS_PER_ROUND[activeRound - 1]} Karten
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={undo}
            disabled={editing === null && game.scores.length === 0}
            aria-label={editing !== null ? "Korrektur abbrechen" : "Letzten Eintrag löschen"}
            title={editing !== null ? "Korrektur abbrechen" : "Letzten Eintrag löschen"}
            className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-base font-semibold text-stone-700 active:scale-95 disabled:opacity-35 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200"
          >
            ↶
          </button>
          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            className="rounded-xl bg-stone-900 px-4 py-2 text-sm font-semibold text-white active:scale-95 dark:bg-stone-100 dark:text-stone-900"
          >
            Stand
          </button>
        </div>
      </header>

      {entry ? (
        <section className="mt-2 flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-3 py-2 shadow-sm dark:border-stone-800 dark:bg-stone-900">
          <span
            className="shrink-0 text-[11px] font-bold uppercase tracking-wide text-amber-600 dark:text-amber-400"
          >
            Jetzt dran
          </span>
          <span className="truncate text-xl font-bold leading-none">{entry.player.name}</span>
          <span className="ml-auto shrink-0 truncate pl-2 text-xs font-medium">
            {isRoundStart && N > 1
              ? `beginnt Runde ${entry.round}`
              : `Runde ${entry.round} · ${CARDS_PER_ROUND[entry.round - 1]} Karten`}
          </span>
        </section>
      ) : (
        <section className="mt-4 rounded-3xl border border-emerald-300 bg-emerald-50 p-5 dark:border-emerald-500/40 dark:bg-emerald-500/10">
          <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
            Alle Runden gespielt
          </p>
          <h2 className="mt-1 text-2xl font-bold">Auswertung</h2>
          <p className="mt-1 text-sm text-stone-900 dark:text-stone-100">
            {winners.length === 1
              ? `${players.find((p) => p.id === winners[0])?.name} hat die wenigsten Punkte.`
              : "Mehrere Spieler stehen gleichauf."}
          </p>
          <button
            type="button"
            onClick={onFinish}
            className="mt-4 w-full rounded-2xl bg-emerald-600 px-5 py-3 text-base font-bold text-white active:scale-95"
          >
            Auswertung ansehen
          </button>
        </section>
      )}

      <section className="mt-3">
        <div className="overflow-x-auto rounded-2xl border border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="bg-stone-800 text-left text-xs uppercase tracking-wide text-stone-100 dark:bg-stone-200 dark:text-stone-900">
                <th className="px-2 py-2 font-semibold">Runde</th>
                <th className="px-2 py-2 font-semibold">Karten</th>
                {players.map((p) => (
                  <th key={p.id} className="px-2 py-2 text-right font-semibold">
                    {p.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const active = entry?.round === row.round;
                return (
                  <tr
                    key={row.round}
                    ref={active ? currentRowRef : undefined}
                    className={[
                      "border-t border-stone-200 dark:border-stone-800",
                      active ? "bg-amber-50 dark:bg-amber-500/10" : "",
                    ].join(" ")}
                  >
                    <td className="px-2 py-2 font-semibold tabular-nums">
                      <span className="flex items-center gap-1">
                        {row.round}
                        {active && (
                          <span className="inline-block h-1.5 w-1.5 rounded-full bg-amber-500" />
                        )}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-2 py-2 font-medium text-stone-900 dark:text-stone-100">{row.cards}</td>
                    {players.map((p) => {
                      const value = row.scores[p.id];
                      const index = entryIndexFor(game, row.round, p.id);
                      return (
                        <td key={p.id} className="px-1 py-1 text-right tabular-nums">
                          {value !== undefined && index >= 0 ? (
                            <button
                              type="button"
                              onClick={() => startEditing(index)}
                              aria-label={`${p.name}, Runde ${row.round}: ${value} Punkte ändern`}
                              className={[
                                "min-w-10 rounded-lg px-2 py-1 text-right font-semibold",
                                editing === index
                                  ? "bg-amber-500 text-white"
                                  : index === lastEntryIndex
                                    ? "bg-stone-100 text-stone-900 dark:bg-stone-800 dark:text-stone-100"
                                    : "text-stone-800 dark:text-stone-100",
                              ].join(" ")}
                            >
                              {value}
                            </button>
                          ) : (
                            <span className="block px-2 py-1 text-stone-900/25 dark:text-stone-100/25">
                              ·
                            </span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-stone-300 bg-stone-50 font-bold dark:border-stone-700 dark:bg-stone-800/60">
                <td colSpan={2} className="px-2 py-3">
                  Summe
                </td>
                {players.map((p) => (
                  <td key={p.id} className="px-2 py-3 text-right text-base tabular-nums">
                    {sums[p.id] ?? 0}
                  </td>
                ))}
              </tr>
            </tfoot>
          </table>
        </div>
        <p className="mt-2 text-xs text-stone-900 dark:text-stone-100">Zahl antippen, um sie zu korrigieren.</p>
      </section>

      <button
        type="button"
        onClick={onFinish}
        className="mt-4 w-full rounded-2xl border border-stone-300 bg-white px-5 py-3 text-sm font-semibold text-stone-700 active:scale-95 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200"
      >
        Gesamtstand & Auswertung
      </button>

      {!entry && (
        <p className="mt-4 rounded-2xl border border-stone-300 bg-white px-4 py-3 text-sm font-medium dark:border-stone-700 dark:bg-stone-900">
          Alle Runden eingetragen – oben geht&apos;s zur Auswertung.
        </p>
      )}
      </div>

      {entry && (
        <aside
          aria-label="Punkte eingeben"
          className="safe-bottom fixed inset-x-0 bottom-0 z-20 border-t border-stone-200 bg-white/95 px-4 pt-3 backdrop-blur dark:border-stone-800 dark:bg-stone-950/95 lg:sticky lg:inset-x-auto lg:top-5 lg:col-start-2 lg:row-start-1 lg:block lg:rounded-2xl lg:border lg:border-stone-200 lg:bg-white lg:p-4 lg:pb-4 lg:shadow-sm lg:backdrop-blur-none dark:lg:border-stone-800 dark:lg:bg-stone-900"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
            className="mx-auto max-w-md lg:max-w-none"
          >
            <div className="mb-2 flex items-start justify-between gap-2">
              <label
                htmlFor="score-input"
                className="block min-w-0 truncate text-sm font-semibold text-stone-900 dark:text-stone-100 lg:hidden"
              >
                {editing !== null && editPlayer
                  ? `Korrektur: ${editPlayer.name} (Runde ${Math.floor(editing / N) + 1})`
                  : `Punkte für ${entry.player.name} (Runde ${entry.round})`}
              </label>
              <div className="hidden min-w-0 lg:block">
                <p className="text-[11px] font-bold uppercase tracking-wide text-amber-600 dark:text-amber-400">
                  {editing !== null ? "Korrektur" : "Jetzt dran"}
                </p>
                <p className="truncate text-2xl font-bold leading-tight">
                  {editing !== null && editPlayer ? editPlayer.name : entry.player.name}
                </p>
                <p className="truncate text-xs font-medium">
                  {editing !== null
                    ? `Runde ${Math.floor(editing / N) + 1}`
                    : `Runde ${entry.round} · ${CARDS_PER_ROUND[entry.round - 1]} Karten`}
                </p>
              </div>
              {editing !== null && (
                <button
                  type="button"
                  onClick={cancelEditing}
                  className="shrink-0 text-sm font-medium text-stone-900 underline dark:text-stone-100"
                >
                  Abbrechen
                </button>
              )}
            </div>
            <div className="flex gap-2 lg:flex-col">
              <input
                id="score-input"
                ref={inputRef}
                value={draft}
                onChange={(e) => handleDigit(e.target.value)}
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                autoComplete="off"
                enterKeyHint="done"
                placeholder="0"
                aria-label="Punkte"
                aria-invalid={!!error}
                autoFocus
                className="min-w-0 flex-1 rounded-2xl border-2 border-stone-300 bg-white px-4 py-3 text-center text-3xl font-bold tabular-nums outline-none focus:border-amber-500 dark:border-stone-700 dark:bg-stone-900 lg:w-full lg:flex-none"
              />
              <button
                type="submit"
                className="shrink-0 rounded-2xl bg-amber-500 px-4 py-3 text-base font-bold text-white active:scale-95 lg:w-full"
              >
                {editing !== null ? "Übernehmen" : "Eintragen"}
              </button>
            </div>
            {error && (
              <p className="mt-2 text-sm font-medium text-rose-600 dark:text-rose-400">{error}</p>
            )}
            <p className="mt-3 hidden text-xs font-medium lg:block">
              Zahlen eintippen oder in der Tabelle antippen, um zu korrigieren.
            </p>
          </form>
        </aside>
      )}

      {sheetOpen && (
        <div
          className="fixed inset-0 z-30 flex items-end justify-center"
          role="dialog"
          aria-modal="true"
          aria-label="Gesamtstand"
        >
          <button
            type="button"
            aria-label="Schließen"
            onClick={() => setSheetOpen(false)}
            className="absolute inset-0 bg-black/40"
          />
          <div className="safe-bottom relative max-h-[85dvh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-stone-200 bg-white px-4 pt-3 dark:border-stone-800 dark:bg-stone-900">
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-stone-300 dark:bg-stone-700" />
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Gesamtstand</h2>
              <button
                type="button"
                onClick={() => setSheetOpen(false)}
                className="rounded-lg px-3 py-1 text-sm font-semibold text-stone-900 dark:text-stone-100"
              >
                Schließen
              </button>
            </div>
            <ul className="mt-3 divide-y divide-stone-200 dark:divide-stone-800">
              {[...players]
                .sort((a, b) => (sums[a.id] ?? 0) - (sums[b.id] ?? 0))
                .map((p) => (
                  <li key={p.id} className="flex items-center gap-3 py-3">
                    <span
                      className={`flex h-9 w-9 items-center justify-center rounded-xl text-xs font-bold text-white ${colorFor(players, p.id)}`}
                      aria-hidden
                    >
                      {initials(p.name)}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-base font-medium">
                      {p.name}
                      {game.finished && winners.includes(p.id) && (
                        <span className="ml-2 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                          Sieg
                        </span>
                      )}
                    </span>
                    <span className="text-xl font-bold tabular-nums">{sums[p.id] ?? 0}</span>
                  </li>
                ))}
            </ul>
            <button
              type="button"
              onClick={() => {
                setSheetOpen(false);
                onNewGame();
              }}
              className="my-4 w-full rounded-2xl border border-stone-300 px-5 py-3 text-sm font-semibold text-stone-700 active:scale-95 dark:border-stone-700 dark:text-stone-200"
            >
              Neues Spiel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
