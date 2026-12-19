// Sekme düzeni, plan, rozetler, temalar, yıldız kademeleri, çeviri ve sıfırlama
import { test } from "node:test";
import assert from "node:assert/strict";
import { openApp, learnedState } from "./helpers.mjs";

test("en az 100 rozet; kimlikler benzersiz; eski rozet kimlikleri duruyor", () => {
  const a = openApp({ state: { v: 1, welcomed: true } });
  const ids = JSON.parse(a.ev("JSON.stringify(BADGES.map(b => b[0]))"));
  assert.ok(ids.length >= 100, "rozet sayısı " + ids.length);
  assert.equal(new Set(ids).size, ids.length);
  for (const old of ["ilk", "k10", "k100", "k1000", "s3", "s7", "s30", "elif", "d1", "gA2", "gB2", "gC2", "oku", "soh", "xp1k", "xp10k", "destek"]) assert.ok(ids.includes(old), old);
  a.close();
});

test("Çalış: plan hep açık, kelime sayıları yok; Hızlı başla ve madde düğmeleri çalışır", () => {
  const a = openApp({ state: { v: 1, welcomed: true } });
  assert.match(a.text(), /Bugünün planı/);
  assert.doesNotMatch(a.text(), /iyi biliyorum|Bu hafta/);
  a.click('[data-pi="2"]'); a.go("calis");
  a.click("#quick");
  // antrenman başlayınca plan gizlenir, sekmeden çıkıp dönünce geri gelir
  assert.equal(a.$("#planD"), null);
  a.go("gelisim"); a.go("calis");
  assert.ok(a.$("#planD"));
  assert.deepEqual(a.errors, []);
  a.close();
});

test("Gelişim: bölümler, takvim rozetlerden önce, mozaik ve temalar; beceri oranları yok", () => {
  const a = openApp({ state: { v: 1, welcomed: true }, hash: "gelisim" });
  const t = a.text();
  assert.match(t, /Bölümler/); assert.match(t, /Rozetler/); assert.ok(a.$(".mosaic"));
  assert.doesNotMatch(t, /Becerilere göre|İyi bildiğin kelimeler|Bugünün planı/);
  assert.ok(t.indexOf("Çalışma takvimi") < t.indexOf("🏅 Rozetler"));
  // kilitli tema seçilemez, açık tema seçilir
  assert.ok(a.$('[data-acc="altin"]').disabled);
  a.click('[data-acc="firuze"]');
  assert.equal(a.document.documentElement.dataset.acc, "firuze");
  assert.deepEqual(a.errors, []);
  a.close();
});

test("Kelimelerim: dört yıldız sekmesi, sözlük sekmesi yok", () => {
  const a = openApp({ state: learnedState([1, 2, 3]), hash: "kelimelerim" });
  assert.equal(a.$$(".stseg button").length, 4);
  assert.equal(a.$('[data-t="dict"]'), null);
  assert.deepEqual(a.errors, []);
  a.close();
});

test("çeviri: kelime ve cümle, üç dil", () => {
  const a = openApp({ state: { v: 1, welcomed: true }, hash: "ceviri" });
  const q = a.$("#trq");
  q.value = "Ben her gün kitap okuyorum"; q.dispatchEvent(new a.window.Event("input"));
  assert.match(a.text(), /Algıla: Türkçe/);
  const outs = a.$$(".trout").map(o => o.textContent);
  assert.equal(outs.length, 2);
  assert.match(outs[0], /أَنَا/); assert.match(outs[0], /كِتَاب/);
  assert.match(outs[1], /book/);
  const q2 = a.$("#trq");
  q2.value = "أنا أقرأ كتابا"; q2.dispatchEvent(new a.window.Event("input"));
  assert.match(a.$$(".trout")[0].textContent, /ben okumak kitap/);
  assert.deepEqual(a.errors, []);
  a.close();
});

test("ayarlar: ilerlemeyi sıfırla (2 sn basılı tutunca), ayarlar kalır; seviye sınavı ayarlardan açılır", async () => {
  const a = openApp({ state: { ...learnedState([1, 2, 3]), tour: 1, set: { daily: 15 } }, hash: "ayarlar" });
  assert.equal(a.$$("#reset").length, 1, "tek sıfırlama düğmesi");
  assert.equal(a.$("#setReset"), null);
  a.window.confirm = () => false; // sıfırladıktan sonraki "seviye sınavı?" sorusu
  a.click("#reset"); // kısa dokunuş sıfırlamaz
  assert.equal(a.ev("Object.keys(S.p).length"), 3);
  a.$("#reset").dispatchEvent(new a.window.MouseEvent("pointerdown", { bubbles: true }));
  await new Promise(r => setTimeout(r, 2300));
  assert.equal(a.ev("Object.keys(S.p).length"), 0);
  assert.equal(a.ev("S.set.daily"), 15);
  a.go("ayarlar"); a.click("#setTest");
  assert.match(a.text(), /Seviye tespit sınavı/);
  a.click("#ptBack");
  assert.match(a.text(), /Sınava gir/);
  // kelime havuzu Hakkında içinde
  assert.ok(a.$("details.about .pool"));
  assert.deepEqual(a.errors, []);
  a.close();
});

test("tanıtım turu ilk açılışta bir kez gösterilir; Elifbâ kelimeye geçende tamam sayılır", async () => {
  const a = openApp({ state: learnedState(Array.from({ length: 12 }, (_, i) => i)) });
  await new Promise(r => setTimeout(r, 450));
  assert.ok(a.$(".tour"), "tur yok");
  for (let k = 0; k < 10 && a.$(".tour"); k++) a.click('[data-tour="next"]');
  assert.equal(a.$(".tour"), null);
  assert.equal(a.ev("S.tour"), 1);
  assert.equal(a.ev("alfDone()"), true);
  assert.deepEqual(a.errors, []);
  a.close();
});

test("soru ve öneri: form adresi yoksa e-posta bağlantısı; açılır pencere içine dokununca kapanır", () => {
  const a = openApp({ state: { v: 1, welcomed: true, tour: 1 }, hash: "ayarlar" });
  assert.ok(a.$('#fbD') || a.$('.set a[href^="mailto:"]'));
  const d = a.$("details.about");
  a.click(d.querySelector("summary")); assert.equal(d.open, true);
  a.click(d.querySelector("p")); assert.equal(d.open, false);
  assert.deepEqual(a.errors, []);
  a.close();
});

test("service worker güncellenince paket önbelleklerini (ses, çeviri) silmez; çeviri motoru ön yüklenmez", async () => {
  const fs = await import("node:fs");
  const sw = fs.readFileSync(new URL("../dist/site/sw.js", import.meta.url), "utf8");
  assert.match(sw, /k\.startsWith\("elifba-"\) && k !== CACHE/);
  assert.doesNotMatch(sw.match(/const CORE = (.*);/)[1], /ceviri\//);
  assert.ok(fs.existsSync(new URL("../dist/site/ceviri/worker/bergamot-translator-worker.wasm", import.meta.url)));
});
