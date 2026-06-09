import { InlineKeyboard } from "grammy";
import { config } from "../config.js";

/** Main dashboard keyboard: 2-column action grid + URL row. */
export function mainMenuKeyboard(): InlineKeyboard {
  return new InlineKeyboard()
    .text("⚡ Run Task", "run_task")
    .text("🦊 Get Quote", "get_quote")
    .row()
    .text("🖥 Providers", "providers")
    .text("🤖 Agents", "agents")
    .row()
    .text("📁 My Jobs", "my_jobs")
    .text("📊 Market", "market")
    .row()
    .text("👛 Wallet", "wallet")
    .text("🎮 GPUs", "gpus")
    .row()
    .text("🔗 Referral", "referral")
    .text("🏗 Be Provider", "be_provider")
    .row()
    .text("💬 Ask Bot", "ask_bot")
    .text("⚙️ Settings", "settings")
    .row()
    .text("ℹ️ Help", "help")
    .text("❌ Close", "close")
    .row()
    .url("𝕏 Twitter ↗", config.links.twitter)
    .url("🌐 Website ↗", config.links.website)
    .url("📦 GitHub ↗", config.links.github);
}

/** Single "🏠 Main Menu" button. */
export function backToMenuKeyboard(): InlineKeyboard {
  return new InlineKeyboard().text("🏠 Main Menu", "main_menu");
}

/** GPU unit chooser used by Run Task / Get Quote flows. */
export function unitsKeyboard(prefix: "run" | "quote"): InlineKeyboard {
  return new InlineKeyboard()
    .text("1", `${prefix}_units:1`)
    .text("2", `${prefix}_units:2`)
    .text("4", `${prefix}_units:4`)
    .text("8", `${prefix}_units:8`);
}

export function jobResultKeyboard(jobId: string): InlineKeyboard {
  return new InlineKeyboard()
    .text("🔄 Check Status", `job_status:${jobId}`)
    .text("🏠 Main Menu", "main_menu");
}

/** Keyboard on a "Job Completed" notification. */
export function notifyCompletedKeyboard(jobId: string): InlineKeyboard {
  return new InlineKeyboard()
    .text("📥 Download Result", `job_status:${jobId}`)
    .text("🏠 Main Menu", "main_menu");
}

/** Keyboard on a "Job Failed" notification. */
export function notifyFailedKeyboard(): InlineKeyboard {
  return new InlineKeyboard()
    .text("🔄 Retry Task", "run_task")
    .text("🏠 Main Menu", "main_menu");
}

export function quoteResultKeyboard(): InlineKeyboard {
  return new InlineKeyboard()
    .text("⚡ Run This Task", "run_quoted")
    .text("🏠 Main Menu", "main_menu");
}

export function refreshKeyboard(action: string): InlineKeyboard {
  return new InlineKeyboard()
    .text("🔄 Refresh", action)
    .text("🏠 Main Menu", "main_menu");
}

/** Providers pagination controls. */
export function providersKeyboard(
  page: number,
  totalPages: number,
): InlineKeyboard {
  const kb = new InlineKeyboard();
  const nav: boolean[] = [];
  if (page > 0) {
    kb.text("◀ Prev", `providers_page:${page - 1}`);
    nav.push(true);
  }
  if (page < totalPages - 1) {
    kb.text("Next ▶", `providers_page:${page + 1}`);
    nav.push(true);
  }
  if (nav.length) kb.row();
  kb.text("🔄 Refresh", `providers_page:${page}`)
    .text("🏠 Main Menu", "main_menu");
  return kb;
}

export function agentsMenuKeyboard(): InlineKeyboard {
  return new InlineKeyboard()
    .text("➕ Create Session", "session_create")
    .text("📋 List Sessions", "session_list")
    .row()
    .text("🏠 Main Menu", "main_menu");
}

export function sessionDetailKeyboard(sessionId: string): InlineKeyboard {
  return new InlineKeyboard()
    .text("❌ Close Session", `session_close:${sessionId}`)
    .row()
    .text("◀ Back", "session_list")
    .text("🏠 Main Menu", "main_menu");
}

