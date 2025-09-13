import { NextRequest, NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabaseClient";

export async function POST(req: NextRequest) {
  try {
    const payload = await req.json();

    const supabase = createServiceClient();

    const { data, error } = await supabase.rpc("create_ticket_with_customer", {
      p_title: String(payload.title || "").slice(0, 1000),
      p_description: payload.description ?? null,
      p_status: (payload.status as string) || "open",
      p_substatus: payload.substatus ?? null,
      p_priority: (payload.priority as string) || "MEDIUM",
      p_assignee: payload.assignee ?? null,
      p_ticket_number: payload.ticketNumber ?? null,
      p_service_type: payload.serviceType ?? null,
      p_customer: payload.customer ?? null,
      p_place: payload.place ?? null,
      p_pin: payload.pin ?? null,
      p_address: payload.address ?? null,
      p_phone: payload.phone ?? null,
      p_secondary_phone: payload.secondaryPhone ?? null,
      p_service_date: payload.serviceDate ?? null,
      p_product_type: payload.productType ?? null,
      p_product_brand: payload.productBrand ?? null,
      p_settlement_status: payload.settlementStatus ?? false,
      p_partner_status: payload.partnerStatus ?? false,
    });

    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true, ticket: data }, { status: 201 });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e?.message || String(e) }, { status: 500 });
  }
}

export async function GET() {
  try {
    const supabase = createServiceClient();
    const { data, error } = await supabase
      .schema("service_app")
      .from("tickets")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(20);
    if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true, items: data });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e?.message || String(e) }, { status: 500 });
  }
}
