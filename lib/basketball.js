import "server-only";
import { query } from "@/lib/db";
import { kickoffSortKey } from "@/lib/dates";
import { meetsRules } from "@/lib/picks";

// Tables written by the basketball bot: bb_predictions (one row per pick,
// phase 1 to 3 for 80%, 75% and 70%) and bb_accumulators (its slips).
const SLIPS = [
  { kind: "potd", title: "Prediction of the Day", note: "Best chance first." },
  { kind: "period", title: "Quarter and half slip", note: "Picks on single quarters and halves." },
  { kind: "big", title: "Jackpot slip", note: "More legs and bigger odds. A small stake only." },
];

const COLUMNS = `prediction_key, prediction_date, tipoff_utc, league_name, home_team, away_team,
  market_code, selection, model_prob, odds, bookmaker_name, min_odds, phase, settlement_status`;

// Market codes from the basketball bot (perennis_basketball/markets.py).
const MARKET_NAMES = {
  GAME_TOTAL: "Game total",
  MONEYLINE: "Winner",
  RESULT_3WAY: "Result in regulation",
  SPREAD: "Handicap",
  HIGHEST_HALF: "Highest scoring half",
  HOME_TEAM_TOTAL: "Home team total",
  AWAY_TEAM_TOTAL: "Away team total",
};
const PERIOD_NAMES = { H1: "1st half", H2: "2nd half", Q1: "1st quarter", Q2: "2nd quarter", Q3: "3rd quarter", Q4: "4th quarter" };

function marketName(code = "") {
  const upper = String(code).toUpperCase();
  if (MARKET_NAMES[upper]) return MARKET_NAMES[upper];
  const period = upper.match(/^(H[12]|Q[1-4])_/);
  if (period) return PERIOD_NAMES[period[1]];
  return upper.replace(/_/g, " ").toLowerCase();
}

export function shapeBasketball(row) {
  const status = row.settlement_status === "won" || row.settlement_status === "lost"
    ? row.settlement_status
    : row.settlement_status === "pending" ? "pending" : row.settlement_status;
  return {
    sport: "basketball",
    key: `b-${row.prediction_key}`,
    id: row.prediction_key,
    prediction_date: row.prediction_date,
    kickoff_utc: row.tipoff_utc,
    when: row.tipoff_utc,
    league: row.league_name,
    home_team: row.home_team,
    away_team: row.away_team,
    market: row.market_code,
    group: marketName(row.market_code),
    selection: row.selection,
    probability: Number(row.model_prob),
    odds: row.odds == null ? null : Number(row.odds),
    bookmaker: row.bookmaker_name,
    min_odds: row.min_odds == null ? null : Number(row.min_odds),
    status,
  };
}

export async function basketballDay(date) {
  const rows = await query(
    `select ${COLUMNS} from public.bb_predictions
      where prediction_date = $1 and phase is not null
        and coalesce(settlement_status, 'pending') <> 'void'`,
    [date]
  ).catch(() => []);
  const daily = rows
    .map(shapeBasketball)
    .filter((row) => meetsRules(row, 0.7))
    .sort((a, b) => kickoffSortKey(a.kickoff_utc) - kickoffSortKey(b.kickoff_utc));

  const accas = await query(
    `select kind, legs_json from public.bb_accumulators
      where prediction_date = $1 and coalesce(leg_count, 0) > 0`,
    [date]
  ).catch(() => []);
  const keys = [];
  const legKeys = {};
  for (const acca of accas) {
    let legs = [];
    try {
      legs = JSON.parse(acca.legs_json || "[]");
    } catch {
      legs = [];
    }
    legKeys[acca.kind] = legs.map((leg) => leg.prediction_key).filter(Boolean);
    keys.push(...legKeys[acca.kind]);
  }
  const legRows = keys.length
    ? await query(`select ${COLUMNS} from public.bb_predictions where prediction_key = any($1)`, [keys]).catch(() => [])
    : [];
  const byKey = Object.fromEntries(legRows.map((row) => [row.prediction_key, shapeBasketball(row)]));

  const boards = SLIPS.map((slip) => {
    const all = (legKeys[slip.kind] || []).map((key) => byKey[key]).filter(Boolean);
    // The slip's own rules decide its legs; here only real prices of 1.20+.
    const legs = all
      .filter((leg) => leg.odds != null && leg.odds >= 1.2)
      .sort((a, b) => b.probability - a.probability);
    return { ...slip, key: slip.kind, legs: legs.length >= 2 ? legs : [], codes: [] };
  });
  return { daily, boards };
}
