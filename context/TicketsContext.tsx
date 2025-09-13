"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Ticket, TicketPriority, TicketStatus } from "@/lib/types";
import { supabase } from "@/lib/supabaseClient";

type CreateTicketInput = {
  title: string; // derived from inputs
  description?: string; // Note
  priority: TicketPriority;
  assignee?: string;
  // extended fields
  ticketNumber: string;
  serviceType: string;
  customer: string;
  place: string;
  pin?: string;
  address?: string;
  phone: string;
  secondaryPhone?: string;
  serviceDate: string; // YYYY-MM-DD
  productType: string;
  productBrand?: string;
};

type UpdateTicketInput = Partial<Pick<Ticket, "title" | "description" | "priority" | "assignee" | "status">>;

type TicketsContextShape = {
  tickets: Ticket[];
  createTicket: (input: CreateTicketInput) => Ticket;
  updateTicket: (id: string, patch: UpdateTicketInput) => void;
  deleteTicket: (id: string) => void;
  assignTicket: (id: string, assignee: string) => void;
  startProgress: (id: string) => void;
  resolveTicket: (id: string) => void;
  closeTicket: (id: string) => void;
  reopenTicket: (id: string) => void;
};

const TicketsContext = createContext<TicketsContextShape | null>(null);

export function TicketsProvider({ children }: { children: React.ReactNode }) {
  const [tickets, setTickets] = useState<Ticket[]>([]);

  // load from Supabase after mount
  useEffect(() => {
    (async () => {
      const { data, error } = await supabase
        .schema("service_app")
        .from("tickets")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) {
        // eslint-disable-next-line no-console
        console.error("Failed to load tickets from Supabase:", error.message);
        setTickets([]);
      } else {
        setTickets((data || []).map(mapRowToTicket));
      }
    })();
  }, []);

  const createTicket = useCallback((input: CreateTicketInput): Ticket => {
    const payload = {
      title: input.title.trim(),
      description: input.description?.trim() || null,
      priority: input.priority,
      status: "open",
      substatus: null as string | null,
      assignee: input.assignee?.trim() || null,
      ticket_number: input.ticketNumber,
      service_type: input.serviceType,
      customer: input.customer.trim(),
      place: input.place.trim(),
      pin: input.pin?.trim() || null,
      address: input.address?.trim() || null,
      phone: input.phone.trim(),
      secondary_phone: input.secondaryPhone?.trim() || null,
      service_date: input.serviceDate,
      product_type: input.productType,
      product_brand: input.productBrand || null,
      settlement_status: false,
      partner_status: false,
    };

    // Insert into Supabase synchronously
    // Note: This function is typed to return Ticket immediately; we will
    // optimistically map the row once inserted.
    const temp: Ticket = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2,8)}`,
      title: payload.title,
      description: payload.description || undefined,
      priority: payload.priority,
      status: "OPEN",
      assignee: payload.assignee || undefined,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      ticketNumber: payload.ticket_number || undefined,
      serviceType: payload.service_type || undefined,
      customer: payload.customer || undefined,
      place: payload.place || undefined,
      pin: payload.pin || undefined,
      address: payload.address || undefined,
      phone: payload.phone || undefined,
      secondaryPhone: payload.secondary_phone || undefined,
      serviceDate: payload.service_date || undefined,
      productType: payload.product_type || undefined,
      productBrand: payload.product_brand || undefined,
    };
    setTickets(prev => [temp, ...prev]);

    (async () => {
      const { data, error } = await supabase
        .schema("service_app")
        .from("tickets")
        .insert(payload)
        .select("*")
        .single();
      if (error) {
        // eslint-disable-next-line no-console
        console.error("Failed to create ticket:", error.message);
        // On failure, drop the optimistic item
        setTickets(prev => prev.filter(t => t.id !== temp.id));
      } else if (data) {
        const mapped = mapRowToTicket(data);
        setTickets(prev => [mapped, ...prev.filter(t => t.id !== temp.id)]);
      }
    })();

    return temp;
  }, []);

  const updateTicket = useCallback((id: string, patch: UpdateTicketInput) => {
    setTickets(prev => prev.map(t => t.id === id ? { ...t, ...patch, updatedAt: new Date().toISOString() } : t));
    (async () => {
      const dbPatch: any = {};
      if (typeof patch.title !== 'undefined') dbPatch.title = patch.title || null;
      if (typeof patch.description !== 'undefined') dbPatch.description = patch.description || null;
      if (typeof patch.priority !== 'undefined') dbPatch.priority = patch.priority;
      if (typeof patch.assignee !== 'undefined') dbPatch.assignee = patch.assignee || null;
      if (typeof patch.status !== 'undefined') dbPatch.status = mapUiStatusToDb(patch.status);
      await supabase.schema("service_app").from("tickets").update(dbPatch).eq("id", id);
    })();
  }, []);

  const deleteTicket = useCallback((id: string) => {
    setTickets(prev => prev.filter(t => t.id !== id));
    (async () => {
      await supabase.schema("service_app").from("tickets").delete().eq("id", id);
    })();
  }, []);

  const setStatus = useCallback((id: string, status: TicketStatus) => {
    updateTicket(id, { status });
  }, [updateTicket]);

  const assignTicket = useCallback((id: string, assignee: string) => {
    updateTicket(id, { assignee: assignee.trim(), status: "ASSIGNED" });
  }, [updateTicket]);

  const startProgress = useCallback((id: string) => setStatus(id, "IN_PROGRESS"), [setStatus]);
  const resolveTicket = useCallback((id: string) => setStatus(id, "RESOLVED"), [setStatus]);
  const closeTicket = useCallback((id: string) => setStatus(id, "CLOSED"), [setStatus]);
  const reopenTicket = useCallback((id: string) => setStatus(id, "OPEN"), [setStatus]);

  const value = useMemo(() => ({
    tickets, createTicket, updateTicket, deleteTicket,
    assignTicket, startProgress, resolveTicket, closeTicket, reopenTicket,
  }), [tickets, createTicket, updateTicket, deleteTicket, assignTicket, startProgress, resolveTicket, closeTicket, reopenTicket]);

  return <TicketsContext.Provider value={value}>{children}</TicketsContext.Provider>;
}

export function useTickets() {
  const ctx = useContext(TicketsContext);
  if (!ctx) throw new Error("useTickets must be used within TicketsProvider");
  return ctx;
}

// Helpers
function mapRowToTicket(row: any): Ticket {
  return {
    id: row.id,
    title: row.title,
    description: row.description || undefined,
    priority: row.priority,
    status: mapDbStatusToUi(row.status),
    assignee: row.assignee || undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    ticketNumber: row.ticket_number || undefined,
    serviceType: row.service_type || undefined,
    customer: row.customer || undefined,
    place: row.place || undefined,
    pin: row.pin || undefined,
    address: row.address || undefined,
    phone: row.phone || undefined,
    secondaryPhone: row.secondary_phone || undefined,
    serviceDate: row.service_date || undefined,
    productType: row.product_type || undefined,
    productBrand: row.product_brand || undefined,
  };
}

function mapDbStatusToUi(s: string): TicketStatus {
  switch ((s || '').toLowerCase()) {
    case 'open': return 'OPEN';
    case 'pending': return 'ASSIGNED';
    case 'submited to cancel': return 'RESOLVED';
    case 'cancelled': return 'CLOSED';
    default: return 'OPEN';
  }
}

function mapUiStatusToDb(s?: TicketStatus): string | undefined {
  if (!s) return undefined;
  switch (s) {
    case 'OPEN': return 'open';
    case 'ASSIGNED': return 'pending';
    case 'IN_PROGRESS': return 'pending';
    case 'RESOLVED': return 'submited to cancel';
    case 'CLOSED': return 'cancelled';
    default: return 'open';
  }
}
