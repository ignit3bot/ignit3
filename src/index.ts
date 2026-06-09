import { bot } from "./bot.js";
import { config } from "./config.js";
import { initDb } from "./db/store.js";
import { initNotifications } from "./services/notifications.js";

async function main(): Promise<void> {
  initDb();
  initNotifications(bot.api);

  await bot.api.setMyCommands([
    { command: "start", description: "Open main dashboard" },
    { command: "quote", description: "Quick price quote" },
    { command: "submit", description: "Submit a compute task" },
    { command: "status", description: "Check job status" },
    { command: "market", description: "View market data" },
    { command: "wallet", description: "Connect Solana wallet" },
    { command: "gpus", description: "Supported GPU models" },
    { command: "referral", description: "Your referral link & stats" },
    { command: "provider", description: "Become a GPU provider" },
    { command: "help", description: "Show help" },
  ]);

  bot.start({
    onStart: (me) => {
      console.log(`🔥 Ignit3 bot started as @${me.username}`);
      if (config.mock) {
        console.log("🧪 IGNIT3_MOCK=true — serving demo data (no live API calls).");
      }
    },
  });
}

// Graceful shutdown.
process.once("SIGINT", () => bot.stop());
process.once("SIGTERM", () => bot.stop());

main().catch((err) => {
  console.error("Fatal startup error:", err);
  process.exit(1);
});
