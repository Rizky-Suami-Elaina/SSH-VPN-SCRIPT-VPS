const { execFile } = require("child_process");
const fs = require("fs");
const { Bot, InlineKeyboard, InputFile } = require("grammy");
const ENV_PATH = "/root/ssh-bot/.env";
const LIB = "/root/ssh-manager/lib";
const CFG = "/root/ssh-manager/config";
const USERSDB = "/root/ssh-manager/users.db";
const BWDB = "/root/ssh-manager/bw.db";
const OWNER_ID = Number(process.env.OWNER_ID || "8685000550");
const SESSION_TIMEOUT_MS = 5 * 60 * 1000;
const VALID_USER = /^[A-Za-z0-9_]+$/;
const VALID_NUM = /^[0-9]+$/;
const VALID_DOMAIN = /^[A-Za-z0-9]([A-Za-z0-9-]{0,61}[A-Za-z0-9])?([.][A-Za-z0-9]([A-Za-z0-9-]{0,61}[A-Za-z0-9])?)*[.][A-Za-z]{2,}$/;

function loadEnv() {
  try {
    const raw = fs.readFileSync(ENV_PATH, "utf8");
    for (const line of raw.split("\n")) {
      const m = line.match(/^ *([A-Za-z_][A-Za-z0-9_]*)=(. *)$/);
      if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].trim();
    }
  } catch (e) {
    console.error("Gagal membaca .env:", e.message);
  }
}

function run(file, args, timeoutMs) {
  return new Promise((resolve) => {
    execFile(file, args, { timeout: timeoutMs || 60000, maxBuffer: 1024 * 1024 }, (error, stdout, stderr) => {
      const out = ((stdout || "") + (stderr || "")).trim();
      resolve({ ok: !error, text: out || "(tidak ada output)", code: error ? error.code : 0 });
    });
  });
}

function short(text) {
  return text.length > 3500 ? text.slice(0, 3500) + "\n..." : text;
}

function parseUsers(text) {
  const users = [];
  for (const line of String(text || "").split("\n")) {
    const name = line.trim().split(/ +/)[0] || "";
    if (!name || name === "USERNAME") continue;
    if (!VALID_USER.test(name)) continue;
    if (!users.includes(name)) users.push(name);
  }
  return users;
}

function parseConfig(text) {
  const cfg = {};
  for (const line of String(text || "").split("\n")) {
    const m = line.match(/^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);
    if (m) cfg[m[1]] = m[2].trim();
  }
  return cfg;
}

function formatByte(n) {
  n = Number(n) || 0;
  if (n < 1024) return n + " B";
  const units = ["KiB", "MiB", "GiB", "TiB"];
  let v = n;
  let u = -1;
  while (v >= 1024 && u < units.length - 1) {
    v = v / 1024;
    u = u + 1;
  }
  return v.toFixed(1) + " " + units[u];
}

function mainKeyboard() {
  return new InlineKeyboard()
    .text("Buat Akun", "create").text("Daftar Akun", "list").row()
    .text("Hapus Akun", "delete").text("Bandwidth", "bw").row()
    .text("Lihat Bandwidth", "bwview").text("Multi-Login", "maxlogin").row()
    .text("V2Ray / WG", "vpn").text("Pointing Domain", "domain").row()
    .text("Auto-Menu", "autostart").text("Total Bandwidth", "totalbw").row()
    .text("Bot Telegram", "botinfo").text("Status", "status");
}

function backKeyboard() {
  return new InlineKeyboard().text("Kembali ke Menu", "back");
}

function cancelKeyboard() {
  return new InlineKeyboard().text("Batal", "cancel");
}

function flowKeyboard() {
  return new InlineKeyboard().text("Kembali", "backstep").text("Batal", "cancel");
}

function accountKeyboard(users, prefix, backData) {
  const kb = new InlineKeyboard();
  users.forEach((user, i) => {
    kb.text(user, prefix + user);
    if (i % 2 === 1 || i === users.length - 1) kb.row();
  });
  kb.text("Kembali ke Menu", backData || "back");
  return kb;
}

function vpnKeyboard() {
  return new InlineKeyboard()
    .text("V2Ray: Buat Akun", "v2ray_create").text("V2Ray: Daftar Akun", "v2ray_list").row()
    .text("V2Ray: Hapus Akun", "v2ray_delete").row()
    .text("WireGuard: Buat Akun", "wg_create").text("WireGuard: Daftar Akun", "wg_list").row()
    .text("WireGuard: Hapus Akun", "wg_delete").row()
    .text("Kembali ke Menu", "back");
}

function vpnBackKeyboard() {
  return new InlineKeyboard().text("Kembali", "vpn");
}

