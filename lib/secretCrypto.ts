import crypto from "node:crypto";

const SECRET_PREFIX = "v1:";

function deriveEncryptionKey(): Buffer {
  const material = process.env.SMTP_ENCRYPTION_KEY || process.env.ADMIN_SECRET;
  if (!material) {
    throw new Error("Server signing secret (ADMIN_SECRET or SMTP_ENCRYPTION_KEY) is not configured.");
  }
  return crypto.createHash("sha256").update(`maas-smtp:${material}`).digest();
}

/**
 * Encrypts sensitive credential strings at rest using AES-256-GCM.
 */
export function encryptSecret(plaintext: string): string {
  if (!plaintext) return "";
  const key = deriveEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `${SECRET_PREFIX}${iv.toString("base64")}:${authTag.toString("base64")}:${encrypted.toString("base64")}`;
}

/**
 * Decrypts AES-256-GCM credential payloads written by encryptSecret().
 */
export function decryptSecret(payload: string): string {
  if (!payload) return "";
  if (!payload.startsWith(SECRET_PREFIX)) {
    throw new Error("Unsupported encrypted secret format.");
  }
  const encoded = payload.slice(SECRET_PREFIX.length);
  const parts = encoded.split(":");
  if (parts.length !== 3) {
    throw new Error("Malformed encrypted secret payload.");
  }
  const [ivB64, tagB64, dataB64] = parts;
  const iv = Buffer.from(ivB64, "base64");
  const authTag = Buffer.from(tagB64, "base64");
  const ciphertext = Buffer.from(dataB64, "base64");

  const key = deriveEncryptionKey();
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(authTag);
  const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  return decrypted.toString("utf8");
}
