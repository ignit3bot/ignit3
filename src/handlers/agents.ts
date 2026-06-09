import { InlineKeyboard, type Context } from "grammy";
import { ignit3 } from "../services/ignit3.js";
import { errorMessage, sessionDetail } from "../utils/formatters.js";
import {
  agentsMenuKeyboard,
  backToMenuKeyboard,
  sessionDetailKeyboard,
} from "../utils/keyboards.js";
import { getApiKey } from "../utils/stateManager.js";
import { chatIdOf, editView, showLoading } from "./_shared.js";

export async function showAgentsMenu(ctx: Context): Promise<void> {
  await editView(
    ctx,
    "🤖 <b>Agent Sessions</b>\n\nManage your persistent agent sessions.",
    agentsMenuKeyboard(),
  );
}

export async function createSession(ctx: Context): Promise<void> {
  const chatId = chatIdOf(ctx);
  await showLoading(ctx, "⏳ Creating session…");
  try {
    const session = await ignit3.createSession(getApiKey(chatId));
    await editView(ctx, sessionDetail(session), sessionDetailKeyboard(session.sessionId));
  } catch (err) {
    await editView(ctx, errorMessage(err), backToMenuKeyboard());
  }
}

export async function listSessions(ctx: Context): Promise<void> {
  const chatId = chatIdOf(ctx);
  await showLoading(ctx);
  try {
    const sessions = await ignit3.listSessions(getApiKey(chatId));
    if (!sessions.length) {
      await editView(
        ctx,
        "🤖 <b>Agent Sessions</b>\n\n<i>No sessions yet.</i>",
        agentsMenuKeyboard(),
      );
      return;
    }
    const kb = new InlineKeyboard();
    for (const s of sessions) {
      const dot = s.status === "active" ? "🟢" : s.status === "idle" ? "🟡" : "⚪";
      kb.text(`${dot} ${s.sessionId}`, `session_view:${s.sessionId}`).row();
    }
    kb.text("◀ Back", "agents").text("🏠 Main Menu", "main_menu");
    await editView(
      ctx,
      `🤖 <b>Agent Sessions (${sessions.length})</b>\n\nSelect a session:`,
      kb,
    );
  } catch (err) {
    await editView(ctx, errorMessage(err), backToMenuKeyboard());
  }
}

export async function viewSession(ctx: Context, sessionId: string): Promise<void> {
  const chatId = chatIdOf(ctx);
  await showLoading(ctx);
  try {
    const session = await ignit3.getSession(sessionId, getApiKey(chatId));
    await editView(ctx, sessionDetail(session), sessionDetailKeyboard(session.sessionId));
  } catch (err) {
    await editView(ctx, errorMessage(err), backToMenuKeyboard());
  }
}

export async function closeSession(ctx: Context, sessionId: string): Promise<void> {
  const chatId = chatIdOf(ctx);
  await showLoading(ctx, "⏳ Closing session…");
  try {
    const session = await ignit3.closeSession(sessionId, getApiKey(chatId));
    await editView(
      ctx,
      `${sessionDetail(session)}\n\n✅ Session closed.`,
      agentsMenuKeyboard(),
    );
  } catch (err) {
    await editView(ctx, errorMessage(err), backToMenuKeyboard());
  }
}
