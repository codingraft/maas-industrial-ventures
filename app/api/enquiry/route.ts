import { NextResponse, after } from "next/server";
import { insertLead, updateLeadEmailStatus } from "@/lib/db";
import { sendEnquirerAutoAckEmail, sendLeadNotificationEmail } from "@/lib/mailer";
import { resolveRuntimeSmtpConfig } from "@/lib/smtpConfig";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";

export const runtime = "nodejs";

interface EnquiryPayload {
  name?: string;
  phone?: string;
  email?: string;
  project?: string;
  industry?: string;
  requirement?: string;
  message?: string;
  website?: string;
  consent?: boolean;
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_term?: string;
  utm_content?: string;
  gclid?: string;
  fbclid?: string;
}

function isEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function isValidPhone(value: string) {
  const digits = value.replace(/\D/g, "");
  // Matches Indian 10-digit mobile or international 8-15 digit numbers
  return digits.length >= 8 && digits.length <= 15;
}

export async function POST(request: Request) {
  const clientIp = getClientIp(request);
  const rateLimit = checkRateLimit(`enquiry:${clientIp}`, 8, 10 * 60 * 1000); // 8 submissions per 10 mins

  if (!rateLimit.allowed) {
    return NextResponse.json(
      { message: "Too many enquiries submitted from your network. Please wait a few minutes before trying again." },
      { status: 429 }
    );
  }

  let body: EnquiryPayload;
  try {
    body = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new TypeError("Expected object");
  } catch {
    return NextResponse.json({ message: "Invalid request data. Please check the form." }, { status: 400 });
  }

  // Honeypot trap: silently return ok without saving spam
  if (body.website) {
    return NextResponse.json({ ok: true });
  }

  const name = typeof body.name === "string" ? body.name.trim().slice(0, 120) : "";
  const phone = typeof body.phone === "string" ? body.phone.trim().slice(0, 30) : "";
  const email = typeof body.email === "string" ? body.email.trim().slice(0, 254) : "";
  const project = typeof body.project === "string" ? body.project.trim().slice(0, 150) : "";
  const industry = typeof body.industry === "string" ? body.industry.trim().slice(0, 120) : "";
  const requirement = typeof body.requirement === "string" ? body.requirement.trim().slice(0, 200) : "";
  const message = typeof body.message === "string" ? body.message.trim().slice(0, 3000) : "";

  const utm_source = typeof body.utm_source === "string" ? body.utm_source.slice(0, 100) : "";
  const utm_medium = typeof body.utm_medium === "string" ? body.utm_medium.slice(0, 100) : "";
  const utm_campaign = typeof body.utm_campaign === "string" ? body.utm_campaign.slice(0, 150) : "";
  const utm_term = typeof body.utm_term === "string" ? body.utm_term.slice(0, 150) : "";
  const utm_content = typeof body.utm_content === "string" ? body.utm_content.slice(0, 150) : "";
  const gclid = typeof body.gclid === "string" ? body.gclid.slice(0, 200) : "";
  const fbclid = typeof body.fbclid === "string" ? body.fbclid.slice(0, 200) : "";

  if (name.length < 2 || name.length > 120) {
    return NextResponse.json({ message: "Please provide your full name." }, { status: 400 });
  }
  if (!isValidPhone(phone)) {
    return NextResponse.json({ message: "Please enter a valid phone number." }, { status: 400 });
  }
  if (!isEmail(email) || email.length > 254) {
    return NextResponse.json({ message: "Please enter a valid email address." }, { status: 400 });
  }
  if (body.consent !== true) {
    return NextResponse.json({ message: "Please accept the privacy consent to submit." }, { status: 400 });
  }

  try {
    let smtpConfig = null;
    try {
      smtpConfig = await resolveRuntimeSmtpConfig();
    } catch (configError) {
      console.error("Failed to resolve SMTP configuration:", configError);
    }

    const result = await insertLead({
      name,
      phone,
      email,
      project,
      industry,
      requirement,
      message,
      utm_source,
      utm_medium,
      utm_campaign,
      utm_term,
      utm_content,
      gclid,
      fbclid,
      email_status: smtpConfig ? "pending" : "skipped",
    });

    if (smtpConfig) {
      const leadPayload = {
        id: result.id,
        name,
        phone,
        email,
        project,
        industry,
        requirement,
        message,
        utm_source,
        utm_medium,
        utm_campaign,
        utm_term,
        utm_content,
        gclid,
        fbclid,
        created_at: new Date().toISOString(),
      };
      const activeConfig = smtpConfig;
      after(async () => {
        try {
          await sendLeadNotificationEmail(leadPayload, activeConfig);
          await updateLeadEmailStatus(result.id, {
            email_status: "sent",
            email_error: "",
            email_sent_at: new Date().toISOString(),
          });
          if (activeConfig.sendAutoAck) {
            await sendEnquirerAutoAckEmail(leadPayload, activeConfig).catch((ackErr) => {
              console.error("Lead auto-acknowledgement email failed:", ackErr);
            });
          }
        } catch (mailError) {
          console.error("Lead notification email failed:", mailError);
          await updateLeadEmailStatus(result.id, {
            email_status: "failed",
            email_error: mailError instanceof Error ? mailError.message : "SMTP dispatch failed",
          }).catch((statusErr) => {
            console.error("Failed to record lead email error:", statusErr);
          });
        }
      });
    }

    // Optional webhook forwarding (non-blocking secondary notification)
    const webhookUrl = process.env.ENQUIRY_WEBHOOK_URL;
    if (webhookUrl) {
      await fetch(webhookUrl, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          ...(process.env.ENQUIRY_WEBHOOK_TOKEN
            ? { authorization: `Bearer ${process.env.ENQUIRY_WEBHOOK_TOKEN}` }
            : {}),
        },
        body: JSON.stringify({
          leadId: result.id,
          project,
          name,
          phone,
          email,
          industry,
          requirement,
          message,
          utm_source,
          utm_medium,
          utm_campaign,
          utm_term,
          utm_content,
          gclid,
          fbclid,
          submittedAt: new Date().toISOString(),
        }),
        signal: AbortSignal.timeout(5000),
      }).then(response => {
        if (!response.ok) console.error("Enquiry webhook rejected", response.status);
      }).catch((err) => {
        console.error("Secondary webhook forward failed:", err);
      });
    }

    return NextResponse.json({
      ok: true,
      leadId: result.id,
      message: "Thank you. Your enquiry has been received and our project director will contact you promptly.",
    });
  } catch (error) {
    console.error("Failed to store lead:", error);
    return NextResponse.json(
      { message: "Could not save your enquiry right now. Please try calling directly." },
      { status: 503 }
    );
  }
}
