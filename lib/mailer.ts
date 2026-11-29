import crypto from "node:crypto";
import nodemailer, { type Transporter, type SendMailOptions } from "nodemailer";
import type { LeadInsertData } from "./db";
import type { ResolvedSmtpConfig } from "./smtpConfig";

interface CachedTransportEntry {
  fingerprint: string;
  transporter: Transporter;
}

const MAX_CACHED_TRANSPORTS = 6;
const transportCache = new Map<string, CachedTransportEntry>();

function stripHeaderBreaks(value?: string): string {
  return (value || "").replace(/[\r\n]+/g, " ").trim();
}

function escapeHtml(value?: string): string {
  return (value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatFromHeader(name: string, email: string): string {
  const safeName = stripHeaderBreaks(name).replace(/"/g, "");
  const safeEmail = stripHeaderBreaks(email);
  return safeName ? `"${safeName}" <${safeEmail}>` : safeEmail;
}

function getTransportFingerprint(config: ResolvedSmtpConfig): string {
  return crypto
    .createHash("sha256")
    .update(
      JSON.stringify({
        host: config.host,
        port: config.port,
        secure: config.secure,
        username: config.username,
        password: config.password,
      })
    )
    .digest("hex");
}

function getOrCreateTransporter(config: ResolvedSmtpConfig): Transporter {
  const fingerprint = getTransportFingerprint(config);
  const existing = transportCache.get(fingerprint);
  if (existing) {
    return existing.transporter;
  }

  if (transportCache.size >= MAX_CACHED_TRANSPORTS) {
    const oldestKey = transportCache.keys().next().value;
    if (oldestKey) {
      const oldest = transportCache.get(oldestKey);
      oldest?.transporter.close();
      transportCache.delete(oldestKey);
    }
  }

  const transporter = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    pool: true,
    maxConnections: 5,
    maxMessages: 100,
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 12000,
    ...(config.username
      ? {
          auth: {
            user: config.username,
            pass: config.password,
          },
        }
      : {}),
  });

  transportCache.set(fingerprint, { fingerprint, transporter });
  return transporter;
}

function isTransientSmtpError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const e = err as { code?: string; responseCode?: number };
  if (e.code && ["ETIMEDOUT", "ECONNECTION", "ECONNRESET", "ESOCKET", "EAI_AGAIN"].includes(e.code)) {
    return true;
  }
  if (typeof e.responseCode === "number" && e.responseCode >= 400 && e.responseCode < 500) {
    return true;
  }
  return false;
}

async function sendWithRetry(
  transporter: Transporter,
  mailOptions: SendMailOptions
): Promise<{ messageId?: string }> {
  try {
    const info = await transporter.sendMail(mailOptions);
    return { messageId: info?.messageId };
  } catch (err) {
    if (!isTransientSmtpError(err)) {
      throw err;
    }
    await new Promise((resolve) => setTimeout(resolve, 1200));
    const retryInfo = await transporter.sendMail(mailOptions);
    return { messageId: retryInfo?.messageId };
  }
}

export interface LeadEmailPayload extends LeadInsertData {
  id: number | string;
  created_at?: string;
}

