// Bütün vitrin görsellerini tek komutla üretir (elle adım yok): npm run assets
//   1) tools/assets/generator.html başsız tarayıcıda çizilir → PWA simgeleri (src/pwa/icons), Play simgesi ve öne çıkan
//      görsel (store/), Android uyarlanabilir simge katmanları (android/src/main/res/drawable-nodpi: zemin, harf, temalı)
//   2) site derlenir (og.png öne çıkan görselden kopyalanır)
//   3) uygulamanın kendisi örnek bir kullanıcıyla açılıp telefon ekran görüntüleri alınır: store/screenshots/*.png (1080×1920)
// Ad ve metinler app.config.json'dan gelir; ad değişirse bu komutu yeniden çalıştırmak yeter.
// CHROME=... ile tarayıcı yolu verilebilir.
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const GEN = 8125, APP = 8126, DBG = 9354;
function findChrome() {
  const c = [process.env.CHROME, "/usr/bin/google-chrome", "/usr/bin/chromium", "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Microsoft/Edge/Application/msedge.exe"].filter(Boolean);
  const f = c.find(p => fs.existsSync(p)); if (!f) throw new Error("Chrome/Edge bulunamadı (CHROME=... ile yol ver)"); return f;
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(fn, ms = 20000) { const t = Date.now(); for (;;) { try { const v = await fn(); if (v) return v; } catch (e) {} if (Date.now() - t > ms) throw new Error("zaman aşımı"); await sleep(200); } }
class CDP {
  constructor(url) { this.ws = new WebSocket(url); this.id = 0; this.wait = new Map(); this.ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && this.wait.has(m.id)) { const [ok, no] = this.wait.get(m.id); this.wait.delete(m.id); m.error ? no(new Error(m.error.message)) : ok(m.result); } }; }
  open() { return new Promise((ok, no) => { this.ws.onopen = ok; this.ws.onerror = no; }); }
  send(method, params = {}) { const id = ++this.id; this.ws.send(JSON.stringify({ id, method, params })); return new Promise((ok, no) => this.wait.set(id, [ok, no])); }
  async ev(expr) { const r = await this.send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; }
}

// Örnek kullanıcı: 1.200 kelime öğrenmiş, 3 haftadır düzenli çalışıyor; birkaç ders ve metin bitmiş
const now = Math.floor(Date.now() / 60000);
const day = d => { const x = new Date(); x.setDate(x.getDate() - d); return x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0"); };
const p = {}; for (let i = 0; i < 1200; i++) p[i] = [i < 900 ? 6 : 3, i < 1180 ? now + 100000 : now - 5, 4, 0, now - 2000];
const STATE = { v: 1, t: Date.now(), welcomed: 1, tour: 1, p, set: { seq: false }, streak: { last: day(0), c: 21 }, nq: { off: 1 }, rv: { done: 1 }, ap: { done: 1 } };

// [dosya, sayfada çalışacak kod]
const go = (hash, extra = "") => `location.hash = "#${hash}"; await new Promise(r => setTimeout(r, 80)); ${extra}`;
const SHOTS = [
  ["1-calis", go("calis", `S.set.dir = "ar"; drill = true; const k = W.findIndex(w => w[0] === "كِتَاب"); cur = k >= 0 && S.p[k] ? makeQ(k) : pick(); render();`)],
  ["2-dersler", go("dersler")],
  ["3-ders", go("dersler", `goPv({ mode: "lesson", k: 0 })`)],
  // Ayet sayfası hâfız okuyuşu indirilmiş gibi (düğmeler görünsün; ses çalınmaz)
  ["4-ayet", go("pratik", `hfzIdx = { ver: "x", files: Object.fromEntries(TX[0].v.map(([a]) => ["ayet:1:" + a, "x"])) }; goPv({ mode: "text", k: 0 });`)],
  ["5-pratik", go("pratik")],
  ["6-gelisim", go("gelisim")],
];

async function main() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "tilmiz-assets-"));
  const gen = spawn(process.execPath, [path.join(root, "tools/assets/server.mjs")], { stdio: "inherit", env: { ...process.env, PORT: String(GEN) } });
  const chrome = spawn(findChrome(), ["--headless=new", `--remote-debugging-port=${DBG}`, `--user-data-dir=${tmp}`, "--no-first-run", "--no-default-browser-check", "--disable-gpu", "--hide-scrollbars", "about:blank"], { stdio: "ignore" });
  let srv;
  try {
    const tabs = await until(() => fetch(`http://127.0.0.1:${DBG}/json/list`).then(r => r.json()).then(l => l.find(t => t.type === "page") && l));
    const c = new CDP(tabs.find(t => t.type === "page").webSocketDebuggerUrl); await c.open();
    await c.send("Page.enable"); await c.send("Runtime.enable");
    // 1) simgeler ve öne çıkan görsel
    await until(() => fetch(`http://localhost:${GEN}/app.config.json`).then(r => r.ok));
    await c.send("Page.navigate", { url: `http://localhost:${GEN}/?auto=1` });
    await until(() => c.ev("!!window.__saved"), 30000);
    console.log("✔ simgeler ve öne çıkan görsel");
    // 2) site derlemesi (og.png öne çıkan görselden)
    const b = spawnSync(process.execPath, [path.join(root, "tools/build.mjs")], { stdio: "inherit" });
    if (b.status !== 0) throw new Error("derleme başarısız");
    // 3) ekran görüntüleri: 360×640 css px × 3 = 1080×1920
    srv = spawn(process.execPath, [path.join(root, "tools/serve.mjs"), String(APP)], { stdio: "ignore" });
    await until(() => fetch(`http://localhost:${APP}/`).then(r => r.ok));
    await c.send("Page.addScriptToEvaluateOnNewDocument", { source: `try { localStorage.setItem("elifba-kelime-v1", ${JSON.stringify(JSON.stringify(STATE))}); } catch (e) {}` });
    await c.send("Network.enable"); await c.send("Network.setBypassServiceWorker", { bypass: true });
    await c.send("Emulation.setDeviceMetricsOverride", { width: 360, height: 640, deviceScaleFactor: 3, mobile: true });
    await c.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: "light" }] });
    const dir = path.join(root, "store/screenshots"); fs.mkdirSync(dir, { recursive: true });
    for (const f of fs.readdirSync(dir)) if (f.endsWith(".png")) fs.rmSync(path.join(dir, f));
    for (const [name, code] of SHOTS) {
      await c.send("Page.navigate", { url: `http://localhost:${APP}/?r=${Math.random().toString(36).slice(2)}#calis` });
      await until(() => c.ev(`!!(typeof render === "function" && document.querySelector("#app .top, #app h2"))`));
      await c.ev(`(async () => { ${code} })()`);
      await c.ev(`document.fonts.ready.then(() => new Promise(r => setTimeout(r, 400))).then(() => { window.scrollTo(0, 0); return true; })`);
      const shot = await c.send("Page.captureScreenshot", { format: "png" });
      fs.writeFileSync(path.join(dir, name + ".png"), Buffer.from(shot.data, "base64"));
      console.log("✔ store/screenshots/" + name + ".png");
    }
  } finally {
    if (srv) srv.kill(); gen.kill(); chrome.kill();
    await sleep(500); try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (e) {}
  }
}
main().then(() => process.exit(0), e => { console.error(e); process.exit(1); });
