"use client";
import { TicketPriority } from "@/lib/types";

export default function PriorityBadge({ priority }: { priority?: TicketPriority }) {
  const p: TicketPriority = (priority || "MEDIUM");
  const className = `badge ${p.toLowerCase()}`;
  return <span className={className}>{p}</span>;
}
