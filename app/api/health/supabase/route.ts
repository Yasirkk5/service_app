import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabaseClient";

export async function GET() {
  try {
    const supabase = createServiceClient();
    // lightweight query to validate connectivity and RLS/policies
    const { data, error } = await supabase
      .schema("service_app")
      .from("tickets")
      .select("id")
      .limit(1);

    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
    }
    return NextResponse.json({ ok: true, sample: (data && data[0]?.id) || null });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e?.message || String(e) }, { status: 500 });
  }
}
