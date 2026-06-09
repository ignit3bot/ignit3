import type { Context } from "grammy";
import { ignit3 } from "../services/ignit3.js";
import { errorMessage, jobStatus as fmtJob } from "../utils/formatters.js";
import { backToMenuKeyboard, jobResultKeyboard } from "../utils/keyboards.js";
import { clearFlow, getApiKey, setFlow } from "../utils/stateManager.js";
import { chatIdOf, editView, showLoading } from "./_shared.js";

export async function startMyJobs(ctx: Context): Promise<void> {
  const chatId = chatIdOf(ctx);
  setFlow(chatId, "my_jobs", "awaiting_job_id");
  await editView(
    ctx,
    "📁 <b>My Jobs</b>\n\nEnter a Job ID (e.g. <code>job_abc123</code>):",
    backToMenuKeyboard(),
  );
}

/** Text step: user typed a Job ID. */
export async function handleJobIdText(ctx: Context, text: string): Promise<void> {
  const chatId = chatIdOf(ctx);
  clearFlow(chatId);
  await lookupJob(ctx, text.trim(), false);
}

/** Callback: refresh an already-shown job. */
export async function refreshJob(ctx: Context, jobId: string): Promise<void> {
  await lookupJob(ctx, jobId, true);
}

async function lookupJob(ctx: Context, jobId: string, edit: boolean): Promise<void> {
  const chatId = chatIdOf(ctx);
  if (edit) await showLoading(ctx);
  try {
    const job = await ignit3.jobStatus(jobId, getApiKey(chatId));
    await editView(ctx, fmtJob(job), jobResultKeyboard(job.jobId));
  } catch (err) {
    await editView(ctx, errorMessage(err), backToMenuKeyboard());
  }
}
