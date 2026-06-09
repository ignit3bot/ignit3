import { Bot, GrammyError, HttpError, type Context } from "grammy";
import { config } from "./config.js";
import { getState } from "./utils/stateManager.js";
import { errorMessage } from "./utils/formatters.js";
import { send } from "./handlers/_shared.js";

import { handleStart, showDashboard } from "./handlers/start.js";
import {
  handleRunTaskText,
  handleRunUnits,
  runQuotedTask,
  startRunTask,
} from "./handlers/runTask.js";
import {
  handleQuoteText,
  handleQuoteUnits,
  startGetQuote,
} from "./handlers/getQuote.js";
import { showProviders } from "./handlers/providers.js";
import {
  closeSession,
  createSession,
  listSessions,
  showAgentsMenu,
  viewSession,
} from "./handlers/agents.js";
import { handleJobIdText, refreshJob, startMyJobs } from "./handlers/myJobs.js";
import { showMarket } from "./handlers/market.js";
import { handleAskBotText, startAskBot } from "./handlers/askBot.js";
import {
  handleApiKeyText,
  showSettings,
  startUpdateApiKey,
  toggleNotifications,
} from "./handlers/settings.js";
import { closeSession as closeMenu, showHelp } from "./handlers/help.js";
import {
  confirmDisconnect,
  doDisconnect,
  handleWalletAddressText,
  showWallet,
  startConnectWallet,
} from "./handlers/wallet.js";
import { showGpus } from "./handlers/gpus.js";
import { copyReferralLink, showReferral } from "./handlers/referral.js";
import {
  handleGpuText,
  handleRegionText,
  selectGpu,
  selectRegion,
  showProviderIntro,
  showProviderStatus,
  startGpuOther,
  startProviderApply,
  submitApplication,
} from "./handlers/beProvider.js";

export const bot = new Bot(config.telegramBotToken);

/** Wrap a callback handler: ack the query first, then run, swallowing errors. */
function cb(handler: (ctx: Context) => Promise<void>) {
  return async (ctx: Context) => {
    await ctx.answerCallbackQuery().catch(() => {});
    await handler(ctx);
  };
}

// ---- Slash commands --------------------------------------------------------

bot.command("start", (ctx) => handleStart(ctx, ctx.match));
bot.command("help", (ctx) => showHelp(ctx));
bot.command("market", (ctx) => showMarket(ctx));
bot.command("quote", (ctx) => startGetQuote(ctx));
bot.command("submit", (ctx) => startRunTask(ctx));
bot.command("status", (ctx) => startMyJobs(ctx));
bot.command("wallet", (ctx) => showWallet(ctx));
bot.command("gpus", (ctx) => showGpus(ctx));
bot.command("referral", (ctx) => showReferral(ctx));
bot.command("provider", (ctx) => showProviderIntro(ctx));

// ---- Navigation ------------------------------------------------------------

bot.callbackQuery("main_menu", cb((ctx) => showDashboard(ctx, true)));
bot.callbackQuery("close", cb((ctx) => closeMenu(ctx)));
bot.callbackQuery("help", cb((ctx) => showHelp(ctx)));

// ---- Run Task / Get Quote --------------------------------------------------

bot.callbackQuery("run_task", cb((ctx) => startRunTask(ctx)));
bot.callbackQuery("get_quote", cb((ctx) => startGetQuote(ctx)));
bot.callbackQuery(/^run_units:(\d+)$/, cb((ctx) => handleRunUnits(ctx, Number(ctx.match![1]))));
bot.callbackQuery(/^quote_units:(\d+)$/, cb((ctx) => handleQuoteUnits(ctx, Number(ctx.match![1]))));
bot.callbackQuery("run_quoted", cb((ctx) => runQuotedTask(ctx)));

// ---- Providers -------------------------------------------------------------

bot.callbackQuery("providers", cb((ctx) => showProviders(ctx, 0)));
bot.callbackQuery(/^providers_page:(\d+)$/, cb((ctx) => showProviders(ctx, Number(ctx.match![1]))));

// ---- Agents / Sessions -----------------------------------------------------

bot.callbackQuery("agents", cb((ctx) => showAgentsMenu(ctx)));
bot.callbackQuery("session_create", cb((ctx) => createSession(ctx)));
bot.callbackQuery("session_list", cb((ctx) => listSessions(ctx)));
bot.callbackQuery(/^session_view:(.+)$/, cb((ctx) => viewSession(ctx, ctx.match![1])));
bot.callbackQuery(/^session_close:(.+)$/, cb((ctx) => closeSession(ctx, ctx.match![1])));

