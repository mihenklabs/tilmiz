// Ayet ve hadisler sayfasındaki ayetler için hâfız okuyuşu paketi (Tilmiz Tecvid'in ses hattıyla aynı kaynak ve biçim).
// Okuyan: Aaqib Azeez, Wikimedia Commons (CC0 1.0 / bazı sureler CC BY-SA 4.0). Kaynak kayıtlar ve otomatik bölme
// TilmizTecvid'in araçlarıyla üretildi (tools/ses-commons.mjs, ses-bol.mjs): D:/Tilmiz/tilmiz-tecvid-ses-ham.
//
// Kullanım:
//   node tools/ayet-ses.mjs liste                 → gereken ayetler; Tecvid paketinde olan / kontrol bekleyen
//   node tools/ayet-ses.mjs kontrol [--port 8098] → http://localhost:8098/ : yeni kesilen ayetleri dinle, kaydır, ✓ işaretle
//   node tools/ayet-ses.mjs paket                 → D:/Tilmiz/tilmiz-ayet-ses (index.json, f/, LISANS.md)
//
// Anahtarlar: "ayet:<sure>:<ayet>" (ayetin tamamı, besmelesiz) ve "kesit:<sure>:<ayet>" (metinde ayetin yalnızca bir bölümü
// geçiyorsa: data/texts.json "p" alanı; yalnızca o bölüm kesilir). Tecvid paketindeki ayetler aynen (aynı dosya) alınır;
// diğerleri kullanıcı kontrol sayfasında onaylamadan pakete girmez. Kararlar <ham>/kontrol.json'da (Tecvid'inkinden ayrı).
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import crypto from "node:crypto";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const T = JSON.parse(fs.readFileSync(path.join(root, "data/texts.json"), "utf8"));
const args = process.argv.slice(2), opt = { port: 8098 };
for (let i = 1; i < args.length; i++) if (args[i] === "--port") opt.port = +args[++i];
const D = p => path.resolve(root, "..", "Tilmiz", p);
const HAM = D("tilmiz-tecvid-ses-ham"), TEC = D("tilmiz-tecvid-ses"), OUT = D("tilmiz-ayet-ses"), MYHAM = D("tilmiz-ayet-ses-ham");
const TANZIL = D("TilmizTecvid/kaynak/tanzil-uthmani-1.1.txt");
const FF = process.env.FFMPEG || "ffmpeg";
const p3 = n => String(n).padStart(3, "0");
const kf = path.join(MYHAM, "kontrol.json");
const K = fs.existsSync(kf) ? JSON.parse(fs.readFileSync(kf, "utf8")) : {};

