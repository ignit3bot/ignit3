import { GrammyError, type Context, type InlineKeyboard } from "grammy";

/**
 * Edit the current message in place (preferred for menu navigation).
 * Falls back to sending a new message if there's nothing to edit, and
 * silently ignores "message is not modified" errors.
 */
export async function editView(
  ctx: Context,
  text: string,
  keyboard?: InlineKeyboard,
): Promise<void> {
  const opts = {
    parse_mode: "HTML" as const,
    reply_markup: keyboard,
    link_preview_options: { is_disabled: true },
  };
  try {
    if (ctx.callbackQuery?.message) {
      await ctx.editMessageText(text, opts);
    } else {
      await ctx.reply(text, opts);
    }
  } catch (err) {
    if (err instanceof GrammyError && err.description.includes("message is not modified")) {
      return;
    }
    if (err instanceof GrammyError && err.description.includes("message to edit not found")) {
      await ctx.reply(text, opts);
      return;
    }
    throw err;
  }
}

/** Send a fresh message with HTML formatting. */
export async function send(
  ctx: Context,
  text: string,
  keyboard?: InlineKeyboard,
): Promise<void> {
  await ctx.reply(text, {
    parse_mode: "HTML",
    reply_markup: keyboard,
    link_preview_options: { is_disabled: true },
  });
}

/** Show a transient "loading" state on the current message before a slow call. */
export async function showLoading(ctx: Context, label = "⏳ Loading…"): Promise<void> {
  try {
    if (ctx.callbackQuery?.message) {
      await ctx.editMessageText(label, { parse_mode: "HTML" });
    }
  } catch {
    /* best-effort */
  }
}

export function chatIdOf(ctx: Context): number {
  return ctx.chat?.id ?? ctx.from?.id ?? 0;
}
