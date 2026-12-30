"use client";

import { useEffect, useState, useMemo, useRef } from "react";
import type { SmtpConfigInput, SmtpPublicConfig } from "@/lib/types";
import { CardSkeleton } from "@/components/admin/ui/AdminSkeleton";
import { AdminBadge } from "@/components/admin/ui/AdminBadge";
import { StickySaveBar } from "@/components/admin/ui/StickySaveBar";
import { useUnsavedChanges } from "@/components/admin/ui/useUnsavedChanges";

type ProviderPreset = {
  id: string;
  label: string;
  host: string;
  port: number;
  secure: boolean;
  hint: string;
};

const PROVIDER_PRESETS: ProviderPreset[] = [
  {
    id: "gmail",
    label: "Gmail / Workspace",
    host: "smtp.gmail.com",
    port: 587,
    secure: false,
    hint: "Use a Google App Password (16 characters) instead of your regular Gmail password.",
  },
  {
    id: "m365",
    label: "Microsoft 365 / Outlook",
    host: "smtp.office365.com",
    port: 587,
    secure: false,
    hint: "Ensure Authenticated SMTP is enabled for the mailbox in Microsoft 365 Admin.",
  },
  {
    id: "zoho",
    label: "Zoho Mail",
    host: "smtp.zoho.in",
    port: 465,
    secure: true,
    hint: "For global accounts outside India use smtp.zoho.com with an app-specific password.",
  },
  {
    id: "brevo",
    label: "Brevo / Relay",
    host: "smtp-relay.brevo.com",
    port: 587,
    secure: false,
    hint: "Use your Brevo SMTP login email and SMTP key as password.",
  },
  {
    id: "custom",
    label: "Custom SMTP",
    host: "",
    port: 587,
    secure: false,
    hint: "Enter your corporate or cPanel/hosting mail server hostname and port.",
  },
];

function splitEmails(raw: string): string[] {
  return raw
    .split(/[\n,;]+/)
    .map((v) => v.trim())
    .filter(Boolean);
}

interface SmtpSettingsFormProps {
  onDirtyChange?: (dirty: boolean) => void;
}

