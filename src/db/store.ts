import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
  scryptSync,
} from "node:crypto";
import { config } from "../config.js";

/**
 * Lightweight persistent store backed by a single JSON file.
 *
 * Sensitive fields (API key, wallet address) are encrypted at rest with
 * AES-256-GCM. We use a JSON file rather than better-sqlite3 to avoid native
 * build steps — swap this module for SQLite/Redis to scale in production.
 */

export interface UserRecord {
  chatId: number;
  /** Per-user Ignit3 API key override (encrypted at rest). */
  apiKey?: string;
  /** Linked Solana wallet address (encrypted at rest). */
  walletAddress?: string;
  /** Referral code of the user who referred this user, if any. */
  referredBy?: string;
  /** Whether job-status notifications are enabled (default on). */
  notifications: boolean;
  registeredAt: string;
}

// ---- Encryption -----------------------------------------------------------

const KEY = scryptSync(config.dbEncryptionKey, "ignit3-store-salt", 32);
const ENC_PREFIX = "enc:";

function encrypt(plain: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", KEY, iv);
  const enc = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${ENC_PREFIX}${iv.toString("hex")}:${tag.toString("hex")}:${enc.toString("hex")}`;
}

function decrypt(value: string): string | undefined {
  if (!value.startsWith(ENC_PREFIX)) return value; // legacy/plaintext tolerance
  try {
    const [ivHex, tagHex, dataHex] = value.slice(ENC_PREFIX.length).split(":");
    const decipher = createDecipheriv("aes-256-gcm", KEY, Buffer.from(ivHex, "hex"));
    decipher.setAuthTag(Buffer.from(tagHex, "hex"));
    const dec = Buffer.concat([
      decipher.update(Buffer.from(dataHex, "hex")),
      decipher.final(),
    ]);
    return dec.toString("utf8");
  } catch {
    return undefined; // wrong key or corrupted — treat as absent
  }
}

// ---- Persistence ----------------------------------------------------------

/** Shape of the on-disk record (sensitive fields stored encrypted). */
type StoredRecord = Omit<UserRecord, "apiKey" | "walletAddress"> & {
  apiKey?: string;
  walletAddress?: string;
};

const users = new Map<number, UserRecord>();
let loaded = false;

export function initDb(): void {
  if (loaded) return;
  const path = config.databasePath;
  try {
    mkdirSync(dirname(path), { recursive: true });
    if (existsSync(path)) {
      const raw = JSON.parse(readFileSync(path, "utf8")) as StoredRecord[];
      for (const rec of raw) {
        users.set(rec.chatId, {
          ...rec,
          apiKey: rec.apiKey ? decrypt(rec.apiKey) : undefined,
          walletAddress: rec.walletAddress ? decrypt(rec.walletAddress) : undefined,
        });
      }
    }
    console.log(`💾 Store ready (${users.size} user(s)) at ${path}`);
  } catch (err) {
    console.error("Failed to initialize store:", err);
  }
  loaded = true;
}

function persist(): void {
  const path = config.databasePath;
  const serialized: StoredRecord[] = [...users.values()].map((u) => ({
    ...u,
    apiKey: u.apiKey ? encrypt(u.apiKey) : undefined,
    walletAddress: u.walletAddress ? encrypt(u.walletAddress) : undefined,
  }));
  try {
    writeFileSync(path, JSON.stringify(serialized, null, 2), "utf8");
  } catch (err) {
    console.error("Failed to persist store:", err);
  }
}

// ---- Accessors ------------------------------------------------------------

export function getUser(chatId: number): UserRecord | undefined {
  return users.get(chatId);
}

export function isRegistered(chatId: number): boolean {
  return users.has(chatId);
}

/** Create the user if absent. Returns the record. */
export function ensureUser(chatId: number): UserRecord {
  let rec = users.get(chatId);
  if (!rec) {
    rec = { chatId, notifications: true, registeredAt: new Date().toISOString() };
    users.set(chatId, rec);
    persist();
  }
  return rec;
}

function update(chatId: number, patch: Partial<UserRecord>): UserRecord {
  const rec = ensureUser(chatId);
  Object.assign(rec, patch);
  persist();
  return rec;
}

export function setApiKey(chatId: number, apiKey: string): void {
  update(chatId, { apiKey });
}

export function getApiKey(chatId: number): string | undefined {
  return users.get(chatId)?.apiKey;
}

export function setWallet(chatId: number, walletAddress: string): void {
  update(chatId, { walletAddress });
}

export function getWallet(chatId: number): string | undefined {
  return users.get(chatId)?.walletAddress;
}

export function removeWallet(chatId: number): void {
  update(chatId, { walletAddress: undefined });
}

export function setNotifications(chatId: number, enabled: boolean): void {
  update(chatId, { notifications: enabled });
}

export function notificationsEnabled(chatId: number): boolean {
  return users.get(chatId)?.notifications ?? true;
}

/** Records who referred this user — only the first time, and never self-refer. */
export function setReferredBy(chatId: number, code: string): boolean {
  const rec = users.get(chatId);
  if (rec?.referredBy) return false; // already attributed
  update(chatId, { referredBy: code });
  return true;
}
