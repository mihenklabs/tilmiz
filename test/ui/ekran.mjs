// Gerçek tarayıcıda ekran testi: bütün ekranlar 320/360/412 px genişlikte, %100 ve %200 yazı boyutunda,
// açık ve karanlık temada açılır; şunlar aranır:
//  1. yatay taşma (sayfa yana kayıyor ya da bir öğe ekrandan çıkıyor)
//  2. form alanı yazısı 16 px'ten küçük (iPhone yazarken yakınlaştırır)
//  3. dokunma alanı küçük: ana düğmeler 44 px'ten, diğer etkileşimli öğeler 24 px'ten alçak
//  4. yazı/arka plan renk karşıtlığı WCAG AA'nın altında (4,5:1; büyük yazıda 3:1)
// Bağımlılık yok: Chrome/Edge'i başsız açar, DevTools protokolüyle (yerleşik WebSocket) sürer.
// Kullanım: npm run test:ui   (önce derler; CHROME ortam değişkeniyle tarayıcı yolu verilebilir)
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const PORT = 8097, DBG = 9337;
const FULL = process.argv.includes("--full");
const WIDTHS = FULL ? [320, 360, 375, 412] : [320, 412];
const SCALES = [1, 2];
const THEMES = ["light", "dark"];

function findChrome() {
  const c = [process.env.CHROME, "/usr/bin/google-chrome", "/usr/bin/google-chrome-stable", "/usr/bin/chromium", "/usr/bin/chromium-browser",
    "C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"].filter(Boolean);
  const f = c.find(p => fs.existsSync(p));
  if (!f) throw new Error("Chrome/Edge bulunamadı (CHROME=... ile yol ver)");
  return f;
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(fn, ms = 15000) { const t = Date.now(); for (;;) { try { const v = await fn(); if (v) return v; } catch (e) {} if (Date.now() - t > ms) throw new Error("zaman aşımı"); await sleep(200); } }

// ---- DevTools protokolü ----
class CDP {
  constructor(url) { this.ws = new WebSocket(url); this.id = 0; this.wait = new Map(); this.ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && this.wait.has(m.id)) { const [ok, no] = this.wait.get(m.id); this.wait.delete(m.id); m.error ? no(new Error(m.error.message)) : ok(m.result); } }; }
  open() { return new Promise((ok, no) => { this.ws.onopen = ok; this.ws.onerror = no; }); }
  send(method, params = {}) { const id = ++this.id; this.ws.send(JSON.stringify({ id, method, params })); return new Promise((ok, no) => this.wait.set(id, [ok, no])); }
  async ev(expr) { const r = await this.send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; }
}

// Öğrenilmiş 1500 kelimeli, tanıtımı görmüş bir kullanıcı: ekranlar dolu görünsün
const now = Math.floor(Date.now() / 60000);
const p = {}; for (let i = 0; i < 1500; i++) p[i] = [5, now + 100000, 3, 0, now - 2000];
const STATE = { v: 1, t: Date.now(), welcomed: 1, tour: 1, p, set: { seq: false } };

// Ekranlar: [ad, sayfada çalışacak kod]
const go = (hash, extra = "") => `location.hash = "#${hash}"; await new Promise(r => setTimeout(r, 50)); ${extra}`;
const SCREENS = [
  ["Çalış", go("calis")],
  ["Çalış: soru", go("calis", `drill = true; cur = pick(); render();`)],
  ["Dersler", go("dersler")],
  ["Ders listesi", go("dersler", `goPv({ mode: "lessons" })`)],
  ["Ders", go("dersler", `goPv({ mode: "lesson", k: 0 })`)],
  ["Fiiller", go("dersler", `goPv({ mode: "fiil" })`)],
  ["Fiil listesi", go("dersler", `goPv({ mode: "verbs" })`)],
  ["Çekim", go("dersler", `goPv({ mode: "conj" })`)],
  ["Telaffuz", go("dersler", `goPv({ mode: "pron" })`)],
  ["Telaffuz dersi", go("dersler", `goPv({ mode: "pronx", k: 0 })`)],
  ["Elifbâ", go("dersler", `goPv({ mode: "alf" })`)],
  ["Pratik", go("pratik")],
  ["Metinler", go("pratik", `goPv({ mode: "texts" })`)],
  ["Metin", go("pratik", `goPv({ mode: "text", k: 0 })`)],
  ["Diyaloglar", go("pratik", `goPv({ mode: "dlgs" })`)],
  ["Diyalog", go("pratik", `goPv({ mode: "dlg", k: 0 })`)],
  ["Kökler", go("pratik", `goPv({ mode: "roots" })`)],
  ["Harf dizme", go("pratik", `goPv({ mode: "spell" })`)],
  ["Gelişim", go("gelisim")],
  ["Seviye sınavı", go("gelisim", `gv = { mode: "test" }; pt = null; growth();`)],
  ["Kelimelerim", go("kelimelerim")],
  ["Becerilerim", go("beceriler")],
  ["Ayarlar", go("ayarlar")],
  ["Çeviri", go("ceviri")],
];