export function SmtpSettingsForm({ onDirtyChange }: SmtpSettingsFormProps) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: "success" | "error" | "info"; text: string } | null>(null);
  const [testResult, setTestResult] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [presetHint, setPresetHint] = useState("");

  const [enabled, setEnabled] = useState(false);
  const [host, setHost] = useState("");
  const [port, setPort] = useState(587);
  const [secure, setSecure] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [clearPassword, setClearPassword] = useState(false);
  const [hasPassword, setHasPassword] = useState(false);
  const [source, setSource] = useState<SmtpPublicConfig["source"]>("none");
  const [updatedAt, setUpdatedAt] = useState<string | undefined>(undefined);

  const [fromName, setFromName] = useState("MAAS Industrial Ventures");
  const [fromEmail, setFromEmail] = useState("");
  const [toEmailsText, setToEmailsText] = useState("");
  const [ccEmailsText, setCcEmailsText] = useState("");
  const [subjectPrefix, setSubjectPrefix] = useState("[New Lead]");
  const [replyToEnquirer, setReplyToEnquirer] = useState(true);
  const [sendAutoAck, setSendAutoAck] = useState(false);
  const [testRecipient, setTestRecipient] = useState("");
  const [savedSnapshot, setSavedSnapshot] = useState<string>("");
  const lastSavedConfigRef = useRef<SmtpPublicConfig | null>(null);

  function buildConfigSnapshot(fields: {
    enabled: boolean;
    host: string;
    port: number;
    secure: boolean;
    username: string;
    password: string;
    clearPassword: boolean;
    fromName: string;
    fromEmail: string;
    toEmailsText: string;
    ccEmailsText: string;
    subjectPrefix: string;
    replyToEnquirer: boolean;
    sendAutoAck: boolean;
  }) {
    return JSON.stringify(fields);
  }

  function applyPublicConfig(cfg: SmtpPublicConfig) {
    lastSavedConfigRef.current = cfg;
    const nextEnabled = Boolean(cfg.enabled);
    const nextHost = cfg.host || "";
    const nextPort = Number(cfg.port) || 587;
    const nextSecure = Boolean(cfg.secure);
    const nextUsername = cfg.username || "";
    const nextFromName = cfg.fromName || "MAAS Industrial Ventures";
    const nextFromEmail = cfg.fromEmail || "";
    const nextToEmailsText = (cfg.toEmails || []).join(", ");
    const nextCcEmailsText = (cfg.ccEmails || []).join(", ");
    const nextSubjectPrefix = cfg.subjectPrefix || "[New Lead]";
    const nextReplyToEnquirer = cfg.replyToEnquirer !== false;
    const nextSendAutoAck = Boolean(cfg.sendAutoAck);

    setEnabled(nextEnabled);
    setHost(nextHost);
    setPort(nextPort);
    setSecure(nextSecure);
    setUsername(nextUsername);
    setPassword("");
    setClearPassword(false);
    setHasPassword(Boolean(cfg.hasPassword));
    setSource(cfg.source || "none");
    setUpdatedAt(cfg.updatedAt);
    setFromName(nextFromName);
    setFromEmail(nextFromEmail);
    setToEmailsText(nextToEmailsText);
    setCcEmailsText(nextCcEmailsText);
    setSubjectPrefix(nextSubjectPrefix);
    setReplyToEnquirer(nextReplyToEnquirer);
    setSendAutoAck(nextSendAutoAck);
    if (!testRecipient && cfg.toEmails?.length > 0) {
      setTestRecipient(cfg.toEmails[0]);
    }
    setSavedSnapshot(
      buildConfigSnapshot({
        enabled: nextEnabled,
        host: nextHost,
        port: nextPort,
        secure: nextSecure,
        username: nextUsername,
        password: "",
        clearPassword: false,
        fromName: nextFromName,
        fromEmail: nextFromEmail,
        toEmailsText: nextToEmailsText,
        ccEmailsText: nextCcEmailsText,
        subjectPrefix: nextSubjectPrefix,
        replyToEnquirer: nextReplyToEnquirer,
        sendAutoAck: nextSendAutoAck,
      })
    );
  }

  const currentSnapshot = useMemo(
    () =>
      buildConfigSnapshot({
        enabled,
        host,
        port: Number(port) || 587,
        secure,
        username,
        password,
        clearPassword,
        fromName,
        fromEmail,
        toEmailsText,
        ccEmailsText,
        subjectPrefix,
        replyToEnquirer,
        sendAutoAck,
      }),
    [enabled, host, port, secure, username, password, clearPassword, fromName, fromEmail, toEmailsText, ccEmailsText, subjectPrefix, replyToEnquirer, sendAutoAck]
  );

  const isDirty = !loading && Boolean(savedSnapshot) && currentSnapshot !== savedSnapshot;

  useEffect(() => {
    let cancelled = false;
    async function loadConfig() {
      setLoading(true);
      try {
        const res = await fetch("/api/admin/smtp", { cache: "no-store" });
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || "Could not load SMTP config");
        if (!cancelled && data.config) {
          applyPublicConfig(data.config as SmtpPublicConfig);
        }
      } catch (err) {
        if (!cancelled) {
          setStatusMessage({
            type: "error",
            text: err instanceof Error ? err.message : "Failed to load SMTP configuration.",
          });
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadConfig();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function buildPayload(): SmtpConfigInput {
    return {
      enabled,
      host: host.trim(),
      port: Number(port) || 587,
      secure,
      username: username.trim(),
      ...(password ? { password } : {}),
      clearPassword,
      fromName: fromName.trim() || "MAAS Industrial Ventures",
      fromEmail: fromEmail.trim(),
      toEmails: splitEmails(toEmailsText),
      ccEmails: splitEmails(ccEmailsText),
      replyToEnquirer,
      sendAutoAck,
      subjectPrefix: subjectPrefix.trim() || "[New Lead]",
    };
  }

  async function saveChanges() {
    setSaving(true);
    setStatusMessage(null);
    setTestResult(null);

    try {
      const res = await fetch("/api/admin/smtp", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildPayload()),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Failed to save SMTP settings");
      }
      applyPublicConfig(data.config as SmtpPublicConfig);
      setStatusMessage({
        type: "success",
        text: data.config?.enabled
          ? "SMTP saved and active! Incoming leads will save to Leads Hub and trigger email alerts."
          : "SMTP saved in disabled state. Leads will continue saving silently to Leads Hub only.",
      });
    } catch (err) {
      setStatusMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Could not save SMTP settings.",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    await saveChanges();
  }

  function handleDiscard() {
    if (lastSavedConfigRef.current) {
      applyPublicConfig(lastSavedConfigRef.current);
      setStatusMessage(null);
    }
  }

  useUnsavedChanges({
    isDirty,
    isSaving: saving,
    onSave: saveChanges,
    onDirtyChange,
  });

  async function handleSendTest() {
    setTesting(true);
    setTestResult(null);
    setStatusMessage(null);

    const target = (testRecipient || splitEmails(toEmailsText)[0] || fromEmail || username).trim();
    if (!target) {
      setTestResult({
        type: "error",
        text: "Enter a Test Recipient Email (or Notification Recipient) first.",
      });
      setTesting(false);
      return;
    }

    try {
      const res = await fetch("/api/admin/smtp/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetEmail: target,
          config: buildPayload(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "SMTP verification failed");
      }
      setTestResult({
        type: "success",
        text: data.message || `Test email delivered to ${target}.`,
      });
    } catch (err) {
      setTestResult({
        type: "error",
        text: err instanceof Error ? err.message : "Could not verify SMTP connection.",
      });
    } finally {
      setTesting(false);
    }
  }

  function handlePresetClick(preset: ProviderPreset) {
    if (preset.host) setHost(preset.host);
    setPort(preset.port);
    setSecure(preset.secure);
    setPresetHint(preset.hint);
  }

  if (loading) {
    return <CardSkeleton />;
  }

  const badgeVariant = enabled ? "success" : "neutral";
  const badgeLabel = enabled
    ? source === "env"
      ? "Active (Env Fallback)"
      : "Active (Admin SMTP)"
    : "Disabled (Leads Hub Only)";

  return (
    <form onSubmit={handleSave} style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      <div className="admin-card">
        {/* Header Row */}
        <div
          className="admin-card-header"
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            flexWrap: "wrap",
            gap: "12px",
          }}
        >
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
              <h2 className="admin-card-title" style={{ margin: 0 }}>
                SMTP &amp; lead email alerts
              </h2>
              <AdminBadge variant={badgeVariant}>{badgeLabel}</AdminBadge>
            </div>
            <p className="admin-card-desc" style={{ marginTop: "6px" }}>
              Optional mail delivery on new enquiries. When disabled or unconfigured, enquiries still save reliably to your Admin Leads Hub without delay.
            </p>
          </div>

          <label
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "10px",
              padding: "8px 14px",
              borderRadius: "8px",
              border: "1px solid var(--admin-border)",
              background: "var(--admin-bg-card-subtle)",
              cursor: "pointer",
              fontSize: "13px",
              fontWeight: 600,
              color: "var(--admin-text-main)",
            }}
          >
            <input
              type="checkbox"
              checked={enabled}
              onChange={(e) => setEnabled(e.target.checked)}
              style={{ width: "16px", height: "16px", accentColor: "var(--gold-dark)" }}
            />
            <span>Enable Email Alerts on New Leads</span>
          </label>
        </div>

        {/* Provider Quick Presets */}
        <div style={{ marginBottom: "20px" }}>
          <div style={{ fontSize: "12px", fontWeight: 600, color: "var(--admin-text-muted)", marginBottom: "8px" }}>
            Quick Server Presets
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
            {PROVIDER_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                className="btn-secondary"
                style={{ fontSize: "12px", padding: "6px 12px" }}
                onClick={() => handlePresetClick(preset)}
              >
                {preset.label}
              </button>
            ))}
          </div>
          {presetHint && (
            <div className="form-help" style={{ marginTop: "8px", color: "var(--admin-text-main)" }}>
              💡 {presetHint}
            </div>
          )}
        </div>

        {/* Server Connection Grid */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 240px), 1fr))",
            gap: "16px",
          }}
        >
          <div className="form-row" style={{ marginBottom: 0 }}>
            <label className="form-label" htmlFor="smtp-host">SMTP Host</label>
            <input
              id="smtp-host"
              type="text"
              className="form-control"
              value={host}
              onChange={(e) => setHost(e.target.value)}
              placeholder="e.g. smtp.gmail.com"
            />
          </div>

          <div className="form-row" style={{ marginBottom: 0 }}>
            <label className="form-label" htmlFor="smtp-port">SMTP Port</label>
            <input
              id="smtp-port"
              type="number"
              min={1}
              max={65535}
              className="form-control"
              value={port}
              onChange={(e) => {
                const nextPort = parseInt(e.target.value || "587", 10);
                setPort(nextPort);
                if (nextPort === 465) setSecure(true);
                if (nextPort === 587) setSecure(false);
              }}
              placeholder="587"
            />
          </div>

          <div className="form-row" style={{ marginBottom: 0 }}>
            <label className="form-label" htmlFor="smtp-secure">Transport Encryption</label>
            <select
              id="smtp-secure"
              className="form-control"
              value={secure ? "ssl" : "starttls"}
              onChange={(e) => setSecure(e.target.value === "ssl")}
            >
              <option value="starttls">STARTTLS / Standard (Port 587 / 2525)</option>
              <option value="ssl">Implicit SSL / TLS (Port 465)</option>
            </select>
          </div>
        </div>

        {/* Auth Credentials */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 260px), 1fr))",
            gap: "16px",
            marginTop: "16px",
          }}
        >
          <div className="form-row" style={{ marginBottom: 0 }}>
            <label className="form-label" htmlFor="smtp-user">SMTP Username / Login Email</label>
            <input
              id="smtp-user"
              type="text"
              className="form-control"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="e.g. alerts@yourdomain.com"
              autoComplete="off"
            />
          </div>

          <div className="form-row" style={{ marginBottom: 0 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
              <label className="form-label" htmlFor="smtp-pass" style={{ marginBottom: 0 }}>
                SMTP Password / App Password
              </label>
              {hasPassword && (
                <span style={{ fontSize: "11px", fontWeight: 600, color: "var(--success-ink)" }}>
                  ● Encrypted Secret Saved
                </span>
              )}
            </div>
            <div style={{ display: "flex", gap: "8px", marginTop: "6px" }}>
              <input
                id="smtp-pass"
                type={showPassword ? "text" : "password"}
                className="form-control"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (e.target.value) setClearPassword(false);
                }}
                placeholder={
                  hasPassword && !clearPassword
                    ? "•••••••••••• (Leave blank to keep saved)"
                    : "Enter SMTP password or app password"
                }
                autoComplete="new-password"
              />
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setShowPassword((prev) => !prev)}
                style={{ padding: "0 12px", fontSize: "12px", flexShrink: 0 }}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
            {hasPassword && (
              <label style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "11.5px", color: "var(--admin-text-muted)", marginTop: "6px", cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={clearPassword}
                  onChange={(e) => {
                    setClearPassword(e.target.checked);
                    if (e.target.checked) setPassword("");
                  }}
                />
                <span>Clear existing saved password on save</span>
              </label>
            )}
          </div>
        </div>

        {/* Sender & Recipient Routing */}
        <div
          style={{
            borderTop: "1px solid var(--admin-border)",
            marginTop: "22px",
            paddingTop: "20px",
          }}
        >
          <h3 style={{ fontSize: "14px", fontWeight: 700, color: "var(--admin-text-main)", margin: "0 0 14px" }}>
            Sender &amp; Recipient Routing
          </h3>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 240px), 1fr))",
              gap: "16px",
            }}
          >
            <div className="form-row" style={{ marginBottom: 0 }}>
              <label className="form-label" htmlFor="smtp-from-name">Sender Display Name</label>
              <input
                id="smtp-from-name"
                type="text"
                className="form-control"
                value={fromName}
                onChange={(e) => setFromName(e.target.value)}
                placeholder="MAAS Industrial Ventures"
              />
            </div>

            <div className="form-row" style={{ marginBottom: 0 }}>
              <label className="form-label" htmlFor="smtp-from-email">Sender From Email</label>
              <input
                id="smtp-from-email"
                type="email"
                className="form-control"
                value={fromEmail}
                onChange={(e) => setFromEmail(e.target.value)}
                placeholder="Defaults to SMTP Username if valid email"
              />
            </div>

            <div className="form-row" style={{ marginBottom: 0 }}>
              <label className="form-label" htmlFor="smtp-subject-prefix">Subject Line Prefix</label>
              <input
                id="smtp-subject-prefix"
                type="text"
                className="form-control"
                value={subjectPrefix}
                onChange={(e) => setSubjectPrefix(e.target.value)}
                placeholder="[New Lead]"
              />
            </div>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 280px), 1fr))",
              gap: "16px",
              marginTop: "16px",
            }}
          >
            <div className="form-row" style={{ marginBottom: 0 }}>
              <label className="form-label" htmlFor="smtp-to">Lead Alert Recipient Emails (To)</label>
              <input
                id="smtp-to"
                type="text"
                className="form-control"
                value={toEmailsText}
                onChange={(e) => setToEmailsText(e.target.value)}
                placeholder="sales@company.com, director@company.com"
              />
              <div className="form-help">Comma-separated list of team inboxes to notify on every enquiry.</div>
            </div>

            <div className="form-row" style={{ marginBottom: 0 }}>
              <label className="form-label" htmlFor="smtp-cc">CC Recipients (Optional)</label>
              <input
                id="smtp-cc"
                type="text"
                className="form-control"
                value={ccEmailsText}
                onChange={(e) => setCcEmailsText(e.target.value)}
                placeholder="manager@company.com"
              />
              <div className="form-help">Optional secondary recipients copied on lead alert emails.</div>
            </div>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: "18px", marginTop: "16px" }}>
            <label style={{ display: "inline-flex", alignItems: "center", gap: "8px", fontSize: "13px", color: "var(--admin-text-main)", cursor: "pointer" }}>
              <input
                type="checkbox"
                checked={replyToEnquirer}
                onChange={(e) => setReplyToEnquirer(e.target.checked)}
              />
              <span>Set <code>Reply-To</code> header to the buyer&apos;s email address</span>
            </label>

            <label style={{ display: "inline-flex", alignItems: "center", gap: "8px", fontSize: "13px", color: "var(--admin-text-main)", cursor: "pointer" }}>
              <input
                type="checkbox"
                checked={sendAutoAck}
                onChange={(e) => setSendAutoAck(e.target.checked)}
              />
              <span>Send polite confirmation receipt to buyer upon enquiry</span>
            </label>
          </div>
        </div>

        {/* Save Bar */}
        <div
          style={{
            marginTop: "22px",
            paddingTop: "18px",
            borderTop: "1px solid var(--admin-border)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "12px",
          }}
        >
          <div style={{ fontSize: "12px", color: "var(--admin-text-muted)" }}>
            {updatedAt ? `Last updated: ${new Date(updatedAt).toLocaleString()}` : "Encrypted with AES-256-GCM; password is never exposed in public HTML or GET responses."}
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
            {statusMessage && (
              <span
                role={statusMessage.type === "error" ? "alert" : "status"}
                className={statusMessage.type === "error" ? "admin-save-error" : "admin-save-success"}
              >
                {statusMessage.text}
              </span>
            )}
            <button type="submit" className="btn-gold" disabled={saving}>
              {saving ? "Saving SMTP…" : "✓ Save SMTP Settings"}
            </button>
          </div>
        </div>
      </div>

      {/* Live Diagnostics & Test Email Panel */}
      <div className="admin-card">
        <div className="admin-card-header" style={{ marginBottom: "14px" }}>
          <h3 className="admin-card-title" style={{ fontSize: "15px", margin: 0 }}>
            Live SMTP Verification &amp; Test Email
          </h3>
          <p className="admin-card-desc" style={{ marginTop: "4px" }}>
            Verify handshake, TLS, and authentication using the values entered above before saving or after updating credentials.
          </p>
        </div>

        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", alignItems: "center" }}>
          <input
            type="email"
            className="form-control"
            style={{ flex: "1 1 240px", maxWidth: "400px" }}
            value={testRecipient}
            onChange={(e) => setTestRecipient(e.target.value)}
            placeholder="test-recipient@domain.com"
            aria-label="Test recipient email address"
          />
          <button
            type="button"
            className="btn-secondary"
            disabled={testing}
            onClick={handleSendTest}
          >
            {testing ? "Verifying & Sending…" : "✉️ Send Test Email"}
          </button>
        </div>

        {testResult && (
          <div
            role={testResult.type === "error" ? "alert" : "status"}
            style={{
              marginTop: "12px",
              padding: "10px 14px",
              borderRadius: "6px",
              fontSize: "12.5px",
              border: testResult.type === "error" ? "1px solid var(--danger-light)" : "1px solid color-mix(in srgb, var(--success) 35%, transparent)",
              background: testResult.type === "error" ? "var(--danger-surface)" : "var(--success-surface)",
              color: testResult.type === "error" ? "var(--danger-dark)" : "var(--success-ink)",
            }}
          >
            {testResult.text}
          </div>
        )}
      </div>

      <StickySaveBar
        isDirty={isDirty}
        saving={saving}
        onSave={saveChanges}
        onDiscard={handleDiscard}
        saveLabel="Save SMTP Settings"
        sectionLabel="SMTP & Email Alerts"
      />
    </form>
  );
}
