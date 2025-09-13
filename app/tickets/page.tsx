"use client";
import Link from "next/link";
import TicketList from "@/components/TicketList";

export default function TicketsPage() {
  return (
    <div className="grid">
      <div className="row" style={{justifyContent:'space-between'}}>
        <h2>Tickets</h2>
        <Link href="/tickets/new"><button className="primary">New Ticket</button></Link>
      </div>
      <div className="panel">
        <TicketList />
      </div>
    </div>
  );
}

