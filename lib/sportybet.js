import "server-only";
import { query } from "@/lib/db";

// SportyBet booking from the website's own server. GitHub's machines are
// shared by many projects and SportyBet rate-limits them, so codes are
// booked here instead: once per slip, then saved for every visitor.
// Market ids read from SportyBet's match data (football 14 Dec 2026,
// basketball 15 Dec 2026). Same tables as the morning runs use.

// football.com runs on the same system as SportyBet (same match and market
// ids, same booking), with its own rate limit: it is the backup.
const BOOKMAKERS = [
  { name: "SportyBet", base: "https://www.sportybet.com/api/ng", share: "https://www.sportybet.com/ng/?shareCode=" },
  { name: "football.com", base: "https://www.football.com/api/ng", share: "https://www.football.com/ng/?shareCode=" },
];
const SPORT = { football: "sr:sport:1", basketball: "sr:sport:2" };
const HEADERS = {
  "Content-Type": "application/json",
  Accept: "application/json",
  "User-Agent": "Mozilla/5.0 (Perennis Prediction)",
};
const PAGE_SIZE = 100;
const MAX_PAGES = 15;
const GAP_MS = 400;
const EVENTS_CACHE_MS = 15 * 60 * 1000;
const RETRY_AFTER_MS = 10 * 60 * 1000;
const KICKOFF_TOLERANCE_S = 3 * 3600;
const MIN_NAME_MATCH = 0.62;
// Codes the website books are saved as "<bookmaker> site".
export const isSiteCode = (bookmaker) => / site$/.test(String(bookmaker || ""));
export const bookmakerName = (bookmaker) => String(bookmaker || "SportyBet").replace(/ site$/, "");

class RateLimited extends Error {}

// ---------------------------------------------------------------------------
// Football markets: our market key -> [marketId, specifier, outcomeId]

const FOOTBALL_FIXED = {
  home_win: ["1", null, "1"], draw: ["1", null, "2"], away_win: ["1", null, "3"],
  double_chance_1x: ["10", null, "9"], double_chance_12: ["10", null, "10"], double_chance_x2: ["10", null, "11"],
  dnb_home: ["11", null, "4"], dnb_away: ["11", null, "5"],
  btts_yes: ["29", null, "74"], btts_no: ["29", null, "76"],
  one_up_home: ["60200", null, "1"], one_up_away: ["60200", null, "3"],
  two_up_home: ["60100", null, "1"], two_up_away: ["60100", null, "3"],
  home_or_over_2_5_yes: ["854", "total=2.5", "74"], home_or_over_2_5_no: ["854", "total=2.5", "76"],
  home_or_under_2_5_yes: ["855", "total=2.5", "74"], home_or_under_2_5_no: ["855", "total=2.5", "76"],
  away_or_over_2_5_yes: ["858", "total=2.5", "74"], away_or_over_2_5_no: ["858", "total=2.5", "76"],
  away_or_under_2_5_yes: ["859", "total=2.5", "74"], away_or_under_2_5_no: ["859", "total=2.5", "76"],
  both_halves_under_1_5_no: ["59", "total=1.5", "76"],
  goal_both_halves_yes: ["900984", null, "74"],
  half_btts_no_no: ["55", null, "806"],
  home_score_both_halves_no: ["56", null, "76"], away_score_both_halves_no: ["57", null, "76"],
  two_consecutive_goals_yes: ["60010", null, "74"],
  home_lead_by_1_no: ["60303", null, "76"], away_lead_by_1_no: ["60306", null, "76"],
  any_team_lead_by_3_yes: ["60302", null, "74"], any_team_lead_by_3_no: ["60302", null, "76"],
};
const FOOTBALL_TOTALS = [
  [/^match_(over|under)_(\d+)_(\d+)$/, "18"],
  [/^home_team_(over|under)_(\d+)_(\d+)$/, "19"],
  [/^away_team_(over|under)_(\d+)_(\d+)$/, "20"],
  [/^second_half_(over|under)_(\d+)_(\d+)$/, "90"],
];

export function footballSelection(market) {
  if (FOOTBALL_FIXED[market]) return FOOTBALL_FIXED[market];
  // Team shots on target: SportyBet's market id is found by its name on
  // each match (see shotsLine), so it is marked here and resolved there.
  const sot = /^(home|away)_sot_(\d+)_plus$/.exec(market || "");
  if (sot) return { shots: sot[1], atLeast: Number(sot[2]) };
  for (const [pattern, id] of FOOTBALL_TOTALS) {
    const m = pattern.exec(market || "");
    if (m) return [id, `total=${m[2]}.${m[3]}`, m[1] === "over" ? "12" : "13"];
  }
  const ex = /^(home_|away_)?exclude_goals_(\d)$/.exec(market || "");
  if (ex) return [{ home_: "450005", away_: "450006" }[ex[1]] || "450004", null, ex[2]];
  return null;
}

