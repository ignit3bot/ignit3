import type { Context } from "grammy";
import { backToMenuKeyboard } from "../utils/keyboards.js";
import { setFlow } from "../utils/stateManager.js";
import { chatIdOf, editView, send } from "./_shared.js";
import { esc } from "../utils/formatters.js";

export async function startAskBot(ctx: Context): Promise<void> {
  const chatId = chatIdOf(ctx);
  setFlow(chatId, "ask_bot", "awaiting_question");
  await editView(
    ctx,
    "💬 <b>Ask Bot</b>\n\nSend me any question about Ignit3 and I'll try to help!\n\nType your question below:",
    backToMenuKeyboard(),
  );
}

interface Faq {
  keywords: string[];
  answer: string;
}

const FAQS: Faq[] = [
  {
    keywords: ["what", "ignit3", "about"],
    answer:
      "🔥 <b>Ignit3</b> is a decentralized GPU compute platform built on Solana. " +
      "It lets you rent GPU power from a permissionless network of providers and " +
      "pay on-chain in SOL.",
  },
  {
    keywords: ["how", "work", "use", "start"],
    answer:
      "Use ⚡ <b>Run Task</b> to submit a compute job, or 🦊 <b>Get Quote</b> to " +
      "estimate the cost first. Pick a task name and the number of GPU units, and " +
      "the network matches you with a provider.",
  },
  {
    keywords: ["price", "cost", "pay", "fee", "sol"],
    answer:
      "Pricing is set by providers in SOL per GPU unit. Check 📊 <b>Market</b> for " +
      "the current average price, or 🦊 <b>Get Quote</b> for a task-specific estimate.",
  },
  {
    keywords: ["provider", "gpu", "hardware"],
    answer:
      "Providers are independent operators contributing GPUs (A100, H100, 4090, …). " +
      "See 🖥 <b>Providers</b> for live availability, region, and reliability.",
  },
  {
    keywords: ["job", "status", "track", "result"],
    answer:
      "Every submitted task returns a Job ID. Use 📁 <b>My Jobs</b> with that ID to " +
      "track progress and fetch results when it completes.",
  },
  {
    keywords: ["agent", "session"],
    answer:
      "Agent sessions are persistent contexts for orchestrating multiple tasks. " +
      "Create and manage them under 🤖 <b>Agents</b>.",
  },
  {
    keywords: ["key", "api", "token"],
    answer:
      "Your API key authenticates requests to the Ignit3 API. Set or update it under " +
      "⚙️ <b>Settings</b>. Keys are stored per user.",
  },
];

function answerFor(question: string): string {
  const q = question.toLowerCase();
  let best: { score: number; answer: string } | null = null;
  for (const faq of FAQS) {
    const score = faq.keywords.reduce((n, kw) => (q.includes(kw) ? n + 1 : n), 0);
    if (score > 0 && (!best || score > best.score)) {
      best = { score, answer: faq.answer };
    }
  }
  if (best) return best.answer;
  return (
    "🤔 I'm not sure about that one. Try asking about: what Ignit3 is, how to run a " +
    "task, pricing, providers, jobs, agent sessions, or API keys.\n\n" +
    "For full docs see https://docs.ignit3.dev"
  );
}

/** Text step: answer the user's question, then stay in the flow for follow-ups. */
export async function handleAskBotText(ctx: Context, text: string): Promise<void> {
  const chatId = chatIdOf(ctx);
  const reply =
    `💬 <b>You asked:</b> ${esc(text)}\n\n${answerFor(text)}`;
  // Flow is left active so the user can keep asking follow-up questions;
  // it's reset whenever they navigate back via the main menu.
  await send(ctx, reply, backToMenuKeyboard());
}
