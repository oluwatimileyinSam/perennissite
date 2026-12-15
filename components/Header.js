import Link from "next/link";
import Image from "next/image";
import NavLinks from "@/components/NavLinks";
import { getMember, isActive } from "@/lib/auth";
import { PLANS } from "@/lib/plans";

export default async function Header() {
  let member = null;
  try {
    member = await getMember();
  } catch {
    member = null;
  }
  const active = isActive(member);
  const items = active
    ? [["/picks", "Picks"], ["/results", "Results"], ["/plans", "Plans"]]
    : [["/", "Home"], ["/how-it-works", "How it works"], ["/results", "Results"], ["/plans", "Plans"]];
  if (member?.role === "admin") items.push(["/admin", "Admin"]);

  return (
    <header className="site-header dark">
      <div className="wrap header-row">
        <Link href={active ? "/picks" : "/"} className="brand" aria-label="Perennis Prediction home">
          <Image src="/mark-gold.png" alt="" width={24} height={35} priority />
          <span className="brand-name">Perennis Prediction</span>
        </Link>
        <NavLinks items={items} />
        <div className="header-right">
          {member ? (
            <>
              {active && member.role !== "admin" && member.paid_until && (
                <span className="small muted hide-sm">
                  {PLANS[member.plan]?.short || "Plan"} until {member.paid_until}
                </span>
              )}
              <Link className="navlink" href="/account">Account</Link>
            </>
          ) : (
            <>
              <Link className="navlink" href="/login">Log in</Link>
              <Link className="btn btn-ghost btn-small" href="/signup">Join</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
