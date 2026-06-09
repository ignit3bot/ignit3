import type { Context } from "grammy";
import { ignit3 } from "../services/ignit3.js";
import {
  code,
  errorMessage,
  providerStatus as fmtStatus,
  providerSubmitted,
} from "../utils/formatters.js";
import {
  backToMenuKeyboard,
  providerConfirmKeyboard,
  providerGpuKeyboard,
  providerIntroKeyboard,
  providerNeedWalletKeyboard,
  providerRegionKeyboard,
  providerStatusKeyboard,
  providerSubmittedKeyboard,
} from "../utils/keyboards.js";
import { truncateAddress } from "../utils/validators.js";
import {
  clearFlow,
  getApiKey,
  getState,
  setData,
  setFlow,
  setStep,
} from "../utils/stateManager.js";
import { getWallet as dbGetWallet } from "../db/store.js";
import { chatIdOf, editView, send, showLoading } from "./_shared.js";

const INTRO = [
  "🏗 <b>Become a GPU Provider</b>",
  "",
  "Rent out your idle GPU and earn SOL for every completed job. " +
    "No staking required — reputation is earned through performance.",
  "",
  "<b>Requirements:</b>",
  "• Supported GPU (RTX 4080+, A100, H100, etc.)",
  "• Stable internet connection (100+ Mbps)",
  "• Linux OS with NVIDIA drivers",
  "• Minimum 8 hours/day uptime",
].join("\n");

export async function showProviderIntro(ctx: Context): Promise<void> {
  clearFlow(chatIdOf(ctx));
  await editView(ctx, INTRO, providerIntroKeyboard());
}

/** Step 2 — ask which GPU. */
export async function startProviderApply(ctx: Context): Promise<void> {
  const chatId = chatIdOf(ctx);
  setFlow(chatId, "provider_apply", "selecting_gpu");
  await editView(ctx, "🎮 <b>Select your GPU:</b>", providerGpuKeyboard());
}

export async function selectGpu(ctx: Context, gpu: string): Promise<void> {
  const chatId = chatIdOf(ctx);
  setData(chatId, "gpu", gpu);
  setStep(chatId, "selecting_region");
  await editView(
    ctx,
    `🎮 GPU: ${code(gpu)}\n\n📍 <b>Select your region:</b>`,
    providerRegionKeyboard(),
  );
}

export async function startGpuOther(ctx: Context): Promise<void> {
  const chatId = chatIdOf(ctx);
  setStep(chatId, "awaiting_gpu");
  await editView(
    ctx,
    "🎮 <b>Type your GPU model</b> (e.g. <code>RTX 3090</code>):",
    backToMenuKeyboard(),
  );
}

export async function handleGpuText(ctx: Context, text: string): Promise<void> {
  const chatId = chatIdOf(ctx);
  setData(chatId, "gpu", text.trim());
  setStep(chatId, "selecting_region");
  await send(
    ctx,
    `🎮 GPU: ${code(text.trim())}\n\n📍 <b>Select your region:</b>`,
    providerRegionKeyboard(),
  );
}

export async function selectRegion(ctx: Context, region: string): Promise<void> {
  const chatId = chatIdOf(ctx);
  if (region === "Other") {
    setStep(chatId, "awaiting_region");
    await editView(
      ctx,
      "📍 <b>Type your region</b> (e.g. <code>Middle East</code>):",
      backToMenuKeyboard(),
    );
    return;
  }
  setData(chatId, "region", region);
  await walletCheckAndConfirm(ctx, true);
}

export async function handleRegionText(ctx: Context, text: string): Promise<void> {
  const chatId = chatIdOf(ctx);
  setData(chatId, "region", text.trim());
  await walletCheckAndConfirm(ctx, false);
}

/** Step 4 + 5 — verify a wallet is linked, then show the confirmation. */
async function walletCheckAndConfirm(ctx: Context, edit: boolean): Promise<void> {
  const chatId = chatIdOf(ctx);
  const wallet = dbGetWallet(chatId);
  const text = !wallet
    ? "⚠️ You need to connect a Solana wallet first."
    : confirmationText(
        String(getState(chatId).data.gpu ?? ""),
        String(getState(chatId).data.region ?? ""),
        wallet,
      );
  const kb = !wallet ? providerNeedWalletKeyboard() : providerConfirmKeyboard();
  if (edit) await editView(ctx, text, kb);
  else await send(ctx, text, kb);
}

function confirmationText(gpu: string, region: string, wallet: string): string {
  return [
    "📋 <b>Provider Application</b>",
    "",
    `🎮 GPU:       ${code(gpu)}`,
    `📍 Region:    ${code(region)}`,
    `👛 Wallet:    ${code(truncateAddress(wallet))}`,
    "",
    "Submit this application?",
  ].join("\n");
}

/** Step 6 — submit the application. */
export async function submitApplication(ctx: Context): Promise<void> {
  const chatId = chatIdOf(ctx);
  const { gpu, region } = getState(chatId).data as { gpu?: string; region?: string };
  if (!gpu || !region) {
    await editView(ctx, "⚠️ Application data missing. Please start again.", backToMenuKeyboard());
    clearFlow(chatId);
    return;
  }
  await showLoading(ctx, "⏳ Submitting application…");
  try {
    const app = await ignit3.applyProvider(gpu, region, getApiKey(chatId));
    await editView(ctx, providerSubmitted(app), providerSubmittedKeyboard());
  } catch (err) {
    await editView(ctx, errorMessage(err), backToMenuKeyboard());
  } finally {
    clearFlow(chatId);
  }
}

export async function showProviderStatus(ctx: Context): Promise<void> {
  const chatId = chatIdOf(ctx);
  await showLoading(ctx);
  try {
    const status = await ignit3.providerStatus(getApiKey(chatId));
    await editView(ctx, fmtStatus(status), providerStatusKeyboard());
  } catch (err) {
    await editView(ctx, errorMessage(err), backToMenuKeyboard());
  }
}
