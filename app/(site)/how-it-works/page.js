import Link from "next/link";
import { Icon, Meter } from "@/components/ui";

export const metadata = {
  title: "How it works",
  description: "How Perennis Prediction picks are made, posted and settled.",
};

export default function HowItWorksPage() {
  return (
    <>
      <section className="dark">
        <div className="wrap stack" style={{ paddingTop: 56, paddingBottom: 64 }}>
          <h1>How a pick is made</h1>
          <p className="muted measure">
            Two models, one for football and one for basketball, run every morning. Nothing is picked by hand,
            and every result is published.
          </p>
        </div>
      </section>
      <div className="wrap page-top stack-l">
        <ol className="steps" style={{ maxWidth: 820 }}>
          <Step icon="chart" title="1. The models rate every fixture" when="Every morning">
            For each match in the leagues we cover, the model looks at recent form, goals or points scored and
            conceded, injuries, rest days and where the betting market sits. It works out the chance of each
            outcome, then checks it against the bookmakers&apos; prices.
          </Step>
          <Step icon="filter" title="2. Only the strong picks are posted" when="By 07:45 Lagos time">
            A pick is posted only if the model gives it a 70% chance or better and a real bookmaker pays odds of
            1.20 or more. One pick per match. Each one shows its market, the odds as they were when it was posted,
            the bookmaker, and its chance of winning.
          </Step>
          <Step icon="settle" title="3. Results are settled the next morning" when="Automatically">
            When a match ends, the pick is marked won or lost from the final score. It goes straight into the
            public record, and nothing is edited or removed afterwards.
          </Step>
        </ol>

        <section className="split" style={{ alignItems: "center" }}>
          <div className="stack">
            <h2>Reading a pick</h2>
            <dl className="stack" style={{ margin: 0 }}>
              <div><dt style={{ fontWeight: 600 }}>The chance</dt><dd className="muted" style={{ margin: 0 }}>What the model gives the pick, as a number and a bar of ten. 80% fills eight bars.</dd></div>
              <div><dt style={{ fontWeight: 600 }}>The odds and bookmaker</dt><dd className="muted" style={{ margin: 0 }}>The price when the pick was posted. Prices move during the day.</dd></div>
              <div><dt style={{ fontWeight: 600 }}>Min</dt><dd className="muted" style={{ margin: 0 }}>The lowest price still worth taking. Below it, the pick stops being good value.</dd></div>
              <div><dt style={{ fontWeight: 600 }}>Slips</dt><dd className="muted" style={{ margin: 0 }}>Each slip shows the chance that all its legs win together. Every leg you add lowers that chance.</dd></div>
            </dl>
          </div>
          <div className="card stack" style={{ gap: 8 }}>
            <p className="small muted">Example</p>
            <p className="big" style={{ fontSize: "3rem" }}>80<span style={{ fontSize: "1.5rem" }}>%</span></p>
            <Meter chance={80} />
            <p className="muted">An 80% pick is expected to lose about one time in five. Over many picks, the results page shows whether that held.</p>
          </div>
        </section>

        <section className="stack">
          <h2>What a chance does not mean</h2>
          <p className="prose">
            A 75% pick still loses about one time in four, and a run of losses can happen to any model. No pick is
            certain. Our record shows how each chance band has really done since launch, so you can judge for
            yourself. Bet only what you can afford to lose.
          </p>
          <p style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
            <Link className="link-strong" href="/results">See the record</Link>
            <Link className="link-strong" href="/responsible-gambling">Responsible gambling</Link>
          </p>
        </section>
      </div>
    </>
  );
}

function Step({ icon, title, when, children }) {
  return (
    <li className="card step">
      <span className="step-icon"><Icon name={icon} size={26} /></span>
      <div className="stack" style={{ gap: 4 }}>
        <p className="small muted">{when}</p>
        <h2 style={{ fontSize: "1.75rem" }}>{title}</h2>
        <p className="muted">{children}</p>
      </div>
    </li>
  );
}
