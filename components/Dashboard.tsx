"use client";
import Link from "next/link";
import TicketCreatePopover from "@/components/TicketCreatePopover";
import type { CSSProperties } from "react";
import { useTickets } from "@/context/TicketsContext";
import PriorityBadge from "@/components/PriorityBadge";
import StatusBadge from "@/components/StatusBadge";

export default function Dashboard() {
  const { tickets } = useTickets();
  const total = tickets.length;
  const open = tickets.filter(t => t.status === "OPEN").length;
  const assigned = tickets.filter(t => t.status === "ASSIGNED").length;
  const closed = tickets.filter(t => t.status === "CLOSED").length;
  // Billing-related placeholders; update logic when billing fields exist
  const dueBilled = 0;
  const dueUnBilled = 0;

  const latest = [...tickets].sort((a,b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 5);

  return (
    <div className="grid">
      <div className="grid grid-2">
        <div className="panel">
          <h2>Overview</h2>
          <div className="grid grid-2">
            <Stat label="Total" value={total} />
            <Stat label="Open" value={open} href="/tickets?status=OPEN" />
            <Stat label="Pending" value={assigned} href="/tickets?status=ASSIGNED" />
            <Stat label="Closed" value={closed} href="/tickets?status=CLOSED" />
            <Stat label="Due Billed" value={dueBilled} style={{ boxShadow: '0 8px 20px rgba(220, 38, 38, 0.35)' }} />
            <Stat label="Due Un Billed" value={dueUnBilled} style={{ boxShadow: '0 8px 20px rgba(220, 38, 38, 0.35)' }} />
          </div>
          <div className="spacer" />
          <div className="row" style={{gap:8}}>
            <TicketCreatePopover />
            <Link href="/tickets"><button className="ghost">View Tickets</button></Link>
          </div>
        </div>
        <div className="panel">
          <h2>Latest Updates</h2>
          {latest.length === 0 && <p className="muted">No tickets yet. Create your first ticket.</p>}
          <div className="col">
            {latest.map(t => (
              <div key={t.id} className="row" style={{justifyContent:'space-between'}}>
                <div className="col" style={{gap:2}}>
                  <Link href={`/tickets/${t.id}`}><strong>{t.title}</strong></Link>
                  <span className="muted" style={{fontSize:12}}>Updated {new Date(t.updatedAt).toLocaleString()}</span>
                </div>
                <div className="row" style={{gap:6}}>
                  <StatusBadge status={t.status} />
                  <PriorityBadge priority={t.priority} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value, href, style }: { label: string; value: number; href?: string; style?: CSSProperties }) {
  const baseStyle: CSSProperties = { width: '100%', height: 90, boxShadow: '0 8px 20px rgba(37, 99, 235, 0.35)' };
  const Content = (
    <>
      <div className="muted" style={{fontSize:12}}>{label}</div>
      <div style={{fontSize:24, fontWeight:800}}>{value}</div>
    </>
  );

  if (href) {
    return (
      <Link
        href={href}
        className="panel elevated stat-card"
        style={{ ...baseStyle, textDecoration: 'none', color: 'inherit', display: 'block', ...(style || {}) }}
      >
        {Content}
      </Link>
    );
  }

  return (
    <div className="panel elevated stat-card" style={{ ...baseStyle, ...(style || {}) }}>
      {Content}
    </div>
  );
}
