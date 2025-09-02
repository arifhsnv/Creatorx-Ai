import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);

export async function POST(req: NextRequest) {
  try {
    const { projectId, userId } = await req.json();

    if (!projectId || !userId) {
      return NextResponse.json({ error: "Missing projectId or userId" }, { status: 400 });
    }

    const { data, error } = await supabase
      .from("publishes")
      .insert([{ project_id: projectId, user_id: userId, status: "pending" }])
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({ publish: data }, { status: 200 });
  } catch (err) {
    return NextResponse.json({ error: (err as any).message }, { status: 500 });
  }
}
