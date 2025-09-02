import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

export async function POST(req: NextRequest) {
  try {
    const { userId, marketingOptIn } = await req.json();

    if (!userId || typeof marketingOptIn !== "boolean") {
      return NextResponse.json({ error: "userId and marketingOptIn are required" }, { status: 400 });
    }

    const { error } = await supabase
      .from("profiles")
      .update({ marketing_opt_in: marketingOptIn })
      .eq("id", userId);

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
