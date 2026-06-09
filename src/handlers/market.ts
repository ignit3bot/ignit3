import type { Context } from "grammy";
import { ignit3 } from "../services/ignit3.js";
import { errorMessage, market as fmtMarket } from "../utils/formatters.js";
import { backToMenuKeyboard, refreshKeyboard } from "../utils/keyboards.js";
import { getApiKey } from "../utils/stateManager.js";
import { chatIdOf, editView, showLoading } from "./_shared.js";

export async function showMarket(ctx: Context): Promise<void> {
  const chatId = chatIdOf(ctx);
  await showLoading(ctx);
  try {
    const data = await ignit3.market(getApiKey(chatId));
    await editView(ctx, fmtMarket(data), refreshKeyboard("market"));
  } catch (err) {
    await editView(ctx, errorMessage(err), backToMenuKeyboard());
  }
}
