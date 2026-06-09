import type { Context } from "grammy";
import { ignit3 } from "../services/ignit3.js";
import { errorMessage, referral as fmtReferral } from "../utils/formatters.js";
import { backToMenuKeyboard, referralKeyboard } from "../utils/keyboards.js";
import { getApiKey } from "../utils/stateManager.js";
import { chatIdOf, editView, send, showLoading } from "./_shared.js";

export async function showReferral(ctx: Context): Promise<void> {
  const chatId = chatIdOf(ctx);
  await showLoading(ctx);
  try {
    const info = await ignit3.getReferral(getApiKey(chatId));
    await editView(ctx, fmtReferral(info), referralKeyboard(info.link));
  } catch (err) {
    await editView(ctx, errorMessage(err), backToMenuKeyboard());
  }
}

/** Sends the referral link as a standalone message so it's easy to copy. */
export async function copyReferralLink(ctx: Context): Promise<void> {
  const chatId = chatIdOf(ctx);
  try {
    const info = await ignit3.getReferral(getApiKey(chatId));
    await send(ctx, `<code>${info.link}</code>\n\n<i>Tap to copy.</i>`);
  } catch (err) {
    await send(ctx, errorMessage(err));
  }
}
