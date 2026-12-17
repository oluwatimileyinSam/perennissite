import { bookmakerName, isSiteCode } from "@/lib/sportybet";
import "server-only";
import { query } from "@/lib/db";
import { kickoffSortKey } from "@/lib/dates";

// Tables written by the basketball bot: bb_predictions (one row per pick,
// phase 1 to 3 for 80%, 75% and 70%) and bb_accumulators (its slips).
const SLIPS = [
  { kind: "potd", title: "Prediction of the Day", note: "Best chance first." },
  { kind: "period", title: "Quarter and half slip", note: "Picks on single quarters and halves." },
  { kind: "big", title: "Jackpot slip", note: "More legs and bigger odds. A small stake only." },
];

const COLUMNS = `prediction_key, prediction_date, tipoff_utc, league_name, home_team, away_team,
  market_code, outcome_key, selection, model_prob, odds, bookmaker_name, min_odds, phase, settlement_status, inputs_json`;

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

// The bot saves each team's last five results oldest first ("WWLWL") with
// average points for and against. The form widget reads newest first.
function readForm(inputsJson) {
  let form = {};
  try {
    form = JSON.parse(inputsJson || "{}").form || {};
  } catch {
    form = {};
  }
  const side = (team) => {
    const value = form[team] || {};
    const letters = String(value.seq || "").replace(/[^WL]/g, "").split("").reverse().join(" ");
    const extra = Number.isFinite(value.for) && Number.isFinite(value.against)
      ? `${Math.round(value.for)}-${Math.round(value.against)} avg`
      : null;
    return { letters: letters || null, extra };
  };
  return { home: side("home"), away: side("away") };
}

export function shapeBasketball(row) {
  const form = readForm(row.inputs_json);
  const status = row.settlement_status === "won" || row.settlement_status === "lost"
    ? row.settlement_status
    : row.settlement_status === "pending" ? "pending" : row.settlement_status;
  return {
    sport: "basketball",
    outcome_key: row.outcome_key,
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
    home_form: form.home.letters,
    away_form: form.away.letters,
    home_extra: form.home.extra,
    away_extra: form.away.extra,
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
  const phasePicks = rows.map(shapeBasketball);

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

  // SportyBet codes the basketball bot booked for each slip.
  const codeRows = await query(
    `select board_type, bookmaker, legs, code, url from public.booking_codes
      where prediction_date = $1 and board_type like 'bb\\_%' order by created_at, legs`,
    [date]
  ).catch(() => []);

  // The picks list: one pick per match at 70%+ and odds of 1.20+, from the
  // morning picks and Prediction of the Day together, the best chance kept.
  const bestPerMatch = new Map();
  for (const row of [...phasePicks, ...(legKeys.potd || []).map((key) => byKey[key]).filter(Boolean)]) {
    if (row.odds == null || row.odds < 1.2 || row.probability < 0.7) continue;
    const match = `${row.home_team}|${row.away_team}|${row.kickoff_utc}`;
    const kept = bestPerMatch.get(match);
    if (!kept || row.probability > kept.probability) bestPerMatch.set(match, row);
  }
  const daily = [...bestPerMatch.values()]
    .sort((a, b) => kickoffSortKey(a.kickoff_utc) - kickoffSortKey(b.kickoff_utc));
  const listCodes = codeRows
    .filter((row) => row.board_type === "bb_daily" && Number(row.legs) <= daily.length)
    .map((row) => ({ legs: Number(row.legs), code: row.code, url: row.url, bookmaker: bookmakerName(row.bookmaker) }));
  const dailyBoard = { kind: "daily", key: "daily", title: "All picks", legs: daily.length >= 2 ? daily : [], codes: listCodes };

  const boards = SLIPS.map((slip) => {
    const all = (legKeys[slip.kind] || []).map((key) => byKey[key]).filter(Boolean);
    // The slip's own rules decide its legs; here only real prices of 1.20+.
    const legs = all
      .filter((leg) => leg.odds != null && leg.odds >= 1.2)
      .sort((a, b) => b.probability - a.probability);
    const shown = legs.length >= 2 ? legs : [];
    // A morning code holds every saved leg, so it shows only while none was
    // dropped. A code the site booked always matches the legs on the page.
    const complete = shown.length > 0 && shown.length === all.length;
    const codes = codeRows
      .filter((row) => row.board_type === `bb_${slip.kind}` && Number(row.legs) <= shown.length)
      .filter((row) => complete || isSiteCode(row.bookmaker))
      .map((row) => ({ legs: Number(row.legs), code: row.code, url: row.url, bookmaker: bookmakerName(row.bookmaker) }));
    return {
      ...slip,
      key: slip.kind,
      legs: shown,
      codes,
    };
  });
  return { daily, boards, dailyBoard };
}