// Sayfada çalışan denetim: sorunları [tür, açıklama] olarak döndürür
const CHECK = String.raw`(() => {
  const out = [], W = window.__W || innerWidth, seen = new Set();
  const add = (k, s) => { const key = k + s; if (!seen.has(key)) { seen.add(key); out.push([k, s]); } };
  const vis = el => { const st = getComputedStyle(el); if (st.visibility === "hidden" || st.display === "none" || +st.opacity === 0) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const name = el => { const c = (el.className && typeof el.className === "string") ? "." + el.className.trim().split(/\s+/).slice(0, 2).join(".") : ""; const id = el.id ? "#" + el.id : ""; const t = (el.innerText || el.value || el.getAttribute("aria-label") || "").trim().replace(/\s+/g, " ").slice(0, 30); return el.tagName.toLowerCase() + id + c + (t ? " «" + t + "»" : ""); };
  const clipped = el => { for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) { const o = getComputedStyle(a).overflowX; if (o === "auto" || o === "scroll" || o === "hidden" || o === "clip") return true; } return false; };
  if (document.documentElement.scrollWidth > W + 1) add("taşma", "sayfa yana kayıyor: " + document.documentElement.scrollWidth + " > " + W);
  const app = document.getElementById("app");
  for (const el of document.querySelectorAll("#app *, nav.tabs *")) {
    if (!vis(el)) continue;
    const r = el.getBoundingClientRect();
    if ((r.right > W + 1 || r.left < -1) && !clipped(el) && getComputedStyle(el).position !== "fixed") add("taşma", name(el) + " ekrandan çıkıyor (" + Math.round(r.left) + "–" + Math.round(r.right) + ")");
  }
  for (const el of document.querySelectorAll("input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=file]), textarea, select")) {
    if (vis(el) && parseFloat(getComputedStyle(el).fontSize) < 15.9) add("form", name(el) + " yazı " + getComputedStyle(el).fontSize);
  }
  for (const el of document.querySelectorAll("#app button, #app a[href], #app summary, #app [role=button], #app input, #app select, nav.tabs a")) {
    if (!vis(el) || el.disabled) continue;
    const r = el.getBoundingClientRect();
    const main = el.matches(".btn, nav.tabs a, .opts button, .hub, .vrow, .linkbtn"); // A5: sık kullanılan düğmeler ≥44 px
    if (main && r.height < 43.5) add("dokunma", name(el) + " yüksekliği " + Math.round(r.height) + " px (≥44)");
    else if (!main && (r.height < 23.5 || r.width < 23.5) && !el.closest("p, li, .note, .sub") ) add("dokunma", name(el) + " " + Math.round(r.width) + "×" + Math.round(r.height) + " px (≥24)");
  }
  const lum = c => { const m = c.match(/[\d.]+/g); if (!m) return null; const unit = /^color\(/.test(c) ? 1 : 255; const [r, g, b] = m.slice(0, 3).map(v => { v = v / unit; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const alpha = c => { const a = c.match(/\/\s*([\d.]+)\s*\)$/) || c.match(/^rgba\([^)]*,\s*([\d.]+)\)$/); return a ? +a[1] : 1; };
  const bgOf = el => { for (let a = el; a; a = a.parentElement) { const st = getComputedStyle(a); if (st.backgroundImage !== "none" && !/gradient/.test(st.backgroundImage) ) return null; if (alpha(st.backgroundColor) > 0.9) return st.backgroundColor; if (/gradient/.test(st.backgroundImage)) return null; } return getComputedStyle(document.body).backgroundColor; };
  for (const el of document.querySelectorAll("#app *, nav.tabs *")) {
    if (!vis(el) || ![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue;
    const st = getComputedStyle(el); if (alpha(st.color) < 0.5) continue;
    const bg = bgOf(el); if (!bg) continue;
    const L1 = lum(st.color), L2 = lum(bg); if (L1 == null || L2 == null) continue;
    const ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
    const fs = parseFloat(st.fontSize), big = fs >= 24 || (fs >= 18.66 && +st.fontWeight >= 700);
    const need = el.closest("button:disabled, [aria-disabled=true]") ? 0 : big ? 3 : 4.5;
    if (ratio < need - 0.05) add("renk", name(el) + " " + ratio.toFixed(2) + ":1 (" + st.color + " / " + bg + ")");
  }
  return out;
})()`;

