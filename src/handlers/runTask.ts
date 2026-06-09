import type { Context } from "grammy";
import { ignit3 } from "../services/ignit3.js";
import { errorMessage, submitted } from "../utils/formatters.js";
import {
  jobResultKeyboard,
  unitsKeyboard,
  backToMenuKeyboard,
} from "../utils/keyboards.js";
import {
  clearFlow,
  getApiKey,
  getLastQuote,
  getState,
  setData,
  setFlow,
  setStep,
} from "../utils/stateManager.js";
import { watchJob } from "../services/notifications.js";
import { chatIdOf, editView, send, showLoading } from "./_shared.js";

export async function startRunTask(ctx: Context): Promise<void> {
  const chatId = chatIdOf(ctx);
  setFlow(chatId, "run_task", "awaiting_task");
  await editView(
    ctx,
    "⚡ <b>Run Task</b>\n\nEnter task name (e.g. <code>stable-diffusion-xl</code>, <code>llama-70b</code>):",
    backToMenuKeyboard(),
  );
}

/** Handles the text step of the Run Task flow. Returns true if consumed. */
export async function handleRunTaskText(ctx: Context, text: string): Promise<void> {
  const chatId = chatIdOf(ctx);
  setData(chatId, "task", text.trim());
  setStep(chatId, "awaiting_units");
  await send(
    ctx,
    `🏷 Task: <code>${text.trim()}</code>\n\nHow many GPU units?`,
    unitsKeyboard("run"),
  );
}

export async function handleRunUnits(ctx: Context, units: number): Promise<void> {
  const chatId = chatIdOf(ctx);
  const task = String(getState(chatId).data.task ?? "");
  if (!task) {
    await editView(ctx, "⚠️ Task name missing. Please start again.", backToMenuKeyboard());
    clearFlow(chatId);
    return;
  }
  await submitAndShow(ctx, task, units);
}

/** Used by the "⚡ Run This Task" button on a quote result. */
export async function runQuotedTask(ctx: Context): Promise<void> {
  const chatId = chatIdOf(ctx);
  const last = getLastQuote(chatId);
  if (!last) {
    await editView(
      ctx,
      "⚠️ That quote has expired. Please request a new one.",
      backToMenuKeyboard(),
    );
    return;
  }
  await submitAndShow(ctx, last.task, last.units);
}

async function submitAndShow(ctx: Context, task: string, units: number): Promise<void> {
  const chatId = chatIdOf(ctx);
  await showLoading(ctx, "⏳ Submitting job…");
  try {
    const job = await ignit3.submit(task, units, getApiKey(chatId));
    await editView(ctx, submitted(job), jobResultKeyboard(job.jobId));
    // Kick off background polling so the user is notified on completion/failure.
    watchJob(chatId, job.jobId, task, getApiKey(chatId));
  } catch (err) {
    await editView(ctx, errorMessage(err), backToMenuKeyboard());
  } finally {
    clearFlow(chatId);
  }
}