// Uygulamanın çaldığı birimler (src/hafiz.js ile aynı kural)
export function units(texts = T) {
  const out = [];
  for (const o of texts) if (o.k === "a" && o.s) for (const [a, it] of o.v) {
    const kesit = (o.p || []).includes(a);
    out.push({ key: `${kesit ? "kesit" : "ayet"}:${o.s}:${a}`, s: o.s, a, kesit, t: it.map(x => x[0]).join(" "), name: o.t });
  }
  return [...new Map(out.map(u => [u.key, u])).values()];
}
const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (!isMain) { /* yalnızca units() dışa açık (testler) */ }
else {
  const cmd = args[0] || "liste";
  const tecIdx = JSON.parse(fs.readFileSync(path.join(TEC, "index.json"), "utf8"));
  const rapor = JSON.parse(fs.readFileSync(path.join(HAM, "ayet-tum/bolme-raporu.json"), "utf8"));
  const kaynak = JSON.parse(fs.readFileSync(path.join(HAM, "commons/kaynak.json"), "utf8"));
  const tecK = fs.existsSync(path.join(HAM, "kontrol.json")) ? JSON.parse(fs.readFileSync(path.join(HAM, "kontrol.json"), "utf8")) : {};
  const srcOf = s => [".mp3", ".wav"].map(e => path.join(HAM, "commons", p3(s) + e)).find(f => fs.existsSync(f));
  // Bazı Commons kayıtları VBR MP3: hem tarayıcı hem ffmpeg'in hızlı (-ss girdi) atlaması bunlarda saniyeyi yaklaşık bulur ve
  // kesim birkaç saniye kayar. Bu yüzden VBR kayıtlar bir kez baştan sona çözülüp WAV'a yazılır (24 kHz mono); bütün kesim,
  // dinletme ve sessizlik ölçümü o dosyadan yapılır (WAV'da atlama kesin). CBR MP3 ve WAV kaynaklar olduğu gibi kullanılır.
  const isVbr = f => { if (!f.endsWith(".mp3")) return false; const r = spawnSync(process.env.FFPROBE || "ffprobe", ["-v", "error", "-select_streams", "a", "-read_intervals", "%+120", "-show_entries", "packet=size", "-of", "csv=p=0", f], { encoding: "utf8" }); return new Set(r.stdout.split(/\s+/).filter(Boolean)).size > 2; };
  const vbrMemo = {};
  const audioOf = s => {
    const src = srcOf(s); if (!src) return null;
    if (vbrMemo[s] === undefined) vbrMemo[s] = isVbr(src);
    if (!vbrMemo[s]) return src;
    const w = path.join(MYHAM, "wav", p3(s) + ".wav");
    if (!fs.existsSync(w)) {
      fs.mkdirSync(path.dirname(w), { recursive: true }); console.log(`VBR kayıt çözülüyor: sure ${s} (bir kez)…`);
      const r = spawnSync(FF, ["-y", "-v", "error", "-i", src, "-ac", "1", "-ar", "24000", "-c:a", "pcm_s16le", w + ".tmp.wav"]);
      if (r.status !== 0) throw new Error("ffmpeg: sure " + s); fs.renameSync(w + ".tmp.wav", w);
    }
    return w;
  };
  const Q = {}; for (const l of fs.readFileSync(TANZIL, "utf8").split(/\r?\n/)) { const m = l.match(/^(\d+)\|(\d+)\|(.*)$/); if (m) Q[m[1] + ":" + m[2]] = m[3]; }
  const strip = s => s.normalize("NFC").replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u08F0-\u08FF]/g, "").replace(/[ٱأإآ]/g, "ا").replace(/[ىی]/g, "ي").replace(/ءا/g, "ا").replace(/\s+/g, " ").trim();
  const BSM = strip(Q["1:1"]);
  const full = u => { let q = strip(Q[u.s + ":" + u.a] || ""); if (u.a === 1 && u.s !== 1 && q.startsWith(BSM)) q = q.slice(BSM.length).trim(); return q; };
  const U = units();
  // Metin–ayet eşleşmesi: tam ayet aynen, kesit ayetin içinde geçmeli (yanlış sure:ayet'i yakalar)
  for (const u of U) { const q = full(u), m = strip(u.t); if (u.kesit ? !q.includes(m) || q === m : q !== m) throw new Error(`Metin Kur'an'la eşleşmiyor: ${u.key} (${u.name})`); }
  const autoOf = u => { const r = rapor.find(x => x.s === u.s), b = r && r.birimler.find(x => x.key === `ayet_${p3(u.s)}_${p3(u.a)}`); return b || null; };
  const fromTec = u => !u.kesit && tecIdx.files[u.key];

  // Kesit için ilk tahmin: ayetin içindeki sessizliklerden, bölümün harf oranına en yakın olanı
  function guessPart(u, a, b) {
    const q = full(u), m = strip(u.t), i0 = q.indexOf(m), r0 = i0 / q.length, r1 = (i0 + m.length) / q.length;
    // Okuyuşta duraklar kısa: eşik, yeterli sessizlik bulunana kadar yükseltilir
    let sil = [];
    for (const db of [-40, -35, -30, -26]) {
      const r = spawnSync(FF, ["-hide_banner", "-nostats", "-ss", String(a), "-to", String(b), "-i", audioOf(u.s), "-af", `silencedetect=noise=${db}dB:d=0.12`, "-f", "null", "-"], { encoding: "utf8" });
      sil = []; const re = /silence_start: ([\d.]+)[\s\S]*?silence_end: ([\d.]+)/g; let x;
      while ((x = re.exec(r.stderr))) sil.push(a + (+x[1] + +x[2]) / 2);
      if (sil.length >= 4) break;
    }
    const len = b - a, minLen = 0.5 * (r1 - r0) * len;
    const near = (t, ok) => { const c = sil.filter(ok); return c.length ? c.reduce((p, v) => Math.abs(v - t) < Math.abs(p - t) ? v : p) : t; };
    const start = r0 < 0.02 ? a : near(a + r0 * len, v => v < b - minLen && v > a + 0.5 && Math.abs(v - (a + r0 * len)) < 0.12 * len);
    const end = r1 > 0.98 ? b : near(a + r1 * len, v => v > start + minLen && v < b - 0.5 && Math.abs(v - (a + r1 * len)) < 0.12 * len);
    return { start: +start.toFixed(2), end: +end.toFixed(2) };
  }
  const todo = U.filter(u => !fromTec(u)).map(u => {
    const auto = autoOf(u), k = K[u.key] || {}, tk = tecK[`${u.s}:${u.a}`];
    let st = k.start, en = k.end;
    if (st == null && auto) { const base = tk && tk.ok ? { start: tk.start, end: tk.end } : { start: auto.a, end: auto.b }; Object.assign(base, u.kesit ? guessPart(u, base.start, base.end) : {}); st = base.start; en = base.end; }
    return Object.assign({}, u, { start: st, end: en, oto: auto ? { oran: auto.oran, suphe: auto.suphe } : null, ok: !!k.ok, not: k.not || "", tam: u.kesit ? Q[u.s + ":" + u.a] : "" });
  }).sort((x, y) => x.s - y.s || x.a - y.a);

  if (cmd === "liste") {
    console.log(`${U.length} birim · Tecvid paketinden: ${U.filter(fromTec).length} · kontrol: ${todo.filter(x => x.ok).length}/${todo.length} onaylı`);
    for (const t of todo) console.log(`${t.ok ? "✓" : "·"} ${t.key}  ${t.start}–${t.end}${t.oto && t.oto.suphe ? "  (şüpheli)" : ""}`);
  } else if (cmd === "kontrol") {
    fs.mkdirSync(MYHAM, { recursive: true });
    for (const t of todo) if (!K[t.key]) K[t.key] = { start: t.start, end: t.end, ok: false, not: "" }; // ilk tahminler sabitlensin
    fs.writeFileSync(kf, JSON.stringify(K, null, 1) + "\n");
    const page = kontrolPage(todo);
    http.createServer((req, res) => {
      if (req.method === "POST" && req.url === "/kaydet") {
        let body = ""; req.on("data", c => body += c); req.on("end", () => { const d = JSON.parse(body); K[d.key] = { start: d.start, end: d.end, ok: d.ok, not: d.not }; fs.writeFileSync(kf, JSON.stringify(K, null, 1) + "\n"); res.end("ok"); });
        return;
      }
      // Dinletilen parça sunucuda, paketle aynı kaynaktan ve aynı yöntemle kesilir (tarayıcı uzun kayıtta saniyeyi şaşırmasın)
      const m = req.url.match(/^\/kes\/(\d+)\/([\d.]+)\/([\d.]+)$/);
      if (m) {
        const f = audioOf(+m[1]); if (!f) { res.writeHead(404); return res.end(); }
        const r = spawnSync(FF, ["-v", "error", "-ss", m[2], "-to", m[3], "-i", f, "-ac", "1", "-ar", "24000", "-f", "wav", "-"], { maxBuffer: 64 << 20 });
        res.writeHead(200, { "Content-Type": "audio/wav", "Content-Length": r.stdout.length, "Cache-Control": "no-store" }); res.end(r.stdout);
        return;
      }
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); res.end(page);
    }).listen(opt.port, () => console.log(`Ayet sesi kontrolü: http://localhost:${opt.port}/  (${todo.length} birim, kararlar: ${kf})`));
  } else if (cmd === "paket") {
    fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(path.join(OUT, "f"), { recursive: true });
    const files = {}, bekleyen = [], used = new Set();
    const put = (u, data) => { const name = `f/${u.key.replace(/:/g, "_")}.${crypto.createHash("sha256").update(data).digest("hex").slice(0, 8)}.opus`; fs.writeFileSync(path.join(OUT, name), data); files[u.key] = name; used.add(u.s); };
    for (const u of U) {
      if (fromTec(u)) { put(u, fs.readFileSync(path.join(TEC, tecIdx.files[u.key]))); continue; }
      const k = K[u.key]; if (!k || !k.ok) { bekleyen.push(u.key); continue; }
      const tmp = path.join(OUT, "f", "tmp.opus");
      const r = spawnSync(FF, ["-y", "-loglevel", "error", "-ss", String(k.start), "-to", String(k.end), "-i", audioOf(u.s), "-ac", "1", "-af", "silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.2,areverse,silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.3,areverse,loudnorm=I=-18:TP=-2", "-c:a", "libopus", "-b:a", "40k", tmp]);
      if (r.status !== 0) throw new Error("ffmpeg: " + u.key + " " + String(r.stderr).slice(0, 200));
      put(u, fs.readFileSync(tmp)); fs.rmSync(tmp);
    }
    const sures = [...used].sort((a, b) => a - b), atif = sures.filter(s => !/CC0/.test(kaynak[s].lisans)).map(s => ({ s, lisans: kaynak[s].lisans, sayfa: kaynak[s].sayfa }));
    const ver = crypto.createHash("sha256").update(JSON.stringify(files)).digest("hex").slice(0, 10);
    const bytes = Object.values(files).reduce((a, f) => a + fs.statSync(path.join(OUT, f)).size, 0);
    fs.writeFileSync(path.join(OUT, "index.json"), JSON.stringify({ ver, okuyan: tecIdx.okuyan, lisans: "CC0 1.0 / CC BY-SA 4.0", bytes, atif, files }, null, 1) + "\n");
    fs.writeFileSync(path.join(OUT, "LISANS.md"), `# Ayet sesleri: kaynak ve lisans

Okuyan: ${tecIdx.okuyan}. Kayıtlar Wikimedia Commons'tan alındı (yükleyen ve yazar: ${[...new Set(sures.map(s => kaynak[s].yukleyen))].join(", ")}).
Sure kayıtları ayetlere (gerekirse ayetin bir bölümüne) bölündü, sessizlikleri kırpıldı, ses seviyesi eşitlendi ve Opus biçimine çevrildi; okuyuş değiştirilmedi.
Her dosya, alındığı sure kaydının lisansını taşır: CC0 1.0 (kamuya adanmış) ya da CC BY-SA 4.0 (atıf, aynı lisansla paylaşım). CC BY-SA 4.0 olan dosyalar aynı lisansla paylaşılır.
Aynı kayıtlar Tilmiz Tecvid'in ses paketinde de kullanılır (../tilmiz-tecvid-ses/).

| Sure | Lisans | Kaynak |
|---|---|---|
${sures.map(s => `| ${s} | ${kaynak[s].lisans} | ${kaynak[s].sayfa} |`).join("\n")}
`);
    console.log(`Paket: ${OUT} · sürüm ${ver} · ${Object.keys(files).length}/${U.length} birim · ${(bytes / 1048576).toFixed(1)} MB`);
    if (bekleyen.length) console.log(`Onay bekleyen (pakete girmedi): ${bekleyen.join(" ")}`);
    if (atif.length) console.log("CC BY-SA sureler:", atif.map(a => a.s).join(", "));
  } else { console.error("Komut: liste | kontrol | paket"); process.exit(1); }
}

