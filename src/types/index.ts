import type { Context } from "grammy";

/** Active multi-step conversation flow a user is in, if any. */
export type Flow =
  | "run_task"
  | "get_quote"
  | "my_jobs"
  | "ask_bot"
  | "update_api_key"
  | "connect_wallet"
  | "provider_apply";

export interface UserState {
  flow?: Flow;
  /** Step within the flow (flow-specific). */
  step?: string;
  /** Scratch data collected during the flow. */
  data: Record<string, unknown>;
  /** Per-user API key override (Settings → Update API Key). */
  apiKey?: string;
  /** Last quote shown, so "Run This Task" can re-submit without callback args. */
  lastQuote?: { task: string; units: number };
}

/** Bot context. Plain grammy context — state is managed externally by chatId. */
export type BotContext = Context;
