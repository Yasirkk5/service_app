"use client";
import { CustomerRecord } from "@/lib/types";
import { supabase } from "@/lib/supabaseClient";

export async function findCustomerByPhone(phone: string): Promise<CustomerRecord | undefined> {
  const norm = normalizePhone(phone);
  if (!norm) return undefined;
  const { data, error } = await supabase
    .schema("service_app")
    .from("customers")
    .select("phone, customer, secondary_phone, place, pin, address")
    .eq("phone", norm)
    .maybeSingle();
  if (error) {
    // eslint-disable-next-line no-console
    console.warn("findCustomerByPhone error:", error.message);
    return undefined;
  }
  if (!data) return undefined;
  return {
    phone: data.phone,
    customer: data.customer,
    secondaryPhone: data.secondary_phone || undefined,
    place: data.place || undefined,
    pin: data.pin || undefined,
    address: data.address || undefined,
  };
}

export async function upsertCustomer(rec: CustomerRecord) {
  const norm = normalizePhone(rec.phone);
  if (!norm) return;
  await supabase
    .schema("service_app")
    .from("customers")
    .upsert({
      phone: norm,
      customer: rec.customer,
      secondary_phone: rec.secondaryPhone || null,
      place: rec.place || null,
      pin: rec.pin || null,
      address: rec.address || null,
    }, { onConflict: "phone" });
}

function normalizePhone(p: string) {
  const only = (p || "").replace(/[^0-9+]/g, "").trim();
  return only.length >= 5 ? only : "";
}