function createBot(options) {
  options = options || {};
  const token = options.token || process.env.BOT_TOKEN;
  const runFn = options.run || run;
  const timeoutMs = options.sessionTimeoutMs || SESSION_TIMEOUT_MS;
  const bot = new Bot(token, { botInfo: options.botInfo });
  const sessions = new Map();

  function expireSession(userId) {
    const s = sessions.get(userId);
    if (!s) return;
    sessions.delete(userId);
    bot.api.sendMessage(s.chatId, "Waktu habis. Sesi dibatalkan, silakan mulai lagi dari /menu.").catch(() => {});
  }

  function clearSession(userId) {
    const s = sessions.get(userId);
    if (s) clearTimeout(s.timer);
    sessions.delete(userId);
  }

  function startSession(userId, chatId, flow, data, step) {
    clearSession(userId);
    const timer = setTimeout(() => expireSession(userId), timeoutMs);
    sessions.set(userId, { flow, data: data || {}, step, chatId, timer });
  }

  function touchSession(userId) {
    const s = sessions.get(userId);
    if (!s) return;
    clearTimeout(s.timer);
    s.timer = setTimeout(() => expireSession(userId), timeoutMs);
  }

  async function readConfig() {
    const r = await runFn("cat", [CFG]);
    return parseConfig(r.text);
  }

  async function setConfigValue(key, value) {
    const script = "sed -i '/^" + key + "=/d' " + CFG + "; echo '" + key + "=" + value + "' >> " + CFG;
    return runFn("bash", ["-c", script]);
  }

  async function vpsIp() {
    const r = await runFn("hostname", ["-I"]);
    return (r.text || "").trim().split(/ +/)[0] || "";
  }

  async function statusText() {
    const services = ["ssh", "ws-ssh-proxy", "stunnel4", "dropbear", "squid", "openvpn-server@server", "nginx"];
    const result = await runFn("systemctl", ["is-active"].concat(services));
    const states = result.text.split("\n");
    const lines = services.map((name, i) => name + ": " + (states[i] || "?"));
    const ports = await runFn("ss", ["-tlnp"]);
    return "Status layanan:\n" + lines.join("\n") + "\n\nPort listen (ss -tlnp):\n" + short(ports.text);
  }

  async function showMenu(ctx) {
    clearSession(ctx.from.id);
    await ctx.reply("Menu SSH Manager:\n\nPilih operasi di bawah ini.", { reply_markup: mainKeyboard() });
  }

  async function showAccountList(ctx, title, prefix, listFile, backData) {
    const file = listFile || LIB + "/user-list.sh";
    const result = await runFn(file, []);
    const users = parseUsers(result.text);
    if (!users.length) {
      await ctx.reply("Belum ada akun.", { reply_markup: backKeyboard() });
      return;
    }
    await ctx.reply(title, { reply_markup: accountKeyboard(users, prefix, backData) });
  }

  async function showVpnMenu(ctx) {
    clearSession(ctx.from.id);
    await ctx.reply("V2Ray / VMess / WireGuard\n\nPilih operasi:", { reply_markup: vpnKeyboard() });
  }

  async function showTotalBw(ctx) {
    clearSession(ctx.from.id);
    const cfg = await readConfig();
    const tot = cfg.TOTAL_BW_Mbps || "?";
    const kb = new InlineKeyboard()
      .text("Ukur Otomatis (speedtest)", "totalbw_measure").row()
      .text("Isi Manual", "totalbw_manual").row()
      .text("Kembali ke Menu", "back");
    await ctx.reply("Total Bandwidth Server\n\nTotal saat ini: " + tot + " Mbps", { reply_markup: kb });
  }

  async function showAutoStart(ctx) {
    clearSession(ctx.from.id);
    const cfg = await readConfig();
    const status = cfg.AUTOSTART === "0" ? "MATI" : "AKTIF";
    const kb = new InlineKeyboard()
      .text("Aktifkan", "autostart_on").text("Matikan", "autostart_off").row()
      .text("Kembali ke Menu", "back");
    await ctx.reply("Auto-Menu saat Login\n\nStatus saat ini: " + status, { reply_markup: kb });
  }

  async function showBotInfo(ctx) {
    clearSession(ctx.from.id);
    const envRes = await runFn("cat", [ENV_PATH]);
    let tokenOn = false;
    for (const line of String(envRes.text || "").split("\n")) {
      const m = line.match(/^BOT_TOKEN=(.+)$/);
      if (m && m[1].trim().length > 0) tokenOn = true;
    }
    const svc = await runFn("systemctl", ["is-active", "ssh-bot"]);
    const svcState = (svc.text || "").trim().split("\n")[0] || "?";
    const text = "Bot Telegram\n\nToken: " + (tokenOn ? "sudah terpasang" : "belum terpasang") + "\nService ssh-bot: " + svcState + "\n\nGanti token tetap lewat menu terminal (menu 8).";
    await ctx.reply(text, { reply_markup: backKeyboard() });
  }

  async function bwViewText() {
    const usersRes = await runFn("cat", [USERSDB]);
    const bwRes = await runFn("cat", [BWDB]);
    const iptRes = await runFn("iptables", ["-t", "mangle", "-L", "OUTPUT", "-v", "-n", "-x"]);
    const devRes = await runFn("cat", ["/proc/net/dev"]);
    const limits = {};
    for (const line of bwRes.text.split("\n")) {
      const p = line.split(":");
      if (p.length >= 3 && VALID_USER.test(p[0])) limits[p[0]] = { down: p[1], up: p[2] };
    }
    const uidBytes = {};
    for (const line of iptRes.text.split("\n")) {
      const m = line.match(/owner UID match ([0-9]+)/);
      if (!m) continue;
      const fields = line.trim().split(/ +/);
      uidBytes[m[1]] = Number(fields[1]) || 0;
    }
    let total = 0;
    const rows = [];
    for (const line of usersRes.text.split("\n")) {
      const name = line.split(":")[0].trim();
      if (!name || !VALID_USER.test(name)) continue;
      const lim = limits[name];
      const idRes = await runFn("id", ["-u", name]);
      const uid = (idRes.text || "").trim();
      const used = Number(uidBytes[uid] || 0);
      total = total + used;
      let limText = "-";
      if (lim) limText = (lim.down === "0" && lim.up === "0") ? "Tanpa limit" : lim.down + "/" + lim.up + " Mbps";
      rows.push({ name: name, lim: limText, used: formatByte(used) });
    }
    let out = "Lihat Bandwidth\n\n";
    out += "USERNAME".padEnd(16) + "LIMIT".padEnd(14) + "TERPAKAI\n";
    for (const r of rows) out += r.name.padEnd(16) + r.lim.padEnd(14) + r.used + "\n";
    out += "\nTotal pemakaian semua user: " + formatByte(total) + "\n";
    let rx = 0;
    let tx = 0;
    for (const line of devRes.text.split("\n")) {
      const t = line.trim();
      if (t.indexOf("eth0:") !== 0) continue;
      const f = t.slice(5).trim().split(/ +/);
      rx = Number(f[0]) || 0;
      tx = Number(f[8]) || 0;
    }
    out += "Total traffic eth0: " + formatByte(rx + tx) + " (RX " + formatByte(rx) + ", TX " + formatByte(tx) + ")\n";
    out += "Catatan: counter ter-reset saat reboot atau saat aturan iptables di-flush.";
    return out;
  }

  async function dnsCheck(domain, ip) {
    const servers = ["@8.8.8.8", "@1.1.1.1", null];
    let resolved = [];
    for (const srv of servers) {
      const args = ["+short", domain, "A"];
      if (srv) args.push(srv);
      const r = await runFn("dig", args);
      const ips = r.text.split("\n").map((s) => s.trim()).filter((s) => /^[0-9.]+$/.test(s));
      if (ips.length > 0) { resolved = ips; break; }
    }
    return { resolved: resolved, ok: resolved.indexOf(ip) >= 0 };
  }

  async function runDomainSet(domain, answer) {
    let input = "(echo '" + domain + "';";
    if (answer) input += " echo '" + answer + "';";
    input += ") | " + LIB + "/domain-set.sh";
    return runFn("bash", ["-c", input], 300000);
  }

  bot.use(async (ctx, next) => {
    const fromId = ctx.from && ctx.from.id;
    if (fromId !== OWNER_ID) {
      if (ctx.callbackQuery) await ctx.answerCallbackQuery("Akses ditolak");
      else await ctx.reply("Akses ditolak. Bot ini hanya untuk owner.");
      return;
    }
    await next();
  });

  bot.command("start", async (ctx) => {
    clearSession(ctx.from.id);
    await ctx.reply("Halo, Owner! Selamat datang di SSH Manager Bot.\n\nSemua operasi lewat tombol di bawah ini, tanpa perlu mengetik perintah.", { reply_markup: mainKeyboard() });
  });

  bot.command("menu", async (ctx) => {
    await showMenu(ctx);
  });

  bot.callbackQuery("back", async (ctx) => {
    await ctx.answerCallbackQuery();
    await showMenu(ctx);
  });

  bot.callbackQuery("cancel", async (ctx) => {
    await ctx.answerCallbackQuery();
    clearSession(ctx.from.id);
    await ctx.reply("Dibatalkan.", { reply_markup: mainKeyboard() });
  });

  bot.callbackQuery("backstep", async (ctx) => {
    await ctx.answerCallbackQuery();
    const s = sessions.get(ctx.from.id);
    if (!s) { await showMenu(ctx); return; }
    if (s.flow === "v2ray_create" || s.flow === "wg_create") {
      const label = s.flow === "v2ray_create" ? "V2Ray" : "WireGuard";
      if (s.step === "days") {
        s.step = "user";
        touchSession(ctx.from.id);
        await ctx.reply("Buat Akun " + label + "\n\nMasukkan username (huruf, angka, underscore):", { reply_markup: flowKeyboard() });
        return;
      }
      clearSession(ctx.from.id);
      await showVpnMenu(ctx);
      return;
    }
    if (s.flow === "maxlogin") { clearSession(ctx.from.id); await showMenu(ctx); return; }
    if (s.flow === "totalbw_manual") { clearSession(ctx.from.id); await showTotalBw(ctx); return; }
    if (s.flow === "domain") {
      if (s.step === "confirm_save" || s.step === "confirm_cert") {
        s.step = "domain";
        touchSession(ctx.from.id);
        await ctx.reply("Pointing Domain\n\nMasukkan domain baru:", { reply_markup: flowKeyboard() });
        return;
      }
      clearSession(ctx.from.id);
      await showMenu(ctx);
      return;
    }
    clearSession(ctx.from.id);
    await showMenu(ctx);
  });

  bot.callbackQuery("create", async (ctx) => {
    await ctx.answerCallbackQuery();
    startSession(ctx.from.id, ctx.chat.id, "create", {}, "user");
    await ctx.reply("Buat Akun SSH\n\nMasukkan username (huruf, angka, underscore):", { reply_markup: cancelKeyboard() });
  });

  bot.callbackQuery("list", async (ctx) => {
    await ctx.answerCallbackQuery();
    const result = await runFn(LIB + "/user-list.sh", []);
    await ctx.reply(short(result.text), { reply_markup: backKeyboard() });
  });

  bot.callbackQuery("delete", async (ctx) => {
    await ctx.answerCallbackQuery();
    await showAccountList(ctx, "Hapus Akun\n\nPilih akun yang akan dihapus:", "del:");
  });

  bot.callbackQuery(/^del:(.+)$/, async (ctx) => {
    await ctx.answerCallbackQuery();
    const user = ctx.match[1];
    const kb = new InlineKeyboard()
      .text("Ya, Hapus", "del_yes:" + user).text("Tidak", "del_no:" + user).row()
      .text("Kembali ke Menu", "back");
    await ctx.reply("Hapus akun " + user + "?\n\nAkun dan semua datanya akan dihapus.", { reply_markup: kb });
  });

  bot.callbackQuery(/^del_yes:(.+)$/, async (ctx) => {
    await ctx.answerCallbackQuery();
    const user = ctx.match[1];
    const result = await runFn(LIB + "/user-del.sh", [user]);
    const text = result.ok ? result.text : "Gagal:\n" + result.text;
    await ctx.reply(short(text), { reply_markup: backKeyboard() });
  });

  bot.callbackQuery(/^del_no:(.+)$/, async (ctx) => {
    await ctx.answerCallbackQuery();
    await ctx.reply("Penghapusan dibatalkan.", { reply_markup: backKeyboard() });
  });

  bot.callbackQuery("bw", async (ctx) => {
    await ctx.answerCallbackQuery();
    await showAccountList(ctx, "Bandwidth\n\nPilih akun yang akan diatur limitnya:", "bw_pick:");
  });

  bot.callbackQuery(/^bw_pick:(.+)$/, async (ctx) => {
    await ctx.answerCallbackQuery();
    const user = ctx.match[1];
    startSession(ctx.from.id, ctx.chat.id, "bw", { user }, "down");
    await ctx.reply("Atur Bandwidth: " + user + "\n\nMasukkan limit download (Mbps, 0 = hapus limit):", { reply_markup: cancelKeyboard() });
  });

  bot.callbackQuery("status", async (ctx) => {
    await ctx.answerCallbackQuery();
    const text = await statusText();
    await ctx.reply(text, { reply_markup: backKeyboard() });
  });

  bot.callbackQuery("bwview", async (ctx) => {
    await ctx.answerCallbackQuery();
    const text = await bwViewText();
    await ctx.reply(short(text), { reply_markup: backKeyboard() });
  });

  bot.callbackQuery("maxlogin", async (ctx) => {
    await ctx.answerCallbackQuery();
    const cfg = await readConfig();
    const cur = cfg.max_login || "?";
    startSession(ctx.from.id, ctx.chat.id, "maxlogin", {}, "value");
    await ctx.reply("Atur Batas Multi-Login\n\nBatas saat ini: " + cur + "\n\nMasukkan batas multi-login baru (angka):", { reply_markup: flowKeyboard() });
  });

  bot.callbackQuery("vpn", async (ctx) => {
    await ctx.answerCallbackQuery();
    await showVpnMenu(ctx);
  });

  bot.callbackQuery("v2ray_create", async (ctx) => {
    await ctx.answerCallbackQuery();
    startSession(ctx.from.id, ctx.chat.id, "v2ray_create", {}, "user");
    await ctx.reply("Buat Akun V2Ray\n\nMasukkan username (huruf, angka, underscore):", { reply_markup: flowKeyboard() });
  });

  bot.callbackQuery("v2ray_list", async (ctx) => {
    await ctx.answerCallbackQuery();
    const result = await runFn(LIB + "/v2ray-list.sh", []);
    await ctx.reply(short(result.text), { reply_markup: vpnBackKeyboard() });
  });

  bot.callbackQuery("v2ray_delete", async (ctx) => {
    await ctx.answerCallbackQuery();
    await showAccountList(ctx, "Hapus Akun V2Ray\n\nPilih akun yang akan dihapus:", "v2ray_del:", LIB + "/v2ray-list.sh", "vpn");
  });

  bot.callbackQuery(/^v2ray_del:(.+)$/, async (ctx) => {
    await ctx.answerCallbackQuery();
    const user = ctx.match[1];
    const kb = new InlineKeyboard()
      .text("Ya, Hapus", "v2ray_del_yes:" + user).text("Tidak", "v2ray_del_no:" + user).row()
      .text("Kembali ke Menu", "back");
    await ctx.reply("Hapus akun V2Ray " + user + "?\n\nAkun dan semua datanya akan dihapus.", { reply_markup: kb });
  });

  bot.callbackQuery(/^v2ray_del_yes:(.+)$/, async (ctx) => {
    await ctx.answerCallbackQuery();
    const user = ctx.match[1];
    const result = await runFn(LIB + "/v2ray-del.sh", [user]);
    const text = result.ok ? result.text : "Gagal:\n" + result.text;
    await ctx.reply(short(text), { reply_markup: vpnBackKeyboard() });
  });

  bot.callbackQuery(/^v2ray_del_no:(.+)$/, async (ctx) => {
    await ctx.answerCallbackQuery();
    await ctx.reply("Penghapusan dibatalkan.", { reply_markup: vpnBackKeyboard() });
  });

  bot.callbackQuery("wg_create", async (ctx) => {
    await ctx.answerCallbackQuery();
    startSession(ctx.from.id, ctx.chat.id, "wg_create", {}, "user");
    await ctx.reply("Buat Akun WireGuard\n\nMasukkan username (huruf, angka, underscore):", { reply_markup: flowKeyboard() });
  });

  bot.callbackQuery("wg_list", async (ctx) => {
    await ctx.answerCallbackQuery();
    const result = await runFn(LIB + "/wg-list.sh", []);
    await ctx.reply(short(result.text), { reply_markup: vpnBackKeyboard() });
  });

  bot.callbackQuery("wg_delete", async (ctx) => {
    await ctx.answerCallbackQuery();
    await showAccountList(ctx, "Hapus Akun WireGuard\n\nPilih akun yang akan dihapus:", "wg_del:", LIB + "/wg-list.sh", "vpn");
  });

  bot.callbackQuery(/^wg_del:(.+)$/, async (ctx) => {
    await ctx.answerCallbackQuery();
    const user = ctx.match[1];
    const kb = new InlineKeyboard()
      .text("Ya, Hapus", "wg_del_yes:" + user).text("Tidak", "wg_del_no:" + user).row()
      .text("Kembali ke Menu", "back");
    await ctx.reply("Hapus akun WireGuard " + user + "?\n\nAkun dan semua datanya akan dihapus.", { reply_markup: kb });
  });

  bot.callbackQuery(/^wg_del_yes:(.+)$/, async (ctx) => {
    await ctx.answerCallbackQuery();
    const user = ctx.match[1];
    const result = await runFn(LIB + "/wg-del.sh", [user]);
    const text = result.ok ? result.text : "Gagal:\n" + result.text;
    await ctx.reply(short(text), { reply_markup: vpnBackKeyboard() });
  });

  bot.callbackQuery(/^wg_del_no:(.+)$/, async (ctx) => {
    await ctx.answerCallbackQuery();
    await ctx.reply("Penghapusan dibatalkan.", { reply_markup: vpnBackKeyboard() });
  });

  bot.callbackQuery("domain", async (ctx) => {
    await ctx.answerCallbackQuery();
    const cfg = await readConfig();
    const cur = cfg.DOMAIN || "(belum diatur)";
    const ip = await vpsIp();
    startSession(ctx.from.id, ctx.chat.id, "domain", { cur: cur, ip: ip }, "domain");
    await ctx.reply("Pointing Domain\n\nDomain saat ini: " + cur + "\nIP VPS: " + ip + "\n\nMasukkan domain baru:", { reply_markup: flowKeyboard() });
  });

  bot.callbackQuery("domain_save_yes", async (ctx) => {
    await ctx.answerCallbackQuery();
    const s = sessions.get(ctx.from.id);
    if (!s || !s.data.domain) { await showMenu(ctx); return; }
    const result = await runDomainSet(s.data.domain, "Y");
    clearSession(ctx.from.id);
    const text = result.ok ? result.text : "Gagal:\n" + result.text;
    await ctx.reply(short(text), { reply_markup: backKeyboard() });
  });

  bot.callbackQuery("domain_save_no", async (ctx) => {
    await ctx.answerCallbackQuery();
    clearSession(ctx.from.id);
    await ctx.reply("Dibatalkan. Domain tidak diubah.", { reply_markup: backKeyboard() });
  });

  bot.callbackQuery("domain_cert_yes", async (ctx) => {
    await ctx.answerCallbackQuery();
    const s = sessions.get(ctx.from.id);
    if (!s || !s.data.domain) { await showMenu(ctx); return; }
    const result = await runDomainSet(s.data.domain, "Y");
    clearSession(ctx.from.id);
    const text = result.ok ? result.text : "Gagal:\n" + result.text;
    await ctx.reply(short(text), { reply_markup: backKeyboard() });
  });

  bot.callbackQuery("domain_cert_no", async (ctx) => {
    await ctx.answerCallbackQuery();
    const s = sessions.get(ctx.from.id);
    if (!s || !s.data.domain) { await showMenu(ctx); return; }
    const result = await runDomainSet(s.data.domain, "N");
    clearSession(ctx.from.id);
    const text = result.ok ? result.text : "Gagal:\n" + result.text;
    await ctx.reply(short(text), { reply_markup: backKeyboard() });
  });

  bot.callbackQuery("autostart", async (ctx) => {
    await ctx.answerCallbackQuery();
    await showAutoStart(ctx);
  });

  bot.callbackQuery("autostart_on", async (ctx) => {
    await ctx.answerCallbackQuery();
    await setConfigValue("AUTOSTART", "1");
    await showAutoStart(ctx);
  });

  bot.callbackQuery("autostart_off", async (ctx) => {
    await ctx.answerCallbackQuery();
    await setConfigValue("AUTOSTART", "0");
    await showAutoStart(ctx);
  });

  bot.callbackQuery("totalbw", async (ctx) => {
    await ctx.answerCallbackQuery();
    await showTotalBw(ctx);
  });

  bot.callbackQuery("totalbw_measure", async (ctx) => {
    await ctx.answerCallbackQuery();
    await ctx.reply("Mengukur kecepatan, mohon tunggu...", { reply_markup: backKeyboard() });
    const result = await runFn(LIB + "/bw-auto.sh", ["--measure"], 120000);
    const text = result.ok ? result.text : "Gagal:\n" + result.text;
    await ctx.reply(short(text), { reply_markup: backKeyboard() });
  });

  bot.callbackQuery("totalbw_manual", async (ctx) => {
    await ctx.answerCallbackQuery();
    const cfg = await readConfig();
    const tot = cfg.TOTAL_BW_Mbps || "?";
    startSession(ctx.from.id, ctx.chat.id, "totalbw_manual", {}, "value");
    await ctx.reply("Total Bandwidth Server\n\nTotal saat ini: " + tot + " Mbps\n\nMasukkan total bandwidth baru (Mbps):", { reply_markup: flowKeyboard() });
  });

  bot.callbackQuery("botinfo", async (ctx) => {
    await ctx.answerCallbackQuery();
    await showBotInfo(ctx);
  });

  bot.on("message:text", async (ctx) => {
    const userId = ctx.from.id;
    const text = (ctx.message.text || "").trim();
    if (text.startsWith("/")) return;
    const s = sessions.get(userId);
    if (!s) {
      await ctx.reply("Gunakan /menu untuk membuka menu.", { reply_markup: mainKeyboard() });
      return;
    }
    touchSession(userId);
    if (s.flow === "create") {
      if (s.step === "user") {
        if (!VALID_USER.test(text)) {
          await ctx.reply("Username tidak valid. Gunakan huruf, angka, atau underscore saja. Masukkan username:", { reply_markup: cancelKeyboard() });
          return;
        }
        s.data.user = text;
        s.step = "pass";
        await ctx.reply("Masukkan password untuk " + text + ":", { reply_markup: cancelKeyboard() });
        return;
      }
      if (s.step === "pass") {
        if (!text) {
          await ctx.reply("Password tidak boleh kosong. Masukkan password:", { reply_markup: cancelKeyboard() });
          return;
        }
        s.data.pass = text;
        s.step = "days";
        await ctx.reply("Masukkan masa aktif (hari, angka):", { reply_markup: cancelKeyboard() });
        return;
      }
      if (s.step === "days") {
        if (!VALID_NUM.test(text) || Number(text) <= 0) {
          await ctx.reply("Masa aktif tidak valid. Masukkan angka hari (lebih dari 0):", { reply_markup: cancelKeyboard() });
          return;
        }
        s.data.days = text;
        s.step = "down";
        await ctx.reply("Masukkan limit download (Mbps, 0 = tanpa limit):", { reply_markup: cancelKeyboard() });
        return;
      }
      if (s.step === "down") {
        if (!VALID_NUM.test(text)) {
          await ctx.reply("Limit tidak valid. Masukkan angka Mbps (0 = tanpa limit):", { reply_markup: cancelKeyboard() });
          return;
        }
        s.data.down = text;
        s.step = "up";
        await ctx.reply("Masukkan limit upload (Mbps, 0 = tanpa limit):", { reply_markup: cancelKeyboard() });
        return;
      }
      if (s.step === "up") {
        if (!VALID_NUM.test(text)) {
          await ctx.reply("Limit tidak valid. Masukkan angka Mbps (0 = tanpa limit):", { reply_markup: cancelKeyboard() });
          return;
        }
        const d = s.data;
        const down = d.down;
        const up = text;
        clearSession(userId);
        await ctx.reply("Membuat akun " + d.user + " ...");
        const result = await runFn(LIB + "/user-add.sh", [d.user, d.pass, d.days]);
        if (!result.ok) {
          await ctx.reply("Gagal:\n" + short(result.text), { reply_markup: backKeyboard() });
          return;
        }
        let bwNote = "";
        const bwDown = down === "0" ? "Tanpa limit" : down + " Mbps";
        const bwUp = up === "0" ? "Tanpa limit" : up + " Mbps";
        if (down !== "0" || up !== "0") {
          const bwResult = await runFn(LIB + "/bw-set.sh", [d.user, down, up]);
          if (!bwResult.ok) bwNote = "\nPERINGATAN: Akun berhasil dibuat, tetapi limit bandwidth TIDAK terpasang (bw-set gagal).";
        }
        const expMatch = result.text.match(/berlaku sampai ([0-9]{4}-[0-9]{2}-[0-9]{2})/);
        const exp = expMatch ? expMatch[1] : "-";
        const info = "Berhasil:\nUsername: " + d.user + "\nPassword: " + d.pass + "\nBerlaku sampai: " + exp + "\nBandwidth Download: " + bwDown + "\nBandwidth Upload: " + bwUp + bwNote;
        await ctx.reply(info, { reply_markup: backKeyboard() });
        return;
      }
    }
    if (s.flow === "bw") {
      if (s.step === "down") {
        if (!VALID_NUM.test(text)) {
          await ctx.reply("Limit tidak valid. Masukkan angka Mbps (0 = hapus limit):", { reply_markup: cancelKeyboard() });
          return;
        }
        s.data.down = text;
        s.step = "up";
        await ctx.reply("Masukkan limit upload (Mbps, 0 = hapus limit):", { reply_markup: cancelKeyboard() });
        return;
      }
      if (s.step === "up") {
        if (!VALID_NUM.test(text)) {
          await ctx.reply("Limit tidak valid. Masukkan angka Mbps (0 = hapus limit):", { reply_markup: cancelKeyboard() });
          return;
        }
        const d = s.data;
        clearSession(userId);
        await ctx.reply("Mengatur bandwidth " + d.user + " ...");
        const result = await runFn(LIB + "/bw-set.sh", [d.user, d.down, text]);
        if (!result.ok) await ctx.reply("Gagal:\n" + short(result.text), { reply_markup: backKeyboard() });
        else await ctx.reply(short(result.text), { reply_markup: backKeyboard() });
        return;
      }
    }
    if (s.flow === "maxlogin") {
      if (s.step === "value") {
        const n = text.replace(/[^0-9]/g, "");
        if (!/^[0-9]+$/.test(n)) {
          await ctx.reply("Harus angka. Masukkan batas multi-login baru (angka):", { reply_markup: flowKeyboard() });
          return;
        }
        await setConfigValue("max_login", n);
        clearSession(userId);
        await ctx.reply("Batas multi-login baru: " + n, { reply_markup: backKeyboard() });
        return;
      }
    }
    if (s.flow === "totalbw_manual") {
      if (s.step === "value") {
        if (!VALID_NUM.test(text)) {
          await ctx.reply("Harus angka. Masukkan total bandwidth baru (Mbps):", { reply_markup: flowKeyboard() });
          return;
        }
        const result = await runFn(LIB + "/bw-auto.sh", ["--set-total", text], 120000);
        clearSession(userId);
        const msg = result.ok ? result.text : "Gagal:\n" + result.text;
        await ctx.reply(short(msg), { reply_markup: backKeyboard() });
        return;
      }
    }
    if (s.flow === "domain") {
      if (s.step === "domain") {
        if (!VALID_DOMAIN.test(text)) {
          await ctx.reply("Format domain tidak valid: " + text + "\n\nMasukkan domain baru:", { reply_markup: flowKeyboard() });
          return;
        }
        if (text === s.data.cur) {
          clearSession(userId);
          await ctx.reply("Domain sudah " + text + ", tidak ada perubahan.", { reply_markup: backKeyboard() });
          return;
        }
        const ip = s.data.ip || await vpsIp();
        const dns = await dnsCheck(text, ip);
        s.data.domain = text;
        if (!dns.ok) {
          const warn = dns.resolved.length === 0
            ? "PERINGATAN: Domain " + text + " tidak bisa di-resolve (tidak ada DNS)."
            : "PERINGATAN: DNS " + text + " mengarah ke " + dns.resolved.join(" ") + " (bukan " + ip + ").";
          s.step = "confirm_save";
          const kb = new InlineKeyboard()
            .text("Ya, Simpan", "domain_save_yes").text("Tidak", "domain_save_no").row()
            .text("Kembali", "backstep");
          await ctx.reply(warn + "\nLayanan yang sedang jalan TIDAK diubah.\n\nTetap simpan domain ini di config?", { reply_markup: kb });
          return;
        }
        const cert = await runFn("ls", ["/etc/letsencrypt/live/" + text + "/fullchain.pem"]);
        if (!cert.ok) {
          s.step = "confirm_cert";
          const kb = new InlineKeyboard()
            .text("Ya, Terbitkan", "domain_cert_yes").text("Tidak", "domain_cert_no").row()
            .text("Kembali", "backstep");
          await ctx.reply("DNS OK: " + text + " mengarah ke " + ip + ".\nSertifikat untuk " + text + " belum ada.\n\nTerbitkan sertifikat Lets Encrypt sekarang?", { reply_markup: kb });
          return;
        }
        const result = await runDomainSet(text, null);
        clearSession(userId);
        const msg = result.ok ? result.text : "Gagal:\n" + result.text;
        await ctx.reply(short(msg), { reply_markup: backKeyboard() });
        return;
      }
    }
    if (s.flow === "v2ray_create" || s.flow === "wg_create") {
      const label = s.flow === "v2ray_create" ? "V2Ray" : "WireGuard";
      const script = s.flow === "v2ray_create" ? "/v2ray-add.sh" : "/wg-add.sh";
      if (s.step === "user") {
        if (!VALID_USER.test(text)) {
          await ctx.reply("Username tidak valid. Gunakan huruf, angka, underscore saja.", { reply_markup: flowKeyboard() });
          return;
        }
        s.data.user = text;
        s.step = "days";
        await ctx.reply("Masukkan masa aktif (hari, angka):", { reply_markup: flowKeyboard() });
        return;
      }
      if (s.step === "days") {
        if (!VALID_NUM.test(text) || Number(text) <= 0) {
          await ctx.reply("Harus angka lebih dari 0. Masukkan masa aktif (hari, angka):", { reply_markup: flowKeyboard() });
          return;
        }
        const d = s.data;
        const result = await runFn(LIB + script, [d.user, text]);
        clearSession(userId);
        if (!result.ok) {
          await ctx.reply("Gagal:\n" + result.text, { reply_markup: backKeyboard() });
          return;
        }
        if (s.flow === "v2ray_create") {
          await ctx.reply(short(result.text), { reply_markup: backKeyboard() });
          return;
        }
        const parts = result.text.split("--- QR Code ---");
        await ctx.reply(short(parts[0].trim()), { reply_markup: backKeyboard() });
        const qrPath = "/tmp/wg-qr-" + d.user + ".png";
        const qr = await runFn("bash", ["-c", "qrencode -t PNG -o " + qrPath + " < /tmp/wg-client.conf"]);
        if (qr.ok) {
          await ctx.replyWithPhoto(new InputFile(qrPath), { caption: "QR Code WireGuard: " + d.user });
          await runFn("bash", ["-c", "rm -f " + qrPath]);
        }
        return;
      }
    }
    clearSession(userId);
    await ctx.reply("Sesi berakhir. Gunakan /menu untuk membuka menu.", { reply_markup: mainKeyboard() });
  });

  bot.catch((err) => {
    console.error("Bot error:", err.message);
  });

  return { bot, sessions };
}

if (require.main === module) {
  loadEnv();
  const token = process.env.BOT_TOKEN;
  if (!token) {
    console.error("BOT_TOKEN belum diatur. Isi /root/ssh-bot/.env atau jalankan dari menu SSH Manager.");
    process.exit(1);
  }
  const created = createBot({ token });
  created.bot.start();
  console.log("SSH Manager Bot berjalan.");
}

module.exports = { createBot, parseUsers, parseConfig, formatByte };
