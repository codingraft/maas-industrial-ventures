import { cacheGet, cacheSet, cacheInvalidate, CACHE_KEYS } from "./cache";
import { getDb } from "./db";
import { isMongoConfigured, getMongoDb } from "./mongodb";
import { decryptSecret, encryptSecret } from "./secretCrypto";
import { SmtpConfigInput, SmtpPublicConfig } from "./types";

export const SMTP_SETTING_KEY = "smtp_config";

export type SmtpStoredRecord = {
  enabled: boolean;
  host: string;
  port: number;
  secure: boolean;
  username: string;
  passwordEncrypted: string;
  fromName: string;
  fromEmail: string;
  toEmails: string[];
  ccEmails: string[];
  replyToEnquirer: boolean;
  sendAutoAck: boolean;
  subjectPrefix: string;
  updatedAt: string;
};

export type ResolvedSmtpConfig = {
  source: "admin" | "env";
  host: string;
  port: number;
  secure: boolean;
  username: string;
  password: string;
  fromName: string;
  fromEmail: string;
  toEmails: string[];
  ccEmails: string[];
  replyToEnquirer: boolean;
  sendAutoAck: boolean;
  subjectPrefix: string;
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmailAddress(value: string): boolean {
  return EMAIL_REGEX.test(value.trim());
}

export function normalizeEmailList(input: unknown): string[] {
  const rawItems = Array.isArray(input)
    ? input
    : typeof input === "string"
      ? input.split(/[\n,;]+/)
      : [];
  const seen = new Set<string>();
  const cleaned: string[] = [];
  for (const item of rawItems) {
    if (typeof item !== "string") continue;
    const trimmed = item.trim();
    if (!trimmed) continue;
    const lower = trimmed.toLowerCase();
    if (!seen.has(lower)) {
      seen.add(lower);
      cleaned.push(trimmed);
    }
  }
  return cleaned;
}

function emptyPublicConfig(source: SmtpPublicConfig["source"] = "none"): SmtpPublicConfig {
  return {
    enabled: false,
    host: "",
    port: 587,
    secure: false,
    username: "",
    fromName: "MAAS Industrial Ventures",
    fromEmail: "",
    toEmails: [],
    ccEmails: [],
    replyToEnquirer: true,
    sendAutoAck: false,
    subjectPrefix: "[New Lead]",
    hasPassword: false,
    source,
  };
}

function getEnvFallbackConfig(): ResolvedSmtpConfig | null {
  const host = (process.env.SMTP_HOST || "").trim();
  const toEmails = normalizeEmailList(process.env.SMTP_TO || "");
  if (!host || toEmails.length === 0) return null;

  const parsedPort = parseInt(process.env.SMTP_PORT || "587", 10);
  const port = Number.isFinite(parsedPort) && parsedPort >= 1 && parsedPort <= 65535 ? parsedPort : 587;
  const secureEnv = (process.env.SMTP_SECURE || "").trim().toLowerCase();
  const secure = secureEnv ? secureEnv === "true" || secureEnv === "1" : port === 465;
  const username = (process.env.SMTP_USER || "").trim();
  const password = process.env.SMTP_PASS || "";
  const fromEmail = (process.env.SMTP_FROM || username || toEmails[0] || "").trim();
  if (!isValidEmailAddress(fromEmail)) return null;

  return {
    source: "env",
    host,
    port,
    secure,
    username,
    password,
    fromName: (process.env.SMTP_FROM_NAME || "MAAS Industrial Ventures").trim(),
    fromEmail,
    toEmails,
    ccEmails: normalizeEmailList(process.env.SMTP_CC || ""),
    replyToEnquirer: true,
    sendAutoAck: false,
    subjectPrefix: "[New Lead]",
  };
}

export async function getStoredSmtpRecord(): Promise<SmtpStoredRecord | null> {
  const cached = cacheGet<SmtpStoredRecord | null>(CACHE_KEYS.SMTP_CONFIG);
  if (cached !== null) return cached;

  let record: SmtpStoredRecord | null = null;
  if (isMongoConfigured()) {
    const db = await getMongoDb();
    const doc = await db.collection("settings").findOne({ key: SMTP_SETTING_KEY });
    if (doc && doc.value && typeof doc.value === "object") {
      record = doc.value as SmtpStoredRecord;
    }
  } else {
    const db = getDb();
    const row = db.prepare("SELECT value FROM settings WHERE key = ?").get(SMTP_SETTING_KEY) as
      | { value: string }
      | undefined;
    if (row?.value) {
      try {
        record = JSON.parse(row.value) as SmtpStoredRecord;
      } catch {
        record = null;
      }
    }
  }

  if (record) {
    cacheSet(CACHE_KEYS.SMTP_CONFIG, record, 60000);
  }
  return record;
}

/**
 * Returns sanitized SMTP configuration for the Admin UI.
 * Never returns plaintext or encrypted passwords.
 */
export async function getSmtpPublicView(): Promise<SmtpPublicConfig> {
  const stored = await getStoredSmtpRecord();
  if (stored) {
    return {
      enabled: Boolean(stored.enabled),
      host: stored.host || "",
      port: Number(stored.port) || 587,
      secure: Boolean(stored.secure),
      username: stored.username || "",
      fromName: stored.fromName || "MAAS Industrial Ventures",
      fromEmail: stored.fromEmail || "",
      toEmails: Array.isArray(stored.toEmails) ? stored.toEmails : [],
      ccEmails: Array.isArray(stored.ccEmails) ? stored.ccEmails : [],
      replyToEnquirer: stored.replyToEnquirer !== false,
      sendAutoAck: Boolean(stored.sendAutoAck),
      subjectPrefix: stored.subjectPrefix || "[New Lead]",
      hasPassword: Boolean(stored.passwordEncrypted),
      source: "admin",
      updatedAt: stored.updatedAt,
    };
  }

  const envFallback = getEnvFallbackConfig();
  if (envFallback) {
    return {
      enabled: true,
      host: envFallback.host,
      port: envFallback.port,
      secure: envFallback.secure,
      username: envFallback.username,
      fromName: envFallback.fromName,
      fromEmail: envFallback.fromEmail,
      toEmails: envFallback.toEmails,
      ccEmails: envFallback.ccEmails,
      replyToEnquirer: envFallback.replyToEnquirer,
      sendAutoAck: envFallback.sendAutoAck,
      subjectPrefix: envFallback.subjectPrefix,
      hasPassword: Boolean(envFallback.password),
      source: "env",
    };
  }

  return emptyPublicConfig("none");
}

/**
 * Resolves active runtime SMTP credentials for server-side mail dispatch.
 * Returns null if SMTP is disabled or not yet configured.
 */
export async function resolveRuntimeSmtpConfig(): Promise<ResolvedSmtpConfig | null> {
  const stored = await getStoredSmtpRecord();
  if (stored) {
    if (!stored.enabled) return null;
    const host = (stored.host || "").trim();
    const toEmails = normalizeEmailList(stored.toEmails);
    const fromEmail = (stored.fromEmail || stored.username || "").trim();
    if (!host || toEmails.length === 0 || !isValidEmailAddress(fromEmail)) {
      return null;
    }

    let password = "";
    if (stored.passwordEncrypted) {
      password = decryptSecret(stored.passwordEncrypted);
    }

    return {
      source: "admin",
      host,
      port: Number(stored.port) || 587,
      secure: Boolean(stored.secure),
      username: (stored.username || "").trim(),
      password,
      fromName: (stored.fromName || "MAAS Industrial Ventures").trim(),
      fromEmail,
      toEmails,
      ccEmails: normalizeEmailList(stored.ccEmails),
      replyToEnquirer: stored.replyToEnquirer !== false,
      sendAutoAck: Boolean(stored.sendAutoAck),
      subjectPrefix: (stored.subjectPrefix || "[New Lead]").trim(),
    };
  }

  return getEnvFallbackConfig();
}

/**
 * Resolves a full runtime config for Admin live test requests without persisting unsaved passwords.
 */
export async function resolveCandidateTestConfig(
  candidate: SmtpConfigInput
): Promise<ResolvedSmtpConfig> {
  const stored = await getStoredSmtpRecord();
  const host = (candidate.host || "").trim();
  const port = Number(candidate.port) || 587;
  const username = (candidate.username || "").trim();
  const toEmails = normalizeEmailList(candidate.toEmails);
  const ccEmails = normalizeEmailList(candidate.ccEmails);
  const fromEmail = (candidate.fromEmail || username || toEmails[0] || "").trim();

  if (!host) throw new Error("SMTP Host is required.");
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("SMTP Port must be between 1 and 65535.");
  }
  if (!isValidEmailAddress(fromEmail)) {
    throw new Error("A valid From Email (or Username email) is required.");
  }

  let password = candidate.password || "";
  if (!password && !candidate.clearPassword && stored?.passwordEncrypted) {
    password = decryptSecret(stored.passwordEncrypted);
  } else if (!password && !candidate.clearPassword && !stored) {
    const envCfg = getEnvFallbackConfig();
    if (envCfg) password = envCfg.password;
  }

  return {
    source: "admin",
    host,
    port,
    secure: Boolean(candidate.secure),
    username,
    password,
    fromName: (candidate.fromName || "MAAS Industrial Ventures").trim(),
    fromEmail,
    toEmails,
    ccEmails,
    replyToEnquirer: candidate.replyToEnquirer !== false,
    sendAutoAck: Boolean(candidate.sendAutoAck),
    subjectPrefix: (candidate.subjectPrefix || "[New Lead]").trim(),
  };
}

