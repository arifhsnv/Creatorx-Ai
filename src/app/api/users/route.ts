import { supabase } from "@/lib/supabase";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { email, fullName, timezone, marketingOptIn } = body;

  const { data, error } = await supabase
    .from("profiles")
    .insert({
      email,
      full_name: fullName,
      timezone,
      marketing_opt_in: marketingOptIn
    })
    .select();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const userId = data[0].id;

  // Insert app_event for user_signed_up
  await supabase
    .from("app_events")
    .insert({
      user_id: userId,
      type: "user_signed_up",
      meta: { email, fullName, timezone }
    });

  // Initialize email_journey_state
  await supabase
    .from("email_journey_state")
    .insert({
      user_id: userId,
      journey_key: "onboarding_v1",
      step_no: 0
    });

  return NextResponse.json({ data }, { status: 200 });
}