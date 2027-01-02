import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import path from "node:path";

/**
 * Mini-SQLite für die Spielhistorie.
 *
 * Bewusst nur das Nötigste: laufende Spielnummer, Spielername und die
 * Gesamtpunkte am Spielende. Keine Einzelrunden, keine Zwischenstände.
 *
 * Genutzt wird `node:sqlite` (in Node 24 eingebaut) – keine native
 * Kompilierung, kein Extra-Paket, läuft auch auf Alpine.
 */

export type HistoryRow = {
  game_no: number;
  player_name: string;
  total: number;
};

export type HistoryGame = {
  gameNo: number;
  players: { name: string; total: number }[];
};

export type PlayerTotal = { name: string; total: number };

const SCHEMA = `
CREATE TABLE IF NOT EXISTS games (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  game_no INTEGER NOT NULL,
  player_name TEXT NOT NULL,
  total INTEGER NOT NULL,
  client_key TEXT
);
CREATE INDEX IF NOT EXISTS idx_games_game_no ON games (game_no);
CREATE UNIQUE INDEX IF NOT EXISTS idx_games_client_key ON games (client_key, player_name);
`;

function dbPath(): string {
  return process.env.FIVE_CROWNS_DB ?? path.join(process.cwd(), "data", "five-crowns.db");
}

let db: DatabaseSync | null = null;

function open(): DatabaseSync {
  if (db) return db;
  const file = dbPath();
  mkdirSync(path.dirname(file), { recursive: true });
  db = new DatabaseSync(file);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec(SCHEMA);
  return db;
}

function cleanPlayers(players: PlayerTotal[]): PlayerTotal[] {
  return players
    .map((p) => ({
      name: String(p.name ?? "").replace(/\s+/g, " ").trim().slice(0, 40),
      total: Math.trunc(Number(p.total)),
    }))
    .filter((p) => p.name.length > 0 && Number.isFinite(p.total) && p.total >= 0);
}

/**
 * Speichert ein beendetes Spiel unter der nächsten laufenden Spielnummer.
 * Kommt dasselbe Spiel nochmal (Korrektur, Reload), wird der bestehende
 * Eintrag aktualisiert statt doppelt angelegt.
 */
export function saveFinishedGame(players: PlayerTotal[], clientKey: string): number {
  const conn = open();
  const clean = cleanPlayers(players);
  if (clean.length === 0) throw new Error("Keine Spieler übergeben");

  const key = clientKey.trim().slice(0, 80);

  conn.exec("BEGIN");
  try {
    const existing = conn
      .prepare("SELECT game_no FROM games WHERE client_key = ? LIMIT 1")
      .get(key) as { game_no: number } | undefined;

    let gameNo: number;
    if (existing) {
      gameNo = existing.game_no;
      conn.prepare("DELETE FROM games WHERE client_key = ?").run(key);
    } else {
      const row = conn.prepare("SELECT COALESCE(MAX(game_no), 0) AS maxNo FROM games").get() as
        | { maxNo: number }
        | undefined;
      gameNo = (row?.maxNo ?? 0) + 1;
    }

    const insert = conn.prepare(
      "INSERT INTO games (game_no, player_name, total, client_key) VALUES (?, ?, ?, ?)",
    );
    for (const p of clean) insert.run(gameNo, p.name, p.total, key);

    conn.exec("COMMIT");
    return gameNo;
  } catch (err) {
    conn.exec("ROLLBACK");
    throw err;
  }
}

/** Alle Spiele, neueste zuerst. */
export function listGames(): HistoryGame[] {
  const conn = open();
  const rows = conn
    .prepare("SELECT game_no, player_name, total FROM games ORDER BY game_no DESC, id ASC")
    .all() as unknown as HistoryRow[];

  const byGame = new Map<number, HistoryGame>();
  for (const row of rows) {
    let game = byGame.get(row.game_no);
    if (!game) {
      game = { gameNo: row.game_no, players: [] };
      byGame.set(row.game_no, game);
    }
    game.players.push({ name: row.player_name, total: row.total });
  }
  return [...byGame.values()];
}

/** Nur für Tests / lokale Entwicklung. */
export function closeDb(): void {
  db?.close();
  db = null;
}
