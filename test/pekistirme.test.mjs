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

test("Pratik ve telaffuz pekiştirmeye girmez; bozuk eski anahtarlar temizlenir", () => {
  const a = openApp({ state: { v: 1, welcomed: true, tour: 1, tb: { 0: 9 }, dl: { 1: 6 }, it: { '<span dir="rtl">x': [3, 0, 1, 0], "pr:0:قلب": [3, 0, 1, 0] } } });
  assert.ok(!a.ev(`skillList().some(x => /^(tx|dl|pr)/.test(x.id))`));
  assert.ok(!a.ev(`Object.keys(S.it).some(k => k.includes("<"))`));
  assert.equal(a.ev(`qKey({ key: '<span dir="rtl" class="ar">كَتَبَ</span> &amp; x' })`), "كتب");
  a.close();
});

test("Elifbâ: 4★ olan öğe bir daha düşmez ve sorulmaz", () => {
  const a = openApp({ state: { v: 1, welcomed: true, tour: 1 } });
  a.ev(`S.it = { "alf:x:ب": [8, 0, 5, 0] }; itGrade("alf:x:ب", false)`);
  assert.equal(a.ev(`S.it["alf:x:ب"][0]`), 8);
  a.close();
});

test("ayet-hadis ve diyalog: anlamlar gizli, test yok, okundu işaretlenir; alt sekmeye basınca giriş sayfası", () => {
  const a = openApp({ state: { ...learnedState(LEARNED), tour: 1 }, hash: "pratik" });
  a.ev(`pv = { mode: "text", k: 0 }; practice();`);
  assert.equal(a.$("#txQ"), null);
  assert.equal(a.ev("S.tb[0]"), 1);
  a.ev(`pv = { mode: "dlg", k: 0 }; practice();`);
  assert.equal(a.$("#dQ"), null);
  assert.ok(a.$(".wchip.hid"));
  a.click(".wchip.hid");
  assert.equal(a.ev("S.dl[0]"), 1);
  a.click('nav.tabs a[data-v="pratik"]');
  assert.equal(a.ev("pv.mode"), "hub");
  assert.deepEqual(a.errors, []);
  a.close();
});

test("diyalogdaki her kelimenin elle yazılmış anlamı var", () => {
  const a = openApp({ state: { v: 1, welcomed: true, tour: 1 } });
  const miss = JSON.parse(a.ev(`JSON.stringify(DLG.flatMap(([, ls]) => ls.flatMap(l => l[0].replace(/[.,!?؟،:؛«»"“”]/g, " ").split(/\\s+/).filter(Boolean))).filter(w => !DLGG[w]))`));
  assert.deepEqual(miss, []);
  a.close();
});

test("cümle pratiği uygulamanın örnek cümlelerinden gelir", () => {
  const a = openApp({ state: { ...learnedState(LEARNED), tour: 1 } });
  assert.ok(a.ev("sentPool().length") >= 4);
  const q = JSON.parse(a.ev("JSON.stringify(sentQ())"));
  assert.ok(q && q.say);
  assert.ok(a.ev(`sentPool().some(x => x.ar === ${JSON.stringify(q.say)})`));
  a.close();
});

test("dil bilgisi: derste her kelime/form ayrı yıldız kazanır; ders yıldızı ortalamadır; sabit soru sayısı yok", () => {
  const a = openApp({ state: { ...learnedState(LEARNED), tour: 1 }, hash: "dersler" });
  a.ev(`startQuiz({ mod: "les", lesson: "zamir", items: "les:zamir:", gen: adaptiveGen(LESSONS[0].q, "les:zamir:"), backLabel: "Ders", back: () => {} })`);
  for (let i = 0; i < 12; i++) { const k = a.ev("gq.q.opts.findIndex(o => o.ok)"); a.click(`.opts button[data-o="${k}"]`); a.click("#next"); }
  assert.ok(a.ev("!!gq"), "alıştırma kendiliğinden bitmemeli");
  const st = JSON.parse(a.ev(`JSON.stringify(itStats("les:zamir:"))`));
  assert.ok(st.n >= 3, "öğe sayısı " + st.n);
  assert.ok(st.star >= 1);
  assert.ok(a.ev(`S.gr.zamir`) >= 3, "eski skor alanı güncellenmeli");
  { const k = a.ev("gq.q.opts.findIndex(o => o.ok)"); a.click(`.opts button[data-o="${k}"]`); }
  a.click("#qdone");
  assert.equal(a.ev("gq"), null);
  assert.deepEqual(a.errors, []);
  a.close();
});

