import { NextResponse } from "next/server";
import { getMember, isActive } from "@/lib/auth";
import { lagosToday } from "@/lib/dates";
import { footballDay } from "@/lib/picks";
import { basketballDay } from "@/lib/basketball";
import { sportsFor } from "@/lib/plans";
import { ensureCodes } from "@/lib/sportybet";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// Books a SportyBet code for any of today's slips that has none yet.
// Members only, same site only. Each slip is booked once and saved.
export async function POST(request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
  if (!origin || new URL(origin).host !== host) {
    return NextResponse.json({ error: "Not allowed." }, { status: 403 });
  }
  const member = await getMember();
  if (!isActive(member)) return NextResponse.json({ error: "Members only." }, { status: 401 });

  const body = await request.json().catch(() => ({}));
  const sport = body?.sport === "basketball" ? "basketball" : "football";
  if (!sportsFor(member).includes(sport)) return NextResponse.json({ booked: 0 });

  const date = lagosToday();
  const data = sport === "basketball" ? await basketballDay(date) : await footballDay(date);
  const boards = [...data.boards, ...(data.dailyBoard ? [data.dailyBoard] : [])].filter((board) => board.legs.length >= 2
    && Math.max(0, ...board.codes.map((c) => c.legs)) < board.legs.length);
  const result = boards.length ? await ensureCodes(date, sport, boards) : { booked: 0, problems: [] };
  return NextResponse.json({ ...result, missing: boards.length });
}
