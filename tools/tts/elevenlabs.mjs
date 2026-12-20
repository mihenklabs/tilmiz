// ElevenLabs ile Arapça seslendirme (kelime ve örnek cümleler).
// API anahtarı YALNIZCA ortam değişkeninden okunur (ELEVENLABS_API_KEY); hiçbir dosyaya, loga ya da çıktıya yazılmaz.
// Depo herkese açık: anahtarı bu dosyaya ya da başka bir dosyaya koyma.
//
// Kullanım (PowerShell; kullanıcı değişkeni bu pencereye alınır, ekrana basılmaz):
//   $env:ELEVENLABS_API_KEY = [Environment]::GetEnvironmentVariable('ELEVENLABS_API_KEY','User'); node tools/tts/elevenlabs.mjs kota
//   … node tools/tts/elevenlabs.mjs sesler            → hesapta kullanılabilen Arapça sesler
//   … node tools/tts/elevenlabs.mjs ornek [ses_id]    → 20 kelime + 5 cümle, D:/Claude/tmp/el-ornek (dinleme sayfasıyla)
//   … node tools/tts/elevenlabs.mjs hesap             → toplu üretimin karakter sayısı (istek göndermez)
// Toplu üretim bu araçta yok: kullanıcı örneği dinleyip onaylamadan yapılmaz.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const API = "https://api.elevenlabs.io/v1";
const MODEL = "eleven_multilingual_v2";
const KEY = process.env.ELEVENLABS_API_KEY || "";
const OUT = process.env.EL_OUT || "D:/Claude/tmp/el-ornek";
const W = JSON.parse(fs.readFileSync(path.join(root, "data/words.json"), "utf8"));
const ORDER = JSON.parse(fs.readFileSync(path.join(root, "data/order.json"), "utf8"));

// Toplu üretimin ham dosyaları (depo dışı, kalıcı): D:/Tilmiz/tilmiz-ses-el
const HAM = process.env.EL_HAM || path.resolve(root, "../Tilmiz/tilmiz-ses-el");
const sleep = ms => new Promise(r => setTimeout(r, ms));
const normT = t => String(t).replace(/\s+/g, " ").trim(); // src/sespack.js sesKey ile aynı
const fileOf = t => crypto.createHash("sha1").update(normT(t)).digest("hex").slice(0, 16) + ".mp3";
// Uygulamanın paketten çaldığı kelimeler (tools/tts/synth_pack.py ile aynı kural): gizli (mat) kelimeler hariç, tekrarsız; sık olan önce
export function wordList() {
  const mat = new Set(JSON.parse(fs.readFileSync(path.join(root, "data/mat.json"), "utf8")));
  const seen = new Set(), out = [];
  for (const i of [...ORDER, ...W.keys()]) { if (mat.has(i) || !W[i]) continue; const t = normT(W[i][0]); if (t && !seen.has(t)) { seen.add(t); out.push(t); } }
  return out;
}
// Cümleler (öncelik sırasıyla, tekrarsız): diyaloglar; sonra kelime sıklığı sırasıyla her kelimenin ilk 3 örnek cümlesi
// (sözlükte gösterilenler), ardından kalan örnek cümleler (cümle pratiği 2–8 kelimelik olanları kullanır)
export function sentenceList() {
  const seen = new Set(), out = [], add = t => { t = normT(t || ""); if (t && !seen.has(t)) { seen.add(t); out.push(t); } };
  for (const [, lines] of JSON.parse(fs.readFileSync(path.join(root, "data/dialogs.json"), "utf8"))) for (const l of lines) add(l[0]);
  const S = JSON.parse(fs.readFileSync(path.join(root, "data/sentences.json"), "utf8"));
  const ord = [...ORDER, ...W.keys()];
  for (const i of ord) for (const j of (S.w[i] || []).slice(0, 3)) add(S.s[j] && S.s[j][0]);
  for (const i of ord) for (const j of (S.w[i] || []).slice(3)) add(S.s[j] && S.s[j][0]);
  return out;
}
function need() { if (!KEY) { console.error("ELEVENLABS_API_KEY ortam değişkeni yok (anahtarı dosyaya yazma)."); process.exit(1); } }
async function api(p, opt = {}) {
  const r = await fetch(API + p, { ...opt, headers: { "xi-api-key": KEY, ...(opt.headers || {}) } });
  if (!r.ok) { const t = await r.text(); throw new Error(`${r.status} ${t.slice(0, 300)}`); }
  return r;
}
const chars = s => [...s].length;

