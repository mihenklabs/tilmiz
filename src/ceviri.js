// ---------- Çevrimdışı cümle çevirisi (isteğe bağlı paket) ----------
// Motor: bergamot-translator (MPL-2.0), uygulamanın içinde ceviri/ klasöründe; önbelleğe ön yüklenmez.
// Modeller: Mozilla Firefox Translations (MPL-2.0), ar↔en ve tr↔en; ayrı depo (app.config.json ceviriUrl), zstd sıkıştırılmış.
// Kullanıcı Çeviri ekranında "İndir" deyince motor ve modeller Cache Storage'a (CEV_CACHE) yazılır; sonra internetsiz çalışır.
// Arapça ↔ Türkçe çeviri İngilizce üzerinden yapılır. Metin cihazdan çıkmaz.
const CEV_URL = "{{CEVIRI_URL}}";
const CEV_CACHE = "tilmiz-ceviri-v1";
const CEV_OK = !IN_CLAUDE && /^https?:\/\//.test(CEV_URL) && "caches" in window && typeof WebAssembly === "object" && typeof Worker === "function";
const cevBase = () => /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? location.origin + "/tilmiz-ceviri/" : CEV_URL;
const engUrl = p => new URL("ceviri/" + p, location.href.split("#")[0]).href;
const ENG_FILES = [["translator.js", "text/javascript"], ["worker/translator-worker.js", "text/javascript"], ["worker/bergamot-translator-worker.js", "text/javascript"], ["worker/bergamot-translator-worker.wasm", "application/wasm"]];
let cevBusy = null, cevTr = null, cevErr = "";
const cevReady = () => CEV_OK && !!S.set.cev;
async function cevInstall() {
  if (cevBusy) return;
  cevErr = ""; cevBusy = { done: 0, total: 1 }; cevRefresh();
  try {
    const base = cevBase(), pack = await (await fetch(base + "pack.json", { cache: "no-cache" })).json();
    const c = await caches.open(CEV_CACHE);
    cevBusy.total = pack.size + 5.4e6;
    for (const [p, type] of ENG_FILES) {
      const u = engUrl(p); if (await c.match(u)) { cevBusy.done += p.endsWith(".wasm") ? 5e6 : 1e5; continue; }
      const r = await fetch(u); if (!r.ok) throw new Error(r.status);
      const b = await r.arrayBuffer(); cevBusy.done += b.byteLength; cevRefresh();
      await c.put(u, new Response(b, { headers: { "Content-Type": type } }));
    }
    const { decompress } = await import(engUrl("fzstd.mjs"));
    for (const f of pack.files) {
      const u = base + "models/" + f.name;
      if (await c.match(u)) { cevBusy.done += f.size; continue; }
      const r = await fetch(u + ".zst"); if (!r.ok) throw new Error(r.status);
      const rd = r.body.getReader(), parts = []; let n = 0;
      for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; cevBusy.done += value.length; cevRefresh(); }
      const z = new Uint8Array(n); let o = 0; for (const p of parts) { z.set(p, o); o += p.length; }
      await c.put(u, new Response(decompress(z), { headers: { "Content-Type": "application/octet-stream" } }));
    }
    await c.put(base + "pack.json", new Response(JSON.stringify(pack), { headers: { "Content-Type": "application/json" } }));
    S.set.cev = pack.ver; save(); toast("Çeviri paketi indirildi; artık cümleler de internetsiz çevrilir.");
  } catch (e) { cevErr = "İndirme yarıda kaldı. İnternet bağlantını kontrol edip tekrar dene; inen kısım saklandı."; }
  cevBusy = null; cevRefresh();
}
async function cevRemove() {
  try { await caches.delete(CEV_CACHE); } catch (e) {}
  if (cevTr) { try { cevTr.delete(); } catch (e) {} cevTr = null; }
  delete S.set.cev; save(); cevRefresh();
}
async function cevEngine() {
  if (cevTr) return cevTr;
  const base = cevBase(), c = await caches.open(CEV_CACHE), pr = await c.match(base + "pack.json");
  if (!pr) { delete S.set.cev; save(); cevRefresh(); throw new Error("paket yok"); } // önbellek silinmiş: yeniden indirilmeli
  const pack = await pr.json(), reg = {};
  for (const f of pack.files) ((reg[f.pair] = reg[f.pair] || {})[f.type] = { name: base + "models/" + f.name });
  const m = await import(engUrl("translator.js"));
  const backing = new m.TranslatorBacking({ registryUrl: "data:application/json," + encodeURIComponent(JSON.stringify(reg)), pivotLanguage: "en", downloadTimeout: 0 });
  backing.onerror = () => {};
  backing.fetch = async url => { const r = await c.match(url); if (!r) throw new Error("dosya yok: " + url); return r.arrayBuffer(); };
  cevTr = new m.LatencyOptimisedTranslator({}, {}, backing);
  return cevTr;
}
async function cevTranslate(text, from, to) {
  const t = await cevEngine();
  const r = await t.translate({ from, to, text, html: false });
  return r.target.text;
}
const cevMB = b => Math.round(b / 1048576) + " MB";
function cevBox() {
  if (!CEV_OK) return "";
  if (cevBusy) return `<div class="cevbox" id="cevBox"><b>Çeviri paketi iniyor…</b><span class="mini wide"><i style="width:${Math.min(100, Math.round(100 * cevBusy.done / cevBusy.total))}%"></i></span><small>%${Math.min(100, Math.round(100 * cevBusy.done / cevBusy.total))} · ${cevMB(cevBusy.done)} / ${cevMB(cevBusy.total)}</small></div>`;
  if (cevReady()) return `<div class="cevbox ok" id="cevBox"><small>✓ Çevrimdışı cümle çevirisi açık · makine çevirisidir, hata içerebilir</small> <button class="linkbtn" id="cevDel">Paketi sil</button></div>`;
  return `<div class="cevbox" id="cevBox"><b>Cümleleri de çevir</b><p>Tam cümle çevirisi için çeviri paketini bir kez indir (yaklaşık 77 MB, Wi-Fi önerilir). Sonra internetsiz çalışır; yazdıkların telefondan çıkmaz.</p>${cevErr ? `<p class="wrongt">${esc(cevErr)}</p>` : ""}<button class="btn primary" id="cevGet">İndir (77 MB)</button></div>`;
}
function cevRefresh() { const el = $("#cevBox"); if (!el || view !== "ceviri") return; el.outerHTML = cevBox(); cevBind(); }
function cevBind() {
  const g = $("#cevGet"); if (g) g.onclick = cevInstall;
  const d = $("#cevDel"); if (d) d.onclick = () => { if (confirm("Çeviri paketi silinsin mi? İstediğin zaman yeniden indirebilirsin.")) cevRemove(); };
}