function buildLeadNotificationHtml(lead: LeadEmailPayload, config: ResolvedSmtpConfig): string {
  const safeName = escapeHtml(lead.name);
  const safePhone = escapeHtml(lead.phone);
  const safeEmail = escapeHtml(lead.email);
  const safeProject = escapeHtml(lead.project || "General Enquiry");
  const safeRequirement = escapeHtml(lead.requirement || "Not specified");
  const safeIndustry = escapeHtml(lead.industry || "Not specified");
  const safeMessage = escapeHtml(lead.message || "—").replace(/\n/g, "<br />");
  const waDigits = (lead.phone || "").replace(/\D/g, "");
  const submittedAt = escapeHtml(lead.created_at || new Date().toISOString());

  const attributionTags = [
    lead.utm_source ? `Source: ${escapeHtml(lead.utm_source)}` : "",
    lead.utm_medium ? `Medium: ${escapeHtml(lead.utm_medium)}` : "",
    lead.utm_campaign ? `Campaign: ${escapeHtml(lead.utm_campaign)}` : "",
    lead.gclid ? `GCLID: ${escapeHtml(lead.gclid)}` : "",
    lead.fbclid ? `FBCLID: ${escapeHtml(lead.fbclid)}` : "",
  ].filter(Boolean);

  return `
<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8" /></head>
<body style="margin:0;padding:24px;background:#f4f5f7;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#111827;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:640px;margin:0 auto;background:#ffffff;border-radius:10px;overflow:hidden;border:1px solid #e5e7eb;">
    <tr>
      <td style="background:#0f1b17;padding:22px 28px;border-bottom:3px solid #d4af37;">
        <div style="font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:#d4af37;font-weight:700;">
          ${escapeHtml(config.fromName || "MAAS Industrial Ventures")} · Lead Notification
        </div>
        <h1 style="margin:8px 0 0;font-size:21px;line-height:1.3;color:#ffffff;font-weight:600;">
          New Enquiry #${escapeHtml(String(lead.id))} — ${safeName}
        </h1>
      </td>
    </tr>
    <tr>
      <td style="padding:24px 28px;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;">
          <tr>
            <td style="padding:8px 0;width:150px;font-size:12px;color:#6b7280;font-weight:600;text-transform:uppercase;">Contact Name</td>
            <td style="padding:8px 0;font-size:14px;color:#111827;font-weight:600;">${safeName}</td>
          </tr>
          <tr>
            <td style="padding:8px 0;border-top:1px solid #f3f4f6;font-size:12px;color:#6b7280;font-weight:600;text-transform:uppercase;">Phone</td>
            <td style="padding:8px 0;border-top:1px solid #f3f4f6;font-size:14px;">
              <a href="tel:${safePhone}" style="color:#0f5132;font-weight:600;text-decoration:none;">${safePhone}</a>
              ${waDigits ? ` &nbsp;·&nbsp; <a href="https://wa.me/${escapeHtml(waDigits)}" style="color:#15803d;font-size:12px;text-decoration:none;">WhatsApp ↗</a>` : ""}
            </td>
          </tr>
          <tr>
            <td style="padding:8px 0;border-top:1px solid #f3f4f6;font-size:12px;color:#6b7280;font-weight:600;text-transform:uppercase;">Email</td>
            <td style="padding:8px 0;border-top:1px solid #f3f4f6;font-size:14px;">
              <a href="mailto:${safeEmail}" style="color:#0f5132;text-decoration:none;">${safeEmail}</a>
            </td>
          </tr>
          <tr>
            <td style="padding:8px 0;border-top:1px solid #f3f4f6;font-size:12px;color:#6b7280;font-weight:600;text-transform:uppercase;">Project</td>
            <td style="padding:8px 0;border-top:1px solid #f3f4f6;font-size:14px;color:#111827;">${safeProject}</td>
          </tr>
          <tr>
            <td style="padding:8px 0;border-top:1px solid #f3f4f6;font-size:12px;color:#6b7280;font-weight:600;text-transform:uppercase;">Requirement</td>
            <td style="padding:8px 0;border-top:1px solid #f3f4f6;font-size:14px;color:#111827;">${safeRequirement}</td>
          </tr>
          <tr>
            <td style="padding:8px 0;border-top:1px solid #f3f4f6;font-size:12px;color:#6b7280;font-weight:600;text-transform:uppercase;">Industry</td>
            <td style="padding:8px 0;border-top:1px solid #f3f4f6;font-size:14px;color:#111827;">${safeIndustry}</td>
          </tr>
        </table>

        <div style="margin-top:18px;padding:14px 16px;background:#f9fafb;border:1px solid #e5e7eb;border-radius:8px;">
          <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#6b7280;margin-bottom:6px;">Message / Requirements</div>
          <div style="font-size:14px;line-height:1.55;color:#1f2937;">${safeMessage}</div>
        </div>

        ${attributionTags.length > 0 ? `
        <div style="margin-top:16px;padding:10px 14px;background:#fefce8;border:1px solid #fde68a;border-radius:6px;font-size:12px;color:#78350f;">
          <strong>Attribution:</strong> ${attributionTags.join(" &nbsp;|&nbsp; ")}
        </div>` : ""}
      </td>
    </tr>
    <tr>
      <td style="padding:14px 28px;background:#f9fafb;border-top:1px solid #e5e7eb;font-size:11.5px;color:#6b7280;">
        Saved in Admin Leads Hub (#${escapeHtml(String(lead.id))}) at ${submittedAt}.
      </td>
    </tr>
  </table>
</body>
</html>`.trim();
}

