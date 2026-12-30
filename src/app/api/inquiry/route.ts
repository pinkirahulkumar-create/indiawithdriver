import { NextResponse } from "next/server";
import nodemailer from "nodemailer";

export const runtime = "nodejs";

function escapeHtml(str: string): string {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const name = (body?.name || "").trim();
    const phone = (body?.phone || "").trim();
    const email = (body?.email || "").trim();
    const tour = (body?.tour || "Custom Tour").trim();
    const dates = (body?.dates || "Not specified").trim();
    const passengers = (body?.passengers || "Not specified").trim();
    const notes = (body?.notes || "None").trim();

    if (!name || !phone || !email) {
      return NextResponse.json(
        { error: "Name, phone, and email are required." },
        { status: 400 }
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    const user = process.env.TITAN_SMTP_USER;
    const pass = process.env.TITAN_SMTP_PASS;
    const host = process.env.TITAN_SMTP_HOST || "smtp.titan.email";
    const port = Number(process.env.TITAN_SMTP_PORT || 465);

    if (!user || !pass) {
      return NextResponse.json(
        { error: "SMTP credentials are not configured on the server." },
        { status: 500 }
      );
    }

    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
    });

    const subject = `New Tour Inquiry — ${tour} (${name})`;
    const text = [
      "INDIA WITH DRIVER - NEW TOUR INQUIRY",
      "",
      `Name: ${name}`,
      `Phone / WhatsApp: ${phone}`,
      `Email: ${email}`,
      `Tour: ${tour}`,
      `Travel Dates: ${dates}`,
      `Passengers: ${passengers}`,
      `Special Requests: ${notes}`,
    ].join("\n");

    const html = `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
        <div style="background:#0b1329;color:#ffffff;padding:20px 24px;">
          <h2 style="margin:0;font-size:18px;">New Tour Inquiry — India with Driver</h2>
        </div>
        <table style="width:100%;border-collapse:collapse;font-size:14px;">
          <tr><td style="padding:10px 24px;border-bottom:1px solid #f1f5f9;font-weight:bold;width:160px;">Name</td><td style="padding:10px 24px;border-bottom:1px solid #f1f5f9;">${escapeHtml(name)}</td></tr>
          <tr><td style="padding:10px 24px;border-bottom:1px solid #f1f5f9;font-weight:bold;">Phone / WhatsApp</td><td style="padding:10px 24px;border-bottom:1px solid #f1f5f9;">${escapeHtml(phone)}</td></tr>
          <tr><td style="padding:10px 24px;border-bottom:1px solid #f1f5f9;font-weight:bold;">Email</td><td style="padding:10px 24px;border-bottom:1px solid #f1f5f9;">${escapeHtml(email)}</td></tr>
          <tr><td style="padding:10px 24px;border-bottom:1px solid #f1f5f9;font-weight:bold;">Selected Tour</td><td style="padding:10px 24px;border-bottom:1px solid #f1f5f9;">${escapeHtml(tour)}</td></tr>
          <tr><td style="padding:10px 24px;border-bottom:1px solid #f1f5f9;font-weight:bold;">Travel Dates</td><td style="padding:10px 24px;border-bottom:1px solid #f1f5f9;">${escapeHtml(dates)}</td></tr>
          <tr><td style="padding:10px 24px;border-bottom:1px solid #f1f5f9;font-weight:bold;">Passengers</td><td style="padding:10px 24px;border-bottom:1px solid #f1f5f9;">${escapeHtml(passengers)}</td></tr>
          <tr><td style="padding:10px 24px;font-weight:bold;vertical-align:top;">Special Requests</td><td style="padding:10px 24px;white-space:pre-line;">${escapeHtml(notes)}</td></tr>
        </table>
      </div>
    `;

    await transporter.sendMail({
      from: `"India with Driver" <${user}>`,
      to: user,
      replyTo: email,
      subject,
      text,
      html,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Inquiry email error:", err);
    return NextResponse.json(
      { error: "Unable to send email right now. Please try WhatsApp." },
      { status: 500 }
    );
  }
}