// ---------------------------------------------------------------------------
// Basketball markets: outcome key "MARKET|side|line"

const BB_GAME = {
  GAME_TOTAL: ["225", "total"], HOME_TEAM_TOTAL: ["227", "total"], AWAY_TEAM_TOTAL: ["228", "total"],
  MONEYLINE: ["219", "result2"], RESULT_3WAY: ["1", "result3"], SPREAD: ["223", "spread"],
};
const BB_HALF = { H1: ["68", "66", "60", "64"], H2: ["90", "88", "83", "86"] };
const BB_QUARTER = ["236", "303", "235", "302"];
const BB_INDEX = { TOTAL: 0, SPREAD: 1, RESULT_3WAY: 2, RESULT_2WAY: 3 };
const BB_KINDS = ["total", "spread", "result3", "result2"];
const num = (v) => String(Number(v));

export function basketballSelection(outcomeKey) {
  const [code, side, line] = String(outcomeKey || "").split("|");
  let found = null;
  if (BB_GAME[code]) found = [...BB_GAME[code], null];
  else {
    const [period, ...rest] = code.split("_");
    const kind = rest.join("_");
    if (kind in BB_INDEX) {
      const i = BB_INDEX[kind];
      if (BB_HALF[period]) found = [BB_HALF[period][i], BB_KINDS[i], null];
      else if (/^Q[1-4]$/.test(period)) found = [BB_QUARTER[i], BB_KINDS[i], `quarternr=${period[1]}`];
    }
  }
  if (!found) return null;
  const [id, kind, extra] = found;
  const parts = [];
  let outcome;
  if (kind === "total") {
    if (!["over", "under"].includes(side) || !line) return null;
    parts.push(`total=${num(line)}`);
    outcome = side === "over" ? "12" : "13";
  } else if (kind === "spread") {
    if (!["home", "away"].includes(side) || !line) return null;
    parts.push(`hcp=${num(side === "home" ? Number(line) : -Number(line))}`);
    outcome = side === "home" ? "1714" : "1715";
  } else if (kind === "result2") {
    outcome = { home: "4", away: "5" }[side];
  } else {
    outcome = { home: "1", draw: "2", away: "3" }[side];
  }
  if (!outcome) return null;
  if (extra) parts.push(extra);
  return [id, parts.join("|") || null, outcome];
}

// ---------------------------------------------------------------------------
// Team names

const DROP = new Set(["fc", "afc", "cf", "sc", "ac", "club", "de", "the", "cd", "ud", "sd", "fk", "sk", "if", "bk",
  "calcio", "1", "sv", "vfb", "vfl", "tsg", "ssc", "bc", "kk", "basket", "basketball", "pallacanestro", "mozzart", "bet"]);
const ALIAS = { manchester: "man", utd: "united", saint: "st", wolverhampton: "wolves", wanderers: "", hotspur: "",
  albion: "", athletic: "", town: "", internazionale: "inter", olympique: "" };

function cleanName(value) {
  return String(value || "").normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase()
    .match(/[a-z0-9]+/g)?.map((w) => (w in ALIAS ? ALIAS[w] : w)).filter((w) => w && !DROP.has(w)).join(" ") || "";
}

function ratio(a, b) {
  // Share of matching characters, like Python's difflib ratio, via edit distance.
  const m = a.length, n = b.length;
  if (!m || !n) return 0;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return 1 - prev[n] / Math.max(m, n);
}

export function similar(x, y) {
  const a = cleanName(x), b = cleanName(y);
  if (!a || !b) return 0;
  if (a === b || a.includes(b) || b.includes(a)) return 1;
  const wa = new Set(a.split(" ")), wb = new Set(b.split(" "));
  const shared = [...wa].filter((w) => wb.has(w)).length;
  const token = shared / Math.max(wa.size, wb.size);
  const close = [...wa].some((p) => [...wb].some((q) => p !== q && p.length >= 6 && q.length >= 6 && ratio(p, q) >= 0.8));
  return Math.max(ratio(a, b), token, close ? 0.8 : 0);
}

function findEvent(events, home, away, kickoff) {
  const start = Date.parse(kickoff) / 1000;
  let best = null, bestScore = 0;
  for (const event of events) {
    const when = (event.estimateStartTime || 0) / 1000;
    if (Number.isFinite(start) && Math.abs(when - start) > KICKOFF_TOLERANCE_S) continue;
    const score = Math.min(similar(home, event.homeTeamName), similar(away, event.awayTeamName));
    if (score > bestScore) [best, bestScore] = [event, score];
  }
  return bestScore >= MIN_NAME_MATCH ? best : null;
}

