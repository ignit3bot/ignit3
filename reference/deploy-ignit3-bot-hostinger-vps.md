# Prompt: Deploy Ignit3 Telegram Bot ke VPS Hostinger

## Deskripsi

Deploy bot Telegram **Ignit3** (Node.js/TypeScript/grammY) ke VPS Hostinger. Bot sudah jadi dan tested secara lokal dengan `IGNIT3_MOCK=true`. Sekarang perlu di-deploy ke VPS supaya running 24/7.

---

## Prerequisites

- VPS Hostinger sudah aktif (Ubuntu 22.04/24.04)
- Akses SSH ke VPS (`ssh root@IP_VPS`)
- Domain (opsional, untuk webhook)
- Bot token dari @BotFather sudah ada
- Source code bot ada di local machine

---

## Step-by-Step Deployment

### 1. Setup VPS (SSH ke server)

```bash
# Update system
apt update && apt upgrade -y

# Install essential tools
apt install -y curl git build-essential ufw

# Setup firewall
ufw allow OpenSSH
ufw allow 80
ufw allow 443
ufw enable
```

### 2. Install Node.js (v20 LTS)

```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt install -y nodejs
node -v  # should show v20.x
npm -v
```

### 3. Install PM2 (Process Manager)

```bash
npm install -g pm2
```

### 4. Create App User (jangan run bot sebagai root)

```bash
adduser --disabled-password ignit3
usermod -aG sudo ignit3
su - ignit3
```

### 5. Upload Source Code ke VPS

**Option A — Git (recommended):**

```bash
# Di VPS, sebagai user ignit3
cd ~
git clone https://github.com/ignit3dev/ignit3-telegram-bot.git
cd ignit3-telegram-bot
```

**Option B — SCP dari local:**

```bash
# Di local machine
scp -r ./ignit3-telegram-bot ignit3@IP_VPS:~/ignit3-telegram-bot

# Di VPS
cd ~/ignit3-telegram-bot
```

### 6. Install Dependencies & Build

```bash
npm install
npm run build
```

### 7. Setup Environment Variables

```bash
cp .env.example .env
nano .env
```

Isi `.env`:

```env
# Telegram
TELEGRAM_BOT_TOKEN=your_real_bot_token_from_botfather

# Ignit3 API
IGNIT3_API_KEY=your_api_key
IGNIT3_BASE_URL=https://api.ignit3.dev/v1

# Set false untuk production (true hanya untuk testing)
IGNIT3_MOCK=true

# Database (JSON store — bukan SQLite)
DATABASE_PATH=./data/ignit3.json

# Encryption key untuk data at rest (generate random 32-byte hex)
# Jalankan: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
# Kalau dikosongkan, bot fallback ke TELEGRAM_BOT_TOKEN. Set nilai stabil di production.
DB_ENCRYPTION_KEY=your_generated_64char_hex_key

# Bot username (untuk referral deep link: t.me/<username>?start=ref_XXX)
BOT_USERNAME=ignit3bot

# Polling
JOB_POLL_INTERVAL=15000
JOB_POLL_TIMEOUT=600000

LOG_LEVEL=info
```

**Generate encryption key:**

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 8. Buat Data Directory

```bash
mkdir -p data
```

### 9. Test Run Dulu

```bash
npm run dev
# atau
node dist/index.js
```

Buka Telegram, kirim `/start` ke bot. Kalau jalan, lanjut ke PM2.

`Ctrl+C` untuk stop.

### 10. Setup PM2

```bash
# Start bot dengan PM2
pm2 start dist/index.js --name ignit3-bot

# Cek status
pm2 status

# Lihat logs
pm2 logs ignit3-bot

# Auto-restart on crash
pm2 startup
# Jalankan command yang muncul dari output di atas

# Save process list
pm2 save
```

**PM2 ecosystem file** (sudah disediakan di repo: `ecosystem.config.cjs`):

> ⚠️ Project ini ESM (`"type": "module"` di package.json), jadi file PM2 **harus** berekstensi `.cjs`. Kalau pakai `.js` dengan `module.exports`, PM2 crash `module is not defined`.

Isi `ecosystem.config.cjs`:

```javascript
module.exports = {
  apps: [{
    name: "ignit3-bot",
    script: "dist/index.js",
    instances: 1,
    autorestart: true,
    watch: false,
    max_memory_restart: "256M",
    env: {
      NODE_ENV: "production",
    },
    error_file: "./logs/error.log",
    out_file: "./logs/output.log",
    log_date_format: "YYYY-MM-DD HH:mm:ss",
    restart_delay: 5000,
    max_restarts: 10,
  }],
};
```

```bash
mkdir -p logs
pm2 start ecosystem.config.cjs
pm2 save
```

### 11. Setup Auto-Start on Reboot

```bash
pm2 startup systemd -u ignit3 --hp /home/ignit3
# Copy & jalankan command yang muncul (mungkin perlu root)
pm2 save
```

### 12. Setup Log Rotation

```bash
pm2 install pm2-logrotate
pm2 set pm2-logrotate:max_size 10M
pm2 set pm2-logrotate:retain 7
pm2 set pm2-logrotate:compress true
```

---

## Opsional: Switch ke Webhook Mode (Lebih Efisien)

Polling = bot terus-terusan nanya Telegram "ada message baru?".
Webhook = Telegram langsung kirim ke server kamu saat ada message.

**Hanya lakukan ini kalau punya domain yang pointing ke VPS.**

