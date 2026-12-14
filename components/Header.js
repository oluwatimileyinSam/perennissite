import Link from "next/link";
import Image from "next/image";
import { getMember, isActive } from "@/lib/auth";

export default async function Header() {
  let member = null;
  try {
    member = await getMember();
  } catch {
    member = null;
  }
  return (
    <header className="site-header">
      <div className="wrap header-row">
        <Link href="/" className="brand" aria-label="Perennis Prediction home">
          <Image src="/mark-gold.png" alt="" width={30} height={44} priority />
          <span>
            <span className="brand-name">PERENNIS PREDICTION</span>
            <span className="brand-slogan">One source. Many streams.</span>
          </span>
        </Link>
        <nav className="nav">
          <Link href="/picks">Picks</Link>
          <Link href="/results">Results</Link>
          {member?.role === "admin" && <Link href="/admin">Admin</Link>}
          {member ? (
            <>
              <Link href="/account">Account</Link>
              {!isActive(member) && (
                <Link href="/join" className="btn btn-gold btn-small">Join</Link>
              )}
            </>
          ) : (
            <>
              <Link href="/login">Log in</Link>
              <Link href="/signup" className="btn btn-gold btn-small">Join</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
