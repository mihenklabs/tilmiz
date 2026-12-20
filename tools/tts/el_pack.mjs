// ElevenLabs kelime seslerinden uygulamanın ses paketini kurar (src/sespack.js biçimi; tools/tts/synth_pack.py ile aynı düzen).
//   girdi: D:/Tilmiz/tilmiz-ses-el/kelime-mp3/<sha1(metin)>.mp3   (tools/tts/elevenlabs.mjs kelimeler)
//   çıktı: D:/Tilmiz/tilmiz-ses/{packs.json, LISANS.md, kelime/index.<ver>.json, kelime/p<n>.<ver>.bin}
// Her ses Ogg Opus'a çevrilir (mono 24 kHz, 32 kbps; baş/son sessizliği kırpılır, %85 hıza yavaşlatılır), ≤20 MB parçalarda art arda eklenir.
// Kullanım: node tools/tts/el_pack.mjs [--es 4]
// Yayın ayrı adımdır: kullanıcı dinleyip onaylamadan D:/Tilmiz/mihenklabs.github.io/tilmiz-ses'e kopyalanmaz.
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import crypto from "node:crypto";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { wordList } from "./elevenlabs.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const HAM = process.env.EL_HAM || path.resolve(root, "../Tilmiz/tilmiz-ses-el");
const OUT = process.env.SES_OUT || path.resolve(root, "../Tilmiz/tilmiz-ses");
const FF = process.env.FFMPEG || "ffmpeg", PART_MAX = 20 * 1024 * 1024;
// Hız: kullanıcı kararı (20 Aralık 2026) %85; perde değişmeden yavaşlatılır. Değişirse opus önbelleği (kelime-opus-<hız>) yeniden kurulur.
const TEMPO = +(process.env.TEMPO || 0.85);
const ES = +(process.argv[process.argv.indexOf("--es") + 1] || 0) || Math.max(2, os.cpus().length - 1);
const normT = t => String(t).replace(/\s+/g, " ").trim();
const fileOf = t => crypto.createHash("sha1").update(normT(t)).digest("hex").slice(0, 16);

const toOpus = (src, dst) => new Promise((ok, no) => {
  const p = spawn(FF, ["-y", "-v", "error", "-i", src, "-ac", "1", "-ar", "24000", "-af", `silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.05,areverse,silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.1,areverse,atempo=${TEMPO}`, "-c:a", "libopus", "-b:a", "32k", "-application", "voip", dst]);
  p.on("exit", c => c === 0 ? ok() : no(new Error("ffmpeg " + src)));
});

const list = wordList(), mp3 = path.join(HAM, "kelime-mp3"), opus = path.join(HAM, "kelime-opus-" + TEMPO);
fs.mkdirSync(opus, { recursive: true });
const have = list.filter(t => fs.existsSync(path.join(mp3, fileOf(t) + ".mp3")));
console.log(`${have.length}/${list.length} kelimenin sesi var`);
let k = 0;
await Promise.all(Array.from({ length: ES }, async () => {
  while (k < have.length) { const t = have[k++], o = path.join(opus, fileOf(t) + ".opus"); if (!fs.existsSync(o)) await toOpus(path.join(mp3, fileOf(t) + ".mp3"), o); }
}));
const blobs = have.map(t => [t, fs.readFileSync(path.join(opus, fileOf(t) + ".opus"))]);
const ver = crypto.createHash("sha1").update(Buffer.concat(blobs.map(([t, b]) => Buffer.concat([Buffer.from(t), b])))).digest("hex").slice(0, 8);
const dir = path.join(OUT, "kelime"); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
const index = {}, parts = []; let cur = [], curLen = 0, size = 0;
const flush = () => { const name = `kelime/p${parts.length}.${ver}.bin`; fs.writeFileSync(path.join(OUT, name), Buffer.concat(cur)); parts.push(name); cur = []; curLen = 0; };
for (const [t, b] of blobs) { if (curLen && curLen + b.length > PART_MAX) flush(); index[t] = [parts.length, curLen, b.length]; cur.push(b); curLen += b.length; size += b.length; }
if (cur.length) flush();
const idxName = `kelime/index.${ver}.json`, idx = JSON.stringify(index);
fs.writeFileSync(path.join(OUT, idxName), idx);
const nf = n => n.toLocaleString("tr-TR");
const packs = [{ id: "kelime", title: "Kelime sesleri", desc: `Sözlükteki kelimeler, insan sesine yakın seslendirme (${nf(have.length)} kayıt)`, ver, size: size + Buffer.byteLength(idx), index: idxName, parts }];
fs.writeFileSync(path.join(OUT, "packs.json"), JSON.stringify(packs, null, 1) + "\n");
// eski (kendi eğittiğimiz modelin) cümle paketi yerelde kalmasın: listede yok, dosyaları da silinir
fs.rmSync(path.join(OUT, "cumle"), { recursive: true, force: true });
fs.writeFileSync(path.join(OUT, "LISANS.md"), `# Ses paketleri: kaynak ve lisans

**Kelime sesleri** ElevenLabs ile üretildi (model eleven_multilingual_v2, kütüphane sesi “Mazen Lawand”). Ücretli plan (Creator)
ticari kullanıma izin veriyor; atıf zorunlu olmasa da kaynak belirtilir. Sesler Ogg Opus'a çevrildi ve baştaki/sondaki
sessizlik kırpıldı; okuyuş değiştirilmedi. Kelime metinleri Tilmiz Arapça'nın sözlüğünden (Vikisözlük/kaikki, CC BY-SA 4.0).
`);
console.log(`Paket: ${OUT} · sürüm ${ver} · ${have.length} kayıt · ${(size / 1048576).toFixed(1)} MB · ${parts.length} parça`);
