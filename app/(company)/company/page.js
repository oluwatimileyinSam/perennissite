import Image from "next/image";

export const metadata = {
  title: { absolute: "Perennis Fons Holdings Limited" },
  description: "Perennis Fons Holdings Limited. One source. Many streams.",
};

const PREDICT_URL = "https://predict.perennisfons.com";

export default function CompanyPage() {
  return (
    <>
      <section className="company-hero">
        <div className="wrap stack" style={{ alignItems: "center" }}>
          <Image src="/mark-gold.png" alt="Perennis Fons logo" width={88} height={129} priority />
          <h1>PERENNIS FONS</h1>
          <div className="eyebrow" style={{ letterSpacing: 6 }}>Holdings Limited</div>
          <p style={{ color: "#fff", fontSize: 22, margin: 0 }}>One source. Many streams.</p>
          <p className="latin">Ex uno fonte, multa flumina.</p>
        </div>
      </section>

      <main className="wrap section stack">
        <section className="grid grid-2" style={{ alignItems: "center" }}>
          <div>
            <div className="eyebrow">Who we are</div>
            <h2>A holding company built to grow many businesses from one source.</h2>
          </div>
          <p className="muted" style={{ fontSize: 18 }}>
            Perennis Fons Holdings Limited is a Nigerian holding company. We build and run businesses
            that share one foundation: careful work, honest numbers and long-term thinking.
          </p>
        </section>

        <section className="stack">
          <div className="eyebrow">Our businesses</div>
          <div className="grid grid-2">
            <a href={PREDICT_URL} className="card stack" style={{ borderTop: "4px solid var(--gold)" }}>
              <h3>Perennis Prediction</h3>
              <p className="muted">Data-driven football and basketball predictions, posted every morning, with a public results record.</p>
              <span className="pick">Visit predict.perennisfons.com →</span>
            </a>
            <div className="card stack" style={{ opacity: 0.8 }}>
              <h3>More streams coming</h3>
              <p className="muted">New businesses under Perennis Fons will be listed here as they launch.</p>
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="wrap footer-row">
          <div className="footer-brand">
            <div>
              <div className="footer-company">PERENNIS FONS</div>
              <div className="footer-sub">HOLDINGS LIMITED</div>
              <p className="footer-latin">Ex uno fonte, multa flumina.</p>
            </div>
          </div>
          <div className="footer-note">
            <p>© {new Date().getFullYear()} Perennis Fons Holdings Limited. Lagos, Nigeria.</p>
          </div>
        </div>
      </footer>
    </>
  );
}
