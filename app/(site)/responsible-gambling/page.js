export const metadata = { title: "Responsible gambling" };

export default function ResponsibleGamblingPage() {
  return (
    <div className="wrap page-top stack-l">
      <div className="stack">
        <h1>Responsible gambling</h1>
        <p className="muted measure">Perennis Prediction is for adults aged 18 and over only.</p>
      </div>
      <p className="alert alert-error prose" style={{ fontSize: "1.125rem" }}>
        Betting carries real risk. You can lose money. Every pick is a model&apos;s estimate, not a certainty, and
        past results do not guarantee future results.
      </p>
      <div className="split">
        <div className="prose">
          <h2>Keep it under control</h2>
          <ul>
            <li>Only bet money you can afford to lose. Never bet with money meant for rent, food, school fees or debts.</li>
            <li>Set a budget for the week before you start, and stop when it&apos;s gone.</li>
            <li>Never chase losses by betting more to win them back.</li>
            <li>Don&apos;t bet when you&apos;re upset, under pressure or have been drinking.</li>
            <li>Take breaks. Betting should never get in the way of work, family or sleep.</li>
          </ul>
          <h2>Warning signs</h2>
          <ul>
            <li>You bet more than you planned, or hide your betting from people close to you.</li>
            <li>You borrow money or sell things to bet.</li>
            <li>You feel restless or angry when you try to stop.</li>
          </ul>
          <p>If any of these sound familiar, talk to someone. Help is free and confidential.</p>
        </div>
        <section className="card stack" aria-labelledby="help">
          <h2 id="help" style={{ fontSize: "2rem" }}>Where to get help</h2>
          <div>
            <p style={{ fontWeight: 600 }}>ARGN Nigeria gambling helpline</p>
            <p className="muted">Free national helpline for anyone harmed by gambling in Nigeria.</p>
            <p><a href="tel:0800004384357"><strong>0800 0043 84357</strong></a></p>
          </div>
          <div>
            <p style={{ fontWeight: 600 }}>Find A Helpline, Nigeria</p>
            <p className="muted">Free, confidential helplines in Nigeria, listed by topic.</p>
            <p><a href="https://findahelpline.com/countries/ng/topics/gambling" target="_blank" rel="noopener noreferrer">findahelpline.com</a></p>
          </div>
          <div>
            <p style={{ fontWeight: 600 }}>Gamblers Anonymous</p>
            <p className="muted">Peer support meetings, online and in person.</p>
            <p><a href="https://www.gamblersanonymous.org" target="_blank" rel="noopener noreferrer">gamblersanonymous.org</a></p>
          </div>
          <div>
            <p style={{ fontWeight: 600 }}>Outside Nigeria</p>
            <p className="muted">GamCare keeps a list of gambling support services in other countries.</p>
            <p><a href="https://www.gamcare.org.uk/self-help/links-to-other--agencies/international--s" target="_blank" rel="noopener noreferrer">GamCare international contacts</a></p>
          </div>
        </section>
      </div>
      <div className="prose">
        <h2>Taking a break from us</h2>
        <p>
          If you want to stop receiving picks, message us on Telegram and we&apos;ll close your account. We won&apos;t
          try to talk you out of it.
        </p>
      </div>
    </div>
  );
}
