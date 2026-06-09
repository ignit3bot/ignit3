# Prompt: Buat Telegram Bot "Ignit3" — Decentralized GPU Compute on Solana

## Deskripsi Proyek

Buatkan saya bot Telegram bernama **Ignit3** yang berfungsi sebagai interface untuk platform **decentralized GPU compute di Solana**. Bot ini mengkonsumsi REST API dari `https://api.ignit3.dev/v1` menggunakan npm package `@ignit3/sdk`.

Gunakan **Node.js** dengan library **`node-telegram-bot-api`** (atau `grammy` / `telegraf` — pilih yang paling cocok).

---

## Autentikasi API

- API key disimpan di environment variable `IGNIT3_API_KEY`
- Base URL default: `https://api.ignit3.dev/v1`
- Semua request menggunakan header:
  ```
  Authorization: Bearer <IGNIT3_API_KEY>
  Content-Type: application/json
  User-Agent: ignit3-sdk/0.1.0
  ```

---

## SDK Reference (`@ignit3/sdk`)

Bot harus menggunakan `Ignit3Client` dari package `@ignit3/sdk`:

```typescript
import { Ignit3Client, Ignit3Error } from "@ignit3/sdk";

const client = new Ignit3Client({
  apiKey: process.env.IGNIT3_API_KEY!,
  baseUrl: process.env.IGNIT3_BASE_URL, // optional
});
```

### Method yang tersedia:

| Method | Endpoint | Deskripsi |
|--------|----------|-----------|
| `client.quote(task, units)` | POST `/quote` | Estimasi harga untuk task GPU |
| `client.submit(task, units)` | POST `/jobs` | Submit task untuk dieksekusi |
| `client.jobStatus(jobId)` | GET `/jobs/:id` | Cek status job |
| `client.providers()` | GET `/providers` | List provider GPU |
| `client.market()` | GET `/market` | Data pasar dan harga |
| `client.createSession(options?)` | POST `/sessions` | Buat agent session baru |
| `client.getSession(sessionId)` | GET `/sessions/:id` | Detail session |
| `client.listSessions()` | GET `/sessions` | List semua session |
| `client.closeSession(sessionId)` | DELETE `/sessions/:id` | Tutup session |
| `client.linkWallet(address)` | POST `/wallet/link` | Link Solana wallet ke akun |
| `client.getWallet()` | GET `/wallet` | Info wallet yang terhubung |
| `client.unlinkWallet()` | DELETE `/wallet` | Hapus wallet |
| `client.gpuSpecs()` | GET `/gpus` | List semua GPU yang didukung + harga |
| `client.getReferral()` | GET `/referral` | Info referral code & earnings |
| `client.applyProvider(gpu, region)` | POST `/providers/apply` | Daftar sebagai GPU provider |
| `client.providerStatus()` | GET `/providers/me` | Status aplikasi provider |

### TypeScript Interfaces:

```typescript
interface QuoteResponse {
  taskId: string;
  task: string;
  units: number;
  estimatedCost: number;
  currency: string;
  estimatedDuration: number;
  provider: string;
  expiresAt: string;
}

interface SubmitResponse {
  jobId: string;
  taskId: string;
  task: string;
  units: number;
  status: "queued" | "running" | "completed" | "failed";
  createdAt: string;
  provider: string;
}

interface Provider {
  id: string;
  name: string;
  region: string;
  gpuType: string;
  availableUnits: number;
  pricePerUnit: number;
  currency: string;
  reliability: number;
}

interface MarketData {
  totalProviders: number;
  activeJobs: number;
  averagePrice: number;
  currency: string;
  priceChange24h: number;
  volume24h: number;
  updatedAt: string;
}

interface AgentSession {
  sessionId: string;
  status: "active" | "idle" | "closed";
  createdAt: string;
  lastActivity: string;
  metadata?: Record<string, unknown>;
}

interface JobStatus {
  jobId: string;
  status: "queued" | "running" | "completed" | "failed";
  progress?: number;
  result?: unknown;
  error?: string;
  createdAt: string;
  updatedAt: string;
}

interface WalletInfo {
  address: string;
  balance: number;
  currency: string;
  linkedAt: string;
  reputation?: ReputationScore;
}

interface ReputationScore {
  score: number;
  tier: "bronze" | "silver" | "gold" | "platinum";
  completedJobs: number;
  uptime: number;
  updatedAt: string;
}

interface GpuSpec {
  model: string;
  vram: number;
  available: boolean;
  pricePerUnit: number;
  providersCount: number;
}

interface ReferralInfo {
  code: string;
  referrals: number;
  earnings: number;
  currency: string;
  link: string;
}

interface ProviderApplication {
  applicationId: string;
  status: "pending" | "approved" | "rejected";
  gpuModel: string;
  region: string;
  createdAt: string;
}
```

