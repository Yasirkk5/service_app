"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const isActive = (href: string) => pathname === href || (href !== "/" && pathname.startsWith(href));
  return (
    <div className="row" style={{justifyContent:'space-between', width:'100%'}}>
      <div className="brand">
        <Link href="/">Field Service</Link>
      </div>
      <nav className="nav-links">
        <Link className={isActive("/") ? "active" : ""} href="/">Dashboard</Link>
        <Link className={isActive("/tickets") ? "active" : ""} href="/tickets">Tickets</Link>
      </nav>
    </div>
  );
}