test("fiil çekimi: her fiil+zaman+şahıs ayrı yıldız", () => {
  const a = openApp({ state: { ...learnedState(LEARNED), tour: 1 }, hash: "dersler" });
  a.ev(`pv = { mode: "conj" }; cq = null; practice();`);
  a.click('.opts button[data-o="0"]');
  assert.ok(a.ev(`Object.keys(S.it || {}).some(k => k.startsWith("cj:"))`));
  assert.ok(!a.ev(`skillList().some(x => x.kind === "cj")`), "Becerilerim'de fiil yok");
  const id = a.ev(`+Object.keys(S.it).find(k => k.startsWith("cj:")).split(":")[1]`);
  a.ev(`goPv({ mode: "table", id: ${id} })`);
  assert.ok(a.$$(".ctab .mst").length >= 10, "çekim tablosunda yıldız yok");
  assert.ok(a.$$(".ctab .mst b").some(b => b.textContent.length >= 1), "dolu yıldız yok");
  assert.deepEqual(a.errors, []);
  a.close();
});

test("öneri: az önce çalışılan ya da tekrarı gerekmeyen derslerden sonra sıradaki ders önerilir", () => {
  const st = { ...learnedState(LEARNED), tour: 1 };
  const a = openApp({ state: st, hash: "calis" });
  // ilk 3 ders çalışılmış: öğeler henüz 1★ (2★'nin altında), birkaçı kısa aralıkla (1–10 dk) az önce gelmiş, biri günlük tekrarda
  a.ev(`S.it = {}; const nm = nowMin(); for (const L of LESSONS.slice(0, 3)) { for (let i = 0; i < 8; i++) S.it["les:" + L.id + ":w" + i] = [i < 3 ? 2 : 3, i < 3 ? nm - 5 : i === 3 ? nm - 60 : nm + 1440, 1, 0]; }`);
  assert.equal(a.ev("lesGate()"), null, "kapı kapanmamalı");
  assert.equal(a.ev("skDue().length"), 0);
  const s = a.ev("suggest(true).why");
  assert.match(s, /Sıradaki dil bilgisi konun/, s);
  assert.doesNotMatch(s, /tekrar zamanı/);
  // öğelerin çoğunun günlük tekrarı gelince tekrar önerilir
  a.ev(`const nm = nowMin(); for (const k in S.it) if (k.startsWith("les:" + LESSONS[0].id + ":")) S.it[k] = [4, nm - 100, 2, 0];`);
  assert.match(a.ev("suggest(true).why"), /tekrar zamanı/);
  assert.ok(a.ev("lesGate()"));
  assert.deepEqual(a.errors, []);
  a.close();
});

test("dersler sırayla açılır; plan hiç ders çalışılmamışsa ilk dersi önerir; ayardan hepsi açılır", () => {
  const st = { ...learnedState(LEARNED), tour: 1 };
  const a = openApp({ state: st, hash: "calis" });
  a.ev(`S.it = {}`);
  assert.equal(a.ev("lesUnlocked(LESSONS[0])"), true);
  assert.equal(a.ev("lesUnlocked(LESSONS[1])"), false, "ikinci ders kilitli olmalı");
  const LI = a.ev("planItems().day.findIndex(x => x.sk)");
  assert.equal(a.ev(`planItems().day[${LI}].t`), "Yeni ders: " + a.ev("LESSONS[0].t"));
  assert.equal(a.ev(`planItems().day[${LI}].ok`), false);
  // plan maddesine dokununca ilk ders açılır
  a.ev(`planGo(${LI}); route()`); assert.equal(a.ev("pv.mode + ':' + pv.k"), "lesson:0");
  // ilk derste bir öğe çalışılınca: ikinci ders açılır, plan maddesi bugün için tamam
  a.ev(`itGrade("les:" + LESSONS[0].id + ":x", true)`);
  assert.equal(a.ev("lesUnlocked(LESSONS[1])"), true);
  assert.equal(a.ev("lesUnlocked(LESSONS[2])"), false);
  assert.equal(a.ev(`planItems().day[${LI}].ok`), true);
  a.ev(`pv = { mode: "lessons" }; location.hash = "#dersler"; route(); pv = { mode: "lessons" }; practice();`);
  assert.equal(a.$$('[data-lock="1"]').length, a.ev("LESSONS.length") - 2);
  // ayar: hepsi açık
  a.ev(`location.hash = "#ayarlar"; route();`);
  assert.ok(a.$("#setSeq"), "ayarlarda kilit bölümü yok");
  a.ev(`S.set.seq = false`); assert.equal(a.ev("LESSONS.every(lesUnlocked)"), true);
  assert.deepEqual(a.errors, []);
  a.close();
});

