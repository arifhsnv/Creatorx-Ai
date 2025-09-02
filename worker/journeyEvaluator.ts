// worker/journeyEvaluator.ts
import { supabase } from "@/lib/supabase";

const ACCELERATE_MODE = process.env.ACCELERATE_MODE === 'true';
const DELAY_DAY0 = ACCELERATE_MODE ? 15 * 1000 : 5 * 60 * 1000; // 15s or 5min
const DELAY_DAY2 = ACCELERATE_MODE ? 60 * 1000 : 2 * 24 * 60 * 60 * 1000; // 60s or 2 days
const DELAY_DAY6 = ACCELERATE_MODE ? 120 * 1000 : 6 * 24 * 60 * 60 * 1000; // 120s or 6 days

export async function journeyEvaluator() {
  console.log("[journeyEvaluator] evaluating user journeys...");

  try {
    // Step 0: On signup, enqueue welcome_day0
    const { data: step0Users } = await supabase
      .from("email_journey_state")
      .select("user_id, last_advanced_at")
      .eq("journey_key", "onboarding_v1")
      .eq("step_no", 0);

    for (const user of step0Users || []) {
      const sendAfter = new Date(Date.now() + DELAY_DAY0);
      const variant = Math.random() < 0.5 ? "A" : "B";

      await supabase
        .from("email_queue")
        .insert({
          user_id: user.user_id,
          template_key: "welcome_day0",
          variant,
          payload: { name: "User" }, // Will be updated with actual name
          send_after: sendAfter.toISOString()
        });

      await supabase
        .from("email_journey_state")
        .update({ step_no: 1, last_advanced_at: new Date().toISOString() })
        .eq("user_id", user.user_id);
    }

    // Step 1: After 2 days (or 60s), if no project, enqueue welcome_day2
    const { data: step1Users } = await supabase
      .from("email_journey_state")
      .select("user_id, last_advanced_at")
      .eq("journey_key", "onboarding_v1")
      .eq("step_no", 1);

    for (const user of step1Users || []) {
      const lastAdvanced = new Date(user.last_advanced_at);
      if (Date.now() - lastAdvanced.getTime() > DELAY_DAY2) {
        // Check if project_created exists
        const { data: events } = await supabase
          .from("app_events")
          .select("id")
          .eq("user_id", user.user_id)
          .eq("type", "project_created")
          .limit(1);

        if (!events || events.length === 0) {
          await supabase
            .from("email_queue")
            .insert({
              user_id: user.user_id,
              template_key: "welcome_day2",
              variant: "default",
              payload: { name: "User" },
              send_after: new Date().toISOString()
            });

          await supabase
            .from("email_journey_state")
            .update({ step_no: 2, last_advanced_at: new Date().toISOString() })
            .eq("user_id", user.user_id);
        }
      }
    }

    // Similar for step 2 to step 3, and handle publish to cancel and send congrats
    // For now, basic implementation

  } catch (error) {
    console.error("[journeyEvaluator] Error:", error);
  }
}