---

## Perintah & Fitur Bot

### 1. `/start` — Main Dashboard

Saat user kirim `/start`, tampilkan pesan dashboard seperti ini:

**Referral deep link handling:**
- Jika `/start ref_XXXXXX`, parse referral code, simpan ke database, lalu tampilkan dashboard normal + welcome banner:
  ```
  🎉 Welcome! You were referred by a friend.
  You both earn bonus rewards on job fees!
  ```
- Jika user sudah terdaftar, abaikan referral code

**Dashboard:**

```
🔥 Ignit3
𝘋𝘦𝘤𝘦𝘯𝘵𝘳𝘢𝘭𝘪𝘻𝘦𝘥 𝘎𝘗𝘜 𝘊𝘰𝘮𝘱𝘶𝘵𝘦 𝘰𝘯 𝘚𝘰𝘭𝘢𝘯𝘢
━━━━━━━━━━━━━━━━━━━━
◎ SOL Price     : $XX.XX
⚡ Utilization   : XX%
🖥 Providers     : X / Y active
🎛 VRAM Online   : XXX GB
━━━━━━━━━━━━━━━━━━━━
𝘗𝘦𝘳𝘮𝘪𝘴𝘴𝘪𝘰𝘯𝘭𝘦𝘴𝘴 · 𝘛𝘳𝘶𝘴𝘵𝘭𝘦𝘴𝘴 · 𝘖𝘯-𝘤𝘩𝘢𝘪𝘯

Select an option:
```

Data diambil dari:
- `client.market()` untuk stats (providers, activeJobs, averagePrice)
- `client.providers()` untuk menghitung total & aktif, serta total VRAM
- Harga SOL bisa di-fetch dari API publik CoinGecko: `https://api.coingecko.com/api/v3/simple/price?ids=solana&vs_currencies=usd`

Tampilkan **inline keyboard** 2 kolom:

```
[ ⚡ Run Task    ] [ 🦊 Get Quote  ]
[ 🖥 Providers   ] [ 🤖 Agents     ]
[ 📁 My Jobs     ] [ 📊 Market     ]
[ 👛 Wallet      ] [ 🎮 GPUs       ]
[ 🔗 Referral    ] [ 🏗 Be Provider ]
[ 💬 Ask Bot     ] [ ⚙️ Settings   ]
[ ℹ️ Help        ] [ ❌ Close      ]
```

Di bawah message, tambahkan **URL buttons** (inline keyboard baris terakhir):

```
[ 𝕏 Twitter ↗ ] [ 🌐 Website ↗ ] [ 📦 GitHub ↗ ]
```

URL:
- Twitter: `https://twitter.com/ignit3dev`
- Website: `https://ignit3.dev`
- GitHub: `https://github.com/ignit3dev/ignit3`

---

### 2. ⚡ Run Task (callback: `run_task`)

Flow multi-step menggunakan inline keyboard + conversation state:

