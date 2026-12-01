const test = require("node:test");
const assert = require("node:assert");
const { EventEmitter } = require("node:events");
const { createConnection } = require("../lib/connection");

const quiet = { warn() {}, error() {} };

function fakeClients(failures = 0) {
  const stats = { logins: 0, destroys: 0, made: [] };
  const make = () => {
    const client = new EventEmitter();
    client.destroyed = false;
    client.login = async () => {
      if (client.destroyed) throw new Error("login on a destroyed client");
      stats.logins += 1;
      if (stats.logins <= failures) throw new Error("network down");
      setImmediate(() => client.emit("ready"));
    };
    client.destroy = async () => { stats.destroys += 1; client.destroyed = true; };
    stats.made.push(client);
    return client;
  };
  return { make, stats };
}

test("reconnects when the gateway stays down past the timeout", async () => {
  let clock = 0;
  const { make, stats } = fakeClients();
  const conn = createConnection(make, { token: "t", timeoutMinutes: 5, log: quiet, now: () => clock });
  await conn.start();
  await new Promise(setImmediate);
  assert.ok(conn.isConnected());

  const first = conn.client();
  first.emit("shardDisconnect", { code: 1006 });
  assert.ok(!conn.isConnected());
  clock += 4 * 60 * 1000;
  conn.check();
  assert.equal(stats.logins, 1);

  clock += 2 * 60 * 1000;
  conn.check();
  await new Promise(setImmediate);
  await new Promise(setImmediate);
  assert.equal(stats.destroys, 1);
  assert.equal(stats.logins, 2);
  assert.notEqual(conn.client(), first);
  assert.ok(conn.isConnected());

  first.emit("shardDisconnect", { code: 1000 });
  assert.ok(conn.isConnected(), "events from the old client are ignored");
  await conn.stop();
});

test("reboot can run more than once", async () => {
  const { make, stats } = fakeClients();
  const conn = createConnection(make, { token: "t", timeoutMinutes: 5, log: quiet });
  await conn.start();
  await conn.reconnect();
  await conn.reconnect();
  await new Promise(setImmediate);
  assert.equal(stats.logins, 3);
  assert.equal(stats.made.length, 3);
  assert.ok(conn.isConnected());
  await conn.stop();
});

test("a resumed session clears the outage", async () => {
  let clock = 0;
  const { make, stats } = fakeClients();
  const conn = createConnection(make, { token: "t", timeoutMinutes: 5, log: quiet, now: () => clock });
  await conn.start();
  conn.client().emit("shardReconnecting");
  conn.client().emit("shardResume");
  clock += 10 * 60 * 1000;
  conn.check();
  assert.equal(stats.logins, 1);
  await conn.stop();
});

test("retries a failed login", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout", "setInterval"] });
  const { make, stats } = fakeClients(1);
  const conn = createConnection(make, { token: "t", timeoutMinutes: 5, log: quiet });
  await conn.start();
  assert.equal(stats.logins, 1);
  t.mock.timers.tick(5000);
  await Promise.resolve();
  assert.equal(stats.logins, 2);
  await conn.stop();
});

test("stops on an invalid token", async () => {
  const make = () => {
    const client = new EventEmitter();
    client.login = async () => { const e = new Error("An invalid token was provided."); e.code = "TokenInvalid"; throw e; };
    client.destroy = async () => {};
    return client;
  };
  const conn = createConnection(make, { token: "bad", timeoutMinutes: 5, log: quiet });
  await assert.rejects(conn.start(), /invalid token/);
  await conn.stop();
});
