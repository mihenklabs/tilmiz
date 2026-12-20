// Ürün denetimi (18 Aralık) düzeltmeleri: A1 önceki kart, A3 gizle/geri al + düzeltme öner, A4 pas yanlış sayılmaz
import { test } from "node:test";
import assert from "node:assert/strict";
import { openApp, learnedState } from "./helpers.mjs";

const due = () => { const s = learnedState(Array.from({ length: 40 }, (_, i) => i), 3); for (const k in s.p) s.p[k][1] = 0; return { ...s, tour: 1, set: { dir: "ar", auto: false, okSec: 0, badSec: 0 } }; };

test("A1: “Bilmiyorum”dan sonra Önceki kart bir önceki kartı açar, puan ikinci kez yazılmaz", () => {
  const a = openApp({ state: due(), hash: "calis" });
  a.ev("drill = true; render()");
  const first = a.ev("cur.id");
  a.click("#dunno");
  assert.equal(a.$("#back"), null, "cevaplanan tek kartta Önceki kart çıkmamalı");
  a.click("#next");
  const second = a.ev("cur.id");
  assert.notEqual(first, second);
  a.click("[data-o]"); // ikinci kart: herhangi bir cevap
  const r = a.ev("S.day.r");
  a.click("#back");
  assert.match(a.text(), /Önceki kart · /);
  assert.match(a.text(), /“Bilmiyorum” demiştin/);
  assert.equal(a.ev("hist[viewing].id"), first);
  a.click("#resume");
  assert.equal(a.ev("cur.id"), second);
  assert.equal(a.ev("S.day.r"), r, "geri dönüş yeniden puan yazmamalı");
  // Türkçe → Arapça yönünde de çalışır
  a.ev(`S.set.dir = "tr"; cur = makeQ(7); render()`);
  a.click("#dunno");
  a.ev(`cur = makeQ(8); render()`);
  a.click("#dunno");
  a.click("#back");
  assert.match(a.text(), /“Bilmiyorum” demiştin/);
  assert.deepEqual(a.errors, []);
  a.close();
});

test("A4: pas (Bilmiyorum) başarı oranına yanlış olarak girmez, günlükte ayrı sayılır; plan kartında döküm", () => {
  const a = openApp({ state: due(), hash: "calis" });
  a.ev("drill = true; render()");
  a.click("#dunno");
  const ds = JSON.parse(a.ev("JSON.stringify(S.ds)"));
  assert.equal((ds.ar || { w: 0 }).w, 0);
  assert.equal(a.ev("S.log[dayStr()].p"), 1);
  assert.match(a.ev("dayBreak()"), /1 pas/);
  a.ev("drill = false; render()");
  assert.match(a.text(), /çalışma puanı/);
  assert.doesNotMatch(a.text(), /\bXP\b/);
  a.close();
});

test("A3: çeviri gizlenir ve geri alınabilir; Düzeltme öner geri bildirim formunu kelimeyle doldurur", async () => {
  const a = openApp({ state: due(), hash: "calis", html: undefined });
  a.ev("drill = true; render()");
  const id = a.ev("cur.id");
  a.click("#dunno");
  a.click("#flag");
  assert.equal(a.ev(`S.flag[${id}]`), 1);
  assert.match(a.$("#toast").textContent, /Listenden gizlendi/);
  a.$("#toast .tact").click();
  assert.equal(a.ev(`S.flag[${id}]`), undefined);
  a.ev(`suggestFix(${id})`);
  assert.match(a.ev("fbPrefill"), /Doğrusu:/);
  assert.deepEqual(a.errors, []);
  a.close();
});

