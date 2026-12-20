import { bookmakerName, isSiteCode } from "@/lib/sportybet";
import "server-only";
import { query } from "@/lib/db";
import { kickoffSortKey } from "@/lib/dates";
import { marketGroup } from "@/lib/markets";

// Posting rules, the same as the bots: a real price of 1.20 or more, at
// least the pick's own min price, and the list's chance floor.
export const MIN_ODDS = 1.2;
const FLOORS = {
  daily_picks: 0.7,
  prediction_day: 0.7,
  goal_sequences_and_leads: 0.75,
  excluded_goals: 0.8,
  shots_on_target: 0.7,
};

export function meetsRules(row, floor) {
  if (row.odds == null || !(row.odds >= MIN_ODDS)) return false;
  if (row.min_odds != null && row.odds < row.min_odds) return false;
  return row.probability >= floor;
}

export function chanceTogether(legs) {
  return legs.reduce((total, leg) => total * leg.probability, 1);
}

// Football boards saved by the bot each morning (board_legs.board_type).
export const FOOTBALL_BOARDS = [
  { key: "prediction_day", title: "Prediction of the Day", note: "Best chance first. Fewer legs, better chance the slip lands." },
  { key: "goal_sequences_and_leads", title: "Goal Sequences", note: "Leads and scoring runs." },
  { key: "excluded_goals", title: "Excluded Number of Goals", note: "Each pick wins unless the match ends with that exact number of goals." },
  { key: "shots_on_target", title: "Team Shots on Target", note: "Full match. A new market on trial: keep stakes small." },
];

const LEG_COLUMNS = `
  b.board_type, b.leg_number,
  p.id, p.fixture_id, p.kickoff_utc, p.league, p.home_team, p.away_team,
  p.market, p.selection, p.probability, p.odds, p.bookmaker, p.min_odds,
  p.expected_value, p.status, p.actual_home_goals, p.actual_away_goals,
  p.home_form, p.away_form`;

const FALLBACK_COLUMNS = LEG_COLUMNS.replace(
  "b.board_type, b.leg_number,",
  "'daily_picks'::text as board_type, 0 as leg_number,"
);

export function shapeFootball(row) {
  return {
    ...row,
    sport: "football",
    key: `f-${row.board_type}-${row.id}`,
    probability: Number(row.probability),
    odds: row.odds == null ? null : Number(row.odds),
    min_odds: row.min_odds == null ? null : Number(row.min_odds),
    group: marketGroup(row.market),
    when: row.kickoff_utc,
  };
}

// Days before the bot saved a "daily_picks" board: the emailed picks.
async function emailedDailyPicks(date) {
  const rows = await query(
    `select * from (
       select distinct on (p.fixture_id) ${FALLBACK_COLUMNS}
         from public.predictions p
        where p.prediction_email_sent_at is not null
          and p.probability >= 0.70
          and coalesce(p.status, 'pending') <> 'void'
          and (p.kickoff_utc::timestamptz at time zone 'Africa/Lagos')::date = $1::date
        order by p.fixture_id, p.probability desc
     ) picks`,
    [date]
  ).catch(() => []);
  return rows.map(shapeFootball);
}

export async function footballDay(date) {
  const rows = await query(
    `select ${LEG_COLUMNS}
       from public.board_legs b
       join public.predictions p on p.id = b.prediction_id
      where b.prediction_date = $1
        and coalesce(p.status, 'pending') <> 'void'
      order by b.board_type, b.leg_number`,
    [date]
  ).catch(() => []);
  const byBoard = {};
  for (const row of rows.map(shapeFootball)) (byBoard[row.board_type] ||= []).push(row);

  const codes = await query(
    `select board_type, bookmaker, legs, code, url from public.booking_codes
      where prediction_date = $1 order by board_type, created_at, legs`,
    [date]
  ).catch(() => []);
  const codesByBoard = {};
  for (const code of codes) (codesByBoard[code.board_type] ||= []).push(code);

  const rawDaily = byBoard.daily_picks?.length ? byBoard.daily_picks : await emailedDailyPicks(date);
  const daily = rawDaily
    .filter((row) => meetsRules(row, FLOORS.daily_picks))
    .sort((a, b) => kickoffSortKey(a.kickoff_utc) - kickoffSortKey(b.kickoff_utc));

  const boards = FOOTBALL_BOARDS.map((board) => {
    const all = byBoard[board.key] || [];
    const legs = all
      .filter((row) => meetsRules(row, FLOORS[board.key] ?? 0.7))
      .sort((a, b) => b.probability - a.probability);
    // A morning code books every saved leg, so it shows only when none was
    // dropped. A code the site booked always matches the legs on the page.
    const complete = legs.length === all.length;
    const boardCodes = (codesByBoard[board.key] || [])
      .filter((c) => complete || isSiteCode(c.bookmaker))
      .map((c) => ({ legs: Number(c.legs), code: c.code, url: c.url, bookmaker: bookmakerName(c.bookmaker) }));
    return {
      ...board,
      legs: legs.length >= 2 ? legs : [],
      codes: legs.length >= 2 ? boardCodes : [],
    };
  });
  // One code for the whole picks list, booked by the site.
  const listCodes = (codesByBoard.daily_picks || [])
    .filter((c) => isSiteCode(c.bookmaker) && Number(c.legs) <= daily.length)
    .map((c) => ({ legs: Number(c.legs), code: c.code, url: c.url, bookmaker: bookmakerName(c.bookmaker) }));
  const dailyBoard = { key: "daily_picks", title: "All picks", legs: daily.length >= 2 ? daily : [], codes: listCodes };
  const byValue = (a, b) => (b.expected_value ?? 0) - (a.expected_value ?? 0);
  // Best value bets: the daily picks where our chance beats the price most.
  const bestValue = daily.filter((row) => (row.expected_value ?? 0) > 0).sort(byValue).slice(0, 5);
  // Value picks (bigger odds): under 70% but priced well above our chance.
  const valuePicks = (byBoard.value_picks || [])
    .filter((row) => row.odds != null && row.odds >= 1.4 && (row.min_odds == null || row.odds >= row.min_odds))
    .sort(byValue);
  return { daily, boards, dailyBoard, bestValue, valuePicks };
}

export async function footballPickCount(date) {
  const rows = await query(
    `select count(*)::int as n from public.board_legs
      where prediction_date = $1 and board_type = 'daily_picks'`,
    [date]
  ).catch(() => [{ n: 0 }]);
  return rows[0]?.n || (await emailedDailyPicks(date)).length;
}
