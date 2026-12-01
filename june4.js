// Developed by Gi-OS
const { Client, GatewayIntentBits, Partials, ActivityType } = require("discord.js");
const { loadConfig } = require("./lib/config");
const { handleMessage } = require("./lib/commands");
const { createConnection } = require("./lib/connection");
const { version } = require("./package.json");

let config;
try {
  config = loadConfig();
} catch (err) {
  console.error(err.message);
  process.exit(1);
}

const identifier = Math.floor(Math.random() * 100) + 1;

let greeted = false;

async function onReady(client) {
  client.user.setActivity(config.status, { type: ActivityType.Playing });
  console.log(`${client.user.username} is now awake`);
  console.log(`${config.name} v${version}, owner ${config.owner}, identifier number ${identifier}`);
  if (greeted) return;
  greeted = true;
  try {
    const owner = await client.users.fetch(config.ownerId);
    await owner.send(
      `Good morning ${config.ownerNick}, ${config.name} is now online! Identifier number: ${identifier}, v${version}`
    );
  } catch (err) {
    console.error(`Could not message the owner: ${err.message}`);
  }
}

function makeClient() {
  const client = new Client({
    intents: [
      GatewayIntentBits.Guilds,
      GatewayIntentBits.GuildMessages,
      GatewayIntentBits.DirectMessages,
      GatewayIntentBits.MessageContent,
    ],
    partials: [Partials.Channel],
  });
  client.on("ready", () => onReady(client));
  client.on("messageCreate", (message) => {
    handleMessage(message, ctx).catch((err) => console.error(`Command failed: ${err.message}`));
  });
  return client;
}

const connection = createConnection(makeClient, {
  token: config.token,
  timeoutMinutes: config.reconnectTimeoutMinutes,
});
const current = () => connection.client();

function waitForReady(timeoutMs) {
  const client = current();
  if (client.isReady()) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Timed out waiting for Discord")), timeoutMs);
    client.once("ready", () => {
      clearTimeout(timer);
      resolve();
    });
  });
}

const ctx = {
  config,
  identifier,
  version: `v${version}`,
  isConnected: () => connection.isConnected(),
  ping: () => Math.max(0, Math.round(current().ws.ping)),
  guildNames: () => current().guilds.cache.map((g) => g.name),
  fetchUser: (id) => current().users.fetch(id),
  fetchChannel: (id) => current().channels.fetch(id),
  disconnect: async () => {
    console.log(`${config.name} is now disconnecting.`);
    setTimeout(() => connection.stop().then(() => process.exit(0)), 500);
  },
  reboot: async () => {
    console.log(`${config.name} is now rebooting.`);
    await connection.reconnect();
    await waitForReady(60 * 1000);
  },
  terminate: async () => {
    console.log(`${config.name} is now closing.`);
    setTimeout(() => connection.stop().then(() => process.exit(0)), 500);
  },
};

process.on("unhandledRejection", (err) => console.error("Unhandled rejection:", err));

connection.start().catch((err) => {
  console.error(`Cannot connect: ${err.message}`);
  process.exit(1);
});
