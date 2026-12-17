import "server-only";
import { query } from "@/lib/db";
import { kickoffSortKey, shiftDate } from "@/lib/dates";
import { shapeFootball } from "@/lib/picks";
import { shapeBasketball } from "@/lib/basketball";

// Every settled daily pick, football and basketball, from the start date.
// Read from the database as it is: nothing edited, hidden or rounded.
export async function settledRecord(today, { days = null, startDate = "", sport = "all" } = {}) {
  let from = startDate || "2000-01-01";
  if (days) {
    const windowStart = shiftDate(today, -days);
    if (windowStart > from) from = windowStart;
  }
  const out = [];

  if (sport !== "basketball") {
    const saved = await query(
      `select b.prediction_date, b.board_type, b.leg_number,
              p.id, p.fixture_id, p.kickoff_utc, p.league, p.home_team, p.away_team,
              p.market, p.selection, p.probability, p.odds, p.bookmaker, p.min_odds,
              p.expected_value, p.status, p.actual_home_goals, p.actual_away_goals,
              p.home_form, p.away_form
         from public.board_legs b
         join public.predictions p on p.id = b.prediction_id
        where b.board_type = 'daily_picks'
          and b.prediction_date >= $1 and b.prediction_date < $2
          and p.status in ('won', 'lost')`,
      [from, today]
    ).catch(() => []);
    const football = saved.map(shapeFootball);
    const covered = new Set(football.map((row) => row.prediction_date));
    // Days before the daily list was saved: the settled emailed picks.
    const older = await query(
      `select * from (
         select distinct on (p.fixture_id)
                to_char((p.kickoff_utc::timestamptz at time zone 'Africa/Lagos')::date, 'YYYY-MM-DD') as prediction_date,
                'daily_picks'::text as board_type, 0 as leg_number,
                p.id, p.fixture_id, p.kickoff_utc, p.league, p.home_team, p.away_team,
                p.market, p.selection, p.probability, p.odds, p.bookmaker, p.min_odds,
                p.expected_value, p.status, p.actual_home_goals, p.actual_away_goals,
                p.home_form, p.away_form
           from public.predictions p
          where p.prediction_email_sent_at is not null
            and p.probability >= 0.70
            and p.status in ('won', 'lost')
            and (p.kickoff_utc::timestamptz at time zone 'Africa/Lagos')::date >= $1::date
            and (p.kickoff_utc::timestamptz at time zone 'Africa/Lagos')::date < $2::date
          order by p.fixture_id, p.probability desc
       ) picks`,
      [from, today]
    ).catch(() => []);
    out.push(...football, ...older.map(shapeFootball).filter((row) => !covered.has(row.prediction_date)));
  }

  if (sport !== "football") {
    const rows = await query(
      `select prediction_key, prediction_date, tipoff_utc, league_name, home_team, away_team,
              market_code, selection, model_prob, odds, bookmaker_name, min_odds, phase, settlement_status
         from public.bb_predictions
        where (phase is not null or coalesce(in_potd, 0) = 1)
          and settlement_status in ('won', 'lost')
          and model_prob >= 0.7 and odds >= 1.2
          and prediction_date >= $1 and prediction_date < $2`,
      [from, today]
    ).catch(() => []);
    // The same list the picks page showed: one pick per match, best chance.
    const best = new Map();
    for (const row of rows.map(shapeBasketball)) {
      const match = `${row.prediction_date}|${row.home_team}|${row.away_team}`;
      if (!best.has(match) || row.probability > best.get(match).probability) best.set(match, row);
    }
    out.push(...best.values());
  }

  return out
    .map((row) => ({ ...row, status: row.status }))
    .sort((a, b) =>
      a.prediction_date === b.prediction_date
        ? kickoffSortKey(a.when) - kickoffSortKey(b.when)
        : a.prediction_date < b.prediction_date ? 1 : -1
    );
}

export const BANDS = [
  { label: "90% and up", min: 0.9, max: 1.01 },
  { label: "85 to 89%", min: 0.85, max: 0.9 },
  { label: "80 to 84%", min: 0.8, max: 0.85 },
  { label: "75 to 79%", min: 0.75, max: 0.8 },
  { label: "70 to 74%", min: 0.7, max: 0.75 },
];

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
  const avgChance = settled ? rows.reduce((sum, row) => sum + row.probability, 0) / settled : null;
  return {
    settled,
    won,
    lost: settled - won,
    winRate: settled ? won / settled : null,
    avgChance,
    roi: staked ? (returned - staked) / staked : null,
    priced: staked,
  };
}

export function byBand(rows) {
  return BANDS.map((band) => {
    const inBand = rows.filter((row) => row.probability >= band.min && row.probability < band.max);
    return { ...band, ...summarise(inBand) };
  });
}
