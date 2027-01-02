import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { closeDb, listGames, saveFinishedGame } from "../lib/db";

let dir: string;

beforeEach(() => {
  dir = mkdtempSync(path.join(tmpdir(), "fc-db-"));
  process.env.FIVE_CROWNS_DB = path.join(dir, "test.db");
  closeDb();
});

afterEach(() => {
  closeDb();
  delete process.env.FIVE_CROWNS_DB;
  rmSync(dir, { recursive: true, force: true });
});

describe("Spielhistorie", () => {
  it("vergibt fortlaufende Spielnummern", () => {
    expect(saveFinishedGame([{ name: "Daniela", total: 76 }, { name: "Johannes", total: 102 }], "g1")).toBe(1);
    expect(saveFinishedGame([{ name: "Daniela", total: 90 }, { name: "Johannes", total: 88 }], "g2")).toBe(2);

    const games = listGames();
    expect(games.map((g) => g.gameNo)).toEqual([2, 1]);
    expect(games[0].players).toEqual([
      { name: "Daniela", total: 90 },
      { name: "Johannes", total: 88 },
    ]);
  });

  it("überschreibt dasselbe Spiel statt es zu doppeln", () => {
    const first = saveFinishedGame([{ name: "Daniela", total: 76 }, { name: "Johannes", total: 102 }], "g1");
    const again = saveFinishedGame([{ name: "Daniela", total: 70 }, { name: "Johannes", total: 102 }], "g1");
    expect(again).toBe(first);
    expect(listGames()).toHaveLength(1);
    expect(listGames()[0].players[0]).toEqual({ name: "Daniela", total: 70 });
  });

  it("lässt Platz für mehr als zwei Spieler", () => {
    saveFinishedGame(
      [
        { name: "Daniela", total: 60 },
        { name: "Johannes", total: 70 },
        { name: "Carla", total: 80 },
      ],
      "g3",
    );
    expect(listGames()[0].players).toHaveLength(3);
  });

  it("leert die Historie nicht bei leerer Eingabe", () => {
    expect(() => saveFinishedGame([], "leer")).toThrow();
    expect(listGames()).toEqual([]);
  });
});