1. Bot tanya: "Enter task name (e.g. `stable-diffusion-xl`, `llama-70b`):"
2. User kirim nama task sebagai text
3. Bot tanya: "How many GPU units?" — tampilkan inline keyboard:
   ```
   [ 1 ] [ 2 ] [ 4 ] [ 8 ]
   ```
4. Bot panggil `client.submit(task, units)`
5. Tampilkan hasil:
   ```
   ✅ Job Submitted!

   📋 Job ID:    job_xxx
   🏷 Task:      stable-diffusion-xl
   🔢 Units:     4
   🖥 Provider:  provider_name
   📌 Status:    queued
   🕐 Created:   2025-06-08T...

   [ 🔄 Check Status ] [ 🏠 Main Menu ]
   ```

---

### 3. 🦊 Get Quote (callback: `get_quote`)

Flow mirip Run Task tapi pakai `client.quote()`:

1. Tanya task name
2. Tanya units (inline keyboard: 1, 2, 4, 8)
3. Panggil `client.quote(task, units)`
4. Tampilkan:
   ```
   💰 Price Quote

   🏷 Task:       stable-diffusion-xl
   🔢 Units:      4
   🖥 Provider:   provider_name
   💵 Cost:       X.XX SOL
   ⏱ Duration:   ~Xs
   ⏳ Expires:    2025-06-08T...

   [ ⚡ Run This Task ] [ 🏠 Main Menu ]
   ```

---

### 4. 🖥 Providers (callback: `providers`)

Panggil `client.providers()` dan tampilkan list:

```
🖥 Available Providers (X)

1️⃣ Provider Name
   📍 Region: us-east-1
   🎮 GPU: A100
   📦 Units: 24 available
   💰 Price: 0.05 SOL/unit
   ⭐ Reliability: 99.2%

2️⃣ Provider Name
   ...

[ 🔄 Refresh ] [ 🏠 Main Menu ]
```

Jika terlalu banyak, gunakan pagination (5 per halaman) dengan tombol `[ ◀ Prev ] [ Next ▶ ]`.

---

### 5. 🤖 Agents / Sessions (callback: `agents`)

Sub-menu dengan inline keyboard:

```
🤖 Agent Sessions

Manage your persistent agent sessions.

[ ➕ Create Session ] [ 📋 List Sessions ]
[ 🏠 Main Menu ]
```

- **Create Session**: panggil `client.createSession()`, tampilkan sessionId & status
- **List Sessions**: panggil `client.listSessions()`, tampilkan daftar dengan tombol per session
- Klik session → detail + tombol `[ ❌ Close Session ]`

---

### 6. 📁 My Jobs (callback: `my_jobs`)

Minta user input Job ID, lalu panggil `client.jobStatus(jobId)`:

```
📁 Job Status

🆔 Job ID:    job_xxx
📌 Status:    running
📊 Progress:  65%
🕐 Created:   ...
🔄 Updated:   ...

[ 🔄 Refresh ] [ 🏠 Main Menu ]
```

Jika status `completed` dan ada `result`, tampilkan result-nya.
Jika `failed`, tampilkan error message.

---

### 7. 📊 Market (callback: `market`)

Panggil `client.market()`:

```
📊 Ignit3 Market

🖥 Providers:    X
⚡ Active Jobs:  X
💰 Avg Price:    X.XX SOL
📈 24h Change:   +X.XX%
💎 24h Volume:   X.XX SOL
🕐 Updated:      ...

[ 🔄 Refresh ] [ 🏠 Main Menu ]
```

Gunakan ikon 📈 untuk positif, 📉 untuk negatif pada 24h change.

---

### 8. 💬 Ask Bot (callback: `ask_bot`)

Fitur chatbot sederhana — user bisa bertanya tentang Ignit3. Bisa implementasi:
- FAQ hardcoded (apa itu Ignit3, cara pakai, dll)
- Atau integrasi AI (OpenAI / Anthropic API) untuk jawab pertanyaan

```
💬 Ask Bot

Send me any question about Ignit3 and I'll try to help!

Type your question below:
```