// ---------------------------------------------------------------------------
// Talking to SportyBet

let lastCall = 0;
async function call(bm, path, { params, body } = {}) {
  const wait = GAP_MS - (Date.now() - lastCall);
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  lastCall = Date.now();
  const url = new URL(bm.base + path);
  for (const [k, v] of Object.entries(params || {})) url.searchParams.set(k, v);
  const response = await fetch(url, {
    method: body ? "POST" : "GET",
    headers: HEADERS,
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
  const payload = await response.json().catch(() => ({}));
  if (response.status === 429 || /rate limit/i.test(payload?.message || "")) throw new RateLimited(`${bm.name}: rate limit`);
  if (!response.ok || payload?.bizCode !== 10000) throw new Error(`${bm.name}: ${payload?.message || `HTTP ${response.status}`}`);
  return payload.data || {};
}

const eventsCache = new Map();
async function upcomingEvents(bm, sport) {
  const cacheKey = `${bm.name}|${sport}`;
  const hit = eventsCache.get(cacheKey);
  if (hit && Date.now() - hit.at < EVENTS_CACHE_MS) return hit.events;
  const events = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const data = await call(bm, "/factsCenter/pcUpcomingEvents", {
      params: { sportId: SPORT[sport], marketId: "1", pageSize: PAGE_SIZE, pageNum: page, option: 1 },
    });
    for (const t of data.tournaments || []) events.push(...(t.events || []));
    if (page * PAGE_SIZE >= Number(data.totalNum || 0)) break;
  }
  eventsCache.set(cacheKey, { at: Date.now(), events });
  return events;
}

// Every open selection on one match: "market~specifier~outcome" -> odds.
async function openSelections(bm, eventId) {
  const data = await call(bm, "/factsCenter/event", { params: { eventId, productId: 3 } });
  const open = new Map();
  // Team shots on target "Over" lines: [side, total, marketId, specifier, outcomeId].
  open.shots = [];
  for (const market of data.markets || []) {
    if (market.status != null && String(market.status) !== "0") continue;
    const desc = String(market.desc || "").toLowerCase();
    const side = /^(home|away) team shots on target/.exec(desc);
    for (const outcome of market.outcomes || []) {
      if (outcome.isActive === 0) continue;
      open.set([String(market.id), market.specifier || null, String(outcome.id)].join("~"), Number(outcome.odds));
      const over = side && !desc.includes("half") && /^over\s+(\d+(?:\.\d+)?)$/i.exec(String(outcome.desc || "").trim());
      if (over && Number(outcome.odds) >= MIN_ADJUSTED_ODDS) {
        open.shots.push([side[1], Number(over[1]), String(market.id), market.specifier || null, String(outcome.id)]);
      }
    }
  }
  return open;
}

// "At least N shots on target": Over N-0.5, or the nearest lower Over line
// (an easier bet). Null when the match has no such line open.
export function shotsLine(open, { shots, atLeast }) {
  const wanted = atLeast - 0.5;
  let best = null;
  for (const [side, total, marketId, specifier, outcomeId] of open.shots || []) {
    if (side !== shots || total > wanted) continue;
    if (!best || total > best.total) best = { total, sel: [marketId, specifier, outcomeId] };
  }
  return best ? best.sel : null;
}

const MIN_ADJUSTED_ODDS = 1.1;

// Our exact line, or the bookmaker's nearest line that is the same bet or
// easier: a lower total for an over, a higher total for an under, more
// points for a handicap. The chance of the leg never goes down.
function bestOpenLine(open, [marketId, specifier, outcomeId]) {
  const exact = [marketId, specifier, outcomeId].join("~");
  if (open.has(exact)) return [marketId, specifier, outcomeId];
  const parts = String(specifier || "").split("|");
  const lineIndex = parts.findIndex((p) => /^(total|hcp)=/.test(p));
  if (lineIndex < 0) return null;
  const [kind, value] = parts[lineIndex].split("=");
  const ours = Number(value);
  const rest = parts.filter((_, i) => i !== lineIndex).join("|");
  // "Easier" direction for each outcome: over (12) wants lower totals,
  // under (13) higher; home handicap (1714) wants a higher number, away (1715) lower.
  const easier = { "12": (x) => x < ours, "13": (x) => x > ours, "1714": (x) => x > ours, "1715": (x) => x < ours }[outcomeId];
  if (kind === "hcp" && !["1714", "1715"].includes(outcomeId)) return null;
  if (!easier) return null;
  let best = null;
  for (const [key, odds] of open) {
    const [m, spec, o] = key.split("~");
    if (m !== marketId || o !== outcomeId || spec === "null") continue;
    const sp = spec.split("|");
    const li = sp.findIndex((p) => p.startsWith(`${kind}=`));
    if (li < 0 || sp.filter((_, i) => i !== li).join("|") !== rest) continue;
    const line = Number(sp[li].split("=")[1]);
    if (!easier(line) || !(odds >= MIN_ADJUSTED_ODDS)) continue;
    // nearest to our line wins: the smallest change to the bet
    if (!best || Math.abs(line - ours) < Math.abs(best.line - ours)) best = { line, spec };
  }
  return best ? [marketId, best.spec, outcomeId] : null;
}

async function book(bm, selections) {
  const data = await call(bm, "/orders/share", {
    body: { selections: selections.map(([eventId, marketId, specifier, outcomeId]) => ({ eventId, marketId, specifier, outcomeId })) },
  });
  if (!data.shareCode) throw new Error(`${bm.name} gave no code`);
  return {
    code: data.shareCode,
    url: String(data.shareURL || `${bm.share}${data.shareCode}`).replace("http://", "https://"),
  };
}

// One code for the legs (best chance first). Legs SportyBet doesn't have
// open at that exact line are left out; if SportyBet still refuses, the
// weakest leg is dropped and it tries again. Returns { code, url, legs } or null.
async function bookLegs(bm, sport, legs) {
  const events = await upcomingEvents(bm, sport);
  const mapper = sport === "basketball" ? basketballSelection : footballSelection;
  const openCache = new Map();
  const selections = [];
  for (const leg of legs) {
    const mapped = mapper(sport === "basketball" ? leg.outcome_key : leg.market);
    const event = mapped && findEvent(events, leg.home_team, leg.away_team, leg.kickoff_utc);
    if (!event) continue;
    if (!openCache.has(event.eventId)) {
      openCache.set(event.eventId, await openSelections(bm, event.eventId).catch((e) => {
        if (e instanceof RateLimited) throw e;
        return null;
      }));
    }
    const open = openCache.get(event.eventId);
    if (mapped.shots) {
      const line = open && shotsLine(open, mapped);
      if (line) selections.push([event.eventId, ...line]);
      continue;
    }
    if (open && open.size) {
      const line = bestOpenLine(open, mapped);
      if (!line) continue;
      selections.push([event.eventId, ...line]);
    } else {
      selections.push([event.eventId, ...mapped]);
    }
  }
  if (selections.length < 2) throw new Error(`${bm.name}: only ${selections.length} of ${legs.length} legs found there`);
  let lastError = null;
  for (let size = selections.length; size >= 2; size--) {
    try {
      return { ...(await book(bm, selections.slice(0, size))), legs: size };
    } catch (error) {
      if (error instanceof RateLimited) throw error;
      lastError = error;
    }
  }
  throw lastError || new Error(`${bm.name}: refused the slip`);
}

// ---------------------------------------------------------------------------
// Book any slip on this day's page that has no code yet, and save it.

const lastTry = new Map();

export async function ensureCodes(date, sport, boards) {
  let booked = 0;
  const problems = [];
  for (const board of boards) {
    if ((board.legs || []).length < 2) continue;
    const bestCode = Math.max(0, ...(board.codes || []).map((c) => Number(c.legs) || 0));
    if (bestCode >= board.legs.length) continue;
    const boardType = sport === "basketball" ? `bb_${board.kind || board.key}` : board.key;
    const tryKey = `${date}|${boardType}`;
    // A slip with a partial code is tried again at most once an hour.
    const wait = bestCode ? 6 * RETRY_AFTER_MS : RETRY_AFTER_MS;
    if (Date.now() - (lastTry.get(tryKey) || 0) < wait) continue;
    lastTry.set(tryKey, Date.now());
    const legs = [...board.legs].sort((a, b) => b.probability - a.probability);
    // SportyBet first, football.com if SportyBet will not give a code.
    for (const bm of BOOKMAKERS) {
      try {
        const result = await bookLegs(bm, sport, legs);
        if (result.legs <= bestCode) break;   // no better than the code already shown
        await query(
          `insert into public.booking_codes (prediction_date, board_type, bookmaker, legs, code, url, created_at)
           values ($1, $2, $3, $4, $5, $6, now())`,
          [date, boardType, `${bm.name} site`, result.legs, result.code, result.url]
        );
        booked += 1;
        break;
      } catch (error) {
        const message = String(error?.message || error).slice(0, 160);
        console.error(`Booking code for ${tryKey}: ${message}`);
        problems.push(`${board.title || boardType}: ${message}`);
      }
    }
  }
  return { booked, problems };
}
