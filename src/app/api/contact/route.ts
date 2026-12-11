// Form endpoint for the consultation form, parcel inquiries and the
// "Sell your land" form: validates the submission and emails it to the site
// owner through the SMTP2GO HTTP API. Nothing is stored.
//
// Required environment variables (set in Vercel, never in the repo):
//   SMTP2GO_API_KEY      SMTP2GO API key
//   CONTACT_FROM_EMAIL   sender address verified in SMTP2GO
// Optional:
//   CONTACT_TO_EMAIL     inbox that receives submissions (default info@ralandinvestments.com)
//   CONTACT_FROM_NAME    display name for the sender (default below)

const SMTP2GO_URL = process.env.SMTP2GO_API_URL || "https://api.smtp2go.com/v3/email/send";

// Every submission (contact form, property inquiries, Sell Your Land form and
// mailing-list signups) is emailed here unless CONTACT_TO_EMAIL overrides it.
const DEFAULT_TO_EMAIL = "info@ralandinvestments.com";

const ROLES = ["Landowner", "Future builder", "Investor", "Other"];
const SERVICES = ["Buyer", "Seller", "Want to find out more", "Other"];

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Single-line text: collapse whitespace so values can't inject headers.
const oneLine = (v: unknown, max: number) =>
  typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "";

const multiLine = (v: unknown, max: number) =>
  typeof v === "string" ? v.replace(/\r\n/g, "\n").trim().slice(0, max) : "";

const EMAIL_RE = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/;

