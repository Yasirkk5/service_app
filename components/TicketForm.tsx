"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useTickets } from "@/context/TicketsContext";
import { CustomerRecord, Ticket, TicketPriority } from "@/lib/types";
import { findCustomerByPhone, upsertCustomer } from "@/lib/customers";

const SERVICE_TYPES = [
  "Installation",
  "Repair",
  "Maintenance",
  "Inspection",
] as const;

const PRODUCT_TYPES = [
  "AC",
  "Refrigerator",
  "Freezer",
  "Washer",
  "Other",
] as const;

const PRODUCT_BRANDS = [
  "Evercool",
  "Samsung",
  "LG",
  "Whirlpool",
  "Other",
] as const;

export default function TicketForm() {
  const { createTicket, tickets } = useTickets();
  const router = useRouter();

  const [serviceType, setServiceType] = useState<string>(SERVICE_TYPES[0]);
  const [customer, setCustomer] = useState("");
  const [place, setPlace] = useState("");
  const [pin, setPin] = useState("");
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [secondaryPhone, setSecondaryPhone] = useState("");
  const [serviceDate, setServiceDate] = useState<string>(new Date().toISOString().slice(0, 10));
  const [productType, setProductType] = useState<string>(PRODUCT_TYPES[0]);
  const [productBrand, setProductBrand] = useState<string>("");
  const [note, setNote] = useState("");
  const [priority, setPriority] = useState<TicketPriority>("MEDIUM");
  const [assignee, setAssignee] = useState("");
  const [existingCustomer, setExistingCustomer] = useState<CustomerRecord | null>(null);
  const [customerLocked, setCustomerLocked] = useState<boolean>(true);
  const [lookupStatus, setLookupStatus] = useState<"idle" | "found" | "not_found">("idle");

  function yyyymmdd(dateStr: string) {
    return dateStr.replaceAll("-", "");
  }

  function nextCountForDate(all: Ticket[], dateStr: string) {
    const ymd = yyyymmdd(dateStr);
    const count = all.filter(t => {
      const d = t.serviceDate ? yyyymmdd(t.serviceDate) : (t.createdAt?.slice(0,10)?.replaceAll('-', '') || '');
      return d === ymd;
    }).length + 1;
    return count;
  }

  const ticketNumber = useMemo(() => {
    const count = nextCountForDate(tickets, serviceDate);
    return `${yyyymmdd(serviceDate)}&${String(count).padStart(3, '0')}`;
  }, [tickets, serviceDate]);

  const title = useMemo(() => {
    const parts = [customer, productType !== "Other" ? productType : "", serviceType];
    return parts.filter(Boolean).join(" - ").trim();
  }, [customer, productType, serviceType]);

  const canSubmit = Boolean(
    ticketNumber && serviceType && customer.trim().length > 0 && place.trim().length > 0 &&
    phone.trim().length >= 5 && serviceDate && productType && priority
  );

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;
    createTicket({
      title: title || `${customer} - ${serviceType}`,
      description: note || undefined,
      priority,
      assignee: assignee || undefined,
      ticketNumber,
      serviceType,
      customer,
      place,
      pin: pin || undefined,
      address: address || undefined,
      phone,
      secondaryPhone: secondaryPhone || undefined,
      serviceDate,
      productType,
      productBrand: productBrand || undefined,
    });
    // upsert customer directory entry
    upsertCustomer({
      phone,
      customer,
      secondaryPhone: secondaryPhone || undefined,
      place: place || undefined,
      pin: pin || undefined,
      address: address || undefined,
    });
    router.push("/tickets");
  }

  function resetForm() {
    setServiceType(SERVICE_TYPES[0]);
    setCustomer("");
    setPlace("");
    setPin("");
    setAddress("");
    setPhone("");
    setSecondaryPhone("");
    setServiceDate(new Date().toISOString().slice(0, 10));
    setProductType(PRODUCT_TYPES[0]);
    setProductBrand("");
    setNote("");
    setPriority("MEDIUM");
    setAssignee("");
  }

  return (
    <form className="col" onSubmit={submit}>
      <div className="panel elevated">
        <h3>Customer Details</h3>
        <div className="grid grid-2">
          <label className="col">
            <span className="muted">Phone</span>
            <input
              value={phone}
              onChange={e=>{
                setPhone(e.target.value);
                setExistingCustomer(null);
                setLookupStatus("idle");
                setCustomerLocked(true);
              }}
              placeholder="Primary phone"
              required
              pattern="[0-9+()\-\s]{5,}"
            />
          </label>
          <label className="col">
            <span className="muted">Secondary Phone</span>
            <input value={secondaryPhone} onChange={e=>setSecondaryPhone(e.target.value)} placeholder="Optional" pattern="[0-9+()\-\s]{5,}" disabled={customerLocked} />
          </label>
        </div>

        <div className="row" style={{gap:8}}>
          <button
            type="button"
            className="primary search-button"
            onClick={async () => {
              const found = await findCustomerByPhone(phone);
              if (found) {
                setExistingCustomer(found);
                setCustomer(found.customer || "");
                setSecondaryPhone(found.secondaryPhone || "");
                setPlace(found.place || "");
                setPin(found.pin || "");
                setAddress(found.address || "");
                setLookupStatus("found");
                setCustomerLocked(false);
              } else {
                setExistingCustomer(null);
                setLookupStatus("not_found");
                setCustomerLocked(true);
              }
            }}
          >
            <span aria-hidden>🔍</span> Search
          </button>
          {lookupStatus === "found" && <span className="muted">Existing customer found and loaded.</span>}
          {lookupStatus === "not_found" && (
            <>
              <span className="muted">No customer found for this phone.</span>
              <button type="button" onClick={() => setCustomerLocked(false)}>Unlock to create new</button>
            </>
          )}
        </div>

        <div className="grid grid-2">
          <label className="col">
            <span className="muted">Customer</span>
            <input value={customer} onChange={e=>setCustomer(e.target.value)} placeholder="Customer name" required disabled={customerLocked} />
          </label>
          <label className="col">
            <span className="muted">Place</span>
            <input value={place} onChange={e=>setPlace(e.target.value)} placeholder="City/Area" required disabled={customerLocked} />
          </label>
        </div>

        <div className="grid grid-2">
          <label className="col">
            <span className="muted">PIN Code</span>
            <input value={pin} onChange={e=>setPin(e.target.value)} placeholder="Postal PIN (optional)" disabled={customerLocked} pattern="[0-9\s-]{3,}" />
          </label>
        </div>

        <label className="col">
          <span className="muted">Address</span>
          <input value={address} onChange={e=>setAddress(e.target.value)} placeholder="Street address" disabled={customerLocked} />
        </label>
      </div>

      <div className="panel elevated">
        <h3>Ticket Details</h3>
        <div className="grid grid-2">
          <label className="col">
            <span className="muted">Ticket Number (auto)</span>
            <input value={ticketNumber} readOnly />
          </label>
          <label className="col">
            <span className="muted">Date</span>
            <input type="date" value={serviceDate} onChange={e=>setServiceDate(e.target.value)} required />
          </label>
        </div>

        <div className="grid grid-2">
          <label className="col">
            <span className="muted">Service Type</span>
            <select value={serviceType} onChange={e=>setServiceType(e.target.value)} required>
              {SERVICE_TYPES.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </label>
        </div>

        <div className="grid grid-2">
          <label className="col">
            <span className="muted">Product Type</span>
            <select value={productType} onChange={e=>setProductType(e.target.value)} required>
              {PRODUCT_TYPES.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </label>
          <label className="col">
            <span className="muted">Product Brand</span>
            <select value={productBrand} onChange={e=>setProductBrand(e.target.value)}>
              <option value="">Select brand (optional)</option>
              {PRODUCT_BRANDS.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </label>
        </div>

        <label className="col">
          <span className="muted">Note</span>
          <textarea value={note} onChange={e=>setNote(e.target.value)} placeholder="Additional details" />
        </label>

        <div className="row">
          <label className="col" style={{width: 220}}>
            <span className="muted">Priority</span>
            <select value={priority} onChange={e=>setPriority(e.target.value as TicketPriority)} required>
              <option value="LOW">LOW</option>
              <option value="MEDIUM">MEDIUM</option>
              <option value="HIGH">HIGH</option>
              <option value="URGENT">URGENT</option>
            </select>
          </label>
          <label className="col" style={{flex:1}}>
            <span className="muted">Assignee (optional)</span>
            <input value={assignee} onChange={e=>setAssignee(e.target.value)} placeholder="Who will handle it?" />
          </label>
        </div>
      </div>

      <div className="row" style={{gap:8}}>
        <button type="submit" className="primary" disabled={!canSubmit}>Create</button>
        <button type="reset" className="ghost" onClick={resetForm}>Reset</button>
      </div>
    </form>
  );
}
