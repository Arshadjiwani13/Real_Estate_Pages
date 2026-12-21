import { NextResponse } from "next/server";
import { Resend } from "resend";
import { enquirySchema } from "@/lib/validation";
import { sourceLabel } from "@/lib/channels";
import { isDemoMode } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { getPublishedBySlug, getPublishedProperties, getSettings } from "@/lib/data";

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = enquirySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid details" }, { status: 400 });
  }
  const d = parsed.data;

  // Bots: honeypot filled or form submitted implausibly fast → pretend success.
  if (d.website || (d.started_at && Date.now() - d.started_at < 2500)) {
    return NextResponse.json({ ok: true });
  }

  // The slug lookup also resolves link-only listings, which are not in the public list.
  const bySlug = d.property_slug ? await getPublishedBySlug(d.property_slug) : null;
  const property = bySlug && (!d.property_id || bySlug.id === d.property_id)
    ? bySlug
    : d.property_id ? (await getPublishedProperties()).find((p) => p.id === d.property_id) : undefined;
  const isBroker = d.is_broker === true || d.is_broker === "on";

  if (isDemoMode) return NextResponse.json({ ok: true, demo: true });

  const supabase = await createClient();
  const row = {
    property_id: property?.id ?? null,
    property_title: property?.title ?? null,
    name: d.name,
    phone: d.phone,
    email: d.email || null,
    message: d.message || null,
  };
  const source = d.source || null;
  let { error } = await supabase.from("enquiries").insert({ ...row, is_broker: isBroker, source });
  if (error && /source|schema cache/i.test(error.message)) {
    // Database not yet updated with the channel column (0004): keep the channel in the message instead.
    ({ error } = await supabase.from("enquiries").insert({ ...row, is_broker: isBroker, message: source ? `${row.message ?? ""}\n[Came from: ${source}]`.trim() : row.message }));
  }
  if (error && /is_broker|schema cache/i.test(error.message)) {
    // Database not yet updated with the broker column: keep the information in the message instead.
    ({ error } = await supabase.from("enquiries").insert({ ...row, message: isBroker ? `[Broker / agent] ${row.message ?? ""}`.trim() : row.message }));
  }
  if (error) {
    console.error("enquiry insert", error.message);
    const tooMany = error.message.includes("Too many");
    return NextResponse.json({ error: tooMany ? "Too many enquiries, please try again later." : "Could not send enquiry." }, { status: tooMany ? 429 : 500 });
  }

  // Email notification (optional; skipped if not configured)
  const to = process.env.ENQUIRY_NOTIFY_EMAIL;
  if (process.env.RESEND_API_KEY && to) {
    try {
      const settings = await getSettings();
      const resend = new Resend(process.env.RESEND_API_KEY);
      const rows: [string, string][] = [
        ["Property", property?.title ?? "General enquiry"],
        ["Name", d.name + (isBroker ? " (broker / agent)" : "")],
        ["Phone", d.phone],
        ["Email", d.email || "—"],
        ["Came from", sourceLabel(source)],
        ["Message", d.message || "—"],
      ];
      await resend.emails.send({
        from: process.env.RESEND_FROM ?? `${settings.brand_name} <onboarding@resend.dev>`,
        to: to.split(",").map((s) => s.trim()),
        replyTo: d.email || undefined,
        subject: `New enquiry: ${property?.title ?? "General"} — ${d.name}`,
        html: `<h2>New enquiry</h2><table cellpadding="6">${rows
          .map(([k, v]) => `<tr><td><b>${k}</b></td><td>${escapeHtml(v)}</td></tr>`)
          .join("")}</table>`,
      });
    } catch (e) {
      console.error("enquiry email failed", e);
    }
  }

  return NextResponse.json({ ok: true });
}
