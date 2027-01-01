import { describe, expect, it } from "vitest";
import type { GameState, Player } from "../lib/game";
import {
  GAME_KEY,
  PLAYERS_KEY,
  clearGame,
  loadGame,
  loadPlayers,
  saveGame,
  savePlayers,
  type StorageLike,
} from "../lib/storage";

function memoryStore(): StorageLike & { data: Record<string, string> } {
  const data: Record<string, string> = {};
  return {
    data,
    getItem: (key) => (key in data ? data[key] : null),
    setItem: (key, value) => {
      data[key] = value;
    },
    removeItem: (key) => {
      delete data[key];
    },
  };
}

const players: Player[] = [
  { id: "d", name: "Daniela" },
  { id: "j", name: "Johannes" },
];

describe("Speicher", () => {
  it("speichert Namen und liest sie zurück", () => {
    const store = memoryStore();
    savePlayers(players, store);
    expect(store.data[PLAYERS_KEY]).toContain("Daniela");
    expect(loadPlayers(store)).toEqual(players);
  });

  it("speichert eine Partie und löscht sie wieder", () => {
    const store = memoryStore();
    const game: GameState = {
      id: "g",
      createdAt: "2027-01-01T00:00:00.000Z",
      players,
      starterId: "j",
      scores: [3, 7],
      finished: false,
    };
    saveGame(game, store);
    expect(loadGame(store)).toEqual(game);
    clearGame(store);
    expect(loadGame(store)).toBeNull();
    expect(store.data[GAME_KEY]).toBeUndefined();
  });

  it("verkraftet kaputte Daten", () => {
    const store = memoryStore();
    store.setItem(PLAYERS_KEY, "{kaputt");
    store.setItem(GAME_KEY, '"nur ein string"');
    expect(loadPlayers(store)).toEqual([]);
    expect(loadGame(store)).toBeNull();
  });

  it("kommt ohne Storage aus", () => {
    expect(loadPlayers(null)).toEqual([]);
    expect(loadGame(null)).toBeNull();
    expect(() => savePlayers(players, null)).not.toThrow();
    expect(() => clearGame(null)).not.toThrow();
  });
});
