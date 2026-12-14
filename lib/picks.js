import "server-only";
import { query } from "@/lib/db";
import { kickoffSortKey, shiftDate } from "@/lib/dates";
import { marketGroup } from "@/lib/markets";

// Boards the bot saves each morning (board_legs.board_type).
export const BOARDS = [
  { key: "prediction_day", title: "Prediction of the Day" },
  { key: "goal_sequences_and_leads", title: "Goal Sequences" },
  { key: "excluded_goals", title: "Excluded Number of Goals" },
];

const LEG_COLUMNS = `
  b.board_type, b.leg_number,
  p.id, p.fixture_id, p.kickoff_utc, p.league, p.home_team, p.away_team,
  p.market, p.selection, p.probability, p.odds, p.bookmaker, p.min_odds,
  p.expected_value, p.status, p.actual_home_goals, p.actual_away_goals`;

function shape(row) {
  return {
    ...row,
    probability: Number(row.probability),
    odds: row.odds == null ? null : Number(row.odds),
    min_odds: row.min_odds == null ? null : Number(row.min_odds),
    expected_value: row.expected_value == null ? null : Number(row.expected_value),
    group: marketGroup(row.market),
  };
}

// Everything the members page shows for one Lagos date.
export async function dayBoards(date) {
  const rows = await query(
    `select ${LEG_COLUMNS}
       from public.board_legs b
       join public.predictions p on p.id = b.prediction_id
      where b.prediction_date = $1
        and coalesce(p.status, 'pending') <> 'void'
      order by b.board_type, b.leg_number`,
    [date]
  );
  const byBoard = {};
  for (const row of rows.map(shape)) {
    (byBoard[row.board_type] ||= []).push(row);
  }
  const codes = await query(
    `select board_type, legs, code, url
       from public.booking_codes
      where prediction_date = $1
      order by board_type, legs`,
    [date]
  ).catch(() => []);
  const codesByBoard = {};
  for (const code of codes) {
    (codesByBoard[code.board_type] ||= []).push(code);
  }
  return {
    daily: (byBoard.daily_picks || []).sort(
      (a, b) => kickoffSortKey(a.kickoff_utc) - kickoffSortKey(b.kickoff_utc)
    ),
    value: byBoard.value_picks || [],
    boards: BOARDS.map((board) => ({
      ...board,
      legs: (byBoard[board.key] || []).sort((a, b) => b.probability - a.probability),
      codes: codesByBoard[board.key] || [],
    })),
    valueCodes: codesByBoard.value_picks || [],
  };
}

// How many picks a day has, for the public teaser.
export async function dayPickCount(date) {
  const rows = await query(
    `select count(*)::int as n from public.board_legs
      where prediction_date = $1 and board_type = 'daily_picks'`,
    [date]
  );
  return rows[0]?.n ?? 0;
}

// Settled daily and value picks, newest first, for the public record.
export async function settledResults(today, days = 30) {
  const from = shiftDate(today, -days);
  const rows = await query(
    `select b.prediction_date, ${LEG_COLUMNS}
       from public.board_legs b
       join public.predictions p on p.id = b.prediction_id
      where b.board_type in ('daily_picks', 'value_picks')
        and b.prediction_date >= $1 and b.prediction_date < $2
        and p.status in ('won', 'lost')
      order by b.prediction_date desc, p.kickoff_utc asc`,
    [from, today]
  );
  return rows.map(shape);
}

export function summarise(rows) {
  const won = rows.filter((row) => row.status === "won").length;
  const settled = rows.length;
  let staked = 0;
  let returned = 0;
  for (const row of rows) {
    if (!row.odds) continue;
    staked += 1;
    if (row.status === "won") returned += row.odds;
  }
  return {
    settled,
    won,
    lost: settled - won,
    winRate: settled ? won / settled : null,
    // Profit per 1 unit staked on each priced pick.
    roi: staked ? (returned - staked) / staked : null,
    priced: staked,
  };
}

export function chanceTogether(legs, count) {
  return legs.slice(0, count).reduce((total, leg) => total * leg.probability, 1);
}