export function validateSmtpInput(input: SmtpConfigInput): {
  valid: boolean;
  message?: string;
  normalized?: SmtpConfigInput;
} {
  const host = typeof input.host === "string" ? input.host.trim().slice(0, 255) : "";
  const port = Number(input.port);
  const secure = Boolean(input.secure);
  const enabled = Boolean(input.enabled);
  const username = typeof input.username === "string" ? input.username.trim().slice(0, 255) : "";
  const password = typeof input.password === "string" ? input.password.slice(0, 512) : undefined;
  const clearPassword = Boolean(input.clearPassword);
  const fromName = typeof input.fromName === "string" ? input.fromName.trim().slice(0, 120) : "MAAS Industrial Ventures";
  const fromEmail = typeof input.fromEmail === "string" ? input.fromEmail.trim().slice(0, 254) : "";
  const toEmails = normalizeEmailList(input.toEmails);
  const ccEmails = normalizeEmailList(input.ccEmails);
  const replyToEnquirer = input.replyToEnquirer !== false;
  const sendAutoAck = Boolean(input.sendAutoAck);
  const subjectPrefix =
    typeof input.subjectPrefix === "string" && input.subjectPrefix.trim()
      ? input.subjectPrefix.trim().slice(0, 80)
      : "[New Lead]";

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    return { valid: false, message: "SMTP port must be an integer between 1 and 65535." };
  }
  if (host && /[\s\r\n/\\]/.test(host)) {
    return { valid: false, message: "SMTP host contains invalid characters." };
  }
  if (fromEmail && !isValidEmailAddress(fromEmail)) {
    return { valid: false, message: "From Email is not a valid email address." };
  }
  for (const addr of toEmails) {
    if (!isValidEmailAddress(addr)) {
      return { valid: false, message: `Invalid recipient email address: ${addr}` };
    }
  }
  for (const addr of ccEmails) {
    if (!isValidEmailAddress(addr)) {
      return { valid: false, message: `Invalid CC email address: ${addr}` };
    }
  }

  if (enabled) {
    if (!host) {
      return { valid: false, message: "SMTP Host is required when email notifications are enabled." };
    }
    const resolvedFrom = fromEmail || username;
    if (!resolvedFrom || !isValidEmailAddress(resolvedFrom)) {
      return {
        valid: false,
        message: "Provide a valid Sender From Email (or email-formatted Username) when enabling alerts.",
      };
    }
    if (toEmails.length === 0) {
      return { valid: false, message: "At least one Notification Recipient email is required when enabled." };
    }
  }

  return {
    valid: true,
    normalized: {
      enabled,
      host,
      port,
      secure,
      username,
      password,
      clearPassword,
      fromName: fromName || "MAAS Industrial Ventures",
      fromEmail: fromEmail || (isValidEmailAddress(username) ? username : ""),
      toEmails,
      ccEmails,
      replyToEnquirer,
      sendAutoAck,
      subjectPrefix,
    },
  };
}