---

### 9. ⚙️ Settings (callback: `settings`)

```
⚙️ Settings

🔑 API Key:        ****...xxxx (configured)
🌐 Base URL:       https://api.ignit3.dev/v1
👛 Wallet:         7xKX...83TQ (connected)
🔔 Notifications:  ON

[ 🔑 Update API Key ] [ 🔔 Toggle Notifications ]
[ 👛 Manage Wallet ] [ 🏠 Main Menu ]
```

User bisa update API key mereka via DM ke bot (simpan per user di database).
Toggle notifications on/off untuk job status alerts.

---

### 10. ℹ️ Help (callback: `help`)

```
ℹ️ Ignit3 Help

🔥 Ignit3 is a decentralized GPU compute
platform built on Solana.

Commands:
/start    — Open main dashboard
/quote    — Quick price quote
/submit   — Submit a compute task
/status   — Check job status
/market   — View market data
/wallet   — Connect Solana wallet
/gpus     — Supported GPU models
/referral — Your referral link & stats
/provider — Become a GPU provider
/help     — Show this help

Links:
📖 Docs: https://docs.ignit3.dev
💬 Support: https://t.me/ignit3_community
🐦 Twitter: https://twitter.com/ignit3dev

[ 🏠 Main Menu ]
```

---

### 11. ❌ Close (callback: `close`)

Hapus/edit message menjadi:

```
👋 Session closed. Send /start to open a new one.
```

---

### 12. 👛 Wallet (callback: `wallet`)

Sub-menu wallet Solana:

```
👛 Solana Wallet

Connect your Solana wallet to track earnings,
check reputation, and receive payouts.

[ 🔗 Connect Wallet ] [ 🏠 Main Menu ]
```

**Connect Wallet flow:**

1. Bot tanya: "Send your Solana wallet address (base58):"
2. User kirim address (e.g. `7xKXtg2CW87d97TXJSDpbD5jBkheTqA83...`)
3. Bot validasi format (base58, 32-44 chars)
4. Jika valid, panggil `client.linkWallet(address)`
5. Tampilkan:
   ```
   ✅ Wallet Connected!

   👛 Address:    7xKX...83TQ
   💰 Balance:    12.45 SOL
   ⭐ Reputation: 720 (GOLD)
   📊 Jobs Done:  48
   🕐 Linked:     2026-06-09T...

   [ 🔄 Refresh ] [ ❌ Disconnect ] [ 🏠 Main Menu ]
   ```

**Jika wallet sudah terhubung**, langsung tampilkan info di atas tanpa tanya address lagi.

**Disconnect**: panggil `client.unlinkWallet()`, konfirmasi dulu:
```
⚠️ Disconnect wallet 7xKX...83TQ?
[ ✅ Yes, disconnect ] [ ❌ Cancel ]
```

**Validasi wallet address:**
- Harus base58 encoded
- Panjang 32-44 karakter
- Tidak boleh mengandung karakter invalid (0, O, I, l)
- Jika gagal: "❌ Invalid Solana address. Please check and try again."

---

### 13. 🎮 Supported GPUs (callback: `gpus`)

Panggil `client.gpuSpecs()` dan tampilkan daftar GPU yang didukung network:

```
🎮 Supported GPUs

┌──────────────┬────────┬───────────┬──────────┐
│ Model        │ VRAM   │ Price/unit│ Online   │
├──────────────┼────────┼───────────┼──────────┤
│ H100 SXM     │ 80 GB  │ 0.12 SOL │ 42       │
│ A100 80GB    │ 80 GB  │ 0.08 SOL │ 65       │
│ RTX 4090     │ 24 GB  │ 0.03 SOL │ 128      │
│ RTX 5090     │ 32 GB  │ 0.05 SOL │ 34       │
│ H200         │ 141 GB │ 0.15 SOL │ 18       │
│ L40S         │ 48 GB  │ 0.06 SOL │ 22       │
│ MI300X       │ 192 GB │ 0.14 SOL │ 8        │
│ A6000        │ 48 GB  │ 0.05 SOL │ 31       │
│ RTX 4080     │ 16 GB  │ 0.02 SOL │ 45       │
│ V100         │ 32 GB  │ 0.01 SOL │ 20       │
│ T4           │ 16 GB  │ 0.008 SOL│ 12       │
│ L4           │ 24 GB  │ 0.015 SOL│ 9        │
└──────────────┴────────┴───────────┴──────────┘

Total: 420+ GPUs across 12 models

[ 🔄 Refresh ] [ 🏠 Main Menu ]
```

