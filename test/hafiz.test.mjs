// Ayetlerde hâfız okuyuşu: isteğe bağlı paket, ayet sayfasında sırayla çalma, kesit anahtarları, veri tutarlılığı
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { openApp } from "./helpers.mjs";
import { units } from "../tools/ayet-ses.mjs";

const tick = (ms = 30) => new Promise(r => setTimeout(r, ms));
const BASE = "https://mihenklabs.github.io/tilmiz-ayet-ses/";
const TX = JSON.parse(fs.readFileSync(new URL("../data/texts.json", import.meta.url), "utf8"));
const files = { "index.json": JSON.stringify({ ver: "t1", okuyan: "Aaqib Azeez", bytes: 70, atif: [], files: Object.fromEntries([1, 2, 3, 4, 5, 6, 7].map(a => [`ayet:1:${a}`, `f/ayet_1_${a}.x.opus`]).concat([["kesit:20:114", "f/kesit_20_114.x.opus"]])) }) };
for (const f of Object.values(JSON.parse(files["index.json"]).files)) files[f] = new Uint8Array([1, 2, 3]);
function env(window) {
  const store = new Map();
  window.caches = {
    open: async () => ({
      match: async u => store.has(String(u.url || u)) ? store.get(String(u.url || u)).clone() : undefined,
      put: async (u, r) => { store.set(String(u), new Response(await r.arrayBuffer(), { headers: r.headers })); },
      add: async u => { const r = await window.fetch(u); if (!r.ok) throw new Error("404"); store.set(String(u), r); },
      keys: async () => [...store.keys()].map(url => ({ url })),
      delete: async u => store.delete(String(u.url || u)),
    }),
    delete: async () => { store.clear(); return true; },
  };
  window.Response = Response; window.Blob = Blob;
  window.__fetched = [];
  window.fetch = async u => { const k = String(u).replace(BASE, ""); window.__fetched.push(k); return k in files ? new Response(files[k]) : new Response("", { status: 404 }); };
  window.URL.createObjectURL = () => "blob:test"; window.URL.revokeObjectURL = () => {};
  window.__played = [];
  window.Audio = class { constructor(src) { window.__played.push(src); } play() { setTimeout(() => this.onended && this.onended(), 5); return Promise.resolve(); } pause() {} };
  window.speechSynthesis = { speak() { window.__tts = (window.__tts || 0) + 1; }, cancel() {}, getVoices: () => [] };
  window.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } };
}
const fatiha = TX.findIndex(o => o.s === 1);

test("hâfız: açılışta istek yok; ayet sayfasından indirilir, ayetler sırayla hâfızdan çalınır", async () => {
  const a = openApp({ state: { v: 1, welcomed: true, tour: 1 }, beforeParse: env });
  await tick();
  assert.deepEqual(a.window.__fetched, [], "açılışta ağ isteği yapılmamalı");
  a.ev(`goPv({ mode: "text", k: ${fatiha} })`); await tick();
  assert.equal(a.$("#hfzAll"), null);
  assert.ok(a.$("#hfzDl"), "indirme bağlantısı yok");
  a.click("#hfzDl"); await tick(120);
  assert.equal(a.ev("S.set.hfz.ver"), "t1");
  assert.ok(a.$("#hfzAll"), "hâfızdan dinle düğmesi yok");
  assert.equal(a.$$("[data-hv]").length, 7);
  a.click("#hfzAll"); await tick(150);
  assert.equal(a.window.__played.length, 7);
  assert.equal(a.window.__tts || 0, 0, "cihaz sesi kullanılmamalı");
  // tek ayet
  a.window.__played.length = 0;
  a.click('[data-hv="3"]'); await tick(40);
  assert.equal(a.window.__played.length, 1);
  // paketi olmayan metin: cihaz sesiyle okunur, düğme yok
  const bakara = TX.findIndex(o => o.s === 2 && o.v[0][0] === 255);
  a.ev(`goPv({ mode: "text", k: ${bakara} })`); await tick();
  assert.equal(a.$("#hfzAll"), null); assert.equal(a.$$("[data-hv]").length, 0);
  assert.ok(a.$(".listen[data-say]"));
  assert.deepEqual(a.errors, []);
  a.close();
});

test("hâfız: ayetin bir bölümü geçen metin kesit kaydını kullanır; Ayarlar'dan silinir", async () => {
  const a = openApp({ state: { v: 1, welcomed: true, tour: 1 }, beforeParse: env, hash: "ayarlar" });
  await tick(); a.ev("route()"); await tick(60);
  assert.match(a.text(), /Ayetlerde hâfız okuyuşu/);
  a.click("#hfzGet"); await tick(120);
  const taha = TX.findIndex(o => o.s === 20 && (o.p || []).includes(114));
  assert.equal(a.ev(`hfzKey(TX[${taha}], 114)`), "kesit:20:114");
  assert.equal(a.ev(`hfzHas(TX[${taha}], 114)`), true);
  a.window.confirm = () => true;
  a.click("#hfzDel"); await tick(60);
  assert.equal(a.ev("hfzIdx"), null); assert.equal(a.ev("S.set.hfz"), undefined);
  assert.deepEqual(a.errors, []);
  a.close();
});

test("ayet verisi: her ayet metninde sure numarası var, kesitler metindeki ayetlerden; atıf Hakkında'da", () => {
  for (const o of TX.filter(o => o.k === "a")) {
    assert.ok(Number.isInteger(o.s) && o.s >= 1 && o.s <= 114, o.t);
    assert.ok(o.ref.includes(o.v[0][0] + (o.v.length > 1 ? "–" : ".")), `${o.t}: ref ile ayetler uyuşmuyor`);
    for (const p of o.p || []) assert.ok(o.v.some(v => v[0] === p), o.t);
  }
  const u = units(TX);
  assert.equal(u.filter(x => x.kesit).length, 9);
  assert.ok(u.every(x => /^(ayet|kesit):\d+:\d+$/.test(x.key)));
  const app = fs.readFileSync(new URL("../src/app.js", import.meta.url), "utf8");
  for (const s of ["Aaqib Azeez", "Wikimedia Commons", "CC BY-SA 4.0", "Chapter_97", "Chapter_113", "Chapter_114"]) assert.ok(app.includes(s), s);
});
