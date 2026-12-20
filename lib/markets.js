// Market groups, matching the bot's market_group() in pipeline.py.
const HALF_MARKETS = new Set([
  "both_halves_under_1_5_no",
  "goal_both_halves_yes",
  "half_btts_no_no",
  "home_score_both_halves_no",
  "away_score_both_halves_no",
]);

export function marketGroup(market = "") {
  if (HALF_MARKETS.has(market)) return "Halves";
  if (market.startsWith("two_consecutive_goals_")) return "Goal sequences";
  if (market.includes("exclude_goals_")) return "Excluded goals";
  if (/^(home_team_|away_team_|match_|btts_)/.test(market)) return "Goals";
  if (market.includes("second_half_sot") || /^(home|away)_sot_\d+_plus$/.test(market)) return "Shots on target";
  if (market.startsWith("second_half_")) return "Second half";
  if (["home_win", "draw", "away_win"].includes(market)) return "Match result";
  if (/^(double_chance_|dnb_)/.test(market)) return "Double chance";
  if (/^(one_up_|two_up_)/.test(market) || market.includes("_lead_by_")) return "Goal sequences";
  if (market.includes("_or_")) return "Combined";
  return "Other";
}

export const MARKET_GROUPS = [
  "Match result",
  "Double chance",
  "Goals",
  "Second half",
  "Shots on target",
  "Halves",
  "Goal sequences",
  "Excluded goals",
  "Combined",
];

export function pct(value, digits = 0) {
  if (value === null || value === undefined || value === "") return "-";
  const number = Number(value);
  return Number.isFinite(number) ? `${(number * 100).toFixed(digits)}%` : "-";
}

export function odds(value) {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number.toFixed(2) : "-";
}

export function edge(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return "";
  return `${number >= 0 ? "+" : ""}${(number * 100).toFixed(0)}%`;
}
