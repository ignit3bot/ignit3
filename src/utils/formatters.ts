import type {
  AgentSession,
  GpuSpec,
  JobStatus,
  MarketData,
  Provider,
  ProviderApplication,
  ProviderStatus,
  QuoteResponse,
  ReferralInfo,
  ReputationScore,
  SubmitResponse,
  WalletInfo,
} from "../sdk/index.js";
import { truncateAddress } from "./validators.js";

const DIVIDER = "━━━━━━━━━━━━━━━━━━━━";

/** Escape text for Telegram HTML parse mode. */
export function esc(text: unknown): string {
  return String(text ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/** Wrap a value in <code> (monospace), escaping it first. */
export function code(value: unknown): string {
  return `<code>${esc(value)}</code>`;
}

export function fmtDate(iso?: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return esc(iso);
  return d.toISOString().replace("T", " ").replace(/\.\d+Z$/, " UTC");
}

function num(value: number, digits = 2): string {
  return Number.isFinite(value) ? value.toFixed(digits) : "—";
}

export interface DashboardStats {
  solPrice: number | null;
  utilization: number;
  activeProviders: number;
  totalProviders: number;
  vramOnlineGb: number;
}

export function dashboard(s: DashboardStats): string {
  const sol = s.solPrice != null ? `$${num(s.solPrice)}` : "unavailable";
  return [
    "🔥 <b>Ignit3</b>",
    "<i>𝘋𝘦𝘤𝘦𝘯𝘵𝘳𝘢𝘭𝘪𝘻𝘦𝘥 𝘎𝘗𝘜 𝘊𝘰𝘮𝘱𝘶𝘵𝘦 𝘰𝘯 𝘚𝘰𝘭𝘢𝘯𝘢</i>",
    DIVIDER,
    `◎ SOL Price     : ${code(sol)}`,
    `⚡ Utilization   : ${code(`${Math.round(s.utilization)}%`)}`,
    `🖥 Providers     : ${code(`${s.activeProviders} / ${s.totalProviders} active`)}`,
    `🎛 VRAM Online   : ${code(`${Math.round(s.vramOnlineGb)} GB`)}`,
    DIVIDER,
    "<i>𝘗𝘦𝘳𝘮𝘪𝘴𝘴𝘪𝘰𝘯𝘭𝘦𝘴𝘴 · 𝘛𝘳𝘶𝘴𝘵𝘭𝘦𝘴𝘴 · 𝘖𝘯-𝘤𝘩𝘢𝘪𝘯</i>",
    "",
    "Select an option:",
  ].join("\n");
}

export function quote(q: QuoteResponse): string {
  return [
    "💰 <b>Price Quote</b>",
    "",
    `🏷 Task:       ${code(q.task)}`,
    `🔢 Units:      ${code(q.units)}`,
    `🖥 Provider:   ${code(q.provider)}`,
    `💵 Cost:       ${code(`${num(q.estimatedCost)} ${q.currency}`)}`,
    `⏱ Duration:   ${code(`~${q.estimatedDuration}s`)}`,
    `⏳ Expires:    ${code(fmtDate(q.expiresAt))}`,
  ].join("\n");
}

export function submitted(j: SubmitResponse): string {
  return [
    "✅ <b>Job Submitted!</b>",
    "",
    `📋 Job ID:    ${code(j.jobId)}`,
    `🏷 Task:      ${code(j.task)}`,
    `🔢 Units:     ${code(j.units)}`,
    `🖥 Provider:  ${code(j.provider)}`,
    `📌 Status:    ${code(j.status)}`,
    `🕐 Created:   ${code(fmtDate(j.createdAt))}`,
  ].join("\n");
}

export function jobStatus(j: JobStatus): string {
  const lines = [
    "📁 <b>Job Status</b>",
    "",
    `🆔 Job ID:    ${code(j.jobId)}`,
    `📌 Status:    ${code(j.status)}`,
  ];
  if (typeof j.progress === "number") {
    lines.push(`📊 Progress:  ${code(`${Math.round(j.progress)}%`)}`);
  }
  lines.push(`🕐 Created:   ${code(fmtDate(j.createdAt))}`);
  lines.push(`🔄 Updated:   ${code(fmtDate(j.updatedAt))}`);

  if (j.status === "completed" && j.result !== undefined) {
    lines.push("", "✨ <b>Result:</b>", code(stringifyResult(j.result)));
  }
  if (j.status === "failed" && j.error) {
    lines.push("", `⚠️ <b>Error:</b> ${esc(j.error)}`);
  }
  return lines.join("\n");
}

function stringifyResult(result: unknown): string {
  if (typeof result === "string") return result;
  try {
    const text = JSON.stringify(result, null, 2);
    return text.length > 1500 ? `${text.slice(0, 1500)}…` : text;
  } catch {
    return String(result);
  }
}

const RANK = ["1️⃣", "2️⃣", "3️⃣", "4️⃣", "5️⃣", "6️⃣", "7️⃣", "8️⃣", "9️⃣", "🔟"];

export function providersPage(
  providers: Provider[],
  page: number,
  pageSize: number,
  total: number,
): string {
  const start = page * pageSize;
  const slice = providers.slice(start, start + pageSize);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  const blocks = slice.map((p, i) => {
    const rank = RANK[start + i] ?? `${start + i + 1}.`;
    return [
      `${rank} <b>${esc(p.name)}</b>`,
      `   📍 Region: ${code(p.region)}`,
      `   🎮 GPU: ${code(p.gpuType)}`,
      `   📦 Units: ${code(`${p.availableUnits} available`)}`,
      `   💰 Price: ${code(`${num(p.pricePerUnit, 4)} ${p.currency}/unit`)}`,
      `   ⭐ Reliability: ${code(`${num(p.reliability * 100, 1)}%`)}`,
    ].join("\n");
  });

  return [
    `🖥 <b>Available Providers (${total})</b>`,
    `<i>Page ${page + 1} / ${totalPages}</i>`,
    "",
    blocks.join("\n\n") || "<i>No providers available.</i>",
  ].join("\n");
}

export function market(m: MarketData): string {
  const up = m.priceChange24h >= 0;
  const arrow = up ? "📈" : "📉";
  const sign = up ? "+" : "";
  return [
    "📊 <b>Ignit3 Market</b>",
    "",
    `🖥 Providers:    ${code(m.totalProviders)}`,
    `⚡ Active Jobs:  ${code(m.activeJobs)}`,
    `💰 Avg Price:    ${code(`${num(m.averagePrice, 4)} ${m.currency}`)}`,
    `${arrow} 24h Change:   ${code(`${sign}${num(m.priceChange24h)}%`)}`,
    `💎 24h Volume:   ${code(`${num(m.volume24h)} ${m.currency}`)}`,
    `🕐 Updated:      ${code(fmtDate(m.updatedAt))}`,
  ].join("\n");
}

export function sessionDetail(s: AgentSession): string {
  const lines = [
    "🤖 <b>Agent Session</b>",
    "",
    `🆔 Session:      ${code(s.sessionId)}`,
    `📌 Status:       ${code(s.status)}`,
    `🕐 Created:      ${code(fmtDate(s.createdAt))}`,
    `⏱ Last Active:  ${code(fmtDate(s.lastActivity))}`,
  ];
  if (s.metadata && Object.keys(s.metadata).length) {
    lines.push("", "🗂 <b>Metadata:</b>", code(JSON.stringify(s.metadata, null, 2)));
  }
  return lines.join("\n");
}

function reputationLine(r?: ReputationScore): string | null {
  if (!r) return null;
  return `⭐ Reputation: ${code(`${r.score} (${r.tier.toUpperCase()})`)}`;
}

export function wallet(w: WalletInfo): string {
  const lines = [
    "✅ <b>Wallet Connected!</b>",
    "",
    `👛 Address:    ${code(truncateAddress(w.address))}`,
    `💰 Balance:    ${code(`${num(w.balance)} ${w.currency}`)}`,
  ];
  const rep = reputationLine(w.reputation);
  if (rep) lines.push(rep);
  if (w.reputation) {
    lines.push(`📊 Jobs Done:  ${code(w.reputation.completedJobs)}`);
  }
  lines.push(`🕐 Linked:     ${code(fmtDate(w.linkedAt))}`);
  return lines.join("\n");
}

export function walletIntro(): string {
  return [
    "👛 <b>Solana Wallet</b>",
    "",
    "Connect your Solana wallet to track earnings, check reputation, and receive payouts.",
  ].join("\n");
}

export function gpuTable(gpus: GpuSpec[], totalProviders: number): string {
  // Sort by price descending (most expensive first).
  const sorted = [...gpus].sort((a, b) => b.pricePerUnit - a.pricePerUnit);
  const rows = sorted.map((g) => {
    const model = g.model.padEnd(12).slice(0, 12);
    const vram = `${g.vram} GB`.padStart(6);
    const price = `${g.pricePerUnit.toFixed(g.pricePerUnit < 0.01 ? 4 : 3)} SOL`.padStart(9);
    const online = String(g.providersCount).padStart(8);
    return `│ ${model} │${vram}  │${price} │${online} │`;
  });
  const table = [
    "┌──────────────┬────────┬───────────┬──────────┐",
    "│ Model        │ VRAM   │ Price/unit│ Online   │",
    "├──────────────┼────────┼───────────┼──────────┤",
    ...rows,
    "└──────────────┴────────┴───────────┴──────────┘",
  ].join("\n");
  const totalGpus = sorted.reduce((s, g) => s + g.providersCount, 0);
  return [
    "🎮 <b>Supported GPUs</b>",
    "",
    `<pre>${esc(table)}</pre>`,
    `Total: ${totalGpus}+ GPUs across ${sorted.length} models` +
      (totalProviders ? ` · ${totalProviders} providers online` : ""),
  ].join("\n");
}

export function referral(r: ReferralInfo): string {
  return [
    "🔗 <b>Ignit3 Referral Program</b>",
    "",
    "Share your link and earn 5% of referred users' job fees for 90 days.",
    "",
    `🎟 Your Code:    ${code(r.code)}`,
    `🔗 Your Link:    ${code(r.link)}`,
    `👥 Referrals:    ${code(`${r.referrals} users`)}`,
    `💰 Earnings:     ${code(`${num(r.earnings)} ${r.currency}`)}`,
    "",
    DIVIDER,
    "<b>How it works:</b>",
    "1. Share your referral link",
    "2. Friend joins via your link",
    "3. You earn 5% of their job fees",
    "4. Paid out automatically in SOL",
    DIVIDER,
  ].join("\n");
}

export function providerSubmitted(a: ProviderApplication): string {
  return [
    "✅ <b>Application Submitted!</b>",
    "",
    `🆔 App ID:     ${code(a.applicationId)}`,
    `🎮 GPU:        ${code(a.gpuModel)}`,
    `📍 Region:     ${code(a.region)}`,
    `📌 Status:     ${code(a.status)}`,
    "⏱ Est. Review: 24-48 hours",
    "",
    "You'll be notified when your application is approved. In the meantime:",
    "",
    "📖 Setup guide: https://docs.ignit3.dev/provider",
    "💬 Support: https://t.me/ignit3_community",
  ].join("\n");
}

export function providerStatus(s: ProviderStatus): string {
  const statusIcon =
    s.status === "approved" ? "approved ✅" : s.status === "rejected" ? "rejected ❌" : "pending ⏳";
  const lines = [
    "🏗 <b>Provider Status</b>",
    "",
    `🆔 App ID:     ${code(s.applicationId)}`,
    `🎮 GPU:        ${code(s.gpuModel)}`,
    `📍 Region:     ${code(s.region)}`,
    `📌 Status:     ${code(statusIcon)}`,
  ];
  const rep = reputationLine(s.reputation);
  if (rep) lines.push(rep);
  lines.push(`📊 Jobs Done:  ${code(s.jobsDone)}`);
  lines.push(`💰 Earnings:   ${code(`${num(s.earnings)} ${s.currency}`)}`);
  return lines.join("\n");
}

export function jobCompletedNotif(j: JobStatus, task?: string): string {
  const lines = [
    "🔔 <b>Job Completed!</b>",
    "",
    `📋 Job ID:    ${code(j.jobId)}`,
  ];
  if (task) lines.push(`🏷 Task:      ${code(task)}`);
  lines.push("✅ Status:    completed");
  if (j.result !== undefined) {
    lines.push(`📦 Result:    ${code(stringifyResult(j.result))}`);
  }
  return lines.join("\n");
}

export function jobFailedNotif(j: JobStatus, task?: string): string {
  const lines = [
    "🔔 <b>Job Failed</b>",
    "",
    `📋 Job ID:    ${code(j.jobId)}`,
  ];
  if (task) lines.push(`🏷 Task:      ${code(task)}`);
  lines.push("❌ Status:    failed");
  if (j.error) lines.push(`⚠️ Error:    ${esc(j.error)}`);
  return lines.join("\n");
}

export function errorMessage(err: unknown): string {
  const anyErr = err as { name?: string; statusCode?: number; message?: string };
  if (anyErr?.name === "Ignit3Error") {
    const codeText = anyErr.statusCode ? ` (${anyErr.statusCode})` : "";
    return `❌ Error${codeText}: ${esc(anyErr.message)}`;
  }
  return "❌ An unexpected error occurred. Please try again.";
}