- Tampilkan sebagai monospace table (HTML `<pre>` atau Telegram MarkdownV2 code block)
- Sort by price descending (paling mahal di atas)
- Angka "Online" = jumlah provider yang punya GPU model tersebut dan sedang aktif
- Data dari `client.gpuSpecs()` + cross-reference `client.providers()`

---

### 14. 🔔 Notification System

**Bukan menu terpisah — ini fitur background yang berjalan otomatis.**

Saat user submit job via Run Task, bot otomatis polling `client.jobStatus(jobId)` secara berkala (setiap 10-30 detik) dan kirim notifikasi saat status berubah:

**Job completed:**
```
🔔 Job Completed!

📋 Job ID:    job_xxx
🏷 Task:      stable-diffusion-xl
✅ Status:    completed
⏱ Duration:  12.4s
📦 Result:    [output data]

[ 📥 Download Result ] [ 🏠 Main Menu ]
```

**Job failed:**
```
🔔 Job Failed

📋 Job ID:    job_xxx
🏷 Task:      stable-diffusion-xl
❌ Status:    failed
⚠️ Error:    GPU timeout after 60s

[ 🔄 Retry Task ] [ 🏠 Main Menu ]
```

**Implementasi:**
- Gunakan `setInterval` atau job queue untuk polling
- Simpan daftar active jobs per user di state/database
- Stop polling setelah job `completed` atau `failed`
- Max polling duration: 10 menit (timeout)
- Jangan spam — 1 notifikasi per status change saja
- User bisa toggle notifikasi on/off di Settings

**Tambahan di Settings menu:**
```
🔔 Notifications: ON

[ 🔔 Toggle Notifications ] [ 🏠 Main Menu ]
```

---

### 15. 🔗 Referral (callback: `referral`)

Panggil `client.getReferral()`:

```
🔗 Ignit3 Referral Program

Share your link and earn 5% of referred users'
job fees for 90 days.

🎟 Your Code:    IGN-X7K9M2
🔗 Your Link:    https://t.me/ignit3bot?start=ref_X7K9M2
👥 Referrals:    12 users
💰 Earnings:     2.45 SOL

━━━━━━━━━━━━━━━━━━━━
How it works:
1. Share your referral link
2. Friend joins via your link
3. You earn 5% of their job fees
4. Paid out automatically in SOL
━━━━━━━━━━━━━━━━━━━━

[ 📋 Copy Link ] [ 📤 Share ] [ 🏠 Main Menu ]
```

**Copy Link**: gunakan callback yang mengirim link sebagai pesan terpisah (supaya user bisa copy)

**Share**: gunakan Telegram's `switch_inline_query` untuk share ke chat lain:
```
🔥 Join Ignit3 — Decentralized GPU Compute on Solana!
Use my referral: https://t.me/ignit3bot?start=ref_X7K9M2
```

**Referral detection** saat `/start`:
- Parse deep link parameter: `/start ref_X7K9M2`
- Jika ada referral code, simpan ke database dan kirim welcome message:
  ```
  🎉 Welcome! You were referred by a friend.
  You both earn bonus rewards!
  ```
- Jangan proses referral jika user sudah terdaftar sebelumnya

---

### 16. 🏗 Become a Provider (callback: `be_provider`)

Flow onboarding untuk user yang mau jadi GPU provider:

