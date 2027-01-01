export type Player = { id: string; name: string };

export type GameState = {
  id: string;
  createdAt: string;
  /** Sitzreihenfolge */
  players: Player[];
  /** Wer die erste Runde beginnt */
  starterId: string;
  /**
   * Punkte in Eintragungsreihenfolge (Runde für Runde, Spieler für Spieler).
   * Innerhalb einer Runde wird die Reihenfolge pro Runde um einen Sitz
   * weitergedreht: Der Starter einer Runde ist der Spieler, der in der
   * Runde davor als Zweiter dran war.
   */
  scores: number[];
  finished: boolean;
};

/** Karten pro Runde, wie auf dem Zettel: 3, 4, 5, … 12 (K). */
export const CARDS_PER_ROUND = [
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "10",
  "11 (J)",
  "12 (Q)",
  "12 (K)",
] as const;

export const TOTAL_ROUNDS = CARDS_PER_ROUND.length;

export const MAX_SCORE = 999;

function newId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

export function createPlayer(name: string): Player {
  return { id: newId(), name: cleanName(name) };
}

export function cleanName(name: string): string {
  return name.replace(/\s+/g, " ").trim().slice(0, 24);
}

export function starterIndex(game: Pick<GameState, "players" | "starterId">): number {
  const index = game.players.findIndex((p) => p.id === game.starterId);
  return index < 0 ? 0 : index;
}

/** Spieler-Index (in players[]) für den Eintrag an Position entryIndex. */
export function entryPlayerIndex(
  game: Pick<GameState, "players" | "starterId">,
  entryIndex: number,
): number {
  const n = game.players.length;
  if (n === 0) return 0;
  const roundOffset = Math.floor(entryIndex / n);
  return (starterIndex(game) + entryIndex + roundOffset) % n;
}

export function entryRound(players: Player[], entryIndex: number): number {
  return Math.floor(entryIndex / players.length) + 1;
}

/** Wer eine bestimmte Runde beginnt. */
export function roundStarter(
  game: Pick<GameState, "players" | "starterId">,
  round: number,
): Player | undefined {
  const n = game.players.length;
  if (n === 0) return undefined;
  const starter = starterIndex(game);
  return game.players[(starter + round - 1) % n];
}

export function currentEntry(game: GameState): {
  entryIndex: number;
  round: number;
  player: Player;
} | null {
  const n = game.players.length;
  if (game.finished || n === 0) return null;
  if (game.scores.length >= TOTAL_ROUNDS * n) return null;
  const entryIndex = game.scores.length;
  const playerIndex = entryPlayerIndex(game, entryIndex);
  return {
    entryIndex,
    round: Math.floor(entryIndex / n) + 1,
    player: game.players[playerIndex],
  };
}

export function isComplete(game: Pick<GameState, "players" | "scores">): boolean {
  return game.players.length > 0 && game.scores.length >= TOTAL_ROUNDS * game.players.length;
}

export function parseScore(raw: string): number | null {
  const trimmed = raw.trim();
  if (!/^\d{1,3}$/.test(trimmed)) return null;
  const value = Number(trimmed);
  if (!Number.isInteger(value) || value < 0 || value > MAX_SCORE) return null;
  return value;
}

export function addScore(game: GameState, score: number): GameState {
  const next = currentEntry(game);
  if (!next) return game;
  if (!Number.isInteger(score) || score < 0 || score > MAX_SCORE) return game;
  const scores = [...game.scores, score];
  return {
    ...game,
    scores,
    finished: isComplete({ players: game.players, scores }),
  };
}

export function editScore(game: GameState, entryIndex: number, score: number): GameState {
  if (entryIndex < 0 || entryIndex >= game.scores.length) return game;
  if (!Number.isInteger(score) || score < 0 || score > MAX_SCORE) return game;
  const scores = [...game.scores];
  scores[entryIndex] = score;
  return { ...game, scores };
}

export function undoLastScore(game: GameState): GameState {
  if (game.scores.length === 0) return game;
  return { ...game, scores: game.scores.slice(0, -1), finished: false };
}

export function finishGame(game: GameState): GameState {
  return { ...game, finished: true };
}

/** Index des Eintrags für (Runde, Spieler) – oder -1, wenn es ihn nicht gibt. */
export function entryIndexFor(
  game: Pick<GameState, "players" | "starterId">,
  round: number,
  playerId: string,
): number {
  const n = game.players.length;
  const playerIndex = game.players.findIndex((p) => p.id === playerId);
  if (n === 0 || playerIndex < 0 || round < 1 || round > TOTAL_ROUNDS) return -1;
  const offset =
    (playerIndex - ((starterIndex(game) + round - 1) % n) + n) % n;
  return (round - 1) * n + offset;
}

/** Punkte pro Spieler-ID, nur bereits eingetragene Einträge. */
export function totals(game: Pick<GameState, "players" | "starterId" | "scores">): Record<string, number> {
  const result: Record<string, number> = {};
  for (const player of game.players) result[player.id] = 0;
  game.scores.forEach((score, entryIndex) => {
    const player = game.players[entryPlayerIndex(game, entryIndex)];
    if (player) result[player.id] += score;
  });
  return result;
}

export type RoundRow = {
  round: number;
  cards: string;
  starterId: string | undefined;
  /** Spieler-ID → eingetragener Wert (nur wenn schon gespielt) */
  scores: Record<string, number | undefined>;
  complete: boolean;
};

export function roundRows(
  game: Pick<GameState, "players" | "starterId" | "scores">,
): RoundRow[] {
  const n = game.players.length;
  const rows: RoundRow[] = [];
  for (let round = 1; round <= TOTAL_ROUNDS; round++) {
    const scores: Record<string, number | undefined> = {};
    for (let offset = 0; offset < n; offset++) {
      const entryIndex = (round - 1) * n + offset;
      if (entryIndex >= game.scores.length) break;
      const player = game.players[entryPlayerIndex(game, entryIndex)];
      if (player) scores[player.id] = game.scores[entryIndex];
    }
    const starter = roundStarter(game, round);
    rows.push({
      round,
      cards: CARDS_PER_ROUND[round - 1],
      starterId: starter?.id,
      scores,
      complete: n > 0 && Object.keys(scores).length === n,
    });
  }
  return rows;
}

/** Niedrigste Gesamtpunktzahl gewinnt. */
export function leaders(game: Pick<GameState, "players" | "starterId" | "scores" | "finished">): string[] {
  if (game.players.length === 0) return [];
  const sums = totals(game);
  const values = game.players.map((p) => sums[p.id]);
  const best = Math.min(...values);
  return game.players.filter((p) => sums[p.id] === best).map((p) => p.id);
}
