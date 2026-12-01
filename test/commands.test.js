const test = require("node:test");
const assert = require("node:assert");
const { handleMessage } = require("../lib/commands");

const config = {
  token: "t", ownerId: "owner", owner: "Giovanni Lupo", ownerNick: "Gio", ownerWake: "gio",
  ownerUsername: "@Gi-OS", company: "Gi-OS", wake: "june", nick: "June", name: "June4", host: "test",
};

function setup(content, authorId = "someone") {
  const sent = { channel: [], author: [], owner: [], fresh: [] };
  const calls = [];
  const message = {
    content,
    author: { id: authorId, bot: false, send: async (p) => sent.author.push(p) },
    channelId: "c1",
    channel: { send: async (p) => sent.channel.push(p) },
  };
  const ctx = {
    config, identifier: 42, version: "v1.7.0",
    isConnected: () => true, ping: () => 10, guildNames: () => ["A", "B"],
    fetchUser: async () => ({ send: async (p) => sent.owner.push(p) }),
    fetchChannel: async (id) => ({ send: async (p) => sent.fresh.push([id, p]) }),
    disconnect: async () => calls.push("disconnect"),
    reboot: async () => calls.push("reboot"),
    terminate: async () => calls.push("terminate"),
  };
  return { message, ctx, sent, calls };
}

test("ignores unrelated messages and bots", async () => {
  const { message, ctx, sent } = setup("hello world");
  assert.equal(await handleMessage(message, ctx), null);
  message.content = "june hello";
  message.author.bot = true;
  assert.equal(await handleMessage(message, ctx), null);
  assert.equal(sent.channel.length, 0);
});

test("hello, help, status and servers reply in the channel", async () => {
  for (const [content, kind] of [["June hello", "hello"], ["june help", "help"], ["june status", "status"], ["june servers", "servers"]]) {
    const { message, ctx, sent } = setup(content, "owner");
    assert.equal(await handleMessage(message, ctx), kind);
    assert.equal(sent.channel.length, 1);
  }
});

test("tell forwards the message to the owner", async () => {
  const { message, ctx, sent } = setup("june tell gio the build is red");
  assert.equal(await handleMessage(message, ctx), "tell");
  assert.match(sent.owner[0].embeds[0].description, /the build is red/);
});

test("note DMs the author", async () => {
  const { message, ctx, sent } = setup("june note buy milk");
  await handleMessage(message, ctx);
  assert.match(sent.author[0].embeds[0].description, /buy milk/);
});

test("embeds never carry empty names", async () => {
  const { message, ctx, sent } = setup("june note");
  await handleMessage(message, ctx);
  for (const e of [...sent.channel, ...sent.author].flatMap((p) => p.embeds)) {
    for (const f of e.fields) assert.ok(f.name && f.value);
  }
});

test("admin commands are owner only", async () => {
  for (const cmd of ["june disconnect", "june reboot", "june terminate 42", "june servers"]) {
    const { message, ctx, calls } = setup(cmd);
    assert.equal(await handleMessage(message, ctx), "denied");
    assert.deepEqual(calls, []);
  }
});

test("terminate needs the right identifier number", async () => {
  let s = setup("june terminate 7", "owner");
  assert.equal(await handleMessage(s.message, s.ctx), "terminate-wrong-id");
  assert.deepEqual(s.calls, []);
  s = setup("june terminate 42", "owner");
  assert.equal(await handleMessage(s.message, s.ctx), "terminate");
  assert.deepEqual(s.calls, ["terminate"]);
});

test("owner can reboot", async () => {
  const { message, ctx, calls, sent } = setup("june reboot", "owner");
  assert.equal(await handleMessage(message, ctx), "reboot");
  assert.deepEqual(calls, ["reboot"]);
  assert.equal(sent.channel.length, 1);
  assert.equal(sent.fresh.length, 1);
  assert.equal(sent.fresh[0][0], "c1");
  assert.match(sent.fresh[0][1].embeds[0].author.name, /Reboot Menu/);
});

test("help shows the wake word when it differs from the nickname", async () => {
  const { message, ctx, sent } = setup("jay help");
  ctx.config = { ...config, wake: "jay" };
  assert.equal(await handleMessage(message, ctx), "help");
  const help = sent.channel[0].embeds[0].fields[0].value;
  assert.match(help, /^-Jay Help/);
  assert.doesNotMatch(help, /-June /);
});

test("long notes and forwards keep their full text", async () => {
  const long = "june note " + "x".repeat(1990);
  let s = setup(long);
  await handleMessage(s.message, s.ctx);
  assert.equal(s.sent.author[0].embeds[0].description, long);
  const tell = "june tell gio " + "y".repeat(1986);
  s = setup(tell);
  await handleMessage(s.message, s.ctx);
  assert.equal(s.sent.owner[0].embeds[0].description, tell);
});

test("admin commands still run when the channel rejects embeds", async () => {
  for (const [cmd, call] of [["june disconnect", "disconnect"], ["june reboot", "reboot"], ["june terminate 42", "terminate"]]) {
    const { message, ctx, calls } = setup(cmd, "owner");
    message.channel.send = async () => { throw new Error("Missing Permissions"); };
    const orig = console.error;
    console.error = () => {};
    try {
      await handleMessage(message, ctx);
    } finally {
      console.error = orig;
    }
    assert.deepEqual(calls, [call]);
  }
});