/**
 * Persists encrypted SMTP configuration in isolated storage.
 */
export async function saveSmtpConfig(input: SmtpConfigInput): Promise<SmtpPublicConfig> {
  const existing = await getStoredSmtpRecord();

  let passwordEncrypted = existing?.passwordEncrypted || "";
  if (input.clearPassword) {
    passwordEncrypted = "";
  } else if (typeof input.password === "string" && input.password.length > 0) {
    passwordEncrypted = encryptSecret(input.password);
  }

  const record: SmtpStoredRecord = {
    enabled: Boolean(input.enabled),
    host: input.host.trim(),
    port: Number(input.port) || 587,
    secure: Boolean(input.secure),
    username: input.username.trim(),
    passwordEncrypted,
    fromName: input.fromName.trim() || "MAAS Industrial Ventures",
    fromEmail: input.fromEmail.trim(),
    toEmails: normalizeEmailList(input.toEmails),
    ccEmails: normalizeEmailList(input.ccEmails),
    replyToEnquirer: input.replyToEnquirer !== false,
    sendAutoAck: Boolean(input.sendAutoAck),
    subjectPrefix: input.subjectPrefix.trim() || "[New Lead]",
    updatedAt: new Date().toISOString(),
  };

  cacheInvalidate(CACHE_KEYS.SMTP_CONFIG);

  if (isMongoConfigured()) {
    const db = await getMongoDb();
    await db.collection("settings").updateOne(
      { key: SMTP_SETTING_KEY },
      { $set: { key: SMTP_SETTING_KEY, value: record, updated_at: new Date() } },
      { upsert: true }
    );
  } else {
    const db = getDb();
    db.prepare(`
      INSERT INTO settings (key, value) VALUES (?, ?)
      ON CONFLICT(key) DO UPDATE SET value = excluded.value
    `).run(SMTP_SETTING_KEY, JSON.stringify(record));
  }

  cacheInvalidate(CACHE_KEYS.SMTP_CONFIG);
  return getSmtpPublicView();
}