function kontrolPage(items) {
  return `<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Tilmiz – ayet sesi kontrolü</title>
<style>body{font-family:system-ui,sans-serif;max-width:860px;margin:16px auto;padding:0 12px;background:#F1EFE9;color:#1D2328}
.it{background:#fff;border:1px solid #DAD6CC;border-radius:12px;padding:10px 14px;margin:10px 0}.it.ok{border-color:#1E7A62;box-shadow:inset 4px 0 #1E7A62}
.ar{font-family:"Amiri Quran","Amiri","Traditional Arabic",serif;font-size:1.6em;direction:rtl;line-height:2}.tam{font-size:1.05em;color:#5E6870}
.row{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:6px}button{font:inherit;padding:6px 10px;border-radius:8px;border:1px solid #bbb;background:#fff;cursor:pointer}
button.p{background:#1E7A62;color:#fff;border-color:#1E7A62}.t{font-variant-numeric:tabular-nums;min-width:68px;text-align:center}.mut{color:#5E6870;font-size:.9em}
.warn{color:#B8433A}.tag{background:#FBEFD9;color:#8A5A00;border-radius:6px;padding:1px 6px;font-size:.85em}input[type=text]{flex:1;min-width:160px;padding:6px;border-radius:8px;border:1px solid #bbb;font:inherit}</style></head><body>
<h2>Tilmiz ayet sesi kontrolü <span class="mut" id="sum"></span></h2>
<p class="mut">Her birimi ▶ ile dinle. Okunan, yazılı metnin tam olarak aynısı olmalı: başı ya da sonu kesikse ya da önceki/sonraki ayetten parça varsa düğmelerle kaydır (saniye). <span class="tag">bölüm</span> işaretli olanlarda ayetin yalnızca yazılı kısmı okunmalı (ayetin tamamı gri yazıyla altta). Doğruysa ✓ işaretle; her değişiklik kendiliğinden kaydedilir. Yalnızca ✓ işaretlenenler uygulamaya girer.</p>
<div id="list"></div>
<script>
const items = ${JSON.stringify(items)};
const au = new Audio(); let stopAt = null, cur = null;
au.ontimeupdate = () => { if (stopAt != null && au.currentTime >= stopAt) { au.pause(); stopAt = null; } };
function play(it, a, b) { au.src = "/kes/" + it.s + "/" + a.toFixed(2) + "/" + b.toFixed(2); stopAt = null; au.play(); }
function save(it) { fetch("/kaydet", { method: "POST", body: JSON.stringify({ key: it.key, start: +it.start.toFixed(2), end: +it.end.toFixed(2), ok: it.ok, not: it.not }) }); sum(); }
function sum() { document.getElementById("sum").textContent = items.filter(x => x.ok).length + " / " + items.length + " onaylı"; }
const f = x => x.toFixed(2), B = (a, d, i) => \`<button data-a="\${a}" data-d="\${d}" data-i="\${i}">\${d > 0 ? "+" : "−"}\${String(Math.abs(d)).replace(".", ",")}</button>\`;
const adj = (a, i, v) => [-5, -0.5, -0.1].map(d => B(a, d, i)).join("") + \`<span class="t">\${f(v)}</span>\` + [0.1, 0.5, 5].map(d => B(a, d, i)).join("");
function render() {
  const only = location.search.includes("bekleyen");
  document.getElementById("list").innerHTML = items.map((it, i) => only && it.ok && !it.touched ? "" : \`<div class="it \${it.ok ? "ok" : ""}"><b>\${it.name}</b> · \${it.s}:\${it.a} \${it.kesit ? '<span class="tag">bölüm</span>' : ""} <span class="mut">\${it.oto && it.oto.suphe ? '<span class="warn">otomatik bölme şüpheli</span>' : ""}</span>
  <div class="ar">\${it.t}</div>\${it.kesit ? \`<div class="ar tam">\${it.tam}</div>\` : ""}
  <div class="row"><button class="p" data-a="play" data-i="\${i}">▶ Dinle</button><button data-a="head" data-i="\${i}">Baş 3 sn</button><button data-a="tail" data-i="\${i}">Son 3 sn</button><button data-a="stop">■</button></div>
  <div class="row">Baş: \${adj("s", i, it.start)} &nbsp; Son: \${adj("e", i, it.end)}</div>
  <div class="row"><label><input type="checkbox" data-a="ok" data-i="\${i}" \${it.ok ? "checked" : ""}> ✓ Doğru</label><input type="text" data-a="not" data-i="\${i}" placeholder="Not" value="\${it.not.replace(/"/g, "&quot;")}"></div></div>\`).join("");
  sum();
}
document.addEventListener("click", e => { const b = e.target.closest("[data-a]"); if (!b || b.type === "checkbox" || b.type === "text") return; const it = items[b.dataset.i], a = b.dataset.a;
  if (a === "stop") { au.pause(); return; }
  if (a === "play") play(it, it.start, it.end); else if (a === "head") play(it, Math.max(0, it.start - 0.5), it.start + 3); else if (a === "tail") play(it, Math.max(it.start, it.end - 3), it.end + 0.7);
  else if (a === "s" || a === "e") { const d = +b.dataset.d; if (a === "s") it.start = Math.max(0, it.start + d); else it.end = Math.max(it.start + 0.5, it.end + d); it.ok = false; save(it); render(); play(it, a === "s" ? it.start : Math.max(it.start, it.end - 3), a === "s" ? it.start + 3 : it.end); } });
document.addEventListener("change", e => { const b = e.target; const it = items[b.dataset.i]; if (!it) return; if (b.dataset.a === "ok") { it.ok = b.checked; it.touched = 1; b.closest(".it").classList.toggle("ok", it.ok); } else if (b.dataset.a === "not") it.not = b.value; save(it); });
render();
</script></body></html>`;
}
