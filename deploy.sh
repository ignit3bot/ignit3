#!/bin/bash
# Zero-downtime deploy/update script for the Ignit3 Telegram bot.
# Run on the VPS as the `ignit3` user from the project root:
#   ./deploy.sh
set -euo pipefail

# Resolve the project root (directory this script lives in) so it works
# regardless of where it's invoked from.
cd "$(dirname "$0")"

echo "📥 Pulling latest code..."
git pull origin main

echo "📦 Installing dependencies..."
npm install

echo "🔨 Building..."
npm run build

echo "♻️  Reloading PM2 process (zero downtime)..."
pm2 reload ecosystem.config.cjs

echo "✅ Deployed at $(date)"