test("Kayıt güvenliği: okunamayan kayıt ayrı saklanır; kaydedilemeyince kalıcı uyarı ve Yeniden dene", () => {
  const a = openApp({ beforeParse: w => w.localStorage.setItem("elifba-kelime-v1", "{bozuk") });
  const keys = Object.keys(a.window.localStorage);
  assert.ok(keys.some(k => k.startsWith("elifba-kelime-v1-okunamadi-")), "bozuk kayıt ayrı anahtara taşınmalı");
  assert.equal(a.window.localStorage.getItem(keys.find(k => k.startsWith("elifba-kelime-v1-okunamadi-"))), "{bozuk");
  // kota dolu: uyarı çıkar, yer açılınca Yeniden dene kaydeder ve uyarı kalkar
  const ls = a.window.localStorage, orig = ls.setItem.bind(ls); let full = true;
  a.window.Storage.prototype.setItem = function (k, v) { if (full) throw new Error("QuotaExceededError"); return orig(k, v); };
  a.ev("S.welcomed = 1; save()");
  assert.ok(a.$("#saveErr"), "uyarı yok");
  full = false;
  a.click("#saveRetry");
  assert.equal(a.$("#saveErr"), null);
  assert.equal(JSON.parse(ls.getItem("elifba-kelime-v1")).welcomed, 1);
  a.close();
});

test("Android yedeği: kayıt uygulamaya gönderilir; tarayıcı verisi silinmişse açılışta geri yükleme önerilir", async () => {
  const a = openApp({ state: due(), hash: "calis" });
  a.ev(`window.__sent = []; natPort = { postMessage: m => window.__sent.push(m) }; natCaps = { type: "caps", backup: 1 }; natBackup(true)`);
  await new Promise(r => setTimeout(r, 50));
  const msg = JSON.parse(a.ev("window.__sent.find(m => /tilmiz-backup/.test(m))"));
  assert.equal(msg.type, "tilmiz-backup");
  a.close();
  const b = openApp({ state: { v: 1 }, hash: "calis" });
  b.ev(`natPort = { postMessage() {} }; natBackupMsg(${JSON.stringify({ type: "backup", t: 1766000000000, data: msg.data })})`);
  await new Promise(r => setTimeout(r, 50));
  assert.ok(b.$("#nbCard"), "geri yükleme önerisi yok");
  b.click("#nbYes");
  assert.equal(b.ev("Object.keys(S.p).length"), 40);
  assert.equal(b.$("#nbCard"), null);
  assert.deepEqual(b.errors, []);
  b.close();
});

test("Yeni kökende ilk açılış: yerel kayıt hiç yoksa Android yedeği sormadan geri yüklenir", async () => {
  const a = openApp({ state: due(), hash: "calis" });
  a.ev(`window.__sent = []; natPort = { postMessage: m => window.__sent.push(m) }; natCaps = { type: "caps", backup: 1 }; natBackup(true)`);
  await new Promise(r => setTimeout(r, 50));
  const msg = JSON.parse(a.ev("window.__sent.find(m => /tilmiz-backup/.test(m))"));
  a.close();
  const b = openApp({ hash: "calis" }); // localStorage'da hiç kayıt yok
  b.ev(`natPort = { postMessage() {} }; natBackupMsg(${JSON.stringify({ type: "backup", t: 1766000000000, data: msg.data })})`);
  await new Promise(r => setTimeout(r, 50));
  assert.equal(b.ev("Object.keys(S.p).length"), 40);
  assert.equal(b.$("#nbCard"), null);
  assert.deepEqual(b.errors, []);
  b.close();
});

test("Yinelenen kart (1962 = 481 بَقِيَ): gizli, ilerlemesi asıl karta aktarılır", () => {
  const now = Math.floor(Date.now() / 60000);
  const a = openApp({ state: { v: 1, welcomed: 1, tour: 1, p: { 1962: [6, now + 9999, 5, 0, now - 10], 481: [3, now + 99, 2, 1, now - 100] } }, hash: "calis" });
  assert.equal(a.ev("S.p[1962]"), undefined);
  assert.deepEqual(JSON.parse(a.ev("JSON.stringify(S.p[481])"))[0], 6);
  assert.equal(a.ev("OFF(1962)"), true);
  a.close();
  const b = openApp({ state: { v: 1, welcomed: 1, tour: 1, p: { 1962: [2, now, 1, 0, now], 481: [7, now + 9999, 9, 0, now - 5] } }, hash: "calis" });
  assert.equal(JSON.parse(b.ev("JSON.stringify(S.p[481])"))[0], 7, "asıl kart daha ileriyse korunur");
  b.close();
});
