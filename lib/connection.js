const MAX_BACKOFF_MS = 5 * 60 * 1000;

// Keeps June connected: retries a failed login with backoff and forces a fresh
// login when the gateway has been down longer than the configured timeout.
function createConnection(client, { token, timeoutMinutes, log = console, now = Date.now } = {}) {
  let downSince = null;
  let wanted = false;
  let retryTimer = null;
  let watchdog = null;
  let attempt = 0;

  const markUp = () => {
    downSince = null;
    attempt = 0;
  };
  const markDown = (reason) => {
    if (downSince === null) downSince = now();
    log.warn(`Gateway connection lost (${reason}); waiting for it to come back.`);
  };

  client.on("ready", markUp);
  client.on("shardReady", markUp);
  client.on("shardResume", markUp);
  client.on("shardDisconnect", (event) => markDown(`closed with code ${event && event.code}`));
  client.on("shardReconnecting", () => markDown("reconnecting"));
  client.on("shardError", (err) => log.error(`Gateway error: ${err.message}`));
  client.on("error", (err) => log.error(`Client error: ${err.message}`));

  async function login() {
    clearTimeout(retryTimer);
    try {
      await client.login(token);
    } catch (err) {
      if (err && err.code === "TokenInvalid") throw err;
      const delay = Math.min(5000 * 2 ** attempt, MAX_BACKOFF_MS);
      attempt += 1;
      log.error(`Login failed (${err.message}); retrying in ${Math.round(delay / 1000)}s.`);
      if (wanted) retryTimer = setTimeout(() => login().catch(fatal), delay);
    }
  }

  function fatal(err) {
    log.error(`Cannot connect: ${err.message}`);
    process.exitCode = 1;
    stop();
  }

  async function reconnect() {
    log.warn("Starting a fresh connection to Discord.");
    downSince = now();
    await client.destroy();
    await login();
  }

  function check() {
    if (wanted && downSince !== null && now() - downSince > timeoutMinutes * 60 * 1000) {
      reconnect().catch(fatal);
    }
  }

  async function start() {
    wanted = true;
    downSince = now();
    watchdog = setInterval(check, 60 * 1000);
    if (watchdog.unref) watchdog.unref();
    await login();
  }

  async function stop() {
    wanted = false;
    clearTimeout(retryTimer);
    clearInterval(watchdog);
    await client.destroy();
  }

  return {
    start,
    stop,
    reconnect,
    check,
    isConnected: () => downSince === null,
  };
}

module.exports = { createConnection };