test("yeni ders öncesi pekiştirme: tekrarı gelen ders varsa yeni dersler kilitli", () => {
  const st = { ...learnedState(LEARNED), tour: 1 }; st.it = { "les:zamir:انا": [3, 0, 2, 0], "les:zamir:انت": [3, 0, 2, 0] }; // tekrarı gelmiş öğeler
  const a = openApp({ state: st, hash: "dersler" });
  assert.ok(a.ev("lesGate()"), "kapı yok");
  a.ev(`pv = { mode: "lessons" }; practice();`);
  assert.ok(a.$(".gate"), "pekiştirme kartı yok");
  assert.ok(a.$('[data-lock="1"]'), "kilitli ders yok");
  // kilit kolay açılır: "biliyorum" onayıyla tek ders, seviye testiyle seviyeye kadar, ayarla tümü
  a.window.confirm = () => true;
  assert.equal(a.ev(`lesUnlockAsk(LESSONS[2])`), true);
  assert.equal(a.ev(`lesUnlocked(LESSONS[2])`), true);
  a.ev(`S.place = { g: "A2" }`); assert.equal(a.ev(`lesUnlocked(LESSONS.find(L => L.id === "izafet"))`), true);
  a.ev(`S.set.seq = false`); assert.equal(a.ev("lesGate()"), null);
  a.ev(`S.set.seq = true`);
  // tekrar yapılınca kapı açılır
  a.ev(`for (const k in S.it) S.it[k][1] = nowMin() + 5000`);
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

  assert.deepEqual(a.errors, []);
  a.close();
});

test("1★+2★ kelime 50'yi geçince yeni kelime verilmez; planda kelime tekrarı tek madde", () => {
  const ids = Array.from({ length: 60 }, (_, i) => i);
  const st = learnedState(ids, 3); st.tour = 1;
  for (const k in st.p) st.p[k][1] = 0; // hepsinin tekrarı gelmiş
  const a = openApp({ state: st });
  assert.equal(a.ev("newGate()"), true);
  assert.equal(a.ev("newLimit()"), 0);
  assert.match(a.text(), /Bugünün planı/);
  assert.equal(a.ev("planItems().day.filter(x => x.w).length"), 1, "kelime için tek madde olmalı");
  assert.match(a.ev("planItems().day[0].t"), /Bekleyen 60 kelime tekrarını bitir/);
  assert.doesNotMatch(a.text(), /Pekiştirilmemiş kelimen çok/);
  a.close();
});

test("kelime tekrarı: doğru bilinen o gün yeniden sorulmaz; yanlış birkaç kart sonra gelir ve yıldızı artmaz; yıldız ertesi gün artar", () => {
  const ids = Array.from({ length: 10 }, (_, i) => i);
  const st = learnedState(ids, 4); st.tour = 1;
  const a = openApp({ state: st });
  // hepsinin tekrarı gelmiş, son çalışma 2 gün önce
  a.ev(`const nm = nowMin(); for (const k in S.p) S.p[k] = [4, nm - 30, 1, 0, nm - 2 * 1440]; recent = []; retry = []; cur = null; S.day.ok = []; S.day.n = 999;`);
  const next = () => a.ev(`(() => { const q = pick(); return q.type === "q" ? q.id : q.type; })()`);
  const first = next();
  assert.equal(a.ev(`grade(${first}, false)`), false); // yanlış: kademe düşer
  assert.equal(a.ev(`S.p[${first}][0]`), 1);
  const seen = [];
  for (let i = 0; i < 3; i++) { const q = next(); seen.push(q); a.ev(`grade(${q}, true)`); }
  assert.ok(!seen.includes(first), "yanlış kelime hemen sorulmamalı: " + seen);
  assert.ok(seen.every(q => a.ev(`S.p[${q}][0]`) === 5), "2 gün sonra doğru bilinen kelimenin kutusu artmalı");
  const back = next(); assert.equal(back, first, "yanlış kelime birkaç kart sonra yeniden gelmeli");
  a.ev(`grade(${first}, true)`);
  // aynı gün yanlıştan sonra doğru: yıldız artmaz (1★ kalır); öğrenme adımında olduğu için bir kez daha sorulur
  assert.equal(a.ev(`STAR(S.p[${first}][0])`), 1);
  assert.equal(a.ev(`S.p[${first}][0]`), 2);
  // kalan kelimeler birer kez, sonra bitti; doğru bilinenler o gün yeniden gelmez
  const rest = [];
  for (let i = 0; i < 20; i++) { const q = next(); if (q === "done") break; rest.push(q); a.ev(`grade(${q}, true)`); }
  assert.equal(rest.filter(q => q === first).length, 1, "öğrenme adımındaki kelime bir kez daha gelmeli: " + rest);
  const all = [...seen, ...rest.filter(q => q !== first), first];
  assert.equal(new Set(all).size, all.length, "aynı kelime iki kez doğru sorulmamalı: " + all);
  assert.equal(new Set(all).size, 10);
  assert.equal(next(), "done");
  // aynı gün kutu 4'teki bir kelime yanlıştan sonra doğru bilinirse kutu artmaz
  a.ev(`S.p[0] = [5, nowMin() - 1, 1, 1, nowMin() - 5]; S.day.ok = S.day.ok.filter(i => i !== 0);`);
  assert.equal(a.ev(`grade(0, true)`), false);
  assert.equal(a.ev(`S.p[0][0]`), 5);
  assert.deepEqual(a.errors, []);
  a.close();
});

