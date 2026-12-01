const fs = require("fs");
const path = require("path");

const DEFAULTS = {
  owner: "First Last",
  ownerNick: "First",
  ownerUsername: "@username",
  company: "Gi-OS",
  wake: "june",
  nick: "June",
  name: "June4",
  host: "my own server",
  status: "Ask me for Help!",
  reconnectTimeoutMinutes: 5,
};

const ENV_KEYS = {
  token: "DISCORD_TOKEN",
  ownerId: "JUNE_OWNER_ID",
  owner: "JUNE_OWNER",
  ownerNick: "JUNE_OWNER_NICK",
  ownerUsername: "JUNE_OWNER_USERNAME",
  company: "JUNE_COMPANY",
  wake: "JUNE_WAKE",
  nick: "JUNE_NICK",
  name: "JUNE_NAME",
  host: "JUNE_HOST",
  status: "JUNE_STATUS",
  reconnectTimeoutMinutes: "JUNE_RECONNECT_TIMEOUT_MINUTES",
};

const PLACEHOLDERS = new Set(["", "YOUR_BOT_TOKEN", "YOUR_DISCORD_USER_ID"]);

function loadConfig({ file, env = process.env } = {}) {
  const configPath = path.resolve(file || env.JUNE4_CONFIG || path.join(__dirname, "..", "config.json"));
  let fromFile = {};
  if (fs.existsSync(configPath)) {
    try {
      fromFile = JSON.parse(fs.readFileSync(configPath, "utf8"));
    } catch (err) {
      throw new Error(`Could not read ${configPath}: ${err.message}`);
    }
  }

  const config = { ...DEFAULTS, ...fromFile };
  for (const [key, envKey] of Object.entries(ENV_KEYS)) {
    if (env[envKey]) config[key] = env[envKey];
  }
  config.wake = String(config.wake).toLowerCase();
  config.ownerWake = String(config.ownerNick).toLowerCase();
  config.reconnectTimeoutMinutes = Number(config.reconnectTimeoutMinutes) || DEFAULTS.reconnectTimeoutMinutes;

  const missing = ["token", "ownerId"].filter((key) => PLACEHOLDERS.has(String(config[key] || "")));
  if (missing.length) {
    throw new Error(
      `Missing ${missing.join(" and ")}. Copy config.example.json to config.json and fill it in, ` +
        `or set ${missing.map((key) => ENV_KEYS[key]).join(" and ")}.`
    );
  }
  return config;
}

module.exports = { loadConfig };
