export type TicketStatus = "OPEN" | "ASSIGNED" | "IN_PROGRESS" | "RESOLVED" | "CLOSED";
export type TicketPriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";

export interface Ticket {
  id: string;
  title: string;
  description?: string; // Note
  status: TicketStatus;
  priority: TicketPriority;
  assignee?: string;
  createdAt: string; // ISO
  updatedAt: string; // ISO
  // Extended fields for domain details
  ticketNumber?: string; // yyyymmdd&count
  serviceType?: string;
  customer?: string;
  place?: string;
  pin?: string;
  address?: string;
  phone?: string;
  secondaryPhone?: string;
  serviceDate?: string; // YYYY-MM-DD
  productType?: string;
  productBrand?: string;
}

// Basic customer record for lookup and reuse
export interface CustomerRecord {
  phone: string;
  customer: string; // name
  secondaryPhone?: string;
  place?: string;
  pin?: string;
  address?: string;
}
