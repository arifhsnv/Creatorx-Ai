import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(req: NextRequest) {
  try {
    console.log("asdad", req);
    const { userId, projectName } = await req.json(); 
    console.log("oj", userId,projectName)

    if (!userId || !projectName) {
      console.log('first',NextResponse)
      return NextResponse.json(
        { error: "Missing userId or projectName" },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from("projects")
      .insert([{ user_id: userId, name: projectName }])
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({ project: data }, { status: 200 });
  } catch (err) {
    return NextResponse.json({ error: (err as any).message }, { status: 500 });
  }
}