async function main() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "tilmiz-ui-"));
  const srv = spawn(process.execPath, [path.join(root, "tools/serve.mjs"), String(PORT)], { stdio: "ignore" });
  const chrome = spawn(findChrome(), ["--headless=new", `--remote-debugging-port=${DBG}`, `--user-data-dir=${tmp}`, "--no-first-run", "--no-default-browser-check", "--disable-gpu", "--hide-scrollbars", "about:blank"], { stdio: "ignore" });
  const issues = new Map(); // tür+açıklama → yerler
  try {
    await until(() => fetch(`http://localhost:${PORT}/`).then(r => r.ok));
    const tabs = await until(() => fetch(`http://127.0.0.1:${DBG}/json/list`).then(r => r.json()).then(l => l.find(t => t.type === "page") && l));
    const c = new CDP(tabs.find(t => t.type === "page").webSocketDebuggerUrl); await c.open();
    await c.send("Page.enable"); await c.send("Runtime.enable");
    await c.send("Page.addScriptToEvaluateOnNewDocument", { source: `try { if (!localStorage.getItem("elifba-kelime-v1")) localStorage.setItem("elifba-kelime-v1", ${JSON.stringify(JSON.stringify(STATE))}); } catch (e) {}` });
    // service worker sınamayı eski önbellekle bozmasın
    await c.send("Network.enable"); await c.send("Network.setBypassServiceWorker", { bypass: true });
    // Öz-sınama: denetim gerçekten yakalıyor mu (bilerek bozuk öğeler)
    await c.send("Emulation.setDeviceMetricsOverride", { width: 360, height: 760, deviceScaleFactor: 2, mobile: true });
    await c.send("Page.navigate", { url: `http://localhost:${PORT}/?r=${Math.random().toString(36).slice(2)}#calis` });
    await until(() => c.ev(`!!(typeof render === "function" && document.querySelector("#app .top, #app h2"))`));
    await c.ev(`(() => { document.getElementById("app").insertAdjacentHTML("beforeend", '<div style="width:600px">geniş</div><input style="font-size:12px"><button class="btn" style="height:30px;min-height:0">küçük</button><p style="color:#c8c8c8;background:#fff">soluk</p>'); return true; })()`);
    await c.ev("window.__W = 360");
    const self = new Set((await c.ev(CHECK)).map(x => x[0]));
    for (const k of ["taşma", "form", "dokunma", "renk"]) if (!self.has(k)) throw new Error("öz-sınama: '" + k + "' sorunu yakalanamadı");
    let n = 0;
    for (const theme of THEMES) for (const w of WIDTHS) for (const s of SCALES) {
      await c.send("Emulation.setDeviceMetricsOverride", { width: w, height: 760, deviceScaleFactor: 2, mobile: true });
      await c.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: theme }] });
      await c.send("Page.navigate", { url: `http://localhost:${PORT}/?r=${Math.random().toString(36).slice(2)}#calis` });
      await until(() => c.ev(`!!(typeof render === "function" && document.querySelector("#app .top, #app h2"))`));
      // Android'in yazı boyutu ayarı gibi: kök ve gövde yazı boyutunu büyüt
      await c.ev(`(() => { document.documentElement.dataset.theme = ${JSON.stringify(theme)}; const el = document.createElement("style"); el.textContent = "html{font-size:${16 * s}px!important} body{font-size:${16 * s}px!important}"; document.head.appendChild(el); return true; })()`);
      for (const [nm, code] of SCREENS) {
        try { await c.ev(`(async () => { ${code} })()`); } catch (e) { const k = "hata\u0000" + nm + ": " + e.message.split("\n")[0]; issues.set(k, (issues.get(k) || new Set()).add(`${w}px`)); continue; }
        await sleep(120);
        const found = await c.ev(`window.__W = ${w}; ` + CHECK);
        n++;
        for (const [kind, msg] of found) { const k = kind + "\u0000" + nm + ": " + msg; issues.set(k, (issues.get(k) || new Set()).add(`${theme} ${w}px ×${s}`)); }
      }
    }
    c.ws.close();
    const by = {};
    for (const [k, where] of issues) { const [kind, msg] = k.split("\u0000"); (by[kind] = by[kind] || []).push(`  ${msg}  [${[...where].slice(0, 4).join(", ")}${where.size > 4 ? ", …" : ""}]`); }
    console.log(`${n} ekran denendi (${SCREENS.length} ekran × ${WIDTHS.length} genişlik × ${SCALES.length} yazı boyutu × ${THEMES.length} tema)`);
    for (const k of Object.keys(by)) console.log(`\n${k} (${by[k].length}):\n` + by[k].join("\n"));
    if (issues.size) { console.log(`\n✖ ${issues.size} sorun`); process.exitCode = 1; } else console.log("✔ sorun yok");
  } finally {
    chrome.kill(); srv.kill();
    await sleep(500); try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (e) {}
  }
}
main().catch(e => { console.error(e); process.exit(1); });
