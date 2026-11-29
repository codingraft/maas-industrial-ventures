import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth";
import { getSmtpPublicView, saveSmtpConfig, validateSmtpInput } from "@/lib/smtpConfig";
import type { SmtpConfigInput } from "@/lib/types";

export const runtime = "nodejs";

export async function GET() {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    const config = await getSmtpPublicView();
    return NextResponse.json({ ok: true, config });
  } catch (error) {
    console.error("Failed to fetch SMTP config:", error);
    return NextResponse.json({ message: "Failed to load SMTP configuration" }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  let body: SmtpConfigInput;
  try {
    body = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      throw new TypeError("Expected JSON object");
    }
  } catch {
    return NextResponse.json({ message: "Invalid SMTP configuration payload" }, { status: 400 });
  }

  const check = validateSmtpInput(body);
  if (!check.valid || !check.normalized) {
    return NextResponse.json({ message: check.message || "Invalid SMTP settings" }, { status: 400 });
  }

  try {
    const config = await saveSmtpConfig(check.normalized);
    return NextResponse.json({ ok: true, config });
  } catch (error) {
    console.error("Failed to save SMTP config:", error);
    const msg = error instanceof Error ? error.message : "Failed to save SMTP settings";
    return NextResponse.json({ message: msg }, { status: 500 });
  }
}
