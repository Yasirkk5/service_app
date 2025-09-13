"use client";
import { useParams, useRouter } from "next/navigation";
import { useTickets } from "@/context/TicketsContext";
import PriorityBadge from "@/components/PriorityBadge";
import StatusBadge from "@/components/StatusBadge";
import Link from "next/link";
import { useMemo, useState } from "react";

export default function TicketDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = String(params.id);
  const { tickets, assignTicket, startProgress, resolveTicket, closeTicket, reopenTicket, deleteTicket, updateTicket } = useTickets();
  const ticket = useMemo(() => tickets.find(t => t.id === id), [tickets, id]);
  const [assignee, setAssignee] = useState(ticket?.assignee || "");

  if (!ticket) {
    return (
      <div className="panel">
        <p>Ticket not found.</p>
        <Link href="/tickets">Back to Tickets</Link>
      </div>
    );
  }

  return (
    <div className="grid">
      <div className="row" style={{justifyContent:'space-between', alignItems:'start'}}>
        <div>
          <h2 style={{marginBottom: 4}}>{ticket.title}</h2>
          <div className="row" style={{gap:6}}>
            <StatusBadge status={ticket.status} />
            <PriorityBadge priority={ticket.priority} />
          </div>
        </div>
        <Link href="/tickets"><button className="ghost">Back</button></Link>
      </div>

      <div className="grid grid-2">
        <div className="panel">
          <h3>Details</h3>
          <p className="muted">Created {new Date(ticket.createdAt).toLocaleString()}</p>
          <p className="muted">Updated {new Date(ticket.updatedAt).toLocaleString()}</p>
          <div className="spacer" />
          <p>{ticket.description || <em className="muted">No description</em>}</p>
        </div>

        <div className="panel">
          <h3>Actions</h3>
          <div className="col">
            <label className="col">
              <span className="muted">Assignee</span>
              <input value={assignee} placeholder="Enter assignee name" onChange={e=>setAssignee(e.target.value)} />
            </label>
            <div className="row" style={{flexWrap:'wrap'}}>
              <button disabled={!assignee} onClick={() => assignTicket(ticket.id, assignee)}>Assign</button>
              <button onClick={() => startProgress(ticket.id)}>Start Progress</button>
              <button onClick={() => resolveTicket(ticket.id)}>Resolve</button>
              <button className="primary" onClick={() => closeTicket(ticket.id)}>Close</button>
              <button onClick={() => reopenTicket(ticket.id)}>Reopen</button>
              <button className="danger" onClick={() => { if (confirm("Delete this ticket?")) { deleteTicket(ticket.id); router.replace("/tickets"); } }}>Delete</button>
            </div>
          </div>
          <div className="spacer" />
          <InlineEdit title={ticket.title} description={ticket.description} onSave={(title, desc) => updateTicket(ticket.id, { title, description: desc })} />
        </div>
      </div>
    </div>
  );
}

function InlineEdit({ title, description, onSave }: { title: string; description?: string; onSave: (title: string, description?: string) => void; }) {
  const [t, setT] = useState(title);
  const [d, setD] = useState(description || "");
  return (
    <div className="col">
      <h4>Edit</h4>
      <input value={t} onChange={e=>setT(e.target.value)} placeholder="Title" />
      <textarea value={d} onChange={e=>setD(e.target.value)} placeholder="Description" />
      <div className="row">
        <button className="primary" onClick={() => onSave(t, d)}>Save Changes</button>
      </div>
    </div>
  );
}

