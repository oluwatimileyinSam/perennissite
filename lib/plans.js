// The three plans. Prices are not here: set them in Admin, Settings, so they
// change without a code push. Until a price is set the site shows
// "Price coming soon" and payments for that plan stay closed.
export const PLANS = {
  both: {
    key: "both",
    name: "Both: football and basketball",
    short: "Both",
    sports: ["football", "basketball"],
    blurb:
      "Every football pick and board, plus basketball picks, Prediction of the Day, the quarter and half slip and the jackpot slip.",
  },
  football: {
    key: "football",
    name: "Football",
    short: "Football",
    sports: ["football"],
    blurb: "Daily picks, Prediction of the Day, Goal Sequences and the Excluded Number of Goals list.",
  },
  basketball: {
    key: "basketball",
    name: "Basketball",
    short: "Basketball",
    sports: ["basketball"],
    blurb: "Daily picks, Prediction of the Day, the quarter and half slip and the jackpot slip.",
  },
};

export const PLAN_ORDER = ["both", "football", "basketball"];

export function planKey(value) {
  return PLANS[value] ? value : "both";
}

export function planPrice(settings, plan, currency) {
  const key = `price_${currency === "USDT" ? "usdt" : "ngn"}_${planKey(plan)}`;
  return settings?.[key] || "";
}

export function sportsFor(member) {
  if (!member) return [];
  if (member.role === "admin") return ["football", "basketball"];
  return PLANS[planKey(member.plan)].sports;
}