function buildLeadNotificationText(lead: LeadEmailPayload): string {
  const lines = [
    `New Lead Enquiry #${lead.id}`,
    "========================================",
    `Name: ${lead.name}`,
    `Phone: ${lead.phone}`,
    `Email: ${lead.email}`,
    `Project: ${lead.project || "General Enquiry"}`,
    `Requirement: ${lead.requirement || "Not specified"}`,
    `Industry: ${lead.industry || "Not specified"}`,
    "",
    "Message:",
    lead.message || "—",
    "",
    `UTM Source: ${lead.utm_source || "Direct"}`,
    lead.utm_campaign ? `UTM Campaign: ${lead.utm_campaign}` : "",
    lead.gclid ? `GCLID: ${lead.gclid}` : "",
    lead.fbclid ? `FBCLID: ${lead.fbclid}` : "",
  ].filter((l) => l !== "");
  return lines.join("\n");
}

/**
 * Sends internal admin lead notification email via configured pooled SMTP transport.
 */
export async function sendLeadNotificationEmail(
  lead: LeadEmailPayload,
  config: ResolvedSmtpConfig
): Promise<{ messageId?: string }> {
  const transporter = getOrCreateTransporter(config);
  const safeName = stripHeaderBreaks(lead.name);
  const safeSubjectTarget = stripHeaderBreaks(lead.project || lead.requirement || "Enquiry");
  const prefix = stripHeaderBreaks(config.subjectPrefix || "[New Lead]");
  const subject = `${prefix} ${safeName} — ${safeSubjectTarget}`.trim();

  return sendWithRetry(transporter, {
    from: formatFromHeader(config.fromName, config.fromEmail),
    to: config.toEmails.join(", "),
    ...(config.ccEmails.length > 0 ? { cc: config.ccEmails.join(", ") } : {}),
    ...(config.replyToEnquirer && lead.email
      ? { replyTo: formatFromHeader(safeName, lead.email) }
      : {}),
    subject,
    text: buildLeadNotificationText(lead),
    html: buildLeadNotificationHtml(lead, config),
  });
}

/**
 * Sends an optional polite confirmation receipt to the enquiring buyer.
 */
