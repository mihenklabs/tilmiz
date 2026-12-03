// Pekiştirme: beceri yıldızları, yanlış soruların yeniden sorulması, yeni ders öncesi tekrar, zayıf kelime sınırı, yıldız bazında çalışma
import { test } from "node:test";
import assert from "node:assert/strict";
import { openApp, learnedState } from "./helpers.mjs";

const LEARNED = Array.from({ length: 1500 }, (_, i) => i);

test("beceri notu: geçince yıldız artar, erken tekrarda artmaz, geçemeyince düşer", () => {
  const a = openApp({ state: { v: 1, welcomed: true, tour: 1 } });
  assert.equal(a.ev(`skGrade("les:zamir", 7, 8)`), true);
  assert.equal(a.ev(`skBox("les:zamir")`), 1);
  a.ev(`skGrade("les:zamir", 8, 8)`); // hemen yeniden: erken tekrar
  assert.equal(a.ev(`skBox("les:zamir")`), 1);
  a.ev(`S.sk["les:zamir"][1] = nowMin() - 1; skGrade("les:zamir", 8, 8)`);
  assert.equal(a.ev(`skBox("les:zamir")`), 2);
  a.ev(`S.sk["les:zamir"][1] = nowMin() - 1; skGrade("les:zamir", 3, 8)`);
  assert.equal(a.ev(`skBox("les:zamir")`), 1);
  assert.deepEqual(a.errors, []);
  a.close();
});

test("eski en iyi skorlar beceriye çevrilir (geçilmiş dersler 1★, tekrarı gelmiş)", () => {
  const a = openApp({ state: { v: 1, welcomed: true, tour: 1, gr: { zamir: 7, soru: 4 } } });
  assert.equal(a.ev(`skBox("les:zamir")`), 1);
  assert.equal(a.ev(`skBox("les:soru")`), 0);
  assert.ok(a.ev(`skDue().includes("les:zamir")`));
  a.close();
});

test("yeni ders öncesi pekiştirme: tekrarı gelen ders varsa yeni dersler kilitli", () => {
  const a = openApp({ state: { ...learnedState(LEARNED), tour: 1, gr: { zamir: 8 } }, hash: "dersler" });
  assert.ok(a.ev("lesGate()"), "kapı yok");
  a.ev(`pv = { mode: "lessons" }; practice();`);
  assert.ok(a.$(".gate"), "pekiştirme kartı yok");
  assert.ok(a.$('[data-lock="1"]'), "kilitli ders yok");
  // tekrar yapılınca kapı açılır
  a.ev(`skGrade("les:zamir", 8, 8)`);
  assert.equal(a.ev("lesGate()"), null);
  assert.deepEqual(a.errors, []);
  a.close();
});

test("alıştırmada yanlış soru birkaç soru sonra yeniden gelir; puan ilk denemelerle", () => {
  const a = openApp({ state: { ...learnedState(LEARNED), tour: 1 }, hash: "dersler" });
  a.ev(`startQuiz({ mod: "les", lesson: "zamir", gen: LESSONS[0].q, total: 4, backLabel: "Ders", back: () => {} })`);
  const wrong = () => { const k = a.ev("gq.q.opts.findIndex(o => !o.ok)"); a.click(`.opts button[data-o="${k}"]`); a.click("#next"); };
  const right = () => { const k = a.ev("gq.q.opts.findIndex(o => o.ok)"); a.click(`.opts button[data-o="${k}"]`); a.click("#next"); };
  wrong(); // 1. soru yanlış
  assert.equal(a.ev("gq.retry.length"), 1);
  for (let i = 0; i < 10 && a.ev("gq && (gq.n < gq.total || gq.retry.length > 0)"); i++) right();
  assert.match(a.text(), /3\/4 doğru/);
  assert.ok(a.ev(`S.sk["les:zamir"][0] >= 1`), "beceri kaydı yok");
  assert.deepEqual(a.errors, []);
  a.close();
});

test("1★ kelime 50'yi geçince yeni kelime verilmez; plan 1★ pekiştirmeyi gösterir", () => {
  const ids = Array.from({ length: 60 }, (_, i) => i);
  const st = learnedState(ids, 3); st.tour = 1;
  const a = openApp({ state: st });
  assert.equal(a.ev("newGate()"), true);
  assert.equal(a.ev("newLimit()"), 0);
  assert.match(a.text(), /Bugünün planı/);
  assert.equal(a.ev(`planItems().day[1].drill`), 1);
  a.close();
});

test("Kelimelerim: yıldız kademesindeki kelimeleri çalış düğmesi o kademeden sorar", () => {
  const st = learnedState([1, 2, 3, 4, 5, 6], 6); st.tour = 1; // 3★
  const a = openApp({ state: st, hash: "kelimelerim" });
  a.ev(`listTab = "3"; lists();`);
  a.click("#drillGo");
  a.ev(`location.hash = "#calis"; route();`);
  assert.equal(a.ev("drillStar"), 3);
  assert.ok(a.$(".drillbar"));
  assert.equal(a.ev("STAR(S.p[cur.id][0])"), 3);
  assert.deepEqual(a.errors, []);
  a.close();
});

test("Gelişim → Becerilerim sekmesi yıldızlarla listeler", () => {
  const a = openApp({ state: { v: 1, welcomed: true, tour: 1, gr: { zamir: 8 }, tb: { 0: 9 } }, hash: "beceriler" });
  assert.match(a.text(), /Becerilerim/);
  assert.ok(a.$('[data-gt="beceriler"][aria-pressed="true"]'));
  assert.ok(a.$$(".list .vrow").length >= 2);
  assert.deepEqual(a.errors, []);
  a.close();
});