// Örnek: sık kelimeler arasından Arapçaya özgü harfleri ve harekeleri kapsayan 20 kelime + 5 kısa harekeli cümle
function sample() {
  const hard = "قعحخغصضطظثذء", seen = new Set(), words = [];
  for (const i of ORDER.slice(0, 600)) {
    const w = W[i][0]; if (/\s/.test(w)) continue;
    const add = [...w].filter(c => hard.includes(c) && !seen.has(c));
    if (add.length || words.length < 4) { words.push(i); add.forEach(c => seen.add(c)); }
    if (words.length >= 14) break;
  }
  for (const re of [/ّ/, /ً/, /ٍ/, /ٌ/, /آ/, /ى$/]) { const i = ORDER.slice(300, 3000).find(i => re.test(W[i][0]) && !words.includes(i) && !/\s/.test(W[i][0])); if (i !== undefined && words.length < 20) words.push(i); }
  const S = JSON.parse(fs.readFileSync(path.join(root, "data/sentences.json"), "utf8"));
  const rows = (S.s || []).filter(r => Array.isArray(r) && typeof r[0] === "string");
  const harakat = s => (s.match(/[\u064B-\u0652]/g) || []).length / Math.max(1, s.replace(/\s/g, "").length);
  const sents = rows.filter(r => { const n = r[0].split(/\s+/).length; return n >= 3 && n <= 7 && harakat(r[0]) > 0.45; }).slice(0, 400);
  const pick = []; for (let k = 0; k < 5; k++) pick.push(sents[Math.floor((k + 0.5) * sents.length / 5)]);
  return { words: words.map(i => ({ id: i, ar: W[i][0], ok: W[i][1], tr: W[i][2] })), sents: pick.map(r => ({ ar: r[0], tr: r[1] })) };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
const cmd = process.argv[2] || "hesap";
if (!isMain) { /* modül olarak içe alındı (el_pack.mjs) */ } else if (cmd === "hesap") {
  const w = W.reduce((a, x) => a + chars(x[0]) + 1, 0);
  const S = JSON.parse(fs.readFileSync(path.join(root, "data/sentences.json"), "utf8"));
  const rows = (S.s || []).filter(r => Array.isArray(r) && typeof r[0] === "string");
  const s = rows.reduce((a, r) => a + chars(r[0]) + 1, 0);
  console.log(`Kelimeler: ${W.length} kelime, ${w} karakter · Örnek cümleler: ${rows.length} cümle, ${s} karakter · Toplam ${w + s}`);
  console.log(`${MODEL}: karakter başına 1 kredi (API'de Flash/Turbo 0,5).`);
} else if (cmd === "kota") {
  need();
  const j = await (await api("/user/subscription")).json();
  console.log(`Plan: ${j.tier} · kullanılan ${j.character_count}/${j.character_limit} karakter · kalan ${j.character_limit - j.character_count} · yenilenme ${j.next_character_count_reset_unix ? new Date(j.next_character_count_reset_unix * 1000).toISOString().slice(0, 10) : "?"}`);
} else if (cmd === "sesler") {
  need();
  const j = await (await api("/voices")).json();
  for (const v of j.voices) console.log(v.voice_id, "|", v.name, "|", v.category, "|", JSON.stringify(v.labels || {}));
} else if (cmd === "ornek") {
  need();
  const voice = process.argv[3]; if (!voice) { console.error("ses kimliği ver: node tools/tts/elevenlabs.mjs ornek <ses_id>"); process.exit(1); }
  const { words, sents } = sample();
  fs.mkdirSync(OUT, { recursive: true });
  const items = [...words.map((w, k) => ({ f: `k${String(k + 1).padStart(2, "0")}.mp3`, ...w })), ...sents.map((s, k) => ({ f: `c${k + 1}.mp3`, ...s }))];
  let used = 0;
  for (const it of items) {
    const f = path.join(OUT, it.f); used += chars(it.ar);
    if (fs.existsSync(f)) continue;
    const r = await api(`/text-to-speech/${voice}?output_format=mp3_44100_128`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: it.ar, model_id: MODEL, language_code: "ar" }) });
    fs.writeFileSync(f, Buffer.from(await r.arrayBuffer()));
  }
  fs.writeFileSync(path.join(OUT, "liste.json"), JSON.stringify({ voice, model: MODEL, items }, null, 1));
  const row = it => `<tr><td class="ar">${it.ar}</td><td>${it.ok ? it.ok + " · " : ""}${it.tr}</td><td><audio controls preload="none" src="${it.f}"></audio></td></tr>`;
  fs.writeFileSync(path.join(OUT, "index.html"), `<!DOCTYPE html><html lang="tr"><meta charset="utf-8"><title>ElevenLabs örnek</title><style>body{font-family:system-ui;max-width:900px;margin:16px auto;padding:0 10px}td{padding:6px;border-bottom:1px solid #ddd}.ar{font-size:1.6em;font-family:Amiri,serif;direction:rtl}audio{width:220px}</style>
<h2>ElevenLabs örnek: ${words.length} kelime + ${sents.length} cümle</h2><p>Model ${MODEL}, ses ${voice}. Harekeye sadık mı, doğal mı? Toplu üretim senin onayınla.</p>
<h3>Kelimeler</h3><table>${items.filter(x => x.f[0] === "k").map(row).join("")}</table><h3>Cümleler</h3><table>${items.filter(x => x.f[0] === "c").map(row).join("")}</table></html>`);
  console.log(`${items.length} kayıt → ${OUT} (yaklaşık ${used} karakter)`);
} else if (cmd === "kelimeler") {
  // Bütün kelimeler (gizli/uygunsuz kelimeler hariç, aynı yazılış bir kez), sık kullanılandan seyreğe.
  // Kesintiye dayanıklı: üretilmiş dosya atlanır; 429/5xx/ağ hatasında bekleyip yeniden dener; kota yetmezse başlamaz.
  //   node tools/tts/elevenlabs.mjs kelimeler <ses_id> [--dene]   (--dene: yalnızca sayar, istek göndermez)
  need();
  const voice = process.argv[3]; if (!voice) { console.error("ses kimliği ver"); process.exit(1); }
  const list = wordList(), dir = path.join(HAM, "kelime-mp3"); fs.mkdirSync(dir, { recursive: true });
  const todo = list.filter(t => !fs.existsSync(path.join(dir, fileOf(t))));
  const need_ = todo.reduce((a, t) => a + chars(t), 0);
  const sub = await (await api("/user/subscription")).json(), left = sub.character_limit - sub.character_count;
  console.log(`${list.length} kelime · üretilecek ${todo.length} (${need_} karakter) · kalan kota ${left}`);
  if (need_ > left) { console.error("Kota yetmiyor; başlamıyorum."); process.exit(2); }
  if (process.argv.includes("--dene")) process.exit(0);
  const log = fs.openSync(path.join(HAM, "kelime-uretim.log"), "a");
  let done = 0, failed = 0, stop = false, k = 0;
  const one = async t => {
    for (let tries = 0; tries < 8 && !stop; tries++) {
      try {
        const r = await fetch(`${API}/text-to-speech/${voice}?output_format=mp3_44100_128`, { method: "POST", headers: { "xi-api-key": KEY, "Content-Type": "application/json" }, body: JSON.stringify({ text: t, model_id: MODEL, language_code: "ar" }) });
        if (r.ok) { const f = path.join(dir, fileOf(t)); fs.writeFileSync(f + ".tmp", Buffer.from(await r.arrayBuffer())); fs.renameSync(f + ".tmp", f); return true; }
        const body = (await r.text()).slice(0, 200);
        if (r.status === 429 || r.status >= 500) { await sleep(Math.min(60000, 2000 * 2 ** tries)); continue; }
        fs.writeSync(log, `${new Date().toISOString()} ${r.status} ${t} ${body}\n`);
        if (r.status === 401 || /quota|credits|limit/i.test(body)) stop = true; // anahtar ya da kota sorunu: dur
        return false;
      } catch (e) { await sleep(Math.min(60000, 2000 * 2 ** tries)); }
    }
    return false;
  };
  const worker = async () => { while (!stop && k < todo.length) { const t = todo[k++]; if (await one(t)) done++; else failed++; if ((done + failed) % 500 === 0) fs.writeSync(log, `${new Date().toISOString()} ${done + failed}/${todo.length} (hata ${failed})\n`); } };
  await Promise.all([worker(), worker(), worker()]);
  const s2 = await (await api("/user/subscription")).json();
  const msg = `bitti: üretilen ${done}, hata ${failed}${stop ? " (durduruldu)" : ""} · kullanılan ${s2.character_count}/${s2.character_limit}`;
  fs.writeSync(log, new Date().toISOString() + " " + msg + "\n"); console.log(msg);
} else if (cmd === "cumleler") {
  // Cümleler öncelik sırasıyla: 1) 40 günlük diyalog, 2) sözlük ve cümle pratiğindeki örnek cümleler (kelime sıklığı sırasıyla;
  // önce her kelimenin ilk 3 örneği, sonra kalanlar). Bütçe: --butce kredi (varsayılan 85000), kalan kredi --taban'ın
  // (varsayılan 7000) altına inince durur. 50'lik partiler; her partiden sonra kota okunur. Kaldığı yerden devam eder.
  //   node tools/tts/elevenlabs.mjs cumleler <ses_id> [--butce 85000] [--taban 7000] [--limit N]
  need();
  const voice = process.argv[3]; if (!voice) { console.error("ses kimliği ver"); process.exit(1); }
  const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? +process.argv[i + 1] : d; };
  const BUDGET = arg("--butce", 85000), FLOOR = arg("--taban", 7000), LIMIT = arg("--limit", Infinity);
  const list = sentenceList(), dir = path.join(HAM, "cumle-mp3"); fs.mkdirSync(dir, { recursive: true });
  const todo = list.filter(t => !fs.existsSync(path.join(dir, fileOf(t)))).slice(0, LIMIT);
  const quota = async () => { const j = await (await api("/user/subscription")).json(); return [j.character_count, j.character_limit - j.character_count]; };
  const [used0, left0] = await quota();
  console.log(`${list.length} cümle · üretilecek ${todo.length} · kalan kota ${left0} · bütçe ${BUDGET}, taban ${FLOOR}`);
  const log = fs.openSync(path.join(HAM, "cumle-uretim.log"), "a");
  let done = 0, failed = 0, k = 0, stop = false, why = "", est = 0;
  // ElevenLabs'in sayacı gecikmeli güncellenir: kendi tahminimiz (harekesiz karakter) de tutulur, büyük olan sayılır
  const bare = t => [...t.replace(/[\u064B-\u065F\u0670\u0640]/g, "")].length;
  const one = async t => {
    for (let tries = 0; tries < 8 && !stop; tries++) {
      try {
        const r = await fetch(`${API}/text-to-speech/${voice}?output_format=mp3_44100_128`, { method: "POST", headers: { "xi-api-key": KEY, "Content-Type": "application/json" }, body: JSON.stringify({ text: t, model_id: MODEL, language_code: "ar" }) });
        if (r.ok) { const f = path.join(dir, fileOf(t)); fs.writeFileSync(f + ".tmp", Buffer.from(await r.arrayBuffer())); fs.renameSync(f + ".tmp", f); est += Math.ceil(bare(t) * 0.56); /* ölçülen: ElevenLabs harekesiz karakterin ~%54'ünü sayıyor (20 Aralık) */ return true; }
        const body = (await r.text()).slice(0, 200);
        if (r.status === 429 || r.status >= 500) { await sleep(Math.min(60000, 2000 * 2 ** tries)); continue; }
        fs.writeSync(log, `${new Date().toISOString()} ${r.status} ${t} ${body}\n`);
        if (r.status === 401 || /quota|credits|limit/i.test(body)) { stop = true; why = "kota/anahtar"; }
        return false;
      } catch (e) { await sleep(Math.min(60000, 2000 * 2 ** tries)); }
    }
    return false;
  };
  while (!stop && k < todo.length) {
    const batch = todo.slice(k, k + 50); k += 50;
    let j = 0; await Promise.all([0, 1, 2].map(async () => { while (j < batch.length && !stop) { const t = batch[j++]; if (await one(t)) done++; else failed++; } }));
    const [used, leftApi] = await quota(), spent = Math.max(used - used0, est), left = Math.min(leftApi, left0 - est);
    fs.writeSync(log, `${new Date().toISOString()} ${Math.min(k, todo.length)}/${todo.length} · harcanan ~${spent} · kalan ~${left}\n`);
    if (left < FLOOR + 1500) { stop = true; why = `kalan kredi ~${left} (taban ${FLOOR})`; }
    else if (spent >= BUDGET) { stop = true; why = `bütçe doldu (~${spent})`; }
  }
  const [used, left] = await quota();
  const msg = `bitti: üretilen ${done}, hata ${failed}${why ? " · durdu: " + why : ""} · bu çalışmada harcanan ${used - used0} · kalan ${left}`;
  fs.writeSync(log, new Date().toISOString() + " " + msg + "\n"); console.log(msg);
} else { console.error("Komut: hesap | kota | sesler | ornek <ses_id> | kelimeler <ses_id> [--dene] | cumleler <ses_id>"); process.exit(1); }