> ⚠️ **Status kode saat ini:** bot masih **polling-only** (`src/index.ts` cuma panggil `bot.start()`). Webhook mode di bawah **belum diimplementasikan** — butuh tambahan kode (deteksi `WEBHOOK_URL` + HTTP server). Bagian ini panduan untuk nanti, bukan langkah yang bisa langsung dipakai.

### Setup Nginx + SSL

```bash
# Kembali ke root
exit  # keluar dari user ignit3
su -  # atau ssh root@IP

# Install Nginx
apt install -y nginx

# Install Certbot (SSL)
apt install -y certbot python3-certbot-nginx
```

**Nginx config** (`/etc/nginx/sites-available/ignit3-bot`):

```nginx
server {
    server_name bot.ignit3.dev;  # ganti dengan domain kamu

    location /webhook {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

```bash
ln -s /etc/nginx/sites-available/ignit3-bot /etc/nginx/sites-enabled/
nginx -t
systemctl reload nginx

# Get SSL certificate
certbot --nginx -d bot.ignit3.dev
```

### Update Bot Code untuk Webhook

Tambahkan di `.env`:

```env
# Webhook (opsional — kalau tidak diset, bot pakai polling)
WEBHOOK_URL=https://bot.ignit3.dev/webhook
WEBHOOK_PORT=3000
WEBHOOK_SECRET=random_secret_string_here
```

Bot harus detect: kalau `WEBHOOK_URL` ada, pakai webhook mode. Kalau tidak, fallback ke polling.

```typescript
// Di bot startup
if (process.env.WEBHOOK_URL) {
  // Webhook mode
  await bot.api.setWebhook(process.env.WEBHOOK_URL, {
    secret_token: process.env.WEBHOOK_SECRET,
  });
  // Start HTTP server di WEBHOOK_PORT
} else {
  // Polling mode (default)
  bot.start();
}
```

---

## Monitoring & Maintenance

### Cek Status Bot

```bash
pm2 status              # overview
pm2 monit               # real-time monitor (CPU, RAM, logs)
pm2 logs ignit3-bot     # tail logs
pm2 logs ignit3-bot --lines 100  # last 100 lines
```

### Restart / Reload

```bash
pm2 restart ignit3-bot  # hard restart
pm2 reload ignit3-bot   # graceful reload (zero downtime)
```

### Update Bot (deploy new version)

```bash
su - ignit3
cd ~/ignit3-telegram-bot

# Pull latest code
git pull origin main

# Install dependencies (kalau ada yang baru)
npm install

# Build
npm run build

# Reload bot (zero downtime)
pm2 reload ignit3-bot
```

**One-liner update script** — sudah disediakan di repo (`deploy.sh`):

```bash
#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
git pull origin main
npm install
npm run build
pm2 reload ecosystem.config.cjs
echo "✅ Deployed at $(date)"
```

```bash
chmod +x deploy.sh
```

### Backup Database

```bash
# Cron job backup harian
crontab -e
```

Tambahkan:

```
0 3 * * * cp /home/ignit3/ignit3-telegram-bot/data/ignit3.json /home/ignit3/backups/ignit3-$(date +\%Y\%m\%d).json
```

```bash
mkdir -p /home/ignit3/backups
```

---

## Troubleshooting

| Problem | Solution |
|---------|----------|
| Bot tidak respond | `pm2 logs ignit3-bot` — cek error |
| "409 Conflict" error | Bot running di 2 tempat. Stop yang lain |
| Port already in use | `lsof -i :3000` → kill process |
| Out of memory | `pm2 restart ignit3-bot` atau tambah swap |
| Permission denied | Pastikan run sebagai user `ignit3`, bukan root |
| SSL expired | `certbot renew` |
| Database locked | Stop bot, backup db, restart |

### Tambah Swap (kalau VPS RAM kecil)

```bash
# Sebagai root
fallocate -l 1G /swapfile
chmod 600 /swapfile
mkswap /swapfile
swapon /swapfile
echo '/swapfile none swap sw 0 0' >> /etc/fstab
```

---

## Security Checklist

- [ ] Jangan run bot sebagai root — pakai user `ignit3`
- [ ] Firewall aktif (UFW) — hanya buka port yang diperlukan
- [ ] `.env` tidak di-commit ke git (sudah ada di `.gitignore`)
- [ ] `data/` directory tidak di-commit ke git
- [ ] Encryption key di-generate random, bukan hardcoded
- [ ] SSH key authentication (disable password login)
- [ ] Regular `apt update && apt upgrade`
- [ ] PM2 log rotation aktif
- [ ] Database backup otomatis (cron)
- [ ] Webhook pakai HTTPS + secret token

### Disable SSH Password Login (recommended)

```bash
# Di local machine, generate SSH key kalau belum
ssh-keygen -t ed25519

# Copy ke VPS
ssh-copy-id root@IP_VPS

# Di VPS, edit SSH config
nano /etc/ssh/sshd_config
# Set: PasswordAuthentication no
# Set: PubkeyAuthentication yes

systemctl restart sshd
```

---

## Ringkasan Command

```bash
# Deploy pertama kali
ssh root@IP_VPS
apt update && apt upgrade -y
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt install -y nodejs git build-essential ufw nginx
npm install -g pm2
adduser --disabled-password ignit3
su - ignit3
git clone REPO_URL ~/ignit3-telegram-bot
cd ~/ignit3-telegram-bot
npm install && npm run build
cp .env.example .env && nano .env
mkdir -p data logs
pm2 start ecosystem.config.cjs
pm2 startup && pm2 save

# Update
ssh ignit3@IP_VPS
cd ~/ignit3-telegram-bot && ./deploy.sh

# Monitor
pm2 status && pm2 logs ignit3-bot
```
