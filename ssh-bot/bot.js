const fs = require("node:fs");
const { execFile } = require("node:child_process");
const { Bot, InlineKeyboard } = require("grammy");
const ENV_PATH = "/root/ssh-bot/.env";
const LIB = "/root/ssh-manager/lib";
try {
  for (const line of fs.readFileSync(ENV_PATH, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);
    if (m && !process.env[m[1]]) {
      process.env[m[1]] = m[2].trim();
    }
  }
} catch (e) {
  console.error("Gagal membaca .env:", e.message);
}
const BOT_TOKEN = (process.env.BOT_TOKEN || "").trim();
const OWNER_ID = Number(process.env.OWNER_ID || "8685000550");
if (!BOT_TOKEN) {
  console.error("BOT_TOKEN kosong. Isi BOT_TOKEN di /root/ssh-bot/.env.");
  process.exit(1);
}
const bot = new Bot(BOT_TOKEN);
const VALID_USER = /^[A-Za-z0-9_]+$/;
const VALID_NUM = /^\d+$/;
function run(file, args) {
  return new Promise((resolve) => {
    execFile(file, args, { timeout: 60000, maxBuffer: 1024 * 1024 }, (error, stdout, stderr) => {
      const out = ((stdout || "") + (stderr || "")).trim();
      resolve({ ok: !error, text: out || "(tidak ada output)", code: error ? error.code : 0 });
    });
  });
}
function short(text) {
  return text.length > 3500 ? text.slice(0, 3500) + "\n..." : text;
}
bot.use(async (ctx, next) => {
  if (!ctx.from || ctx.from.id !== OWNER_ID) {
    try {
      if (ctx.message) {
        await ctx.reply("Akses ditolak. Bot ini hanya untuk owner.");
      } else if (ctx.callbackQuery) {
        await ctx.answerCallbackQuery("Akses ditolak.");
      }
    } catch (e) {}
    return;
  }
  await next();
});
const HELP = "Perintah SSH Manager:\n/create <username> <password> <hari> [down] [up] - Buat akun SSH\n/list - Daftar akun SSH\n/del <username> - Hapus akun SSH\n/bw <username> <down> <up> - Atur bandwidth (Mbps)\n/status - Status layanan\n/menu - Menu tombol";
bot.command("start", async (ctx) => {
  await ctx.reply("Halo, Owner! Selamat datang di SSH Manager Bot.\n\n" + HELP);
});
bot.command("menu", async (ctx) => {
  const keyboard = new InlineKeyboard()
    .text("Buat Akun", "menu_create").text("Daftar Akun", "menu_list").row()
    .text("Hapus Akun", "menu_del").text("Bandwidth", "menu_bw").row()
    .text("Status", "menu_status");
  await ctx.reply("Menu SSH Manager:", { reply_markup: keyboard });
});
async function statusText() {
  const services = ["ssh", "ws-ssh-proxy", "stunnel4", "dropbear", "squid", "openvpn-server@server", "nginx"];
  const svc = await run("systemctl", ["is-active"].concat(services));
  const states = svc.text.split("\n");
  const lines = services.map((name, i) => name + ": " + (states[i] || "?"));
  const ports = await run("ss", ["-tlnp"]);
  return "Status layanan:\n" + lines.join("\n") + "\n\nPort listen (ss -tlnp):\n" + short(ports.text);
}
bot.callbackQuery("menu_create", async (ctx) => {
  await ctx.answerCallbackQuery();
  await ctx.reply("Buat akun dengan:\n/create <username> <password> <hari>\nContoh: /create user1 rahasia123 30");
});
bot.callbackQuery("menu_list", async (ctx) => {
  await ctx.answerCallbackQuery();
  const result = await run(LIB + "/user-list.sh", []);
  await ctx.reply(short(result.text));
});
bot.callbackQuery("menu_del", async (ctx) => {
  await ctx.answerCallbackQuery();
  await ctx.reply("Hapus akun dengan:\n/del <username>\nContoh: /del user1");
});
bot.callbackQuery("menu_bw", async (ctx) => {
  await ctx.answerCallbackQuery();
  await ctx.reply("Atur bandwidth dengan:\n/bw <username> <down> <up>\nContoh: /bw user1 10 5");
});
bot.callbackQuery("menu_status", async (ctx) => {
  await ctx.answerCallbackQuery();
  await ctx.reply(short(await statusText()));
});
bot.command("create", async (ctx) => {
  const args = ctx.match.trim().split(/\s+/).filter(Boolean);
  if (args.length < 3 || args.length > 5) {
    await ctx.reply("Format salah. Gunakan:\n/create <username> <password> <hari> [down] [up]\nContoh: /create user1 rahasia123 30 10 5");
    return;
  }
  const user = args[0];
  const pass = args[1];
  const days = args[2];
  const down = args[3] === undefined ? "0" : args[3];
  const up = args[4] === undefined ? "0" : args[4];
  if (!VALID_USER.test(user)) {
    await ctx.reply("Username tidak valid. Hanya huruf, angka, dan underscore.");
    return;
  }
  if (!VALID_NUM.test(days) || Number(days) <= 0) {
    await ctx.reply("Masa aktif tidak valid. Isi jumlah hari (angka > 0).");
    return;
  }
  if (!VALID_NUM.test(down) || !VALID_NUM.test(up)) {
    await ctx.reply("Limit bandwidth tidak valid. Isi down/up dengan angka 0 atau lebih (contoh: 10 5).");
    return;
  }
  await ctx.reply("Membuat akun " + user + " ...");
  const result = await run(LIB + "/user-add.sh", [user, pass, days]);
  if (!result.ok) {
    await ctx.reply("Gagal:\n" + short(result.text));
    return;
  }
  let bwNote = "";
  let bwDown = down === "0" ? "Tanpa limit" : down + " Mbps";
  let bwUp = up === "0" ? "Tanpa limit" : up + " Mbps";
  if (down !== "0" || up !== "0") {
    const bw = await run(LIB + "/bw-set.sh", [user, down, up]);
    if (!bw.ok) {
      bwNote = "\nPERINGATAN: Akun berhasil dibuat, tetapi limit bandwidth TIDAK terpasang (bw-set gagal).";
    }
  }
  const m = result.text.match(/berlaku sampai (\d{4}-\d{2}-\d{2})/);
  const exp = m ? m[1] : "-";
  const info = "Berhasil:\nUsername: " + user + "\nPassword: " + pass + "\nBerlaku sampai: " + exp + "\nBandwidth Download: " + bwDown + "\nBandwidth Upload: " + bwUp + bwNote;
  await ctx.reply(info);
});
bot.command("list", async (ctx) => {
  const result = await run(LIB + "/user-list.sh", []);
  await ctx.reply(short(result.text));
});
bot.command("del", async (ctx) => {
  const args = ctx.match.trim().split(/\s+/).filter(Boolean);
  if (args.length !== 1) {
    await ctx.reply("Format salah. Gunakan:\n/del <username>\nContoh: /del user1");
    return;
  }
  const user = args[0];
  if (!VALID_USER.test(user)) {
    await ctx.reply("Username tidak valid. Hanya huruf, angka, dan underscore.");
    return;
  }
  await ctx.reply("Menghapus akun " + user + " ...");
  const result = await run(LIB + "/user-del.sh", [user]);
  await ctx.reply((result.ok ? "Berhasil:\n" : "Gagal:\n") + short(result.text));
});
bot.command("bw", async (ctx) => {
  const args = ctx.match.trim().split(/\s+/).filter(Boolean);
  if (args.length !== 3) {
    await ctx.reply("Format salah. Gunakan:\n/bw <username> <down> <up>\nContoh: /bw user1 10 5");
    return;
  }
  const user = args[0];
  const down = args[1];
  const up = args[2];
  if (!VALID_USER.test(user)) {
    await ctx.reply("Username tidak valid. Hanya huruf, angka, dan underscore.");
    return;
  }
  if (!VALID_NUM.test(down) || !VALID_NUM.test(up) || Number(down) <= 0 || Number(up) <= 0) {
    await ctx.reply("Bandwidth tidak valid. Isi down dan up dalam Mbps (angka > 0).");
    return;
  }
  await ctx.reply("Mengatur bandwidth " + user + " ...");
  const result = await run(LIB + "/bw-set.sh", [user, down, up]);
  await ctx.reply((result.ok ? "Berhasil:\n" : "Gagal:\n") + short(result.text));
});
bot.command("status", async (ctx) => {
  await ctx.reply(short(await statusText()));
});
bot.catch((err) => {
  console.error("Bot error:", err);
});
bot.start();
