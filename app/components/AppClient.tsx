"use client";

import { useCallback, useState, useSyncExternalStore } from "react";
import SetupView from "@/app/components/SetupView";
import GameView from "@/app/components/GameView";
import SummaryView from "@/app/components/SummaryView";
import type { GameState, Player } from "@/lib/game";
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
      // Letzter Eintrag der 11. Runde: direkt zur Auswertung.
      if (next.finished && !wasFinished) setNav("summary");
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
    <main className="mx-auto min-h-dvh w-full max-w-md px-4 pt-5 pb-44">
      {view === "setup" && (
        <SetupView
          players={state.players}
          onSavePlayers={onSavePlayers}
          onStart={onStart}
          hasGame={!!game && !game.finished}
          onResume={() => setNav("game")}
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
    </main>
  );
}
