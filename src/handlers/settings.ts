import type { Context } from "grammy";
import { config } from "../config.js";
import { backToMenuKeyboard, settingsKeyboard } from "../utils/keyboards.js";
import { truncateAddress } from "../utils/validators.js";
import {
  clearFlow,
  getApiKey,
  setApiKey,
  setFlow,
} from "../utils/stateManager.js";
import {
  getWallet as dbGetWallet,
  notificationsEnabled,
  setApiKey as dbSetApiKey,
  setNotifications,
} from "../db/store.js";
import { chatIdOf, editView, send } from "./_shared.js";

function maskKey(key: string): string {
  if (key.length <= 4) return "****";
  return `****…${key.slice(-4)}`;
}

export async function showSettings(ctx: Context): Promise<void> {
  const chatId = chatIdOf(ctx);
  const effectiveKey = getApiKey(chatId) ?? config.ignit3ApiKey;
  const masked = effectiveKey ? maskKey(effectiveKey) : "not set";
  const source = getApiKey(chatId) ? "configured" : "default";
  const wallet = dbGetWallet(chatId);
  const notifyOn = notificationsEnabled(chatId);

  const text = [
    "⚙️ <b>Settings</b>",
    "",
    `🔑 API Key:        <code>${masked}</code> (${source})`,
    `🌐 Base URL:       <code>${config.ignit3BaseUrl}</code>`,
    `👛 Wallet:         <code>${wallet ? truncateAddress(wallet) : "not connected"}</code>`,
    `🔔 Notifications:  <code>${notifyOn ? "ON" : "OFF"}</code>`,
    config.mock ? "\n🧪 <i>Mock mode is ON — serving demo data.</i>" : "",
  ]
    .filter(Boolean)
    .join("\n");
  await editView(ctx, text, settingsKeyboard(notifyOn));
}

export async function toggleNotifications(ctx: Context): Promise<void> {
  const chatId = chatIdOf(ctx);
  setNotifications(chatId, !notificationsEnabled(chatId));
  await showSettings(ctx);
}

export async function startUpdateApiKey(ctx: Context): Promise<void> {
  const chatId = chatIdOf(ctx);
  setFlow(chatId, "update_api_key", "awaiting_key");
  await editView(
    ctx,
    "🔑 <b>Update API Key</b>\n\nSend your new Ignit3 API key in a message.\n\n<i>Tip: delete the message afterwards to keep it private.</i>",
    backToMenuKeyboard(),
  );
}

export async function handleApiKeyText(ctx: Context, text: string): Promise<void> {
  const chatId = chatIdOf(ctx);
  const key = text.trim();
  setApiKey(chatId, key);
  dbSetApiKey(chatId, key); // persisted encrypted at rest
  clearFlow(chatId);
  await send(
    ctx,
    `✅ API key updated: <code>${maskKey(key)}</code>`,
    backToMenuKeyboard(),
  );
}
