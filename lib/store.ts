import {
  MAX_SCORE,
  TOTAL_ROUNDS,
  isComplete,
  type GameState,
  type Player,
} from "./game";
import { clearGame, loadGame, loadPlayers, saveGame, savePlayers } from "./storage";

export type View = "setup" | "game" | "summary" | "history";

export type AppState = {
  ready: boolean;
  players: Player[];
  game: GameState | null;
};

export const EMPTY_STATE: AppState = { ready: false, players: [], game: null };

/** Bringt eine geladene Partie in eine konsistente Form. */
function normalizeGame(game: GameState): GameState {
  const maxEntries = game.players.length * TOTAL_ROUNDS;
  const scores = game.scores
    .filter((value) => Number.isInteger(value) && value >= 0 && value <= MAX_SCORE)
    .slice(0, maxEntries);
  return {
    ...game,
    starterId: game.players.some((p) => p.id === game.starterId)
      ? game.starterId
      : (game.players[0]?.id ?? ""),
    scores,
    finished: game.finished || isComplete({ players: game.players, scores }),
  };
}

let cached: AppState = EMPTY_STATE;
let cachedKey: string | null = null;
const listeners = new Set<() => void>();

function readKey(): string {
  if (typeof window === "undefined") return "";
  try {
    return `${window.localStorage.getItem("fc.players.v1") ?? ""}\u0000${
      window.localStorage.getItem("fc.game.v1") ?? ""
    }`;
  } catch {
    return "";
  }
}

function buildState(): AppState {
  if (typeof window === "undefined") return EMPTY_STATE;
  const players = loadPlayers();
  const stored = loadGame();
  const game = stored && stored.players.length > 0 ? normalizeGame(stored) : null;
  return { ready: true, players, game };
}

function emit() {
  for (const listener of [...listeners]) listener();
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = () => listener();
  if (typeof window !== "undefined") window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    if (typeof window !== "undefined") window.removeEventListener("storage", onStorage);
  };
}

/** Stabiler Snapshot – neu gelesen nur, wenn sich im localStorage etwas geändert hat. */
export function getSnapshot(): AppState {
  const key = readKey();
  if (key === cachedKey) return cached;
  cachedKey = key;
  cached = key === "" ? EMPTY_STATE : buildState();
  return cached;
}

export function getServerSnapshot(): AppState {
  return EMPTY_STATE;
}

/* -------- Schreibzugriffe -------- */

function commit() {
  cachedKey = null;
  cached = EMPTY_STATE;
  emit();
}

export function writePlayers(players: Player[]): void {
  savePlayers(players);
  commit();
}

export function writeGame(game: GameState): void {
  saveGame(game);
  commit();
}

export function clearCurrentGame(): void {
  clearGame();
  commit();
}

export function startGame(players: Player[], starterId: string): GameState {
  const next: GameState = {
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: new Date().toISOString(),
    players,
    starterId,
    scores: [],
    finished: false,
  };
  writeGame(next);
  return next;
}


