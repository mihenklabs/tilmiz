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