export async function sendEnquirerAutoAckEmail(
  lead: LeadEmailPayload,
  config: ResolvedSmtpConfig
): Promise<void> {
  if (!config.sendAutoAck || !lead.email) return;
  const transporter = getOrCreateTransporter(config);
  const brand = stripHeaderBreaks(config.fromName || "MAAS Industrial Ventures");
  const safeBuyer = escapeHtml(lead.name);
  const safeProject = escapeHtml(lead.project || "our developments");

  await sendWithRetry(transporter, {
    from: formatFromHeader(brand, config.fromEmail),
    to: formatFromHeader(lead.name, lead.email),
    subject: `Thank you for contacting ${brand}`,
    text: [
      `Dear ${lead.name},`,
      "",
      `Thank you for reaching out to ${brand} regarding ${lead.project || "your industrial / real estate requirement"}.`,
      `Your enquiry (Reference #${lead.id}) has been received by our project advisory desk, and a specialist will contact you shortly.`,
      "",
      "Regards,",
      brand,
    ].join("\n"),
    html: `
<!DOCTYPE html>
<html lang="en">
<body style="margin:0;padding:24px;background:#f4f5f7;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#111827;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:580px;margin:0 auto;background:#ffffff;border-radius:10px;overflow:hidden;border:1px solid #e5e7eb;">
    <tr>
      <td style="background:#0f1b17;padding:20px 26px;border-bottom:3px solid #d4af37;color:#ffffff;">
        <div style="font-size:11px;letter-spacing:0.12em;text-transform:uppercase;color:#d4af37;font-weight:700;">${escapeHtml(brand)}</div>
        <h2 style="margin:6px 0 0;font-size:19px;font-weight:600;color:#ffffff;">We have received your enquiry</h2>
      </td>
    </tr>
    <tr>
      <td style="padding:24px 26px;font-size:14px;line-height:1.65;color:#1f2937;">
        <p style="margin:0 0 12px;">Dear <strong>${safeBuyer}</strong>,</p>
        <p style="margin:0 0 12px;">Thank you for contacting <strong>${escapeHtml(brand)}</strong> regarding <strong>${safeProject}</strong>.</p>
        <p style="margin:0 0 16px;">Your enquiry (Reference <strong>#${escapeHtml(String(lead.id))}</strong>) has been logged with our advisory desk. Our project team will get in touch with you promptly.</p>
        <p style="margin:0;color:#4b5563;">Warm regards,<br /><strong>${escapeHtml(brand)}</strong></p>
      </td>
    </tr>
  </table>
</body>
</html>`.trim(),
  });
}

/**
 * Verifies SMTP handshake & credentials and delivers a live diagnostic test email.
 */
export async function verifyAndSendTestEmail(
  targetEmail: string,
  config: ResolvedSmtpConfig
): Promise<{ messageId?: string }> {
  const transporter = getOrCreateTransporter(config);
  await transporter.verify();

  const brand = stripHeaderBreaks(config.fromName || "MAAS Industrial Ventures");
  const info = await transporter.sendMail({
    from: formatFromHeader(brand, config.fromEmail),
    to: stripHeaderBreaks(targetEmail),
    subject: `${stripHeaderBreaks(config.subjectPrefix || "[New Lead]")} SMTP Test Verification`,
    text: [
      `SMTP Test Email from ${brand}`,
      `Host: ${config.host}:${config.port} (${config.secure ? "SSL/TLS" : "STARTTLS"})`,
      `Sent At: ${new Date().toISOString()}`,
      "Your lead email delivery settings are verified and working.",
    ].join("\n"),
    html: `
<div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;padding:20px;background:#f8fafc;color:#0f172a;">
  <div style="max-width:520px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:8px;padding:22px;">
    <div style="font-size:11px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#b45309;">${escapeHtml(brand)}</div>
    <h2 style="margin:8px 0 12px;font-size:18px;color:#0f172a;">SMTP Connection Verified</h2>
    <p style="font-size:14px;line-height:1.6;color:#334155;margin:0 0 12px;">Your Admin Panel SMTP configuration successfully connected and delivered this test message.</p>
    <div style="font-size:12.5px;background:#f1f5f9;padding:12px;border-radius:6px;color:#475569;">
      <div><strong>SMTP Host:</strong> ${escapeHtml(config.host)}:${config.port}</div>
      <div><strong>Transport:</strong> ${config.secure ? "Implicit SSL/TLS" : "STARTTLS / Standard"}</div>
      <div><strong>Verified At:</strong> ${escapeHtml(new Date().toISOString())}</div>
    </div>
  </div>
</div>`.trim(),
  });

  return { messageId: info?.messageId };
}
