const { createBot } = require("./bot.js");
const OWNER_ID = 8685000550;
const OTHER_ID = 123456789;
const calls = [];
const replies = [];
const photos = [];

async function fakeRun(file, args) {
  calls.push({ file, args: args.slice() });
  const base = file.split("/").pop();
  if (base === "user-add.sh") return { ok: true, text: "Akun dibuat: " + args[0] + ", berlaku sampai 2027-01-01", code: 0 };
  if (base === "user-del.sh") return { ok: true, text: "Akun dihapus: " + args[0], code: 0 };
  if (base === "user-list.sh") return { ok: true, text: "USERNAME EXPIRY STATUS ONLINE BANDWIDTH UID\nMenu 2026-12-31 AKTIF OFFLINE 1/1 Mbps (otomatis: 1 Mbps) 1001\nsukaloli AKTIF ONLINE (1) 10000/10000 Mbps 1000\nMuksin 2027-01-01 AKTIF OFFLINE 1/1 Mbps (otomatis: 1 Mbps) 1002", code: 0 };
  if (base === "bw-set.sh") return { ok: true, text: "Bandwidth " + args[0] + ": down " + args[1] + " Mbps, up " + args[2] + " Mbps (mark 2003, iface eth0)", code: 0 };
  if (base === "bw-auto.sh") {
    if (args[0] === "--measure") return { ok: true, text: "Hasil ukur speedtest-cli: Download 525 Mbps. TOTAL_BW_Mbps=525.\nTOTAL=525 Mbps, manual=0 Mbps (0 akun), otomatis=3 akun, masing-masing 175 Mbps (sisa 0 Mbps dibagi ke 0 akun pertama).", code: 0 };
    if (args[0] === "--set-total") return { ok: true, text: "TOTAL_BW_Mbps diatur ke " + args[1] + " Mbps.\nTOTAL=" + args[1] + " Mbps, manual=0 Mbps (0 akun), otomatis=3 akun, masing-masing 200 Mbps (sisa 0 Mbps dibagi ke 0 akun pertama).", code: 0 };
    return { ok: true, text: "TOTAL=525 Mbps, manual=0 Mbps (0 akun), otomatis=3 akun, masing-masing 175 Mbps (sisa 0 Mbps dibagi ke 0 akun pertama).", code: 0 };
  }
  if (base === "v2ray-add.sh") return { ok: true, text: "Akun V2Ray dibuat: " + args[0] + "\nUUID: 11111111-2222-3333-4444-555555555555\nBerlaku sampai: 2027-01-01\nDomain: domain-anda.com (port 8443)\nVMess: vmess://dmVzc2tleQ==\nVLESS: vless://11111111-2222-3333-4444-555555555555@domain-anda.com:8443?path=/vless&security=tls&encryption=none&type=ws#" + args[0], code: 0 };
  if (base === "v2ray-del.sh") return { ok: true, text: "Akun V2Ray dihapus: " + args[0], code: 0 };
  if (base === "v2ray-list.sh") return { ok: true, text: "USERNAME UUID EXPIRED DIBUAT\nvuser1 11111111-2222-3333-4444-555555555555 2027-01-01 2025-01-01\nvuser2 22222222-3333-4444-5555-666666666666 2027-02-01 2025-01-02", code: 0 };
  if (base === "wg-add.sh") return { ok: true, text: "Peer WireGuard dibuat: " + args[0] + "\nIP: 10.7.0.5\nBerlaku sampai: 2027-01-01\n--- Config ---\n[Interface]\nPrivateKey = TESTPRIVKEY\nAddress = 10.7.0.5/32\nDNS = 1.1.1.1\n[Peer]\nPublicKey = TESTSRVPUB\nEndpoint = domain-anda.com:51820\nAllowedIPs = 0.0.0.0/0\nPersistentKeepalive = 25\n--- QR Code ---\n(QR ANSI)", code: 0 };
  if (base === "wg-del.sh") return { ok: true, text: "Peer WireGuard dihapus: " + args[0], code: 0 };
  if (base === "wg-list.sh") return { ok: true, text: "USERNAME IP EXPIRED DIBUAT\nwguser1 10.7.0.5 2027-01-01 2025-01-01\nwguser2 10.7.0.6 2027-02-01 2025-01-02", code: 0 };
  if (file === "systemctl") return { ok: true, text: "active\nactive\ninactive\nactive\nactive\nactive\nactive", code: 0 };
  if (file === "ss") return { ok: true, text: "LISTEN 0 4096 0.0.0.0:22 0.0.0.0:*", code: 0 };
  if (file === "cat") {
    if (args[0] === "/root/ssh-manager/config") return { ok: true, text: "max_login=2\nDOMAIN=domain-anda.com\nAUTOSTART=1\nTOTAL_BW_Mbps=525", code: 0 };
    if (args[0] === "/root/ssh-manager/users.db") return { ok: true, text: "Menu:2026-12-31:2025-01-01\nsukaloli:2027-01-01:2025-01-01\nMuksin:2027-01-01:2025-01-01", code: 0 };
    if (args[0] === "/root/ssh-manager/bw.db") return { ok: true, text: "Menu:175:175:2001\nsukaloli:175:175:2000\nMuksin:175:175:2002", code: 0 };
    if (args[0] === "/proc/net/dev") return { ok: true, text: "Inter-|   Receive                                                |  Transmit\n face |bytes    packets errs drop fifo frame compressed multicast|bytes    packets errs drop fifo colls carrier compressed\n  eth0: 104857600 1000 0 0 0 0 0 0 52428800 500 0 0 0 0 0 0\n    lo: 1000 10 0 0 0 0 0 0 1000 10 0 0 0 0 0 0", code: 0 };
    if (args[0] === "/root/ssh-bot/.env") return { ok: true, text: "BOT_TOKEN=123456:TESTTOKEN\nOWNER_ID=8685000550", code: 0 };
    return { ok: true, text: "", code: 0 };
  }
  if (file === "iptables") return { ok: true, text: "Chain OUTPUT (policy ACCEPT)\n pkts bytes target prot opt in out source destination\n  100 1048576 MARK all -- * * 0.0.0.0/0 0.0.0.0/0 MARK xset 0x7d1 owner UID match 1001\n  200 2097152 MARK all -- * * 0.0.0.0/0 0.0.0.0/0 MARK xset 0x7d0 owner UID match 1000\n  50 524288 MARK all -- * * 0.0.0.0/0 0.0.0.0/0 MARK xset 0x7d2 owner UID match 1002", code: 0 };
  if (file === "id") {
    const uids = { Menu: "1001", sukaloli: "1000", Muksin: "1002" };
    return { ok: true, text: uids[args[1]] || "9999", code: 0 };
  }
  if (file === "dig") {
    const dom = args[1] || "";
    if (dom === "baik.example.com" || dom === "sertifikat.example.com") return { ok: true, text: "203.0.113.10", code: 0 };
    if (dom === "buruk.example.com") return { ok: true, text: "203.0.113.9", code: 0 };
    return { ok: true, text: "", code: 0 };
  }
  if (file === "hostname") return { ok: true, text: "203.0.113.10", code: 0 };
  if (file === "ls") {
    if (args[0] && args[0].indexOf("sertifikat.example.com") >= 0) return { ok: true, text: args[0], code: 0 };
    return { ok: false, text: "ls: cannot access '" + args[0] + "': No such file or directory", code: 2 };
  }
  if (file === "bash") {
    const script = args[1] || "";
    if (script.indexOf("domain-set.sh") >= 0) {
      const m = script.match(/'([A-Za-z0-9.-]+)'/);
      return { ok: true, text: "Domain diubah ke " + (m ? m[1] : "?") + " dan layanan diperbarui.", code: 0 };
    }
    return { ok: true, text: "", code: 0 };
  }
  return { ok: true, text: "(tidak ada output)", code: 0 };
}

