"use client";
import { TicketStatus } from "@/lib/types";

export default function StatusBadge({ status }: { status?: TicketStatus }) {
  const s: TicketStatus = (status || "OPEN");
  const cls = s.replace("_", "").toLowerCase();
  const className = `badge status-${cls}`;
  const label = s.replace("_", " ");
  return <span className={className}>{label}</span>;
}
