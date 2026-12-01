const COLORS = {
  blue: 0x30bdff,
  pink: 0xf441c4,
  green: 0x8ff442,
  orange: 0xf4aa42,
  red: 0xf44242,
};

const BLANK = "\u2800";

function embed({ color, title, description, fields = [], footer }) {
  const e = { color, fields: fields.map((f) => ({ name: clip(f.name, 256), value: clip(f.value, 1024) })) };
  if (description) e.description = clip(description, 4096);
  if (title) e.author = { name: clip(title, 256) };
  if (footer) e.footer = { text: clip(footer, 2048) };
  return { embeds: [e] };
}

function clip(text, max) {
  const s = String(text || BLANK);
  return s.length > max ? s.slice(0, max - 1) + "\u2026" : s;
}

function bootText(config, ctx) {
  return (
    `-Game Name set.\n-Functions ready.\n-Connection to ${config.owner} found.\n-Personality Installed\n` +
    `-Identifier number: ${ctx.identifier}\n-${ctx.version}\n-Hosted at ${config.host}`
  );
}

function builtBy(config) {
  return ` - ${config.name} built by ${config.company}`;
}

function wakeWord(config) {
  return config.wake.charAt(0).toUpperCase() + config.wake.slice(1);
}

function helpText(config) {
  const w = wakeWord(config);
  const n = config.nick;
  return [
    `-${w} Help\t"Opens Help Menu"`,
    `-${w} Status\t"${n} gives status on systems"`,
    `-${w} Boot\t"Opens Boot Menu"`,
    `-${w} About\t"Short bio of ${n}"`,
    `-${w} Info\t"Identifier number, version and host"`,
    `-${w} Tell ${config.ownerNick} (XXX)\t"${n} sends message to ${config.ownerUsername}"`,
    `-${w} Note (XXX)\t"${n} sends you a note."`,
    `-${w} Servers\t"Lists the servers ${n} is in (only owner can use this)"`,
    `-${w} Terminate ###\t"Shuts down the ${n} with that identifier number (only owner can use this)"`,
    `-${w} Reboot\t"Reboots ${n} in case of errors (only owner can use this)"`,
    `-${w} Disconnect\t"Disconnects ${n} from Discord (only owner can use this)"`,
  ].join("\n");
}

function denied(config) {
  return embed({
    color: COLORS.red,
    title: "You do not have permission to run this command",
    fields: [{ name: `Only ${config.ownerUsername} can use this command.`, value: "The process will not continue" }],
    footer: builtBy(config),
  });
}

