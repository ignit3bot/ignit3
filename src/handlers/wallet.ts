import type { Context } from "grammy";
import { ignit3 } from "../services/ignit3.js";
import { errorMessage, walletIntro, wallet as fmtWallet } from "../utils/formatters.js";
import {
  backToMenuKeyboard,
  walletConnectKeyboard,
  walletConnectedKeyboard,
  walletDisconnectConfirmKeyboard,
} from "../utils/keyboards.js";
import { isValidSolanaAddress, truncateAddress } from "../utils/validators.js";
import { clearFlow, getApiKey, setFlow } from "../utils/stateManager.js";
import {
  getWallet as dbGetWallet,
  removeWallet as dbRemoveWallet,
  setWallet as dbSetWallet,
} from "../db/store.js";
import { chatIdOf, editView, send, showLoading } from "./_shared.js";

/** Wallet menu: shows linked wallet info if connected, else a connect prompt. */
export async function showWallet(ctx: Context): Promise<void> {
  const chatId = chatIdOf(ctx);
  clearFlow(chatId);
  if (!dbGetWallet(chatId)) {
    await editView(ctx, walletIntro(), walletConnectKeyboard());
    return;
  }
  await showLoading(ctx);
  try {
    const info = await ignit3.getWallet(getApiKey(chatId));
    await editView(ctx, fmtWallet(info), walletConnectedKeyboard());
  } catch (err) {
    await editView(ctx, errorMessage(err), backToMenuKeyboard());
  }
}

export async function startConnectWallet(ctx: Context): Promise<void> {
  const chatId = chatIdOf(ctx);
  setFlow(chatId, "connect_wallet", "awaiting_address");
  await editView(
    ctx,
    "👛 <b>Connect Wallet</b>\n\nSend your Solana wallet address (base58):",
    backToMenuKeyboard(),
  );
}

export async function handleWalletAddressText(ctx: Context, text: string): Promise<void> {
  const chatId = chatIdOf(ctx);
  const address = text.trim();
  if (!isValidSolanaAddress(address)) {
    await send(
      ctx,
      "❌ Invalid Solana address. Please check and try again.",
      backToMenuKeyboard(),
    );
    return; // stay in flow so the user can retry
  }
  try {
    const info = await ignit3.linkWallet(address, getApiKey(chatId));
    dbSetWallet(chatId, address);
    clearFlow(chatId);
    await send(ctx, fmtWallet(info), walletConnectedKeyboard());
  } catch (err) {
    clearFlow(chatId);
    await send(ctx, errorMessage(err), backToMenuKeyboard());
  }
}

export async function confirmDisconnect(ctx: Context): Promise<void> {
  const chatId = chatIdOf(ctx);
  const addr = dbGetWallet(chatId);
  if (!addr) {
    await showWallet(ctx);
    return;
  }
  await editView(
    ctx,
    `⚠️ Disconnect wallet <code>${truncateAddress(addr)}</code>?`,
    walletDisconnectConfirmKeyboard(),
  );
}

export async function doDisconnect(ctx: Context): Promise<void> {
  const chatId = chatIdOf(ctx);
  await showLoading(ctx, "⏳ Disconnecting…");
  try {
    await ignit3.unlinkWallet(getApiKey(chatId));
    dbRemoveWallet(chatId);
    await editView(ctx, "✅ Wallet disconnected.", walletConnectKeyboard());
  } catch (err) {
    await editView(ctx, errorMessage(err), backToMenuKeyboard());
  }
}
