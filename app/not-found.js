import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

export const metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <>
      <Header />
      <main id="main" className="wrap page-top" style={{ minHeight: "50vh" }}>
        <div className="split" style={{ alignItems: "center" }}>
          <div className="stack-l">
            <p className="big" style={{ fontSize: "clamp(6rem, 18vw, 11rem)", color: "var(--line-strong)" }}>404</p>
            <h1 style={{ fontSize: "3rem" }}>This page isn&apos;t on the slip</h1>
            <p className="muted measure">The link may be old or mistyped. Here&apos;s where you can go instead.</p>
            <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
              <Link className="btn btn-accent" href="/picks">See today&apos;s picks</Link>
              <Link className="btn btn-line" href="/results">Check the record</Link>
              <Link className="btn btn-line" href="/">Go home</Link>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