// ---- Jobs ------------------------------------------------------------------

bot.callbackQuery("my_jobs", cb((ctx) => startMyJobs(ctx)));
bot.callbackQuery(/^job_status:(.+)$/, cb((ctx) => refreshJob(ctx, ctx.match![1])));

// ---- Market / Ask / Settings ----------------------------------------------

bot.callbackQuery("market", cb((ctx) => showMarket(ctx)));
bot.callbackQuery("ask_bot", cb((ctx) => startAskBot(ctx)));
bot.callbackQuery("settings", cb((ctx) => showSettings(ctx)));
bot.callbackQuery("update_api_key", cb((ctx) => startUpdateApiKey(ctx)));
bot.callbackQuery("toggle_notifications", cb((ctx) => toggleNotifications(ctx)));

// ---- Wallet ----------------------------------------------------------------

bot.callbackQuery("wallet", cb((ctx) => showWallet(ctx)));
bot.callbackQuery("wallet_connect", cb((ctx) => startConnectWallet(ctx)));
bot.callbackQuery("wallet_disconnect", cb((ctx) => confirmDisconnect(ctx)));
bot.callbackQuery("wallet_disconnect_yes", cb((ctx) => doDisconnect(ctx)));

// ---- GPUs ------------------------------------------------------------------

bot.callbackQuery("gpus", cb((ctx) => showGpus(ctx)));

// ---- Referral --------------------------------------------------------------

bot.callbackQuery("referral", cb((ctx) => showReferral(ctx)));
bot.callbackQuery("referral_copy", cb((ctx) => copyReferralLink(ctx)));

// ---- Become a Provider -----------------------------------------------------

bot.callbackQuery("be_provider", cb((ctx) => showProviderIntro(ctx)));
bot.callbackQuery("provider_apply", cb((ctx) => startProviderApply(ctx)));
bot.callbackQuery("provider_gpu_other", cb((ctx) => startGpuOther(ctx)));
bot.callbackQuery(/^provider_gpu:(.+)$/, cb((ctx) => selectGpu(ctx, ctx.match![1])));
bot.callbackQuery(/^provider_region:(.+)$/, cb((ctx) => selectRegion(ctx, ctx.match![1])));
bot.callbackQuery("provider_submit", cb((ctx) => submitApplication(ctx)));
bot.callbackQuery("provider_status", cb((ctx) => showProviderStatus(ctx)));

// Fallback for any unhandled callback (e.g. stale buttons).
bot.on("callback_query:data", async (ctx) => {
  await ctx.answerCallbackQuery({ text: "This action is no longer available." }).catch(() => {});
});

// ---- Free text → dispatch by active flow -----------------------------------

bot.on("message:text", async (ctx) => {
  const text = ctx.message.text;
  if (text.startsWith("/")) return; // unknown command; ignore
  const state = getState(ctx.chat.id);

  switch (state.flow) {
    case "run_task":
      if (state.step === "awaiting_task") return handleRunTaskText(ctx, text);
      break;
    case "get_quote":
      if (state.step === "awaiting_task") return handleQuoteText(ctx, text);
      break;
    case "my_jobs":
      if (state.step === "awaiting_job_id") return handleJobIdText(ctx, text);
      break;
    case "ask_bot":
      return handleAskBotText(ctx, text);
    case "update_api_key":
      if (state.step === "awaiting_key") return handleApiKeyText(ctx, text);
      break;
    case "connect_wallet":
      if (state.step === "awaiting_address") return handleWalletAddressText(ctx, text);
      break;
    case "provider_apply":
      if (state.step === "awaiting_gpu") return handleGpuText(ctx, text);
      if (state.step === "awaiting_region") return handleRegionText(ctx, text);
      break;
  }

  // No active flow: gently nudge to the dashboard.
  await send(
    ctx,
    "Send /start to open the Ignit3 dashboard. 🔥",
  );
});

// ---- Global error boundary -------------------------------------------------

bot.catch((err) => {
  const ctx = err.ctx;
  const e = err.error;
  if (e instanceof GrammyError) {
    console.error(`[bot] Telegram API error: ${e.description}`);
  } else if (e instanceof HttpError) {
    console.error(`[bot] Network error talking to Telegram:`, e);
  } else {
    console.error(`[bot] Handler error:`, e);
  }
  // Best-effort notify the user.
  ctx.reply?.(errorMessage(e), { parse_mode: "HTML" }).catch(() => {});
});