// Best-effort throttle per server instance: 6 submissions per 10 minutes per IP.
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 6;
const hits = new Map<string, number[]>();

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_PER_WINDOW) {
    hits.set(ip, recent);
    return true;
  }
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return false;
}

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (rateLimited(ip)) {
    return Response.json({ ok: false, error: "Too many requests. Please try again later." }, { status: 429 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: "Invalid request." }, { status: 400 });
  }

  // Honeypot: bots fill hidden fields. Pretend success, send nothing.
  if (typeof body.website === "string" && body.website.trim() !== "") {
    return Response.json({ ok: true });
  }

  const kind = body.kind === "sell" || body.kind === "parcel" || body.kind === "newsletter" ? body.kind : "consultation";
  const email = oneLine(body.email, 200);
  if (!EMAIL_RE.test(email)) {
    return Response.json({ ok: false, error: "Please enter a valid email address." }, { status: 400 });
  }

  let subject: string;
  let rows: [string, string][];
  let message = "";
  let replyName = "";

  const mailingList = body.mailingList === true;

  if (kind === "newsletter") {
    subject = "Mailing list signup";
    rows = [["Email", email], ["Mailing list", "Yes - please add"]];
  } else if (kind === "sell") {
    const name = oneLine(body.name, 120);
    if (!name) {
      return Response.json({ ok: false, error: "Please enter your name." }, { status: 400 });
    }
    replyName = name;
    const f = (k: string, max = 200) => oneLine(body[k], max) || "-";
    const consent = body.consent === true;
    if (!consent) {
      return Response.json({ ok: false, error: "Please confirm you are the owner or authorized to sell." }, { status: 400 });
    }
    message = multiLine(body.notes, 5000);
    subject = `Sell your land: ${f("county")}, ${f("state")} (${name})`;
    rows = [
      ["Name", name],
      ["Email", email],
      ["Phone", f("phone", 40)],
      ["Preferred contact", f("contactMethod", 40)],
      ["Ownership", f("ownership", 60)],
      ["Property address / location", f("address")],
      ["County", f("county")],
      ["State", f("state")],
      ["Parcel number (APN)", f("apn", 80)],
      ["Acreage", f("acreage", 40)],
      ["Asking price", f("askingPrice", 60)],
      ["Property type", f("propertyType", 60)],
      ["Road access", f("access", 60)],
      ["Utilities", f("utilities", 200)],
      ["Taxes current", f("taxes", 60)],
      ["Liens or mortgage", f("liens", 60)],
      ["Timeline", f("timeline", 60)],
      ["How they heard of us", f("source", 80)],
    ];
  } else {
    const name = oneLine(body.name, 120);
    message = multiLine(body.message, 5000);
    if (!name || !message) {
      return Response.json(
        { ok: false, error: "Please fill in your name, a valid email, and a message." },
        { status: 400 },
      );
    }
    replyName = name;
    const phone = oneLine(body.phone, 40);
    rows = [
      ["Name", name],
      ["Email", email],
      ["Phone", phone || "-"],
    ];
    if (kind === "parcel") {
      const code = oneLine(body.parcelCode, 60);
      const pname = oneLine(body.parcelName, 200);
      subject = `Property inquiry: ${pname || code || "listing"} (${name})`;
      rows.push(["Property", `${pname || "-"} (${code || "-"})`]);
    } else {
      const role = ROLES.includes(body.role as string) ? (body.role as string) : "Other";
      const service = SERVICES.includes(body.service as string) ? (body.service as string) : "Other";
      subject = `New consultation request from ${name}`;
      rows.push(["I am a", role], ["I want to", service], ["Property location", oneLine(body.location, 200) || "-"]);
    }
  }

  if (kind !== "newsletter") rows.push(["Join mailing list", mailingList ? "Yes" : "No"]);

  const apiKey = process.env.SMTP2GO_API_KEY;
  const from = process.env.CONTACT_FROM_EMAIL;
  const to = process.env.CONTACT_TO_EMAIL || DEFAULT_TO_EMAIL;
  if (!apiKey || !from) {
    // No SMTP2GO credentials: use the account-free FormSubmit relay instead,
    // so the forms still reach the inbox. See README ("Forms").
    console.warn("SMTP2GO is not configured; sending through FormSubmit.");
    return sendViaFormSubmit({ to, subject, rows, message, email, name: replyName });
  }
  const fromName = process.env.CONTACT_FROM_NAME || "RA Lands Website";

  const text = rows.map(([k, v]) => `${k}: ${v}`).join("\n") + (message ? `\n\nMessage:\n${message}\n` : "\n");
  const html =
    `<table cellpadding="6" style="font-family:sans-serif;font-size:14px">` +
    rows.map(([k, v]) => `<tr><td><strong>${k}</strong></td><td>${escapeHtml(v)}</td></tr>`).join("") +
    `</table>` +
    (message
      ? `<p style="font-family:sans-serif;font-size:14px"><strong>Message</strong></p>` +
        `<p style="font-family:sans-serif;font-size:14px;white-space:pre-wrap">${escapeHtml(message)}</p>`
      : "");

  try {
    const res = await fetch(SMTP2GO_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Smtp2go-Api-Key": apiKey },
      body: JSON.stringify({
        sender: `${fromName} <${from}>`,
        to: [to],
        subject,
        text_body: text,
        html_body: html,
        custom_headers: [
          { header: "Reply-To", value: `${(replyName || "Subscriber").replace(/[<>",]/g, "")} <${email}>` },
        ],
      }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.data || data.data.succeeded !== 1) {
      console.error("SMTP2GO send failed", res.status, JSON.stringify(data));
      return Response.json({ ok: false, error: "Could not send message." }, { status: 502 });
    }
    return Response.json({ ok: true });
  } catch (err) {
    console.error("SMTP2GO request error", err);
    return Response.json({ ok: false, error: "Could not send message." }, { status: 502 });
  }
}

/**
 * Fallback with no account or API key: FormSubmit (formsubmit.co) emails the
 * submission to `to`. The first submission makes FormSubmit email that inbox
 * an activation link; click it once and later submissions arrive normally.
 */
async function sendViaFormSubmit(args: {
  to: string;
  subject: string;
  rows: [string, string][];
  message: string;
  email: string;
  name: string;
}) {
  const origin = (process.env.NEXT_PUBLIC_SITE_URL || "https://ralands.com").replace(/\/$/, "");
  const fields: Record<string, string> = {};
  for (const [k, v] of args.rows) fields[k] = v;
  if (args.message) fields["Message"] = args.message;
  try {
    const res = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(args.to)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json", Origin: origin, Referer: `${origin}/` },
      body: JSON.stringify({
        ...fields,
        name: args.name || "Subscriber",
        email: args.email,
        _subject: args.subject,
        _template: "table",
        _captcha: "false",
      }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !(data?.success === true || data?.success === "true")) {
      console.error("FormSubmit send failed", res.status, JSON.stringify(data));
      return Response.json({ ok: false, error: "Could not send message." }, { status: 502 });
    }
    return Response.json({ ok: true });
  } catch (err) {
    console.error("FormSubmit request error", err);
    return Response.json({ ok: false, error: "Could not send message." }, { status: 502 });
  }
}