export function settingsKeyboard(notificationsOn: boolean): InlineKeyboard {
  return new InlineKeyboard()
    .text("🔑 Update API Key", "update_api_key")
    .text(`🔔 Notifications: ${notificationsOn ? "ON" : "OFF"}`, "toggle_notifications")
    .row()
    .text("👛 Manage Wallet", "wallet")
    .text("🏠 Main Menu", "main_menu");
}

// ---- Wallet ----------------------------------------------------------------

export function walletConnectKeyboard(): InlineKeyboard {
  return new InlineKeyboard()
    .text("🔗 Connect Wallet", "wallet_connect")
    .text("🏠 Main Menu", "main_menu");
}

export function walletConnectedKeyboard(): InlineKeyboard {
  return new InlineKeyboard()
    .text("🔄 Refresh", "wallet")
    .text("❌ Disconnect", "wallet_disconnect")
    .row()
    .text("🏠 Main Menu", "main_menu");
}

export function walletDisconnectConfirmKeyboard(): InlineKeyboard {
  return new InlineKeyboard()
    .text("✅ Yes, disconnect", "wallet_disconnect_yes")
    .text("❌ Cancel", "wallet");
}

// ---- Referral --------------------------------------------------------------

export function referralKeyboard(link: string): InlineKeyboard {
  const shareText = `🔥 Join Ignit3 — Decentralized GPU Compute on Solana!\nUse my referral: ${link}`;
  return new InlineKeyboard()
    .text("📋 Copy Link", "referral_copy")
    .switchInline("📤 Share", shareText)
    .row()
    .text("🏠 Main Menu", "main_menu");
}

// ---- Become a Provider -----------------------------------------------------

export function providerIntroKeyboard(): InlineKeyboard {
  return new InlineKeyboard()
    .text("🚀 Start Application", "provider_apply")
    .row()
    .text("🎮 View Supported GPUs", "gpus")
    .row()
    .text("🏠 Main Menu", "main_menu");
}

const PROVIDER_GPUS = [
  "RTX 4080", "RTX 4090", "RTX 5090",
  "A100", "H100", "H200",
  "L40S", "A6000", "MI300X",
];

export function providerGpuKeyboard(): InlineKeyboard {
  const kb = new InlineKeyboard();
  PROVIDER_GPUS.forEach((gpu, i) => {
    kb.text(gpu, `provider_gpu:${gpu}`);
    if ((i + 1) % 3 === 0) kb.row();
  });
  kb.row().text("Other → type manually", "provider_gpu_other");
  kb.row().text("🏠 Main Menu", "main_menu");
  return kb;
}

const PROVIDER_REGIONS: Array<[string, string]> = [
  ["🇺🇸 US East", "US East"],
  ["🇺🇸 US West", "US West"],
  ["🇪🇺 EU West", "EU West"],
  ["🇪🇺 EU Central", "EU Central"],
  ["🇸🇬 Asia SE", "Asia SE"],
  ["🇯🇵 Asia NE", "Asia NE"],
];

export function providerRegionKeyboard(): InlineKeyboard {
  const kb = new InlineKeyboard();
  PROVIDER_REGIONS.forEach(([label, value], i) => {
    kb.text(label, `provider_region:${value}`);
    if ((i + 1) % 2 === 0) kb.row();
  });
  kb.text("🌍 Other", "provider_region:Other").row();
  kb.text("🏠 Main Menu", "main_menu");
  return kb;
}

export function providerConfirmKeyboard(): InlineKeyboard {
  return new InlineKeyboard()
    .text("✅ Submit", "provider_submit")
    .text("❌ Cancel", "main_menu");
}

export function providerNeedWalletKeyboard(): InlineKeyboard {
  return new InlineKeyboard()
    .text("👛 Connect Wallet", "wallet")
    .row()
    .text("🏠 Main Menu", "main_menu");
}

export function providerSubmittedKeyboard(): InlineKeyboard {
  return new InlineKeyboard()
    .text("📋 Check Status", "provider_status")
    .text("🏠 Main Menu", "main_menu");
}

export function providerStatusKeyboard(): InlineKeyboard {
  return new InlineKeyboard()
    .text("🔄 Refresh", "provider_status")
    .text("🏠 Main Menu", "main_menu");
}
