import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth";
import { verifyAndSendTestEmail } from "@/lib/mailer";
import {
  isValidEmailAddress,
  resolveCandidateTestConfig,
  resolveRuntimeSmtpConfig,
} from "@/lib/smtpConfig";
import type { SmtpConfigInput } from "@/lib/types";

export const runtime = "nodejs";

interface TestSmtpBody {
  targetEmail?: string;
  config?: SmtpConfigInput;
}

export async function POST(request: Request) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  let body: TestSmtpBody = {};
  try {
    const parsed = await request.json();
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      body = parsed as TestSmtpBody;
    }
  } catch {
    return NextResponse.json({ message: "Invalid JSON payload" }, { status: 400 });
  }

  try {
    const resolved = body.config
      ? await resolveCandidateTestConfig(body.config)
      : await resolveRuntimeSmtpConfig();

    if (!resolved) {
      return NextResponse.json(
        { message: "SMTP is not configured or is currently disabled." },
        { status: 400 }
      );
    }

    const recipient = (body.targetEmail || resolved.toEmails[0] || "").trim();
    if (!recipient || !isValidEmailAddress(recipient)) {
      return NextResponse.json(
        { message: "Please provide a valid test recipient email address." },
        { status: 400 }
      );
    }

    const result = await verifyAndSendTestEmail(recipient, resolved);
    return NextResponse.json({
      ok: true,
      messageId: result.messageId || "",
      message: `Test email sent successfully to ${recipient}.`,
    });
  } catch (error) {
    console.error("SMTP verification/test failed:", error);
    const msg = error instanceof Error ? error.message : "SMTP connection verification failed.";
    return NextResponse.json({ message: msg }, { status: 502 });
  }
}