async function handleMessage(message, ctx) {
  if (message.author.bot) return null;
  const { config } = ctx;
  const text = message.content.toLowerCase().trim();
  const wake = config.wake;
  const reply = (payload) => message.channel.send(payload);
  const announce = (payload) =>
    reply(payload).catch((err) => console.error(`Could not post confirmation: ${err.message}`));
  const isOwner = message.author.id === config.ownerId;

  if (text === `${wake} hello`) {
    await reply("Hi, its good to see you!");
    return "hello";
  }
  if (text === `${wake} wake`) {
    await reply("I'm awake!");
    return "wake";
  }
  if (text.includes("thank") && text.includes(wake)) {
    await reply("Anytime!");
    return "thanks";
  }
  if (text.startsWith(`${wake} stat`)) {
    await reply(
      embed({
        color: COLORS.pink,
        title: `${config.name} Status Menu`,
        fields: [
          {
            name: `${config.name} ${ctx.version}`,
            value:
              `Gateway: ${ctx.isConnected() ? "Connected" : "Reconnecting"}\nPing: ${ctx.ping()}ms\n` +
              `Personality: Online\n${config.name}: Ready!\nIdentifier number: ${ctx.identifier}\n-Hosted at ${config.host}`,
          },
        ],
        footer: `Developed by ${config.company}`,
      })
    );
    return "status";
  }
  if (text.startsWith(`${wake} about`)) {
    await reply(
      embed({
        color: COLORS.blue,
        title: "About me:",
        fields: [
          {
            name: `I'm ${config.name} ${ctx.version},`,
            value: `Hi I'm ${config.nick}, ${config.owner}'s personal assistant, but I can still serve you! Do you need any help today?`,
          },
        ],
        footer: `Developed by ${config.company}`,
      })
    );
    return "about";
  }
  if (text === `${wake} boot`) {
    await reply(
      embed({
        color: COLORS.green,
        title: `${config.name} Boot Menu`,
        fields: [{ name: "Good Morning!", value: bootText(config, ctx) }],
        footer: builtBy(config),
      })
    );
    return "boot";
  }
  if (text.startsWith(`${wake} tell ${config.ownerWake}`)) {
    const forwarded = {
      color: COLORS.blue,
      title: "Message Attached Below",
      description: message.content,
      footer: ` - It seemed important, ${config.nick}`,
    };
    await reply({ content: `OK, I have notified ${config.ownerNick}`, ...embed(forwarded) });
    const owner = await ctx.fetchUser(config.ownerId);
    await owner.send({ content: `<@${message.author.id}> has sent you a message.`, ...embed(forwarded) });
    return "tell";
  }
  if (text.startsWith(`${wake} note`)) {
    await reply(
      embed({
        color: COLORS.orange,
        fields: [{ name: "A note has been made!", value: BLANK }],
        footer: ` - I sent it to you, ${config.nick}`,
      })
    );
    await message.author.send(
      embed({
        color: COLORS.orange,
        title: "You requested that a note was made, your note said:",
        description: message.content,
        footer: ` - I saved it for you, ${config.nick}`,
      })
    );
    return "note";
  }
  if (text.includes(`${wake} help`)) {
    await reply(
      embed({
        color: COLORS.blue,
        title: `${config.name} Help Menu`,
        fields: [{ name: "Commands", value: helpText(config) }],
        footer: `Extras: ${wakeWord(config)} hello/${wakeWord(config)} wake/Thanks ${wakeWord(config)}`,
      })
    );
    return "help";
  }
  if (text.includes(`${wake} info`)) {
    await reply(
      embed({
        color: COLORS.blue,
        fields: [
          {
            name: "OK, lets see...",
            value: `My Identification Number is ${ctx.identifier}\nMy Version is ${ctx.version}\nAnd I am hosted at ${config.host}`,
          },
        ],
        footer: "There you Go!",
      })
    );
    return "info";
  }
  if (text.includes(`${wake} server`)) {
    if (!isOwner) {
      await reply(denied(config));
      return "denied";
    }
    const names = ctx.guildNames();
    await reply(clip(`**Server List:**\n${names.map((n, i) => `${i + 1}) ${n}`).join("\n")}`, 2000));
    return "servers";
  }
  if (text.startsWith(`${wake} disconnect`)) {
    if (!isOwner) {
      await reply(denied(config));
      return "denied";
    }
    await announce(
      embed({
        color: COLORS.red,
        title: `${config.name} is now disconnecting`,
        fields: [{ name: "Goodbye", value: "I enjoyed our conversation!" }],
        footer: builtBy(config),
      })
    );
    await ctx.disconnect();
    return "disconnect";
  }
  if (text.startsWith(`${wake} reboot`)) {
    if (!isOwner) {
      await reply(denied(config));
      return "denied";
    }
    await announce(
      embed({
        color: COLORS.red,
        title: `${config.name} is now rebooting.`,
        fields: [{ name: "I'll see you soon!", value: "The reboot process will take a few seconds." }],
        footer: builtBy(config),
      })
    );
    await ctx.reboot();
    // The reboot replaced the client, so the old message.channel can no longer send.
    const rebooted = embed({
      color: COLORS.green,
      title: `${config.name} Reboot Menu`,
      fields: [{ name: "Good Morning!", value: bootText(config, ctx) }],
      footer: builtBy(config),
    });
    await ctx
      .fetchChannel(message.channelId)
      .then((channel) => channel.send(rebooted))
      .catch((err) => console.error(`Could not post confirmation: ${err.message}`));
    return "reboot";
  }
  if (text.startsWith(`${wake} terminate`)) {
    if (!isOwner) {
      await reply(denied(config));
      return "denied";
    }
    const given = text.slice(`${wake} terminate`.length).trim();
    if (given !== String(ctx.identifier)) {
      await reply(
        embed({
          color: COLORS.red,
          title: `${config.name} Identifier Number not given`,
          fields: [{ name: BLANK, value: `My Identifier Number: ${ctx.identifier}` }],
          footer: builtBy(config),
        })
      );
      return "terminate-wrong-id";
    }
    await announce(
      embed({
        color: COLORS.red,
        title: `${config.name} is now force closing`,
        fields: [{ name: "Goodnight", value: "Will I Dream?" }],
        footer: builtBy(config),
      })
    );
    await ctx.terminate();
    return "terminate";
  }
  return null;
}

module.exports = { handleMessage, helpText, embed };
