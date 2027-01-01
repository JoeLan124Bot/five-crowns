import type { GameState, Player } from "./game";

export const PLAYERS_KEY = "fc.players.v1";
export const GAME_KEY = "fc.game.v1";

export type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

function storage(): StorageLike | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function parse<T>(raw: string | null): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function loadPlayers(store: StorageLike | null = storage()): Player[] {
  if (!store) return [];
  const data = parse<unknown>(store.getItem(PLAYERS_KEY));
  if (!Array.isArray(data)) return [];
  return data
    .filter((p): p is Player => !!p && typeof p === "object" && "id" in p && "name" in p)
    .map((p) => ({ id: String(p.id), name: String(p.name) }));
}

export function savePlayers(players: Player[], store: StorageLike | null = storage()): void {
  if (!store) return;
  store.setItem(PLAYERS_KEY, JSON.stringify(players));
}

export function loadGame(store: StorageLike | null = storage()): GameState | null {
  if (!store) return null;
  const data = parse<GameState>(store.getItem(GAME_KEY));
  if (!data || typeof data !== "object" || !Array.isArray(data.players)) return null;
  if (!Array.isArray(data.scores) || typeof data.starterId !== "string") return null;
  return data;
}

export function saveGame(game: GameState, store: StorageLike | null = storage()): void {
  if (!store) return;
  store.setItem(GAME_KEY, JSON.stringify(game));
}

export function clearGame(store: StorageLike | null = storage()): void {
  if (!store) return;
  store.removeItem(GAME_KEY);
}
