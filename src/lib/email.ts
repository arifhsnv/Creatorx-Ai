// src/lib/email.ts
export function renderTemplate(templateKey: string, vars: { name: string }) {
  const templates: Record<string, string> = {
    welcome_day0: `Hello {{name}}, welcome to CreatorX!`,
    welcome_day2: `Hi {{name}}, need a hand?`,
    welcome_day6: `Hey {{name}}, ready to publish?`,
    congrats_first_publish: `🎉 Congrats {{name}} on your first publish!`
  };

  let html = templates[templateKey] || "";
  html = html.replace("{{name}}", vars.name);
  return html;
}
