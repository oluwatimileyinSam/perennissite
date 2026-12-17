import Link from "next/link";
import Image from "next/image";
import { getSettings } from "@/lib/settings";

export default async function Footer() {
  const settings = await getSettings().catch(() => ({}));
  const telegram = safeTelegram(settings.telegram_url);
  return (
    <footer className="site-footer dark">
      <div className="wrap stack-l" style={{ paddingBottom: 32 }}>
        <div className="footer-grid">
          <div className="stack" style={{ gap: 12 }}>
            <p className="brand" style={{ minHeight: 0 }}>
              <Image src="/mark-gold.png" alt="Perennis Fons logo" width={24} height={35} />
              <span className="brand-name">Perennis Prediction</span>
            </p>
            <p className="muted">A product of Perennis Fons Holdings Limited. One source. Many streams.</p>
            {telegram && (
              <p>
                Questions about a payment or your account?{" "}
                <a href={telegram} target="_blank" rel="noopener noreferrer"><strong>Message us on Telegram</strong></a>
              </p>
            )}
          </div>
          <nav aria-label="Footer" className="footer-links">
            <Link className="navlink" href="/how-it-works">How it works</Link>
            <Link className="navlink" href="/terms">Terms</Link>
            <Link className="navlink" href="/results">Results</Link>
            <Link className="navlink" href="/privacy">Privacy</Link>
            <Link className="navlink" href="/plans">Plans</Link>
            <Link className="navlink" href="/responsible-gambling" style={{ color: "#fff", fontWeight: 600 }}>
              Responsible gambling
            </Link>
          </nav>
          <div className="panel-dark" style={{ display: "flex", gap: 16, alignItems: "flex-start", padding: 20 }}>
            <span className="badge-18" aria-hidden="true">18+</span>
            <p>
              <strong>18+ only.</strong> Betting carries risk, and past results do not guarantee future
              results. Bet only what you can afford to lose.
            </p>
          </div>
        </div>
        <p className="small muted">
          © {new Date().getFullYear()} Perennis Fons Holdings Limited. <em>Ex uno fonte, multa flumina.</em> Site version 17 Dec.
        </p>
      </div>
    </footer>
  );
}

// Only real Telegram links, so a bad setting can't point members elsewhere.
export function safeTelegram(value) {
  const text = String(value || "").trim();
  if (/^@?[A-Za-z0-9_]{4,32}$/.test(text)) return `https://t.me/${text.replace(/^@/, "")}`;
  if (/^https:\/\/t\.me\/[A-Za-z0-9_+/-]{3,64}$/.test(text)) return text;
  return "";
}
