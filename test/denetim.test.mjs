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

// Sahte Android köprüsü: gönderilen yedekleri toplar
const bridge = `window.__sent = []; natPort = { postMessage: m => window.__sent.push(m) }; natCaps = { type: "caps", backup: 1 };`;
const sentBackups = a => JSON.parse(a.ev("JSON.stringify(window.__sent)")).map(m => JSON.parse(m)).filter(m => m.type === "tilmiz-backup");
const plain = d => { assert.ok(d.startsWith("j:"), "jsdom'da sıkıştırma yok"); return JSON.parse(d.slice(2)).data; };
const hide = a => { Object.defineProperty(a.document, "visibilityState", { value: "hidden", configurable: true }); a.document.dispatchEvent(new a.window.Event("visibilitychange")); };
const wait = ms => new Promise(r => setTimeout(r, ms));

test("Sıfırlama Android yedeğini de boşaltır; yeniden açılışta eski ilerleme önerilmez", async () => {
  const a = openApp({ state: due(), hash: "ayarlar" });
  a.window.confirm = () => false;
  a.ev(bridge + "natBackup(true)"); // eski kayıt yola çıkmışken sıfırlansa da sonra üstüne yazmamalı
  a.ev(`natBk = { t: 1, data: { v: 1, p: { 1: [5, 0] } }, n: 1 }`);
  a.$("#reset").dispatchEvent(new a.window.MouseEvent("pointerdown", { bubbles: true }));
  await wait(2300);
  const last = sentBackups(a).at(-1);
  assert.equal(Object.keys(plain(last.data).p).length, 0, "telefondaki yedek boş kalmalı");
  assert.equal(a.$("#nbCard"), null);
  const saved = JSON.parse(a.window.localStorage.getItem("elifba-kelime-v1"));
  a.close();
  // yeniden aç: uygulama boş yedeği gönderir, öneri çıkmaz
  const b = openApp({ state: saved, hash: "calis" });
  b.ev(bridge + `natBackupMsg(${JSON.stringify({ type: "backup", t: 2, data: last.data })})`); await wait(40);
  assert.equal(b.$("#nbCard"), null); assert.equal(b.$("#findOld"), null);
  assert.deepEqual(b.errors, []);
  b.close();
});

test("Köprü kapalıyken sıfırlanırsa eski yedek önerilmez, boş kayıt ilk bağlantıda gönderilir", async () => {
  const a = openApp({ state: { v: 1, welcomed: 1, tour: 1, nbReset: 1 }, hash: "calis" });
  const port = { postMessage: m => a.window.__sent.push(m) };
  a.window.__sent = []; a.window.__port = port;
  const e = new a.window.MessageEvent("message", { origin: "android-app://io.github.mihenklabs.tilmiz" });
  Object.defineProperty(e, "ports", { value: [port] }); a.window.dispatchEvent(e);
  port.onmessage({ data: JSON.stringify({ type: "caps", backup: 1 }) });
  port.onmessage({ data: JSON.stringify({ type: "backup", t: 1, data: "j:" + JSON.stringify({ app: "elifba-kelime", data: { v: 1, p: { 5: [4, 0] } } }) }) });
  await wait(40);
  assert.equal(a.$("#nbCard"), null);
  assert.equal(Object.keys(plain(sentBackups(a).at(-1).data).p).length, 0);
  assert.equal(a.ev("Object.keys(S.p).length"), 0);
  a.close();
});

test("Yedek gelmeden sayfa gizlenirse boş kayıt telefondaki yedeğin üstüne yazılmaz; çalışınca yedek yine yazılır", async () => {
  const a = openApp({ hash: "calis" });
  a.ev(bridge); hide(a); a.ev("save()"); await wait(40);
  assert.equal(sentBackups(a).length, 0);
  a.ev("S.p[3] = [2, 0, 1, 0, 0]"); hide(a); await wait(40);
  assert.equal(Object.keys(plain(sentBackups(a).at(-1).data).p).length, 1);
  a.close();
});

test("Şıklar: doğru cevapla aynı ya da onu kapsayan anlamlı kelime yanlış şık olmaz (uygulamadaki kuraldan bağımsız denetim)", () => {
  // Elle yazılmış, uygulamanın kuralına dayanmayan eş anlamlı çiftler
  const PAIRS = [["yenilmiş", "kahrolmuş, ezilmiş"], ["bozguna uğrama", "yenilgi"], ["etmen, çarpan, faktör", "unsur"], ["ulusal", "yerel, yerli"]];
  const a = openApp({ state: due(), hash: "calis" });
  const idx = tr => a.ev(`W.map((w, i) => w[2] === ${JSON.stringify(tr)} ? i : -1).filter(i => i >= 0)`);
  let checked = 0;
  for (const [x, y] of PAIRS) for (const i of idx(x)) for (const j of idx(y)) { checked++; assert.equal(a.ev(`sameMean(${i}, ${j})`), true, x + " / " + y); }
  assert.ok(checked >= 3, "örnek çiftler sözlükte bulunamadı: " + checked);
  assert.equal(a.ev(`sameMean(W.findIndex(w => w[2] === "kitap"), W.findIndex(w => w[2] === "kalem"))`), false);
  // Her kelime için soru üret: 4 şık, hiçbirinin herhangi bir anlamı doğru cevabın bir anlamıyla aynı değil
  const bad = JSON.parse(a.ev(`(() => {
    const flat = s => s.toLocaleLowerCase("tr").replace(/\\([^)]*\\)/g, "").split(/[,;]/).map(x => x.trim()).filter(Boolean), bad = [];
    const chk = (i, opts) => { if (opts.length !== 4) bad.push(["şık sayısı", i, opts.length]); const m = flat(W[i][2]); for (const j of opts) if (j !== i && flat(W[j][2]).some(x => m.includes(x))) bad.push([W[i][2], W[j][2]]); };
    for (let i = 0; i < N; i++) { if (OFF(i)) continue; S.p[i] = S.p[i] || [3, 0, 0, 0, 0]; chk(i, makeQ(i).opts); }
    for (let k = 0; k < 400; k++) { pt = { seen: [] }; const q = ptVocabQ(k % BANDS.length); chk(q.i, q.opts); }
    return JSON.stringify(bad.slice(0, 5));
  })()`));
  assert.deepEqual(bad, []);
  a.close();
});
