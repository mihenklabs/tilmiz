// ---------- Hâfız okuyuşu (ayetler; isteğe bağlı paket) ----------
// Ayet ve hadisler sayfasındaki ayetler cihaz sesi yerine hâfız kaydıyla okunur (Aaqib Azeez, Wikimedia Commons; CC0 / CC BY-SA 4.0).
// Paket tools/ayet-ses.mjs ile Tilmiz Tecvid'in ses hattından üretilir; sunucuda (app.config.json hafizUrl, aynı köken):
//   index.json {ver, okuyan, lisans, bytes, atif, files: {"ayet:<sure>:<ayet>" | "kesit:<sure>:<ayet>": "f/<ad>.opus"}}
// Açılışta ağ isteği yok: paket yalnızca kullanıcı “İndir”e dokununca iner, Cache Storage'da (HFZ_CACHE) durur.
// Kesit: metinde ayetin yalnızca bir bölümü geçiyorsa (data/texts.json "p") yalnızca o bölümün kaydı çalınır.
const HFZ_BASE = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? location.origin + "/tilmiz-ayet-ses/" : "{{HAFIZ_URL}}";
const HFZ_CACHE = "tilmiz-ayet-ses-v1";
const HFZ_OK = !IN_CLAUDE && /^https?:\/\//.test(HFZ_BASE) && typeof caches !== "undefined";
let hfzIdx = null, hfzAudio = null, hfzBusy = null, hfzRun = 0;
const hfzUrl = p => new URL(p, HFZ_BASE).href;
const hfzKey = (o, a) => `${(o.p || []).includes(a) ? "kesit" : "ayet"}:${o.s}:${a}`;
async function hfzInit() { if (!HFZ_OK || !(S.set.hfz)) return; try { const c = await caches.open(HFZ_CACHE), r = await c.match(hfzUrl("index.json")); if (r) hfzIdx = await r.json(); } catch (e) { hfzIdx = null; } }
const hfzHas = (o, a) => !!(hfzIdx && o && o.k === "a" && o.s && hfzIdx.files[hfzKey(o, a)]);
function hfzStop() { hfzRun++; if (hfzAudio) { try { hfzAudio.pause(); } catch (e) {} hfzAudio = null; } }
// Ayetleri sırayla çalar (pakette olmayanları atlar); onVerse(a) o an okunan ayeti bildirir
async function hfzPlay(o, verses, onVerse) {
  hfzStop(); const run = hfzRun;
  try { speechSynthesis.cancel(); } catch (e) {}
  const c = await caches.open(HFZ_CACHE);
  for (const a of verses) {
    if (run !== hfzRun) return;
    if (!hfzHas(o, a)) continue;
    const r = await c.match(hfzUrl(hfzIdx.files[hfzKey(o, a)])); if (!r || run !== hfzRun) continue;
    const src = URL.createObjectURL(await r.blob()), au = hfzAudio = new Audio(src);
    if (onVerse) onVerse(a);
    await new Promise(res => { au.onended = au.onerror = au.onpause = res; au.play().catch(res); });
    URL.revokeObjectURL(src);
  }
  if (run === hfzRun && onVerse) onVerse(null);
}
async function hfzInfo() { try { const r = await fetch(hfzUrl("index.json"), { cache: "no-cache" }); return r.ok ? await r.json() : null; } catch (e) { return null; } }
async function hfzInstall(done) {
  if (hfzBusy) return; hfzBusy = { n: 0, t: 1 }; if (done) done();
  try {
    const ix = await hfzInfo(); if (!ix) throw new Error("yok");
    const c = await caches.open(HFZ_CACHE), files = [...new Set(Object.values(ix.files))];
    hfzBusy.t = files.length;
    for (const f of files) { const u = hfzUrl(f); if (!(await c.match(u))) await c.add(u); hfzBusy.n++; if (done) done(); }
    await c.put(hfzUrl("index.json"), new Response(JSON.stringify(ix), { headers: { "Content-Type": "application/json" } }));
    // eski sürümden kalan dosyaları temizle
    const keep = new Set(files.map(hfzUrl).concat(hfzUrl("index.json")));
    for (const q of await c.keys()) if (!keep.has(q.url)) await c.delete(q);
    hfzIdx = ix; S.set.hfz = { ver: ix.ver }; save(); toast("Hâfız okuyuşu indirildi; ayetler artık internetsiz de okunur.");
  } catch (e) { toast("İndirme yarıda kaldı. İnternet bağlantını kontrol edip tekrar dene."); }
  hfzBusy = null; if (done) done();
}
async function hfzRemove() { hfzStop(); hfzIdx = null; try { await caches.delete(HFZ_CACHE); } catch (e) {} delete S.set.hfz; save(); }
// Ayar kutusu (Ayarlar → Ses): boyut ve güncelleme bilgisi yalnızca kullanıcı bu bölümü açınca sorulur
let hfzRemote = null;
function hfzBox() {
  if (!HFZ_OK) return "";
  const on = !!hfzIdx, old = on && hfzRemote && hfzRemote.ver !== hfzIdx.ver;
  const size = hfzRemote ? " · " + (hfzRemote.bytes / 1048576).toFixed(1).replace(".", ",") + " MB" : "";
  const st = hfzBusy ? `<span class="mini wide"><i style="width:${Math.round(100 * hfzBusy.n / hfzBusy.t)}%"></i></span>` : "";
  const btn = hfzBusy ? "" : on && !old ? `<button class="btn sm" id="hfzDel">Sil</button>` : `<button class="btn sm primary" id="hfzGet">${old ? "Güncelle" : "İndir"}</button>`;
  return `<div class="set" id="hfzSet"><h3>Ayetlerde hâfız okuyuşu</h3><p>Ayet ve hadisler bölümündeki ayetler, telefonun sesi yerine bir hâfızın kaydıyla okunur (Aaqib Azeez, murattal). İsteğe bağlıdır; indirince internetsiz çalışır.</p>
    <div class="sesrow"><div><b>Hâfız okuyuşu</b><span>${on ? "İndirildi" : "İndirilmedi"}${size}</span>${st}</div>${btn}</div></div>`;
}
function hfzRefresh() { const el = $("#hfzSet"); if (!el) return; el.outerHTML = hfzBox(); hfzBind(); }
function hfzBind() {
  const g = $("#hfzGet"); if (g) g.onclick = () => hfzInstall(hfzRefresh);
  const d = $("#hfzDel"); if (d) d.onclick = () => { if (confirm("Hâfız okuyuşu silinsin mi? İstediğin zaman yeniden indirebilirsin.")) hfzRemove().then(hfzRefresh); };
  if (!hfzRemote && $("#hfzSet")) hfzInfo().then(ix => { if (ix) { hfzRemote = ix; hfzRefresh(); } });
}
if (HFZ_OK) hfzInit();
