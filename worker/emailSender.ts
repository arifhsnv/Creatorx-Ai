// worker/emailSender.ts
import { supabase } from "@/lib/supabase";
import { resend } from "@/lib/resend";

const ACCELERATE_MODE = process.env.ACCELERATE_MODE === 'true';
const BATCH_SIZE = 200;

export async function senderLoop() {
  console.log("[senderLoop] checking queued emails...");

  try {
    // Claim batch
    const { data: emails, error } = await supabase.rpc("claim_email_batch", { batch_size: BATCH_SIZE });

    if (error) {
      console.error("[senderLoop] Claim error:", error);
      return;
    }

    for (const email of emails || []) {
      try {
        // Get user details
        const { data: user } = await supabase
          .from("profiles")
          .select("email, full_name, timezone, marketing_opt_in")
          .eq("id", email.user_id)
          .single();

        if (!user) continue;

        // Check suppression
        const { data: suppression } = await supabase
          .from("email_suppressions")
          .select("id")
          .eq("user_id", email.user_id)
          .single();

        if (suppression) {
          await supabase
            .from("email_queue")
            .update({ status: "canceled" })
            .eq("id", email.id);
          continue;
        }

        // Check opt-in for marketing
        if (!user.marketing_opt_in && email.template_key !== "congrats_first_publish") {
          await supabase
            .from("email_queue")
            .update({ status: "canceled" })
            .eq("id", email.id);
          continue;
        }

        // Simple quiet hours check (assuming UTC for simplicity, can be improved)
        if (!ACCELERATE_MODE) {
          const now = new Date();
          const hour = now.getUTCHours(); // Adjust for timezone if needed
          if (hour < 8 || hour >= 20) {
            // Defer to next 08:00 UTC
            const nextSend = new Date(now);
            nextSend.setHours(hour < 8 ? 8 : 32, 0, 0, 0); // 32 to go to next day
            await supabase
              .from("email_queue")
              .update({ send_after: nextSend.toISOString(), status: "pending" })
              .eq("id", email.id);
            continue;
          }
        }

        // Get template
        const { data: template } = await supabase
          .from("email_templates")
          .select("subject, html")
          .eq("key", email.template_key)
          .eq("variant", email.variant || "default")
          .single();

        if (!template) continue;

        // Render template
        let subject = template.subject;
        let html = template.html;
        const payload = { ...email.payload, name: user.full_name };
        for (const [key, value] of Object.entries(payload)) {
          const regex = new RegExp(`{{${key}}}`, 'g');
          subject = subject.replace(regex, value as string);
          html = html.replace(regex, value as string);
        }

        // Send via Resend
        const result = await resend.emails.send({
          from: "onboarding@creatorx.ai",
          to: user.email,
          subject,
          html,
          headers: {
            "List-Unsubscribe": `<mailto:unsubscribe@creatorx.ai?subject=unsubscribe&user=${email.user_id}>`
          }
        });

        // Update status and insert event
        await supabase
          .from("email_queue")
          .update({ status: "sent", attempts: email.attempts + 1 })
          .eq("id", email.id);

        await supabase
          .from("email_events")
          .insert({
            user_id: email.user_id,
            provider_id: result.data?.id,
            type: "delivered",
            meta: { template_key: email.template_key, variant: email.variant }
          });

      } catch (sendError) {
        console.error("[senderLoop] Send error for email", email.id, sendError);
        // Retry logic
        const newAttempts = email.attempts + 1;
        if (newAttempts >= 5) {
          await supabase
            .from("email_queue")
            .update({ status: "failed" })
            .eq("id", email.id);
        } else {
          const backoff = ACCELERATE_MODE ? 5 * 1000 : Math.pow(2, newAttempts) * 60 * 1000; // 5s or exponential
          await supabase
            .from("email_queue")
            .update({ attempts: newAttempts, send_after: new Date(Date.now() + backoff).toISOString(), status: "pending" })
            .eq("id", email.id);
        }
      }
    }

  } catch (error) {
    console.error("[senderLoop] Error:", error);
  }
}