**Step 1 — Intro:**
```
🏗 Become a GPU Provider

Rent out your idle GPU and earn SOL for every
completed job. No staking required — reputation
is earned through performance.

Requirements:
• Supported GPU (RTX 4080+, A100, H100, etc.)
• Stable internet connection (100+ Mbps)
• Linux OS with NVIDIA drivers
• Minimum 8 hours/day uptime

[ 🚀 Start Application ] [ 🎮 View Supported GPUs ]
[ 🏠 Main Menu ]
```

**Step 2 — Select GPU** (callback: `provider_apply`):

Bot tanya GPU model via inline keyboard:
```
Select your GPU:

[ RTX 4080 ] [ RTX 4090 ] [ RTX 5090 ]
[ A100     ] [ H100     ] [ H200     ]
[ L40S     ] [ A6000    ] [ MI300X   ]
[ Other → type manually ]
```

**Step 3 — Select Region:**
```
Select your region:

[ 🇺🇸 US East  ] [ 🇺🇸 US West  ]
[ 🇪🇺 EU West  ] [ 🇪🇺 EU Central]
[ 🇸🇬 Asia SE  ] [ 🇯🇵 Asia NE  ]
[ 🌍 Other    ]
```

**Step 4 — Wallet check:**
- Jika wallet belum terhubung: "⚠️ You need to connect a Solana wallet first." + tombol `[ 👛 Connect Wallet ]`
- Jika sudah: lanjut ke step 5

**Step 5 — Confirmation:**
```
📋 Provider Application

🎮 GPU:       RTX 4090
📍 Region:    US East
👛 Wallet:    7xKX...83TQ

Submit this application?

[ ✅ Submit ] [ ❌ Cancel ]
```

**Step 6 — Submit** via `client.applyProvider(gpu, region)`:
```
✅ Application Submitted!

🆔 App ID:     prov_xxx
📌 Status:     pending
⏱ Est. Review: 24-48 hours

You'll be notified when your application
is approved. In the meantime:

📖 Setup guide: https://docs.ignit3.dev/provider
💬 Support: https://t.me/ignit3_community

[ 📋 Check Status ] [ 🏠 Main Menu ]
```

**Check Status** via `client.providerStatus()`:
```
🏗 Provider Status

🆔 App ID:     prov_xxx
🎮 GPU:        RTX 4090
📍 Region:     US East
📌 Status:     approved ✅
⭐ Reputation: 300 (BRONZE)
📊 Jobs Done:  0
💰 Earnings:   0.00 SOL

[ 📊 My Stats ] [ 🏠 Main Menu ]
```

---

## Arsitektur & Struktur Kode

```
ignit3-telegram-bot/
├── src/
│   ├── index.ts              # Entry point, bot init
│   ├── bot.ts                # Bot instance & middleware
│   ├── config.ts             # Environment variables
│   ├── handlers/
│   │   ├── start.ts          # /start command & dashboard
│   │   ├── runTask.ts        # Run Task flow
│   │   ├── getQuote.ts       # Get Quote flow
│   │   ├── providers.ts      # Providers list
│   │   ├── agents.ts         # Agent session management
│   │   ├── myJobs.ts         # Job status checker
│   │   ├── market.ts         # Market data
│   │   ├── wallet.ts         # Wallet connect/disconnect
│   │   ├── gpus.ts           # Supported GPUs list
│   │   ├── referral.ts       # Referral program
│   │   ├── beProvider.ts     # Provider onboarding flow
│   │   ├── askBot.ts         # Ask Bot / FAQ
│   │   ├── settings.ts       # Settings management
│   │   └── help.ts           # Help command
│   ├── services/
│   │   ├── ignit3.ts         # Ignit3Client wrapper
│   │   ├── solPrice.ts       # SOL price fetcher (CoinGecko)
│   │   ├── notifications.ts  # Job notification polling system
│   │   └── referralTracker.ts # Referral deep link handler
│   ├── utils/
│   │   ├── keyboards.ts      # Inline keyboard builders
│   │   ├── formatters.ts     # Message formatting helpers
│   │   ├── validators.ts     # Wallet address validation, input sanitization
│   │   └── stateManager.ts   # Conversation state per user
│   ├── db/
│   │   └── store.ts          # Persistent storage (SQLite/JSON file for user data, wallets, referrals)
│   └── types/
│       └── index.ts          # Custom types
├── .env
├── .env.example
├── package.json
├── tsconfig.json
└── README.md
```