function makeMessageUpdate(id, fromId, text) {
  const cmd = text.split(" ")[0];
  const msg = { message_id: id, from: { id: fromId, is_bot: false, first_name: "Test" }, chat: { id: fromId, type: "private" }, date: Math.floor(Date.now() / 1000), text };
  if (text.startsWith("/")) msg.entities = [{ type: "bot_command", offset: 0, length: cmd.length }];
  return { update_id: id, message: msg };
}

function makeCallbackUpdate(id, fromId, data) {
  return { update_id: id, callback_query: { id: "cb" + id, from: { id: fromId, is_bot: false, first_name: "Test" }, message: { message_id: 1, from: { id: 0, is_bot: true, first_name: "Bot" }, chat: { id: fromId, type: "private" }, date: Math.floor(Date.now() / 1000), text: "Menu" }, data } };
}

let passed = 0;
let failed = 0;

function check(name, cond, extra) {
  if (cond) {
    passed++;
    console.log("PASS " + name);
  } else {
    failed++;
    console.log("FAIL " + name + (extra ? " :: " + extra : ""));
  }
}

function lastReply() {
  return replies[replies.length - 1];
}

async function main() {
  const created = createBot({ token: "123456:TESTTOKEN", run: fakeRun, sessionTimeoutMs: 60000, botInfo: { id: 123456, is_bot: true, first_name: "TestBot", username: "testbot", can_join_groups: true, can_read_all_group_messages: false, supports_inline_queries: false } });
  const bot = created.bot;
  bot.api.config.use(async (prev, method, payload, signal) => {
    if (method === "sendMessage") {
      replies.push({ chatId: payload.chat_id, text: payload.text, extra: payload });
      return { ok: true, result: { message_id: replies.length, chat: { id: payload.chat_id, type: "private" }, date: Math.floor(Date.now() / 1000), text: payload.text } };
    }
    if (method === "answerCallbackQuery") return { ok: true, result: true };
  if (method === "sendPhoto") { photos.push({ chatId: payload.chat_id, caption: payload.caption }); return { ok: true, result: { message_id: photos.length + 1000, chat: { id: payload.chat_id, type: "private" }, date: Math.floor(Date.now() / 1000), caption: payload.caption } }; }
    return prev(method, payload, signal);
  });
  let uid = 1;
  async function sendText(fromId, text) {
    await bot.handleUpdate(makeMessageUpdate(uid++, fromId, text));
  }
  async function sendCallback(fromId, data) {
    await bot.handleUpdate(makeCallbackUpdate(uid++, fromId, data));
  }

  const callsBefore = calls.length;
  await sendText(OTHER_ID, "/start");
  check("non-owner ditolak", replies.length > 0 && lastReply().text.includes("Akses ditolak"), lastReply() && lastReply().text);
  check("non-owner tidak memanggil lib", calls.length === callsBefore);

  await sendText(OWNER_ID, "/start");
  check("/start menyapa owner", lastReply().text.includes("Halo, Owner"));
  check("/start menampilkan tombol Buat Akun", JSON.stringify(lastReply().extra).includes("Buat Akun"));

  await sendText(OWNER_ID, "/menu");
  check("/menu menampilkan menu", lastReply().text.includes("Menu SSH Manager"));
  check("/menu menampilkan tombol Hapus Akun", JSON.stringify(lastReply().extra).includes("Hapus Akun"));

  await sendCallback(OWNER_ID, "create");
  check("create menanyakan username", lastReply().text.includes("Masukkan username"));
  await sendText(OWNER_ID, "user baru");
  check("username tidak valid ditolak", lastReply().text.includes("tidak valid"));
  await sendText(OWNER_ID, "testuser");
  check("create menanyakan password", lastReply().text.includes("Masukkan password"));
  await sendText(OWNER_ID, "rahasia123");
  check("create menanyakan masa aktif", lastReply().text.includes("masa aktif"));
  await sendText(OWNER_ID, "30");
  check("create menanyakan limit download", lastReply().text.includes("limit download"));
  await sendText(OWNER_ID, "10");
  check("create menanyakan limit upload", lastReply().text.includes("limit upload"));
  await sendText(OWNER_ID, "5");
  const addCall = calls.find((c) => c.file.endsWith("user-add.sh"));
  check("user-add dipanggil dengan argumen benar", !!addCall && addCall.args.join(",") === "testuser,rahasia123,30", JSON.stringify(addCall));
  const bwCall = calls.find((c) => c.file.endsWith("bw-set.sh"));
  check("bw-set dipanggil dengan limit benar", !!bwCall && bwCall.args.join(",") === "testuser,10,5", JSON.stringify(bwCall));
  check("info akun lengkap ditampilkan", lastReply().text.includes("Username: testuser") && lastReply().text.includes("Password: rahasia123") && lastReply().text.includes("Berlaku sampai: 2027-01-01") && lastReply().text.includes("Bandwidth Download: 10 Mbps") && lastReply().text.includes("Bandwidth Upload: 5 Mbps"), lastReply().text);
  check("tombol Kembali tersedia setelah buat akun", JSON.stringify(lastReply().extra).includes("Kembali ke Menu"));

  const listBefore = calls.filter((c) => c.file.endsWith("user-list.sh")).length;
  await sendCallback(OWNER_ID, "list");
  check("list memanggil user-list.sh", calls.filter((c) => c.file.endsWith("user-list.sh")).length === listBefore + 1);
  check("list menampilkan akun", lastReply().text.includes("sukaloli") && lastReply().text.includes("Muksin"));

  await sendCallback(OWNER_ID, "delete");
  check("delete menampilkan tombol akun", JSON.stringify(lastReply().extra).includes("del:Muksin"));
  await sendCallback(OWNER_ID, "del:Muksin");
  check("del menanyakan konfirmasi", lastReply().text.includes("Hapus akun Muksin?") && JSON.stringify(lastReply().extra).includes("Ya, Hapus"));
  const delBefore = calls.filter((c) => c.file.endsWith("user-del.sh")).length;
  await sendCallback(OWNER_ID, "del_yes:Muksin");
  check("del_yes memanggil user-del.sh", calls.filter((c) => c.file.endsWith("user-del.sh")).length === delBefore + 1);
  check("del_yes menampilkan hasil hapus", lastReply().text.includes("Akun dihapus: Muksin"));

  await sendCallback(OWNER_ID, "delete");
  await sendCallback(OWNER_ID, "del:Menu");
  await sendCallback(OWNER_ID, "del_no:Menu");
  check("del_no membatalkan tanpa memanggil user-del", calls.filter((c) => c.file.endsWith("user-del.sh")).length === delBefore + 1);
  check("del_no menampilkan pembatalan", lastReply().text.includes("dibatalkan"));

  await sendCallback(OWNER_ID, "bw");
  check("bw menampilkan tombol akun", JSON.stringify(lastReply().extra).includes("bw_pick:sukaloli"));
  await sendCallback(OWNER_ID, "bw_pick:sukaloli");
  check("bw menanyakan limit download", lastReply().text.includes("limit download"));
  await sendText(OWNER_ID, "20");
  check("bw menanyakan limit upload", lastReply().text.includes("limit upload"));
  await sendText(OWNER_ID, "10");
  const bwCall2 = calls.filter((c) => c.file.endsWith("bw-set.sh")).pop();
  check("bw-set dipanggil untuk atur bandwidth", !!bwCall2 && bwCall2.args.join(",") === "sukaloli,20,10", JSON.stringify(bwCall2));
  check("bw menampilkan hasil", lastReply().text.includes("Bandwidth sukaloli: down 20 Mbps"));

  await sendCallback(OWNER_ID, "status");
  check("status menampilkan layanan", lastReply().text.includes("Status layanan") && lastReply().text.includes("ssh:"));

  await sendCallback(OWNER_ID, "create");
  await sendText(OWNER_ID, "bataluser");
  await sendCallback(OWNER_ID, "cancel");
  check("cancel membatalkan sesi", lastReply().text.includes("Dibatalkan"));
  const rBefore = replies.length;
  await sendText(OWNER_ID, "teks setelah batal");
  check("teks setelah batal tidak melanjutkan alur", replies.length === rBefore + 1 && lastReply().text.includes("/menu"));

  await sendCallback(OWNER_ID, "back");
  check("back menampilkan menu", lastReply().text.includes("Menu SSH Manager"));

  await sendText(OWNER_ID, "/menu");
  check("menu menampilkan tombol Lihat Bandwidth", JSON.stringify(lastReply().extra).includes("Lihat Bandwidth"));
  check("menu menampilkan tombol V2Ray / WG", JSON.stringify(lastReply().extra).includes("V2Ray / WG"));
  check("menu menampilkan tombol Pointing Domain", JSON.stringify(lastReply().extra).includes("Pointing Domain"));
  check("menu menampilkan tombol Auto-Menu", JSON.stringify(lastReply().extra).includes("Auto-Menu"));
  check("menu menampilkan tombol Total Bandwidth", JSON.stringify(lastReply().extra).includes("Total Bandwidth"));
  check("menu menampilkan tombol Bot Telegram", JSON.stringify(lastReply().extra).includes("Bot Telegram"));

  await sendCallback(OWNER_ID, "bwview");
  check("bwview menampilkan pemakaian per user", lastReply().text.includes("Lihat Bandwidth") && lastReply().text.includes("sukaloli"));
  check("bwview menampilkan total pemakaian", lastReply().text.includes("Total pemakaian semua user: 3.5 MiB"));
  check("bwview menampilkan total eth0", lastReply().text.includes("Total traffic eth0: 150.0 MiB"));

  await sendCallback(OWNER_ID, "maxlogin");
  check("maxlogin menampilkan batas saat ini", lastReply().text.includes("Batas saat ini: 2"));
  check("maxlogin menanyakan batas baru", lastReply().text.includes("Masukkan batas multi-login baru"));
  await sendText(OWNER_ID, "abc");
  check("maxlogin menolak bukan angka", lastReply().text.includes("Harus angka"));
  await sendText(OWNER_ID, "5");
  check("maxlogin menyimpan batas baru", lastReply().text.includes("Batas multi-login baru: 5"));
  check("maxlogin memanggil bash sed", calls.some((c) => c.file === "bash" && c.args[1].indexOf("max_login=5") >= 0));

  await sendCallback(OWNER_ID, "vpn");
  check("vpn menampilkan submenu", lastReply().text.includes("V2Ray / VMess / WireGuard") && JSON.stringify(lastReply().extra).includes("V2Ray: Buat Akun"));

  await sendCallback(OWNER_ID, "v2ray_create");
  check("v2ray_create menanyakan username", lastReply().text.includes("Masukkan username"));
  await sendText(OWNER_ID, "vbaru");
  check("v2ray_create menanyakan masa aktif", lastReply().text.includes("Masukkan masa aktif"));
  await sendText(OWNER_ID, "30");
  check("v2ray_create memanggil v2ray-add.sh", calls.some((c) => c.file.endsWith("v2ray-add.sh") && c.args[0] === "vbaru" && c.args[1] === "30"));
  check("v2ray_create menampilkan link vmess", lastReply().text.includes("vmess://"));
  check("v2ray_create menampilkan link vless", lastReply().text.includes("vless://"));

  await sendCallback(OWNER_ID, "v2ray_list");
  check("v2ray_list memanggil v2ray-list.sh", calls.some((c) => c.file.endsWith("v2ray-list.sh")));
  check("v2ray_list menampilkan akun", lastReply().text.includes("vuser1"));

  await sendCallback(OWNER_ID, "v2ray_delete");
  check("v2ray_delete menampilkan tombol akun", JSON.stringify(lastReply().extra).includes("v2ray_del:vuser1"));
  await sendCallback(OWNER_ID, "v2ray_del:vuser1");
  check("v2ray_del menanyakan konfirmasi", lastReply().text.includes("Hapus akun V2Ray vuser1?") && JSON.stringify(lastReply().extra).includes("Ya, Hapus"));
  await sendCallback(OWNER_ID, "v2ray_del_yes:vuser1");
  check("v2ray_del_yes memanggil v2ray-del.sh", calls.some((c) => c.file.endsWith("v2ray-del.sh") && c.args[0] === "vuser1"));
  check("v2ray_del_yes menampilkan hasil hapus", lastReply().text.includes("Akun V2Ray dihapus: vuser1"));

  await sendCallback(OWNER_ID, "v2ray_delete");
  await sendCallback(OWNER_ID, "v2ray_del:vuser2");
  await sendCallback(OWNER_ID, "v2ray_del_no:vuser2");
  check("v2ray_del_no membatalkan", lastReply().text.includes("dibatalkan"));

  await sendCallback(OWNER_ID, "wg_create");
  check("wg_create menanyakan username", lastReply().text.includes("Masukkan username"));
  await sendText(OWNER_ID, "wgbaru");
  check("wg_create menanyakan masa aktif", lastReply().text.includes("Masukkan masa aktif"));
  await sendText(OWNER_ID, "30");
  check("wg_create memanggil wg-add.sh", calls.some((c) => c.file.endsWith("wg-add.sh") && c.args[0] === "wgbaru" && c.args[1] === "30"));
  check("wg_create menampilkan config", lastReply().text.includes("[Interface]") && lastReply().text.includes("10.7.0.5"));
  check("wg_create mengirim foto QR", photos.length > 0 && photos[photos.length - 1].caption.indexOf("wgbaru") >= 0);

  await sendCallback(OWNER_ID, "wg_list");
  check("wg_list memanggil wg-list.sh", calls.some((c) => c.file.endsWith("wg-list.sh")));
  check("wg_list menampilkan akun", lastReply().text.includes("wguser1"));

  await sendCallback(OWNER_ID, "wg_delete");
  check("wg_delete menampilkan tombol akun", JSON.stringify(lastReply().extra).includes("wg_del:wguser1"));
  await sendCallback(OWNER_ID, "wg_del:wguser1");
  await sendCallback(OWNER_ID, "wg_del_yes:wguser1");
  check("wg_del_yes memanggil wg-del.sh", calls.some((c) => c.file.endsWith("wg-del.sh") && c.args[0] === "wguser1"));
  check("wg_del_yes menampilkan hasil hapus", lastReply().text.includes("Peer WireGuard dihapus: wguser1"));

  await sendCallback(OWNER_ID, "domain");
  check("domain menampilkan domain saat ini", lastReply().text.includes("Domain saat ini: domain-anda.com"));
  check("domain menampilkan IP VPS", lastReply().text.includes("IP VPS: 203.0.113.10"));
  await sendText(OWNER_ID, "bukan domain");
  check("domain menolak format tidak valid", lastReply().text.includes("Format domain tidak valid"));
  await sendText(OWNER_ID, "baik.example.com");
  check("domain DNS OK menanyakan sertifikat", lastReply().text.includes("Terbitkan sertifikat"));
  await sendCallback(OWNER_ID, "domain_cert_yes");
  check("domain_cert_yes menjalankan domain-set.sh", calls.some((c) => c.file === "bash" && c.args[1].indexOf("domain-set.sh") >= 0 && c.args[1].indexOf("baik.example.com") >= 0));
  check("domain_cert_yes menampilkan hasil", lastReply().text.includes("Domain diubah ke baik.example.com"));

  await sendCallback(OWNER_ID, "domain");
  await sendText(OWNER_ID, "buruk.example.com");
  check("domain DNS salah memberi peringatan", lastReply().text.includes("PERINGATAN") && lastReply().text.includes("Tetap simpan"));
  await sendCallback(OWNER_ID, "domain_save_yes");
  check("domain_save_yes menjalankan domain-set.sh", calls.some((c) => c.file === "bash" && c.args[1].indexOf("buruk.example.com") >= 0));
  check("domain_save_yes menampilkan hasil", lastReply().text.includes("Domain diubah ke buruk.example.com"));

  await sendCallback(OWNER_ID, "domain");
  await sendText(OWNER_ID, "sertifikat.example.com");
  check("domain sertifikat ada langsung menjalankan", calls.some((c) => c.file === "bash" && c.args[1].indexOf("sertifikat.example.com") >= 0));
  check("domain sertifikat ada menampilkan hasil", lastReply().text.includes("Domain diubah ke sertifikat.example.com"));

  await sendCallback(OWNER_ID, "autostart");
  check("autostart menampilkan status", lastReply().text.includes("Status saat ini: AKTIF"));
  await sendCallback(OWNER_ID, "autostart_off");
  check("autostart_off mengubah status", calls.some((c) => c.file === "bash" && c.args[1].indexOf("AUTOSTART=0") >= 0));
  await sendCallback(OWNER_ID, "autostart_on");
  check("autostart_on mengubah status", calls.some((c) => c.file === "bash" && c.args[1].indexOf("AUTOSTART=1") >= 0));

  await sendCallback(OWNER_ID, "totalbw");
  check("totalbw menampilkan total saat ini", lastReply().text.includes("Total saat ini: 525 Mbps"));
  await sendCallback(OWNER_ID, "totalbw_measure");
  check("totalbw_measure memanggil bw-auto.sh", calls.some((c) => c.file.endsWith("bw-auto.sh") && c.args[0] === "--measure"));
  check("totalbw_measure menampilkan hasil ukur", lastReply().text.includes("Hasil ukur speedtest-cli"));
  await sendCallback(OWNER_ID, "totalbw_manual");
  check("totalbw_manual menanyakan total baru", lastReply().text.includes("Masukkan total bandwidth baru"));
  await sendText(OWNER_ID, "600");
  check("totalbw_manual memanggil bw-auto.sh set-total", calls.some((c) => c.file.endsWith("bw-auto.sh") && c.args[0] === "--set-total" && c.args[1] === "600"));
  check("totalbw_manual menampilkan hasil", lastReply().text.includes("TOTAL_BW_Mbps diatur ke 600 Mbps"));

  await sendCallback(OWNER_ID, "botinfo");
  check("botinfo menampilkan status token", lastReply().text.includes("Token: sudah terpasang"));
  check("botinfo menampilkan status service", lastReply().text.includes("Service ssh-bot:"));
  check("botinfo menyebut ganti token lewat terminal", lastReply().text.includes("menu terminal"));

  await sendCallback(OWNER_ID, "v2ray_create");
  await sendText(OWNER_ID, "vback");
  await sendCallback(OWNER_ID, "backstep");
  check("backstep v2ray_create kembali ke username", lastReply().text.includes("Masukkan username"));
  await sendCallback(OWNER_ID, "backstep");
  check("backstep v2ray_create kembali ke submenu vpn", lastReply().text.includes("V2Ray / VMess / WireGuard"));
  await sendCallback(OWNER_ID, "maxlogin");
  await sendCallback(OWNER_ID, "backstep");
  check("backstep maxlogin kembali ke menu utama", lastReply().text.includes("Menu SSH Manager"));

  console.log("\nRingkasan: " + passed + " lolos, " + failed + " gagal.");
  process.exit(failed === 0 ? 0 : 1);
}

main().catch((e) => {
  console.error("Tes error:", e);
  process.exit(2);
});
