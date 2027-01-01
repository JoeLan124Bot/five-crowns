import { describe, expect, it } from "vitest";
import {
  CARDS_PER_ROUND,
  TOTAL_ROUNDS,
  addScore,
  currentEntry,
  editScore,
  entryIndexFor,
  entryPlayerIndex,
  finishGame,
  isComplete,
  leaders,
  parseScore,
  roundRows,
  roundStarter,
  totals,
  undoLastScore,
  type GameState,
  type Player,
} from "../lib/game";

const daniela: Player = { id: "d", name: "Daniela" };
const johannes: Player = { id: "j", name: "Johannes" };

function game(players: Player[], starterId: string, scores: number[] = []): GameState {
  return {
    id: "g1",
    createdAt: "2027-01-01T10:00:00.000Z",
    players,
    starterId,
    scores,
    finished: isComplete({ players, scores }),
  };
}

describe("Rundenfolge", () => {
  it("hat 11 Runden mit 3 bis 13 (K) Karten", () => {
    expect(TOTAL_ROUNDS).toBe(11);
    expect(CARDS_PER_ROUND[0]).toBe("3");
    expect(CARDS_PER_ROUND[8]).toBe("11 (J)");
    expect(CARDS_PER_ROUND[9]).toBe("12 (Q)");
    expect(CARDS_PER_ROUND[10]).toBe("13 (K)");
  });

  it("wechselt den Rundenstart bei zwei Spielern reihum", () => {
    const g = game([daniela, johannes], "d");
    expect(roundStarter(g, 1)?.name).toBe("Daniela");
    expect(roundStarter(g, 2)?.name).toBe("Johannes");
    expect(roundStarter(g, 3)?.name).toBe("Daniela");
    expect(roundStarter(g, 11)?.name).toBe("Daniela");
  });

  it("rotiert den Start bei drei Spielern um je einen Sitz", () => {
    const carla: Player = { id: "c", name: "Carla" };
    const g = game([daniela, johannes, carla], "j");
    expect(roundStarter(g, 1)?.name).toBe("Johannes");
    expect(roundStarter(g, 2)?.name).toBe("Carla");
    expect(roundStarter(g, 3)?.name).toBe("Daniela");
  });

  it("macht den Zweiten der Vorrunde zum Starter der nächsten Runde", () => {
    const g = game([daniela, johannes], "d");
    // Runde 1: Daniela, Johannes. Runde 2: Johannes, Daniela.
    const order = Array.from({ length: 6 }, (_, i) =>
      g.players[entryPlayerIndex(g, i)].name,
    );
    expect(order).toEqual([
      "Daniela",
      "Johannes",
      "Johannes",
      "Daniela",
      "Daniela",
      "Johannes",
    ]);
  });
});

describe("Eintragen", () => {
  it("zeigt an, wer als Nächstes dran ist", () => {
    const g = game([daniela, johannes], "d");
    expect(currentEntry(g)?.player.name).toBe("Daniela");
    expect(currentEntry(g)?.round).toBe(1);
    const next = addScore(g, 12);
    expect(currentEntry(next)?.player.name).toBe("Johannes");
    const third = addScore(next, 30);
    expect(currentEntry(third)?.round).toBe(2);
    expect(currentEntry(third)?.player.name).toBe("Johannes");
  });

  it("trägt Punkte für den richtigen Spieler ein und summiert", () => {
    let g = game([daniela, johannes], "d");
    const values = [12, 30, 8, 4, 5, 20];
    for (const v of values) g = addScore(g, v);
    expect(g.scores).toEqual(values);
    expect(totals(g)).toEqual({ d: 12 + 4 + 5, j: 30 + 8 + 20 });

    const rows = roundRows(g);
    expect(rows[0].scores).toEqual({ d: 12, j: 30 });
    expect(rows[1].scores).toEqual({ j: 8, d: 4 });
    expect(rows[2].scores).toEqual({ d: 5, j: 20 });
    expect(rows[3].scores).toEqual({});
    expect(rows[1].complete).toBe(true);
    expect(rows[3].complete).toBe(false);
  });

  it("findet den Eintrag für Runde und Spieler", () => {
    const g = game([daniela, johannes], "d");
    expect(entryIndexFor(g, 1, "d")).toBe(0);
    expect(entryIndexFor(g, 1, "j")).toBe(1);
    expect(entryIndexFor(g, 2, "j")).toBe(2);
    expect(entryIndexFor(g, 2, "d")).toBe(3);
    expect(entryIndexFor(g, 11, "d")).toBe(20);
    expect(entryIndexFor(g, 0, "d")).toBe(-1);
  });

  it("erlaubt Korrekturen und macht Rückgängig", () => {
    let g = addScore(game([daniela, johannes], "d"), 10);
    g = addScore(g, 20);
    g = editScore(g, 0, 77);
    expect(g.scores).toEqual([77, 20]);
    g = undoLastScore(g);
    expect(g.scores).toEqual([77]);
    expect(currentEntry(g)?.player.name).toBe("Johannes");
  });

  it("endet nach 11 Runden und kürt die wenigsten Punkte", () => {
    let g = game([daniela, johannes], "d");
    for (let i = 0; i < 22; i++) g = addScore(g, 10);
    expect(g.finished).toBe(true);
    expect(currentEntry(g)).toBeNull();
    expect(leaders(g)).toEqual(["d", "j"]);

    let h = game([daniela, johannes], "d");
    for (let i = 0; i < 22; i++) h = addScore(h, i % 2 === 0 ? 20 : 5);
    expect(leaders(h)).toEqual(["j"]);
    expect(totals(h)).toEqual({ d: 145, j: 130 });
  });

  it("kann ein Spiel vorzeitig beenden und wieder öffnen", () => {
    let g = finishGame(addScore(game([daniela, johannes], "d"), 5));
    expect(currentEntry(g)).toBeNull();
    expect(isComplete(g)).toBe(false);
    g = { ...g, finished: false };
    expect(currentEntry(g)?.player.name).toBe("Johannes");
  });
});

describe("Eingabe prüfen", () => {
  it("akzeptiert nur ganze Zahlen von 0 bis 999", () => {
    expect(parseScore("0")).toBe(0);
    expect(parseScore(" 42 ")).toBe(42);
    expect(parseScore("999")).toBe(999);
    expect(parseScore("1000")).toBeNull();
    expect(parseScore("")).toBeNull();
    expect(parseScore("-1")).toBeNull();
    expect(parseScore("abc")).toBeNull();
    expect(parseScore("1.5")).toBeNull();
  });

  it("ignoriert ungültige Punkte", () => {
    const g = game([daniela, johannes], "d");
    expect(addScore(g, 1000)).toEqual(g);
    expect(addScore(g, -3)).toEqual(g);
  });
});
