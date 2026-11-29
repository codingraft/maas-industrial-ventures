import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth";
import { getLeadById, updateLeadEmailStatus } from "@/lib/db";
import { sendLeadNotificationEmail } from "@/lib/mailer";
import { resolveRuntimeSmtpConfig } from "@/lib/smtpConfig";

export const runtime = "nodejs";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  if (!id) {
    return NextResponse.json({ message: "Lead ID is required" }, { status: 400 });
  }

  const lead = await getLeadById(id);
  if (!lead) {
    return NextResponse.json({ message: "Lead not found" }, { status: 404 });
  }

  const smtpConfig = await resolveRuntimeSmtpConfig();
  if (!smtpConfig) {
    return NextResponse.json(
      { message: "SMTP email alerts are disabled or not configured yet." },
      { status: 400 }
    );
  }

  try {
    await sendLeadNotificationEmail(lead, smtpConfig);
    const sentAt = new Date().toISOString();
    await updateLeadEmailStatus(lead.id, {
      email_status: "sent",
      email_error: "",
      email_sent_at: sentAt,
    });
    return NextResponse.json({
      ok: true,
      email_status: "sent",
      email_sent_at: sentAt,
      message: `Notification email delivered for lead #${lead.id}.`,
    });
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : "Failed to deliver email";
    await updateLeadEmailStatus(lead.id, {
      email_status: "failed",
      email_error: errMsg,
    });
    return NextResponse.json({ message: errMsg }, { status: 502 });
  }
}
