import type { Context } from "grammy";
import { config } from "../config.js";
import { backToMenuKeyboard } from "../utils/keyboards.js";
import { editView } from "./_shared.js";

export async function showHelp(ctx: Context): Promise<void> {
  const text = [
    "ℹ️ <b>Ignit3 Help</b>",
    "",
    "🔥 Ignit3 is a decentralized GPU compute platform built on Solana.",
    "",
    "<b>Commands:</b>",
    "/start    — Open main dashboard",
    "/quote    — Quick price quote",
    "/submit   — Submit a compute task",
    "/status   — Check job status",
    "/market   — View market data",
    "/wallet   — Connect Solana wallet",
    "/gpus     — Supported GPU models",
    "/referral — Your referral link & stats",
    "/provider — Become a GPU provider",
    "/help     — Show this help",
    "",
    "<b>Links:</b>",
    `📖 Docs: ${config.links.docs}`,
    `💬 Support: ${config.links.support}`,
    `🐦 Twitter: ${config.links.twitter}`,
  ].join("\n");
  await editView(ctx, text, backToMenuKeyboard());
}

export async function closeSession(ctx: Context): Promise<void> {
  await editView(ctx, "👋 Session closed. Send /start to open a new one.");
}
