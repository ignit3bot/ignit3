import type { Context } from "grammy";
import { ignit3 } from "../services/ignit3.js";
import { getSolPrice } from "../services/solPrice.js";
import { dashboard, type DashboardStats } from "../utils/formatters.js";
import { mainMenuKeyboard } from "../utils/keyboards.js";
import { getApiKey, clearFlow, setApiKey } from "../utils/stateManager.js";
import {
  ensureUser,
  getApiKey as dbGetApiKey,
  isRegistered,
  setReferredBy,
} from "../db/store.js";
import { chatIdOf, editView, send, showLoading } from "./_shared.js";

async function buildStats(apiKey?: string): Promise<DashboardStats> {
  const [solPrice, market, providers] = await Promise.all([
    getSolPrice(),
    ignit3.market(apiKey).catch(() => null),
    ignit3.providers(apiKey).catch(() => []),
  ]);

  const totalProviders = providers.length || market?.totalProviders || 0;
  const activeProviders = providers.filter((p) => p.availableUnits > 0).length;
  const vramOnlineGb = providers.reduce((sum, p) => sum + p.availableUnits * 16, 0);
  const totalUnits = providers.reduce((sum, p) => sum + p.availableUnits, 0);
  const activeJobs = market?.activeJobs ?? 0;
  const utilization = totalUnits + activeJobs > 0
    ? (activeJobs / (totalUnits + activeJobs)) * 100
    : 0;

  return {
    solPrice,
    utilization,
    activeProviders: activeProviders || totalProviders,
    totalProviders,
    vramOnlineGb,
  };
}

/**
 * Entry point for the /start command. Handles referral deep links
 * (`/start ref_XXXXXX`), registers the user, and renders the dashboard.
 */
export async function handleStart(ctx: Context, payload?: string): Promise<void> {
  const chatId = chatIdOf(ctx);
  const wasRegistered = isRegistered(chatId);

  ensureUser(chatId);
  // Hydrate the per-user API key from persistent storage into runtime state.
  const storedKey = dbGetApiKey(chatId);
  if (storedKey && !getApiKey(chatId)) setApiKey(chatId, storedKey);

  let banner: string | undefined;
  const ref = payload?.trim();
  if (ref && ref.startsWith("ref_") && !wasRegistered) {
    const code = ref.slice("ref_".length);
    if (code && setReferredBy(chatId, code)) {
      banner =
        "🎉 <b>Welcome!</b> You were referred by a friend.\n" +
        "You both earn bonus rewards on job fees!";
    }
  }

  await showDashboard(ctx, false, banner);
}

/** Render the main dashboard. `edit` controls in-place vs. fresh message. */
export async function showDashboard(
  ctx: Context,
  edit: boolean,
  banner?: string,
): Promise<void> {
  const chatId = chatIdOf(ctx);
  clearFlow(chatId);
  if (edit) await showLoading(ctx);

  const stats = await buildStats(getApiKey(chatId));
  const text = banner ? `${banner}\n\n${dashboard(stats)}` : dashboard(stats);
  const kb = mainMenuKeyboard();

  if (edit) {
    await editView(ctx, text, kb);
  } else {
    await send(ctx, text, kb);
  }
}
