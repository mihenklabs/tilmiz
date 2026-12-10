// Değerlendirme kartı (1 saat sonra, bir kez, yalnızca Play) ve bildirim izni hatırlatması (bir daha gösterme)
import { test } from "node:test";
import assert from "node:assert/strict";
import { openApp, learnedState } from "./helpers.mjs";

const base = extra => ({ ...learnedState(Array.from({ length: 30 }, (_, i) => i)), tour: 1, ...extra });
// Bildirim desteği olan bir tarayıcı gibi: izin durumu ve requestPermission sahte
const withNotif = (perm, answer = "granted") => w => {
  w.Notification = function () {}; w.Notification.permission = perm;
  w.Notification.requestPermission = async () => (w.Notification.permission = answer);
  Object.defineProperty(w.navigator, "serviceWorker", { value: { ready: new Promise(() => {}), addEventListener() {}, controller: null }, configurable: true });
};

test("değerlendirme: Play sürümünde 60 dakikadan sonra bir kez kart çıkar", () => {
  let a = openApp({ state: base({ use: 59, twa: 1 }) });
  assert.equal(a.$("#rvCard"), null);
  a.close();
  a = openApp({ state: base({ use: 60 }) }); // tarayıcı sürümü: Play yok
  assert.equal(a.$("#rvCard"), null);
  a.close();
  a = openApp({ state: base({ use: 61, twa: 1 }) });
  assert.ok(a.$("#rvCard"));
  assert.match(a.$("#rvGo").getAttribute("href"), /^intent:\/\/details\?id=io\.github\.mihenklabs\.tilmiz#Intent;scheme=market;/);
  a.click("#rvNo");
  assert.equal(a.$("#rvCard"), null);
  assert.equal(a.ev("S.rv.done"), 1);
  a.close();
  // gösterildiği gün geçince bir daha çıkmaz
  a = openApp({ state: base({ use: 200, twa: 1, rv: { d: "2020-01-01" } }) });
  assert.equal(a.$("#rvCard"), null);
  assert.deepEqual(a.errors, []);
  a.close();
});

test("değerlendirme: yerel pencere destekleniyorsa kart yok, bitiş ekranında doğrudan istenir", () => {
  const a = openApp({ state: base({ use: 90, twa: 1 }) });
  a.ev(`natCaps = { type: "caps", review: 1 }; window.__sent = []; natPort = { postMessage: m => window.__sent.push(m) }; render();`);
  assert.equal(a.$("#rvCard"), null);
  assert.equal(a.ev("reviewNative()"), true);
  assert.deepEqual(JSON.parse(a.ev("window.__sent.find(m => /review/.test(m))")), { type: "tilmiz-review" });
  assert.equal(a.ev("reviewNative()"), false); // bir kez
  a.close();
});

test("kullanım süresi yalnızca ekran açık ve yakın zamanda dokunulmuşken sayılır", () => {
  const a = openApp({ state: base({ use: 5 }) });
  a.ev(`lastTouch = 0; useTick()`);
  assert.equal(a.ev("S.use"), 5);
  a.ev(`lastTouch = Date.now(); useTick()`);
  assert.equal(a.ev("S.use"), 6);
  a.close();
});

test("bildirim izni: kart üç günde bir çıkar, Sonra o gün gizler, Bir daha gösterme kalıcı", () => {
  let a = openApp({ state: base(), beforeParse: withNotif("default") });
  assert.ok(a.$("#nqCard"));
  assert.ok(a.$("#nqGo") && a.$("#nqOff"));
  a.click("#nqLater");
  assert.equal(a.$("#nqCard"), null);
  const st = a.ev("JSON.stringify(S)");
  a.close();
  a = openApp({ state: JSON.parse(st), beforeParse: withNotif("default") }); // aynı gün yeniden açınca yok
  assert.equal(a.$("#nqCard"), null);
  a.close();
  a = openApp({ state: base({ nq: { s: "2020-01-01", h: "2020-01-01" } }), beforeParse: withNotif("default") }); // 3+ gün sonra yine
  assert.ok(a.$("#nqCard"));
  a.click("#nqOff");
  assert.equal(a.ev("S.nq.off"), 1);
  assert.equal(a.$("#nqCard"), null);
  a.close();
  a = openApp({ state: base({ nq: { s: "2020-01-01" } }), beforeParse: withNotif("granted") }); // izin varsa yok
  assert.equal(a.$("#nqCard"), null);
  a.close();
});

test("bildirim izni reddedilmişse telefon ayarları anlatılır; yeni kullanıcıya ve kapalı hatırlatmada çıkmaz", () => {
  let a = openApp({ state: base(), beforeParse: withNotif("denied") });
  assert.match(a.$("#nqCard").textContent, /Ayarlar → Uygulamalar → Tilmiz → Bildirimler/);
  assert.equal(a.$("#nqGo"), null);
  a.close();
  a = openApp({ state: { ...base(), p: {} }, beforeParse: withNotif("default") });
  assert.equal(a.$("#nqCard"), null);
  a.close();
  const s = base(); s.set = { rem: "off" };
  a = openApp({ state: s, beforeParse: withNotif("default") });
  assert.equal(a.$("#nqCard"), null);
  assert.deepEqual(a.errors, []);
  a.close();
});
