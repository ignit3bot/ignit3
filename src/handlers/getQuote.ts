import type { Context } from "grammy";
import { ignit3 } from "../services/ignit3.js";
import { errorMessage, quote as fmtQuote } from "../utils/formatters.js";
import {
  backToMenuKeyboard,
  quoteResultKeyboard,
  unitsKeyboard,
} from "../utils/keyboards.js";
import {
  clearFlow,
  getApiKey,
  getState,
  setData,
  setFlow,
  setLastQuote,
  setStep,
} from "../utils/stateManager.js";
import { chatIdOf, editView, send, showLoading } from "./_shared.js";

export async function startGetQuote(ctx: Context): Promise<void> {
  const chatId = chatIdOf(ctx);
  setFlow(chatId, "get_quote", "awaiting_task");
  await editView(
    ctx,
    "🦊 <b>Get Quote</b>\n\nEnter task name (e.g. <code>stable-diffusion-xl</code>, <code>llama-70b</code>):",
    backToMenuKeyboard(),
  );
}

export async function handleQuoteText(ctx: Context, text: string): Promise<void> {
  const chatId = chatIdOf(ctx);
  setData(chatId, "task", text.trim());
  setStep(chatId, "awaiting_units");
  await send(
    ctx,
    `🏷 Task: <code>${text.trim()}</code>\n\nHow many GPU units?`,
    unitsKeyboard("quote"),
  );
}

export async function handleQuoteUnits(ctx: Context, units: number): Promise<void> {
  const chatId = chatIdOf(ctx);
  const task = String(getState(chatId).data.task ?? "");
  if (!task) {
    await editView(ctx, "⚠️ Task name missing. Please start again.", backToMenuKeyboard());
    clearFlow(chatId);
    return;
  }
  await showLoading(ctx, "⏳ Fetching quote…");
  try {
    const q = await ignit3.quote(task, units, getApiKey(chatId));
    setLastQuote(chatId, q.task, q.units);
    await editView(ctx, fmtQuote(q), quoteResultKeyboard());
  } catch (err) {
    await editView(ctx, errorMessage(err), backToMenuKeyboard());
  } finally {
    clearFlow(chatId);
  }
}
