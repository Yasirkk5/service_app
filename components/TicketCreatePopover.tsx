"use client";
import { useState } from "react";
import Popover from "@/components/Popover";
import TicketForm from "@/components/TicketForm";

export default function TicketCreatePopover() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button className="primary" onClick={() => setOpen(true)}>Create Ticket</button>
      <Popover open={open} onClose={() => setOpen(false)} title="Create Ticket">
        <TicketForm />
      </Popover>
    </>
  );
}
