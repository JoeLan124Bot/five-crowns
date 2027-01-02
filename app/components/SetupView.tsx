"use client";

import { useMemo, useState } from "react";
import { cleanName, createPlayer, type Player } from "@/lib/game";

type Props = {
  players: Player[];
  onSavePlayers: (players: Player[]) => void;
  onStart: (selected: Player[], starterId: string) => void;
  hasGame: boolean;
  onResume: () => void;
  onHistory: () => void;
};

/** Vorauswahl: die zuletzt gespeicherten Namen (z. B. Daniela & Johannes). */
function initialSelection(players: Player[]): string[] {
  return players.map((p) => p.id);
}

export default function SetupView({
  players,
  onSavePlayers,
  onStart,
  hasGame,
  onResume,
  onHistory,
}: Props) {
  const [selected, setSelected] = useState<string[]>(() => initialSelection(players));
  const [starterId, setStarterId] = useState<string>(() => players[0]?.id ?? "");
  const [newName, setNewName] = useState("");
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState("");

  const selectedPlayers = useMemo(
    () => players.filter((p) => selected.includes(p.id)),
    [players, selected],
  );

  // Wer beginnt, muss ein ausgewählter Spieler sein – ohne Effekt, direkt abgeleitet.
  const effectiveStarterId = selectedPlayers.some((p) => p.id === starterId)
    ? starterId
    : (selectedPlayers[0]?.id ?? "");

  function toggle(id: string) {
    setError("");
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  function addPlayer() {
    const name = cleanName(newName);
    if (!name) return;
    if (players.some((p) => p.name.toLowerCase() === name.toLowerCase())) {
      setError(`„${name}“ gibt es schon.`);
      return;
    }
    const player = createPlayer(name);
    onSavePlayers([...players, player]);
    setSelected((prev) => [...prev, player.id]);
    setNewName("");
    setError("");
  }

  function renamePlayer(id: string, value: string) {
    const name = cleanName(value);
    if (!name) return;
    onSavePlayers(players.map((p) => (p.id === id ? { ...p, name } : p)));
  }

  function removePlayer(id: string) {
    onSavePlayers(players.filter((p) => p.id !== id));
    setSelected((prev) => prev.filter((x) => x !== id));
  }

  function start() {
    if (selectedPlayers.length === 0) {
      setError("Bitte mindestens einen Spieler auswählen.");
      return;
    }
    if (!effectiveStarterId) {
      setError("Bitte wählen, wer beginnt.");
      return;
    }
    onStart(selectedPlayers, effectiveStarterId);
  }

  return (
    <div className="space-y-6 lg:mx-auto lg:max-w-md lg:pt-4">
      <header className="flex items-start justify-between gap-3 pt-2">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Five Crowns</h1>
          <p className="mt-1 text-sm text-stone-900 dark:text-stone-100">Punkteblock für unterwegs</p>
        </div>
        <button
          type="button"
          onClick={onHistory}
          className="shrink-0 rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm font-semibold active:scale-95 dark:border-stone-700 dark:bg-stone-900"
        >
          Historie
        </button>
      </header>

      {hasGame && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 dark:border-amber-500/40 dark:bg-amber-500/10">
          <div>
            <p className="font-semibold">Laufende Partie</p>
            <p className="text-sm text-stone-900 dark:text-stone-100">
              Weitermachen, wo ihr aufgehört habt.
            </p>
          </div>
          <button
            type="button"
            onClick={onResume}
            className="shrink-0 rounded-xl bg-amber-500 px-4 py-2 text-sm font-semibold text-white active:scale-95"
          >
            Weiter
          </button>
        </div>
      )}

      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 className="text-sm font-bold uppercase tracking-wide text-stone-900 dark:text-stone-100">
            Wer spielt mit?
          </h2>
          {players.length > 0 && (
            <button
              type="button"
              onClick={() => setEditing((v) => !v)}
              className="text-sm font-medium text-amber-600 dark:text-amber-400"
            >
              {editing ? "Fertig" : "Namen verwalten"}
            </button>
          )}
        </div>

        {players.length === 0 && (
          <p className="text-sm text-stone-900 dark:text-stone-100">
            Noch keine Namen gespeichert. Einmal anlegen – danach sind sie bei jedem
            Spiel vorausgewählt.
          </p>
        )}

        <div className="flex flex-wrap gap-2">
          {players.map((player) => {
            const active = selected.includes(player.id);
            return (
              <button
                key={player.id}
                type="button"
                onClick={() => (editing ? undefined : toggle(player.id))}
                aria-pressed={active}
                className={[
                  "rounded-full border px-4 py-2 text-base font-medium transition active:scale-95",
                  active
                    ? "border-amber-500 bg-amber-500 text-white shadow-sm"
                    : "border-stone-300 bg-white text-stone-700 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200",
                  editing ? "cursor-default opacity-60" : "",
                ].join(" ")}
              >
                {player.name}
              </button>
            );
          })}
        </div>

        {editing && (
          <ul className="divide-y divide-stone-200 overflow-hidden rounded-2xl border border-stone-200 bg-white dark:divide-stone-800 dark:border-stone-800 dark:bg-stone-900">
            {players.map((player) => (
              <li key={player.id} className="flex items-center gap-2 p-2 pl-3">
                <input
                  defaultValue={player.name}
                  onBlur={(e) => renamePlayer(player.id, e.target.value)}
                  maxLength={24}
                  aria-label={`Name von ${player.name}`}
                  className="min-w-0 flex-1 bg-transparent py-2 text-base outline-none"
                />
                <button
                  type="button"
                  onClick={() => removePlayer(player.id)}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-rose-600 active:bg-rose-50 dark:text-rose-400"
                >
                  Löschen
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className="flex gap-2">
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") addPlayer();
            }}
            placeholder="Neuer Name"
            maxLength={24}
            autoCapitalize="words"
            autoComplete="off"
            className="min-w-0 flex-1 rounded-xl border border-stone-300 bg-white px-4 py-3 text-base outline-none focus:border-amber-500 dark:border-stone-700 dark:bg-stone-900"
          />
          <button
            type="button"
            onClick={addPlayer}
            disabled={!cleanName(newName)}
            className="rounded-xl bg-stone-900 px-4 py-3 text-sm font-semibold text-white active:scale-95 disabled:opacity-40 dark:bg-stone-100 dark:text-stone-900"
          >
            Hinzufügen
          </button>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wide text-stone-900 dark:text-stone-100">
          Wer beginnt?
        </h2>
        {selectedPlayers.length === 0 ? (
          <p className="text-sm text-stone-900 dark:text-stone-100">Erst Spieler auswählen.</p>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            {selectedPlayers.map((player) => {
              const active = effectiveStarterId === player.id;
              return (
                <button
                  key={player.id}
                  type="button"
                  onClick={() => setStarterId(player.id)}
                  aria-pressed={active}
                  className={[
                    "flex items-center justify-between rounded-2xl border px-4 py-3 text-left text-base font-medium transition active:scale-95",
                    active
                      ? "border-stone-900 bg-stone-900 text-white dark:border-stone-100 dark:bg-stone-100 dark:text-stone-900"
                      : "border-stone-300 bg-white dark:border-stone-700 dark:bg-stone-900",
                  ].join(" ")}
                >
                  <span className="truncate">{player.name}</span>
                  {active && <span aria-hidden>✓</span>}
                </button>
              );
            })}
          </div>
        )}
        <p className="text-xs text-stone-900 dark:text-stone-100">
          {selectedPlayers.length > 1
            ? `Runde 1 beginnt ${selectedPlayers.find((p) => p.id === effectiveStarterId)?.name ?? "…"}. Danach wechselt der Start jede Runde weiter.`
            : "Mit nur einem Spieler wird jede Runde von derselben Person begonnen."}
        </p>
      </section>

      {error && (
        <p className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">
          {error}
        </p>
      )}

      <div className="sticky bottom-4 z-10 pt-1">
        <button
          type="button"
          onClick={start}
          disabled={selectedPlayers.length === 0}
          className="w-full rounded-2xl bg-amber-500 px-6 py-4 text-lg font-bold text-white shadow-lg shadow-amber-500/20 active:scale-[0.98] disabled:opacity-40"
        >
          Spiel starten
        </button>
      </div>
    </div>
  );
}
