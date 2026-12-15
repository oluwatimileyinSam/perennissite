"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function NavLinks({ items }) {
  const pathname = usePathname();
  return (
    <nav className="nav" aria-label="Main">
      {items.map(([href, label]) => {
        const current = href === "/" ? pathname === "/" : pathname.startsWith(href);
        return (
          <Link key={href} href={href} aria-current={current ? "page" : undefined}>
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
