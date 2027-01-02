import { NextResponse } from "next/server";
import { listGames, saveFinishedGame } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json({ games: listGames() });
  } catch (err) {
    console.error("GET /api/games failed", err);
    return NextResponse.json({ error: "Historie konnte nicht geladen werden." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Ungültiges JSON." }, { status: 400 });
  }

  const payload = body as {
    id?: unknown;
    players?: unknown;
  };
  const id = typeof payload?.id === "string" ? payload.id : "";
  const players = Array.isArray(payload?.players) ? payload.players : null;

  if (!id || !players || players.length === 0 || players.length > 12) {
    return NextResponse.json({ error: "id und players erforderlich." }, { status: 400 });
  }

  try {
    const gameNo = saveFinishedGame(
      players.map((p) => {
        const item = p as { name?: unknown; total?: unknown };
        return { name: String(item?.name ?? ""), total: Number(item?.total) };
      }),
      id,
    );
    return NextResponse.json({ gameNo }, { status: 201 });
  } catch (err) {
    console.error("POST /api/games failed", err);
    return NextResponse.json({ error: "Spiel konnte nicht gespeichert werden." }, { status: 500 });
  }
}
