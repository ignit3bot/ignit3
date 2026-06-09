// PM2 process config for the Ignit3 Telegram bot.
//
// NOTE: package.json sets "type": "module", so this file MUST keep the .cjs
// extension. A .js file using module.exports would be parsed as ESM and crash
// with "module is not defined".
//
// Usage on the VPS:
//   mkdir -p logs data
//   pm2 start ecosystem.config.cjs
//   pm2 save

module.exports = {
  apps: [
    {
      name: "ignit3-bot",
      script: "dist/index.js",
      instances: 1,
      exec_mode: "fork",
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
    },
  ],
};
