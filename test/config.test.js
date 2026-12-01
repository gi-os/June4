const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { loadConfig } = require("../lib/config");

function tmpConfig(obj) {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "june4-")), "config.json");
  fs.writeFileSync(file, JSON.stringify(obj));
  return file;
}

test("reads config.json and fills defaults", () => {
  const config = loadConfig({ file: tmpConfig({ token: "abc", ownerId: "1", ownerNick: "Gio", wake: "June" }), env: {} });
  assert.equal(config.token, "abc");
  assert.equal(config.wake, "june");
  assert.equal(config.ownerWake, "gio");
  assert.equal(config.name, "June4");
});

test("environment variables override the file", () => {
  const config = loadConfig({ file: tmpConfig({ token: "abc", ownerId: "1" }), env: { DISCORD_TOKEN: "env" } });
  assert.equal(config.token, "env");
});

test("works from environment variables alone", () => {
  const config = loadConfig({ file: "/nonexistent/config.json", env: { DISCORD_TOKEN: "t", JUNE_OWNER_ID: "2" } });
  assert.equal(config.ownerId, "2");
});

test("rejects the example placeholders", () => {
  const example = path.join(__dirname, "..", "config.example.json");
  assert.throws(() => loadConfig({ file: example, env: {} }), /Missing token and ownerId/);
});
