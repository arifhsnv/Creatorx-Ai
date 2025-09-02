import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);

export async function POST(req: NextRequest) {
  try {
    const { userId, templateKey, variant, payload, sendAfter } = await req.json();

    if (!userId || !templateKey || !sendAfter) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const { data, error } = await supabase
      .from("email_queue")
      .insert([{
        user_id: userId,
        template_key: templateKey,
        variant: variant ?? "default",
        payload,
        send_after: sendAfter
      }])
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({ email: data }, { status: 200 });
  } catch (err) {
    return NextResponse.json({ error: (err as any).message }, { status: 500 });
  }
}
