"use client";

import { useCallback, useState, useSyncExternalStore } from "react";
import SetupView from "@/app/components/SetupView";
import GameView from "@/app/components/GameView";
import SummaryView from "@/app/components/SummaryView";
import HistoryView from "@/app/components/HistoryView";
import { totals, type GameState, type Player } from "@/lib/game";
import { saveGameToHistory } from "@/lib/history";
import {
  clearCurrentGame,
  getServerSnapshot,
  getSnapshot,
  startGame,
  subscribe,
  writeGame,
  writePlayers,
  type View,
} from "@/lib/store";

function initialView(game: GameState | null): View {
  if (!game) return "setup";
  return game.finished ? "summary" : "game";
}

export default function AppClient() {
  const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  /**
   * Ansicht: null = automatisch aus dem Spielstand abgeleitet (beim ersten
   * Laden). Sobald der Nutzer selbst navigiert, steht hier die gewählte
   * Ansicht – damit springt die App nicht unter den Fingern weg.
   */
  const [nav, setNav] = useState<View | null>(null);
  /** Zähler: löst ein Neuladen der Historie nach dem Speichern aus. */
  const [historyNonce, setHistoryNonce] = useState(0);

  const game = state.game;
  const view = nav ?? initialView(game);

  const onSavePlayers = useCallback((next: Player[]) => {
    writePlayers(next);
  }, []);

  const onStart = useCallback((players: Player[], starterId: string) => {
    startGame(players, starterId);
    setNav("game");
  }, []);

  const onChange = useCallback(
    (next: GameState) => {
      const wasFinished = game?.finished ?? false;
      writeGame(next);
      if (next.finished && !wasFinished) {
        // Letzter Eintrag der 11. Runde: direkt zur Auswertung.
        setNav("summary");
      }
      if (next.finished) {
        // Nur Gesamtpunkte pro Name landen in der Historie.
        const sums = totals(next);
        void saveGameToHistory(
          next.id,
          next.players.map((p) => ({ name: p.name, total: sums[p.id] ?? 0 })),
        ).then((gameNo) => {
          if (gameNo !== null) setHistoryNonce((n) => n + 1);
        });
      }
    },
    [game],
  );

  const onNewGame = useCallback(() => {
    clearCurrentGame();
    setNav("setup");
  }, []);

  const onReopen = useCallback((current: GameState) => {
    writeGame({ ...current, finished: false });
    setNav("game");
  }, []);

  if (!state.ready) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-md items-center justify-center p-6">
        <p className="text-sm text-stone-900 dark:text-stone-100">Lade …</p>
      </main>
    );
  }

  return (
    <main className="mx-auto min-h-dvh w-full max-w-md px-4 pt-5 pb-44 lg:max-w-5xl lg:px-8 lg:pb-10">
      {view === "setup" && (
        <SetupView
          players={state.players}
          onSavePlayers={onSavePlayers}
          onStart={onStart}
          hasGame={!!game && !game.finished}
          onResume={() => setNav("game")}
          onHistory={() => setNav("history")}
        />
      )}
      {view === "game" && game && (
        <GameView
          game={game}
          onChange={onChange}
          onFinish={() => setNav("summary")}
          onNewGame={onNewGame}
        />
      )}
      {view === "summary" && game && (
        <SummaryView
          game={game}
          onBack={() => setNav(game.finished ? "summary" : "game")}
          onReopen={() => onReopen(game)}
          onNewGame={onNewGame}
        />
      )}
      {view === "history" && (
        <HistoryView
          refreshKey={historyNonce}
          onBack={() => setNav(game ? initialView(game) : "setup")}
        />
      )}
    </main>
  );
}