test("o gün öğrenilen kelime gün içinde 2 kez daha sorulur, sonra o gün sorulmaz", () => {
  const st = learnedState([], 4); st.tour = 1;
  const a = openApp({ state: st });
  a.ev(`S.set.daily = 1; cur = null;`);
  const q0 = a.ev(`(() => { cur = pick(); return cur.type; })()`); assert.equal(q0, "intro");
  const nid = a.ev("cur.id");
  a.click("#start");
  const asked = [];
  for (let i = 0; i < 12; i++) { const t = a.ev("cur.type"); if (t !== "q") break; asked.push(a.ev("cur.id")); a.click(`.opts button[data-o="${a.ev("cur.id")}"]`); a.click("#next"); }
  assert.equal(asked.filter(x => x === nid).length, 2, "yeni kelime 2 kez sorulmalı: " + asked);
  assert.equal(a.ev(`S.p[${nid}][0]`), 3);
  assert.equal(a.ev("cur.type"), "done");
  assert.deepEqual(a.errors, []);
  a.close();
});

test("kelime kartı: Bilmiyorum yanlış sayılır, doğru cevabı gösterir, ses çalmaz; Tekrara devam et zamanı gelmemişleri de sorar", () => {
  const ids = Array.from({ length: 6 }, (_, i) => i);
  const st = learnedState(ids, 6); st.tour = 1; // tekrarı ileride
  st.p[0][1] = 0; // biri gelmiş
  const a = openApp({ state: st });
  a.ev(`S.day.n = 999; cur = null; drill = true; study();`);
  assert.equal(a.ev("cur.id"), 0);
  assert.ok(a.$("#dunno"), "Bilmiyorum yok");
  a.click("#dunno");
  assert.match(a.text(), /Bilmiyorum dedin/);
  assert.equal(a.ev("S.p[0][3]"), 1);
  assert.ok(a.$(".opts button.ok"), "doğru cevap gösterilmeli");
  a.click("#next");
  // 0 tekrar sırasında: başka kelime yoksa yine gelir; doğru bilinince bitti ekranı ve "Tekrara devam et"
  for (let i = 0; i < 5 && a.ev("cur.type") === "q"; i++) { a.click(`.opts button[data-o="${a.ev("cur.id")}"]`); a.click("#next"); }
  assert.equal(a.ev("cur.type"), "done");
  assert.ok(a.$("#early"), "Tekrara devam et yok");
  assert.ok(a.$("#goHome") && a.$("#goDaily"), "Ana sayfaya dön / Günlük egzersizlere devam et yok");
  a.click("#early");
  assert.equal(a.ev("cur.type"), "q");
  assert.notEqual(a.ev("cur.id"), 0);
  assert.ok(a.$("#moreEnd"), "ek tekrarda Tekrarı bitir yok");
  a.click("#moreEnd");
  assert.equal(a.ev("cur.type"), "done");
  assert.equal(a.ev("more"), false);
  a.click("#goHome");
  assert.ok(a.$("#planD[open]"), "ana sayfada plan açık olmalı");
  assert.deepEqual(a.errors, []);
  a.close();
});

test("Kelimelerim: yıldız kademesindeki kelimeleri çalış düğmesi o kademeden sorar", () => {
  const st = learnedState([1, 2, 3, 4, 5, 6], 6); st.tour = 1; // 3★
  for (const k in st.p) st.p[k][1] = 0; // tekrarı gelmiş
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
  const a = openApp({ state: { v: 1, welcomed: true, tour: 1, tb: { 0: 9 }, it: { "les:zamir:انا": [5, 0, 3, 0], "les:zamir:انت": [6, 0, 4, 0] } }, hash: "beceriler" });
  assert.match(a.text(), /Becerilerim/);
  assert.ok(a.$('[data-gt="beceriler"][aria-pressed="true"]'));
  assert.ok(a.$$(".list .vrow").length >= 1);
  assert.doesNotMatch(a.text(), /انا/); // kelimeler değil kategoriler
  assert.deepEqual(a.errors, []);
  a.close();
});
