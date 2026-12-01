# Who is June4
June4 is a discord bot that is built to act simular to a sercretary, and can be easily modified to support your needs.

---

| *Current Version* | *Last Update* | *Base Version*| *Unstable Version* |
| ------------- |----------|--------------|-----------------|
| 1.7.0 (`june4.js`) |November 2026| June Base 3 | 1.6.1 |

**[Download June4](https://gi-os.github.io/June4/)** (no GitHub or Discord server needed)

---

# June4 Commands as of 1.7.0

### Secretary commands

| Command       | Use         |
| ------------- |:-------------|
| June tell "OWNER"      | sends message to bots owner. |
| June note "XXX"| Creates a note of XXX       |

### Status Commands

| Command       | Use         |
| ------------- |:-------------:|
| June boot| Loads up boot menu       |
| June status| Loads up status menu       |
| June help| Loads up help menu       |
| June about| Loads up bio       |
| June info| Loads up admin info      |
| June servers| Lists the servers June is in      |
### Debug Commands

| Command       | Use         |
| ------------- |:-------------:|
| June disconnect| June disconnects from Discord and shuts down (Only owner can use this)       |
| June reboot| June reboots systems (Only owner can use this)      |
| June terminate ###| June crashes system, requires Identification #, most often used to terminate a specific instance of June4 (Only owner can use this)      |

#### About June4 Terminate

June4 Terminate is a command that allows the owner to turn off a specific june, this allows the Owner to test multiple junes at once.
On boot June4 will send you a message telling you that it has powered on, it will give you the Identification Number, this number is used to tell which june to accept the termination command.  

---

# How to set Up June4

To use June you need to host her on your own server as she is a personalised bot made for specifically you.

### Host your own
1. Install [Node.js](https://nodejs.org/) 18 or newer.
2. [Download June4](https://gi-os.github.io/June4/) and unzip it.
3. Create a bot in the [Discord Developer Portal](https://discord.com/developers/applications), copy its token, and turn on **Message Content Intent** under *Bot > Privileged Gateway Intents*.
4. Copy `config.example.json` to `config.json` and fill it in: `token` is the bot token, `ownerId` is your Discord user ID (Settings > Advanced > Developer Mode, then right-click your name > Copy User ID). The other fields set June's names and your nickname.
5. In a terminal in the June4 folder, run `npm install`, then `npm start`.
6. June4 should be up and running, and she DMs you her Identification Number.

Instead of `config.json` you can set environment variables (handy on Heroku, where the `Procfile` runs June as a worker): `DISCORD_TOKEN`, `JUNE_OWNER_ID`, `JUNE_OWNER`, `JUNE_OWNER_NICK`, `JUNE_OWNER_USERNAME`, `JUNE_COMPANY`, `JUNE_WAKE`, `JUNE_NICK`, `JUNE_NAME`, `JUNE_HOST`, `JUNE_STATUS`. Environment variables win over the file.

### Staying connected
June reconnects and resumes on her own when Discord drops the connection. If she stays offline longer than `reconnectTimeoutMinutes` (5 by default), she starts a fresh connection, and a failed login is retried with backoff instead of crashing.

### Older versions
`Base/`, `Stable/` and `Unstable/` keep the 2017 versions built on the discontinued `discordie` library; they no longer connect to Discord. `Stable/1.5/1.5.100-base-backup` is the file that used to be filed as `Stable/1.3/1.3.55`: it was a second copy of the 1.5.100 base, and no real 1.3.55 was ever uploaded.
