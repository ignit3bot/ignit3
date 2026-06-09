import "dotenv/config";

function required(name: string): string {
  const value = process.env[name];
  if (!value || value.trim() === "") {
    throw new Error(
      `Missing required environment variable: ${name}. ` +
        `Copy .env.example to .env and fill it in.`,
    );
  }
  return value.trim();
}

function optional(name: string, fallback: string): string {
  const value = process.env[name];
  return value && value.trim() !== "" ? value.trim() : fallback;
}

export const config = {
  telegramBotToken: required("TELEGRAM_BOT_TOKEN"),
  ignit3ApiKey: optional("IGNIT3_API_KEY", "demo-key"),
  ignit3BaseUrl: optional("IGNIT3_BASE_URL", "https://api.ignit3.dev/v1"),
  coingeckoApiUrl: optional(
    "COINGECKO_API_URL",
    "https://api.coingecko.com/api/v3",
  ),
  logLevel: optional("LOG_LEVEL", "info"),
  /** When true, the bot serves built-in demo data instead of hitting the API. */
  mock: optional("IGNIT3_MOCK", "false").toLowerCase() === "true",

  /** Path to the JSON persistence file (users, wallets, referrals, prefs). */
  databasePath: optional("DATABASE_PATH", "./data/ignit3.json"),
  /** Secret used to encrypt sensitive fields (API keys, wallet addresses) at rest. */
  dbEncryptionKey: optional(
    "DB_ENCRYPTION_KEY",
    process.env.TELEGRAM_BOT_TOKEN?.trim() || "ignit3-dev-secret",
  ),

  /** Background job-notification polling. */
  jobPollIntervalMs: Number(optional("JOB_POLL_INTERVAL", "15000")),
  jobPollTimeoutMs: Number(optional("JOB_POLL_TIMEOUT", "600000")),

  /** Bot username, used to build referral deep links. */
  botUsername: optional("BOT_USERNAME", "ignit3bot"),

  links: {
    twitter: "https://twitter.com/ignit3dev",
    website: "https://ignit3.dev",
    github: "https://github.com/ignit3dev/ignit3",
    docs: "https://docs.ignit3.dev",
    support: "https://t.me/ignit3_community",
  },
} as const;

export type Config = typeof config;
