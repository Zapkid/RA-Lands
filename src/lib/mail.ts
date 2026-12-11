import "server-only";

// Sends a plain email through the SMTP2GO HTTP API (same env vars as the
// contact form: SMTP2GO_API_KEY, CONTACT_FROM_EMAIL, CONTACT_FROM_NAME).
const SMTP2GO_URL = process.env.SMTP2GO_API_URL || "https://api.smtp2go.com/v3/email/send";

export const isMailConfigured = () => Boolean(process.env.SMTP2GO_API_KEY && process.env.CONTACT_FROM_EMAIL);

export async function sendMail(args: { to: string; subject: string; text: string }): Promise<boolean> {
  const apiKey = process.env.SMTP2GO_API_KEY;
  const from = process.env.CONTACT_FROM_EMAIL;
  if (!apiKey || !from) return false;
  const fromName = process.env.CONTACT_FROM_NAME || "RA Lands Website";
  try {
    const res = await fetch(SMTP2GO_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Smtp2go-Api-Key": apiKey },
      body: JSON.stringify({
        sender: `${fromName} <${from}>`,
        to: [args.to],
        subject: args.subject,
        text_body: args.text,
      }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || data?.data?.succeeded !== 1) {
      console.error("Mail send failed", res.status, JSON.stringify(data));
      return false;
    }
    return true;
  } catch (err) {
    console.error("Mail request error", err);
    return false;
  }
}
