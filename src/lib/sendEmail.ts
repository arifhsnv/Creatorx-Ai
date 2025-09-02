import { renderTemplate } from "./email";

export async function sendEmail(to: string, templateKey: string, vars: { name: string }) {
  const html = renderTemplate(templateKey, vars);

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${process.env.RESEND_API_KEY}`
    },
    body: JSON.stringify({
      from: "onboarding@creatorx.ai",
      to,
      subject: templateKey,
      html
    })
  });

  if (!res.ok) {
    throw new Error(`Email failed: ${res.statusText}`);
  }

  return await res.json();
}