---

## Persyaratan Teknis

1. **Runtime**: Node.js >= 18
2. **Language**: TypeScript
3. **Dependencies**:
   - `@ignit3/sdk` — SDK client
   - `node-telegram-bot-api` atau `grammy` atau `telegraf` — Telegram Bot API
   - `dotenv` — Environment variables
   - `better-sqlite3` atau `lowdb` — Persistent storage untuk user data, wallets, referrals, notification preferences
   - `bs58` — Validasi Solana wallet address (base58 decode/encode)
4. **State Management**: Simpan conversation state per user (in-memory Map). Data persisten (wallets, referrals, settings) simpan di SQLite/JSON via `db/store.ts`
5. **Error Handling**:
   - Semua panggilan API harus di-wrap dalam try/catch
   - Catch `Ignit3Error` dan tampilkan pesan error yang user-friendly
   - Timeout handling untuk API calls
   - Rate limiting awareness
6. **Message Formatting**: Gunakan Telegram's MarkdownV2 atau HTML parse mode
7. **Callback Query**: Selalu `answerCallbackQuery()` setelah handle callback
8. **Edit Message**: Gunakan `editMessageText()` untuk update pesan yang sama (bukan kirim pesan baru) saat navigasi menu

---

## Environment Variables (.env)

```env
# Telegram
TELEGRAM_BOT_TOKEN=your_telegram_bot_token

# Ignit3 API
IGNIT3_API_KEY=your_ignit3_api_key
IGNIT3_BASE_URL=https://api.ignit3.dev/v1

# Optional
COINGECKO_API_URL=https://api.coingecko.com/api/v3
DATABASE_PATH=./data/ignit3.db
JOB_POLL_INTERVAL=15000
JOB_POLL_TIMEOUT=600000
LOG_LEVEL=info
```

---

## Contoh Error Handling

```typescript
try {
  const quote = await client.quote(task, units);
  // tampilkan hasil
} catch (err) {
  if (err instanceof Ignit3Error) {
    await bot.sendMessage(chatId,
      `❌ Error (${err.statusCode}): ${err.message}`
    );
  } else {
    await bot.sendMessage(chatId,
      `❌ An unexpected error occurred. Please try again.`
    );
  }
}
```

---

## Catatan Penting

- Semua interaksi menggunakan **inline keyboard** (bukan reply keyboard) agar tetap clean
- Navigasi antar menu menggunakan **edit message** (bukan kirim pesan baru) untuk menghindari spam
- Setiap menu harus punya tombol **🏠 Main Menu** untuk kembali ke dashboard
- Bot harus handle concurrent users — state per `chatId`
- Message text gunakan **monospace** (backtick) untuk IDs dan nilai numerik
- Tambahkan loading indicator: edit message ke "⏳ Loading..." sebelum API call yang mungkin lambat
- **Wallet addresses** harus selalu ditampilkan truncated (`7xKX...83TQ`) untuk keamanan
- **Referral deep links** harus di-handle saat `/start` — parse parameter sebelum tampilkan dashboard
- **Job notifications** berjalan di background, JANGAN blocking — gunakan async polling
- **Provider onboarding** wajib cek wallet connected sebelum submit aplikasi
- **Database** harus di-initialize saat bot startup, buat tables/collections jika belum ada
- **Sensitive data** (API keys, wallet addresses) harus di-encrypt at rest di database
