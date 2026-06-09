import type { Context } from "grammy";
import { ignit3 } from "../services/ignit3.js";
import { errorMessage, gpuTable } from "../utils/formatters.js";
import { backToMenuKeyboard, refreshKeyboard } from "../utils/keyboards.js";
import { getApiKey } from "../utils/stateManager.js";
import { chatIdOf, editView, showLoading } from "./_shared.js";

export async function showGpus(ctx: Context): Promise<void> {
  const chatId = chatIdOf(ctx);
  const apiKey = getApiKey(chatId);
  await showLoading(ctx);
  try {
    const [gpus, providers] = await Promise.all([
      ignit3.gpuSpecs(apiKey),
      ignit3.providers(apiKey).catch(() => []),
    ]);
    await editView(ctx, gpuTable(gpus, providers.length), refreshKeyboard("gpus"));
  } catch (err) {
    await editView(ctx, errorMessage(err), backToMenuKeyboard());
  }
}
