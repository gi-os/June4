const test = require("node:test");
const assert = require("node:assert");
const { EventEmitter } = require("node:events");
const { createConnection } = require("../lib/connection");

const quiet = { warn() {}, error() {} };

function fakeClient(failures = 0) {
  const client = new EventEmitter();
  client.logins = 0;
  client.destroys = 0;
  client.login = async () => {
    client.logins += 1;
    if (client.logins <= failures) throw new Error("network down");
    setImmediate(() => client.emit("ready"));
  };
  client.destroy = async () => { client.destroys += 1; };
  return client;
}

test("reconnects when the gateway stays down past the timeout", async () => {
  let clock = 0;
  const client = fakeClient();
  const conn = createConnection(client, { token: "t", timeoutMinutes: 5, log: quiet, now: () => clock });
  await conn.start();
  await new Promise(setImmediate);
  assert.ok(conn.isConnected());

  client.emit("shardDisconnect", { code: 1006 });
  assert.ok(!conn.isConnected());
  clock += 4 * 60 * 1000;
  conn.check();
  assert.equal(client.logins, 1);

  clock += 2 * 60 * 1000;
  conn.check();
  await new Promise(setImmediate);
  await new Promise(setImmediate);
  assert.equal(client.destroys, 1);
  assert.equal(client.logins, 2);
  assert.ok(conn.isConnected());
  await conn.stop();
});

test("a resumed session clears the outage", async () => {
  let clock = 0;
  const client = fakeClient();
  const conn = createConnection(client, { token: "t", timeoutMinutes: 5, log: quiet, now: () => clock });
  await conn.start();
  client.emit("shardReconnecting");
  client.emit("shardResume");
  clock += 10 * 60 * 1000;
  conn.check();
  assert.equal(client.logins, 1);
  await conn.stop();
});

test("retries a failed login", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout", "setInterval"] });
  const client = fakeClient(1);
  const conn = createConnection(client, { token: "t", timeoutMinutes: 5, log: quiet });
  await conn.start();
  assert.equal(client.logins, 1);
  t.mock.timers.tick(5000);
  await Promise.resolve();
  assert.equal(client.logins, 2);
  await conn.stop();
});

test("stops on an invalid token", async () => {
  const client = fakeClient();
  client.login = async () => { const e = new Error("An invalid token was provided."); e.code = "TokenInvalid"; throw e; };
  const conn = createConnection(client, { token: "bad", timeoutMinutes: 5, log: quiet });
  await assert.rejects(conn.start(), /invalid token/);
  await conn.stop();
});
