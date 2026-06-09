import type { Api } from "grammy";
import { config } from "../config.js";
import { ignit3 } from "./ignit3.js";
import { notificationsEnabled } from "../db/store.js";
import { jobCompletedNotif, jobFailedNotif } from "../utils/formatters.js";
import {
  notifyCompletedKeyboard,
  notifyFailedKeyboard,
} from "../utils/keyboards.js";

/**
 * Background job-status notifier.
 *
 * After a job is submitted, `watchJob` polls its status on an interval and
 * sends the user exactly one notification when it reaches a terminal state
 * (completed / failed). Polling stops on terminal state, on timeout, or if the
 * user has disabled notifications. Runs fully async — never blocks handlers.
 */

interface Watch {
  chatId: number;
  jobId: string;
  task: string;
  apiKey?: string;
  startedAt: number;
  timer: ReturnType<typeof setInterval>;
}

const watches = new Map<string, Watch>();
let api: Api | null = null;

export function initNotifications(botApi: Api): void {
  api = botApi;
}

export function watchJob(
  chatId: number,
  jobId: string,
  task: string,
  apiKey?: string,
): void {
  if (!api || watches.has(jobId)) return;
  if (!notificationsEnabled(chatId)) return;

  const timer = setInterval(() => {
    void poll(jobId);
  }, config.jobPollIntervalMs);
  // Don't keep the process alive solely for polling.
  if (typeof timer.unref === "function") timer.unref();

  watches.set(jobId, { chatId, jobId, task, apiKey, startedAt: Date.now(), timer });
}

function stop(jobId: string): void {
  const w = watches.get(jobId);
  if (w) {
    clearInterval(w.timer);
    watches.delete(jobId);
  }
}

async function poll(jobId: string): Promise<void> {
  const w = watches.get(jobId);
  if (!w || !api) return;

  // User turned notifications off, or we've polled too long — give up quietly.
  if (!notificationsEnabled(w.chatId)) return stop(jobId);
  if (Date.now() - w.startedAt > config.jobPollTimeoutMs) return stop(jobId);

  let job;
  try {
    job = await ignit3.jobStatus(jobId, w.apiKey);
  } catch {
    return; // transient error — try again next tick
  }

  if (job.status === "completed") {
    stop(jobId);
    await api.sendMessage(w.chatId, jobCompletedNotif(job, w.task), {
      parse_mode: "HTML",
      reply_markup: notifyCompletedKeyboard(jobId),
      link_preview_options: { is_disabled: true },
    }).catch(() => {});
  } else if (job.status === "failed") {
    stop(jobId);
    await api.sendMessage(w.chatId, jobFailedNotif(job, w.task), {
      parse_mode: "HTML",
      reply_markup: notifyFailedKeyboard(),
      link_preview_options: { is_disabled: true },
    }).catch(() => {});
  }
}
