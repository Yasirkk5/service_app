"use client";
import TicketForm from "@/components/TicketForm";

export default function NewTicketPage() {
  return (
    <div className="grid">
      <h2>Create Ticket</h2>
      <div className="panel">
        <TicketForm />
      </div>
    </div>
  );
}

