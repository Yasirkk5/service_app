"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useTickets } from "@/context/TicketsContext";
import StatusBadge from "@/components/StatusBadge";
import PriorityBadge from "@/components/PriorityBadge";

const statuses = ["ALL", "OPEN", "ASSIGNED", "IN_PROGRESS", "RESOLVED", "CLOSED"] as const;
type StatusFilter = typeof statuses[number];

export default function TicketList() {
  const { tickets } = useTickets();
  const router = useRouter();
  const search = useSearchParams();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<StatusFilter>("ALL");

  // Initialize status from URL on mount and keep URL in sync when status changes
  useEffect(() => {
    const s = (search.get("status") || "").toUpperCase();
    if (s && statuses.includes(s as StatusFilter)) {
      setStatus(s as StatusFilter);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const current = ((search.get("status") || "ALL").toUpperCase()) as StatusFilter;
    if (current !== status) {
      const next = status === "ALL" ? "/tickets" : `/tickets?status=${status}`;
      // replace to avoid stacking history entries when filtering
      router.replace(next);
    }
  }, [status, router, search]);

  const data = useMemo(() => {
    const query = q.trim().toLowerCase();
    return tickets
      .filter(t => status === "ALL" ? true : t.status === status)
      .filter(t => {
        if (!query) return true;
        const haystacks = [
          t.title,
          t.description || "",
          t.place || "",
          t.pin || "",
        ].map(s => s.toLowerCase());
        return haystacks.some(h => h.includes(query));
      })
      .sort((a,b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [tickets, q, status]);

  return (
    <div className="col">
      <div className="row" style={{gap:8, alignItems:'end'}}>
        <label className="col" style={{flex: 1}}>
          <span className="muted">Search</span>
          <input placeholder="Title, description, place, or PIN" value={q} onChange={e=>setQ(e.target.value)} />
        </label>
        <label className="col" style={{width: 220}}>
          <span className="muted">Status</span>
          <select value={status} onChange={e=>setStatus(e.target.value as StatusFilter)}>
            {statuses.map(s => <option key={s} value={s}>{s.replace('_',' ')}</option>)}
          </select>
        </label>
      </div>

      <table className="table">
        <thead>
          <tr>
            <th>Title</th>
            <th>Status</th>
            <th>Priority</th>
            <th>Assignee</th>
            <th>Updated</th>
          </tr>
        </thead>
        <tbody>
          {data.map(t => (
            <tr key={t.id}>
              <td>
                <Link href={`/tickets/${t.id}`}><strong>{t.title}</strong></Link>
                <div className="muted" style={{fontSize:12}}>{t.description?.slice(0, 80)}</div>
              </td>
              <td><StatusBadge status={t.status} /></td>
              <td><PriorityBadge priority={t.priority} /></td>
              <td>{t.assignee || <span className="muted">Unassigned</span>}</td>
              <td>{new Date(t.updatedAt).toLocaleString()}</td>
            </tr>
          ))}
          {data.length === 0 && (
            <tr>
              <td colSpan={5} className="muted">No tickets match the filters.</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
