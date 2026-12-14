import Link from "next/link";
import Image from "next/image";

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="wrap footer-row">
        <div className="footer-brand">
          <Image src="/mark-gold.png" alt="Perennis Fons logo" width={40} height={59} />
          <div>
            <div className="footer-company">PERENNIS FONS</div>
            <div className="footer-sub">HOLDINGS LIMITED</div>
            <p className="footer-slogan">One source. Many streams.</p>
            <p className="footer-latin">Ex uno fonte, multa flumina.</p>
          </div>
        </div>
        <div className="footer-links">
          <Link href="/picks">Picks</Link>
          <Link href="/results">Results</Link>
          <Link href="/join">Join</Link>
          <Link href="/company">Perennis Fons</Link>
        </div>
        <div className="footer-note">
          <p>
            Predictions are model estimates, not guarantees. Bet only what you can
            afford to lose. 18+ only.
          </p>
          <p>© {new Date().getFullYear()} Perennis Fons Holdings Limited.</p>
        </div>
      </div>
    </footer>
  );
}
