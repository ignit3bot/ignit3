import type { Context } from "grammy";
import { ignit3 } from "../services/ignit3.js";
import { errorMessage, providersPage } from "../utils/formatters.js";
import { backToMenuKeyboard, providersKeyboard } from "../utils/keyboards.js";
import { getApiKey } from "../utils/stateManager.js";
import { chatIdOf, editView, showLoading } from "./_shared.js";

const PAGE_SIZE = 5;

export async function showProviders(ctx: Context, page = 0): Promise<void> {
  const chatId = chatIdOf(ctx);
  await showLoading(ctx);
  try {
    const providers = await ignit3.providers(getApiKey(chatId));
    const total = providers.length;
    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    const safePage = Math.min(Math.max(0, page), totalPages - 1);
    await editView(
      ctx,
      providersPage(providers, safePage, PAGE_SIZE, total),
      providersKeyboard(safePage, totalPages),
    );
  } catch (err) {
    await editView(ctx, errorMessage(err), backToMenuKeyboard());
  }
}
