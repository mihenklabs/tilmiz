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
import { wordList, sentenceList } from "./elevenlabs.mjs";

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

const nf = n => n.toLocaleString("tr-TR");
// Bir paketi kur: <id>-mp3 → <id>-opus-<hız> → <OUT>/<id>/{index,parçalar}
async function build(id, list, title, desc) {
  const mp3 = path.join(HAM, id + "-mp3"), opus = path.join(HAM, id + "-opus-" + TEMPO);
  if (!fs.existsSync(mp3)) return null;
  fs.mkdirSync(opus, { recursive: true });
  const have = list.filter(t => fs.existsSync(path.join(mp3, fileOf(t) + ".mp3")));
  console.log(`${id}: ${have.length}/${list.length} kaydın sesi var`);
  let k = 0;
  await Promise.all(Array.from({ length: ES }, async () => {
    while (k < have.length) { const t = have[k++], o = path.join(opus, fileOf(t) + ".opus"); if (!fs.existsSync(o)) await toOpus(path.join(mp3, fileOf(t) + ".mp3"), o); }
  }));
  const blobs = have.map(t => [t, fs.readFileSync(path.join(opus, fileOf(t) + ".opus"))]);
  const ver = crypto.createHash("sha1").update(Buffer.concat(blobs.map(([t, b]) => Buffer.concat([Buffer.from(t), b])))).digest("hex").slice(0, 8);
  const dir = path.join(OUT, id); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const index = {}, parts = []; let cur = [], curLen = 0, size = 0;
  const flush = () => { const name = `${id}/p${parts.length}.${ver}.bin`; fs.writeFileSync(path.join(OUT, name), Buffer.concat(cur)); parts.push(name); cur = []; curLen = 0; };
  for (const [t, b] of blobs) { if (curLen && curLen + b.length > PART_MAX) flush(); index[t] = [parts.length, curLen, b.length]; cur.push(b); curLen += b.length; size += b.length; }
  if (cur.length) flush();
  const idxName = `${id}/index.${ver}.json`, idx = JSON.stringify(index);
  fs.writeFileSync(path.join(OUT, idxName), idx);
  console.log(`${id}: sürüm ${ver} · ${have.length} kayıt · ${(size / 1048576).toFixed(1)} MB · ${parts.length} parça`);
  return { id, title, desc: `${desc} (${nf(have.length)} kayıt)`, ver, size: size + Buffer.byteLength(idx), index: idxName, parts };
}
const packs = [
  await build("kelime", wordList(), "Kelime sesleri", "Sözlükteki kelimeler, insan sesine yakın seslendirme"),
  await build("cumle", sentenceList(), "Cümle sesleri", "Diyaloglar ve örnek cümleler"),
].filter(Boolean);
fs.writeFileSync(path.join(OUT, "packs.json"), JSON.stringify(packs, null, 1) + "\n");
fs.writeFileSync(path.join(OUT, "LISANS.md"), `# Ses paketleri: kaynak ve lisans

**Kelime ve cümle sesleri** ElevenLabs ile üretildi (model eleven_multilingual_v2, kütüphane sesi “Mazen Lawand”). Ücretli plan
(Creator) ticari kullanıma izin veriyor; atıf zorunlu olmasa da kaynak belirtilir. Sesler Ogg Opus'a çevrildi, baştaki/sondaki
sessizlik kırpıldı ve perde korunarak %85 hıza yavaşlatıldı; okuyuş değiştirilmedi.
Metinler: kelimeler Tilmiz Arapça sözlüğünden (Vikisözlük/kaikki, CC BY-SA 4.0); örnek cümleler Tatoeba (CC BY 2.0 FR) ve
Tilmiz'in kendi cümleleri; diyaloglar Tilmiz'in kendi metinleri.
`);
