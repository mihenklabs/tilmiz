// Site (PWA) derlemesi: küçük index.html + ayrı veri dosyaları, önbellek listesi
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { openApp, root } from "./helpers.mjs";

const site = path.join(root, "dist/site");
const indexHtml = fs.readFileSync(path.join(site, "index.html"), "utf8");

// fetch ve <script src> isteklerini dist/site'tan karşılayan jsdom açılışı
function openSite() {
  return new Promise((resolve, reject) => {
    const a = openApp({
      html: indexHtml,
      url: "https://elifba.test/",
      beforeParse(w) {
        w.fetch = async u => {
          const f = path.join(site, new URL(u, "https://elifba.test/").pathname);
          if (!fs.existsSync(f)) return { ok: false, status: 404 };
          const txt = fs.readFileSync(f, "utf8");
          return { ok: true, status: 200, json: async () => JSON.parse(txt), text: async () => txt };
        };
        // dinamik eklenen <script src="app.*.js"> dosyasını diskten çalıştır
        const orig = w.Node.prototype.appendChild;
        w.Node.prototype.appendChild = function (el) {
          if (el && el.tagName === "SCRIPT" && el.src) {
            const f = path.join(site, new URL(el.src).pathname);
            const code = fs.readFileSync(f, "utf8");
            const inline = w.document.createElement("script");
            inline.textContent = code;
            const r = orig.call(this, inline);
            if (el.onload) setTimeout(() => el.onload(), 0);
            return r;
          }
          return orig.call(this, el);
        };
      },
    });
    const t0 = Date.now();
    const tick = () => {
      try { if (a.window.eval("typeof N") === "number") return resolve(a); } catch (e) {}
      if (Date.now() - t0 > 10000) return reject(new Error("uygulama açılmadı: " + a.text() + a.errors.join("\n")));
      setTimeout(tick, 20);
    };
    tick();
  });
}

test("index.html küçük; veri ayrı dosyalarda ve içerik özetli adlarla", () => {
  assert.ok(indexHtml.length < 120_000, "index.html " + indexHtml.length);
  assert.doesNotMatch(indexHtml, /type="application\/json"/);
  const data = fs.readdirSync(path.join(site, "data"));
  assert.equal(data.length, 14);
  data.forEach(f => assert.match(f, /^[a-z-]+\.[0-9a-f]{10}\.json$/));
});

test("site sürümü açılır ve çalışır", async () => {
  const a = await openSite();
  assert.equal(a.ev("N"), 11719);
  assert.match(a.text(), /Yeni kelime|iyi biliyorum/);
  a.go("pratik"); assert.match(a.text(), /Pratik/);
  // fiil çekimleri arka planda gelir ve pratik ekranı yenilenir
  for (let i = 0; i < 200 && a.ev("Object.keys(CJ).length") === 0; i++) await new Promise(r => setTimeout(r, 20));
  assert.ok(a.ev("Object.keys(CJ).length") > 1000, "çekim verisi gelmedi");
  assert.doesNotMatch(fs.readFileSync(path.join(site, "index.html"), "utf8"), /rel="preload" href="data\/conj/);
  assert.deepEqual(a.errors, []);
  a.close();
});

test("service worker önbellek listesi var olan dosyaları gösterir", () => {
  const sw = fs.readFileSync(path.join(site, "sw.js"), "utf8");
  const core = JSON.parse(sw.match(/const CORE = (\[.*\]);/)[1]);
  assert.ok(core.includes("./") && core.includes("index.html"));
  for (const f of core) if (f !== "./") assert.ok(fs.existsSync(path.join(site, f)), "yok: " + f);
  assert.ok(core.some(f => f.startsWith("data/words.")));
  assert.match(sw, /const CACHE = "elifba-[0-9a-f]{10}"/);
});

test("PWA dosyaları: manifest, simgeler, gizlilik, lisans, assetlinks", () => {
  for (const f of ["manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png", "icons/maskable-512.png", "privacy.html", "LICENSE", ".well-known/assetlinks.json", ".nojekyll"])
    assert.ok(fs.existsSync(path.join(site, f)), f);
  const m = JSON.parse(fs.readFileSync(path.join(site, "manifest.webmanifest"), "utf8"));
  assert.ok(m.name && m.short_name && m.icons.length === 4 && m.icons.some(i => i.purpose === "monochrome"));
});

test("uygulama adı yer tutucuları çözülmüş, eski ad kalmamış", () => {
  const cfg = JSON.parse(fs.readFileSync(path.join(root, "app.config.json"), "utf8"));
  const files = ["index.html", "sw.js", "manifest.webmanifest", "privacy.html", ".well-known/assetlinks.json", ...fs.readdirSync(site).filter(f => /^app\..*\.js$/.test(f))];
  for (const f of files) {
    const t = fs.readFileSync(path.join(site, f), "utf8");
    assert.doesNotMatch(t, /\{\{[A-Z_]+\}\}/, f);
    assert.doesNotMatch(t, /Elifbâ Kelime/, f);
  }
  assert.match(indexHtml, new RegExp(`<title>${cfg.name} `));
  const m = JSON.parse(fs.readFileSync(path.join(site, "manifest.webmanifest"), "utf8"));
  assert.equal(m.short_name, cfg.shortName);
  const al = JSON.parse(fs.readFileSync(path.join(root, "dist/root/.well-known/assetlinks.json"), "utf8"));
  assert.equal(al[0].target.package_name, cfg.packageId);
  for (const f of al[0].target.sha256_cert_fingerprints) assert.match(f, /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/);
});

test("tanıtım sitesi: bağlantılar ve görseller var, yer tutucu kalmamış, bağış yalnızca adres tanımlıysa", () => {
  const dir = path.join(root, "dist/root");
  const html = fs.readFileSync(path.join(dir, "index.html"), "utf8");
  const cfg = JSON.parse(fs.readFileSync(path.join(root, "app.config.json"), "utf8"));
  assert.doesNotMatch(html, /\{\{[A-Z_]+\}\}|<!--\/?donate-->/);
  assert.match(html, new RegExp(`href="${cfg.siteUrl}"`));
  assert.match(html, new RegExp(`${cfg.siteUrl}privacy\\.html`));
  for (const m of html.matchAll(/src="(img\/[^"]+)"/g)) assert.ok(fs.existsSync(path.join(dir, m[1])), "eksik görsel: " + m[1]);
  if (/^https:\/\//.test(cfg.donateUrl || "")) assert.match(html, /id="destek"/);
  else assert.doesNotMatch(html, /id="destek"|Destek ol/);
});

test("SEO: yapılandırılmış veri geçerli JSON, site haritası ve robots.txt var", () => {
  const ldOf = f => JSON.parse(fs.readFileSync(f, "utf8").match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  const rootLd = ldOf(path.join(root, "dist/root/index.html"));
  assert.deepEqual(rootLd.map(x => x["@type"]), ["Organization", "MobileApplication", "FAQPage"]);
  assert.ok(rootLd[2].mainEntity.length >= 5);
  assert.equal(ldOf(path.join(root, "dist/site/index.html"))["@type"], "WebApplication");
  const sm = fs.readFileSync(path.join(root, "dist/root/sitemap.xml"), "utf8");
  assert.match(sm, /<loc>https:\/\/mihenklabs\.github\.io\/<\/loc>/);
  assert.doesNotMatch(sm, /tilmiz-arapca/, "kök site haritası başka alan adı içermemeli");
  const ssm = fs.readFileSync(path.join(site, "sitemap.xml"), "utf8");
  assert.match(ssm, /<loc>https:\/\/tilmiz-arapca\.github\.io\/<\/loc>/);
  assert.match(fs.readFileSync(path.join(site, "robots.txt"), "utf8"), /Sitemap: https:\/\/tilmiz-arapca\.github\.io\/sitemap\.xml/);
  // uygulamanın kendi kökenindeki assetlinks yalnızca bu paketi içerir
  const al = JSON.parse(fs.readFileSync(path.join(site, ".well-known/assetlinks.json"), "utf8"));
  assert.deepEqual(al.map(x => x.target.package_name), ["io.github.mihenklabs.tilmiz"]);
  assert.match(fs.readFileSync(path.join(root, "dist/root/robots.txt"), "utf8"), /Sitemap: https:\/\/.+sitemap\.xml/);
  assert.ok(fs.existsSync(path.join(root, "dist/site/og.png")) && fs.existsSync(path.join(root, "dist/root/img/og.png")));
});

test("assetlinks: kök sitede Tilmiz'in yanında diğer uygulamaların kayıtları da korunur", async () => {
  const { mergeAssetlinks, buildRoot } = await import("../tools/build.mjs");
  const pk = a => a.map(x => x.target.package_name);
  // yerel kök site deposu olmasa da (CI) Osmanlıca ve Tecvid dosyadan gelir
  const noRepo = mergeAssetlinks(path.join(root, "yok-boyle-klasor"));
  for (const p of ["io.github.mihenklabs.tilmiz", "io.github.mihenklabs.tilmiz.osmanlica", "io.github.mihenklabs.tilmiztecvid"]) assert.ok(pk(noRepo).includes(p), p);
  assert.equal(new Set(pk(noRepo)).size, noRepo.length, "aynı paket iki kez yok");
  for (const x of noRepo) { assert.ok(x.relation.includes("delegate_permission/common.use_as_origin")); assert.ok(x.target.sha256_cert_fingerprints.length >= 1); }
  // kök sitede bilinmeyen yeni bir uygulama varsa o da korunur
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "kok-"));
  fs.mkdirSync(path.join(tmp, ".well-known"));
  fs.writeFileSync(path.join(tmp, ".well-known/assetlinks.json"), JSON.stringify([{ relation: ["delegate_permission/common.handle_all_urls"], target: { namespace: "android_app", package_name: "io.github.mihenklabs.yeni", sha256_cert_fingerprints: ["AA"] } }]));
  const orig = console.warn; console.warn = () => {};
  try { assert.ok(pk(mergeAssetlinks(tmp)).includes("io.github.mihenklabs.yeni")); } finally { console.warn = orig; fs.rmSync(tmp, { recursive: true, force: true }); }
  // yerel kök site deposu varsa: oradaki her paket derlenen dosyada var
  const live = path.join(root, "../Tilmiz/mihenklabs.github.io/.well-known/assetlinks.json");
  if (fs.existsSync(live)) {
    const built = JSON.parse(fs.readFileSync(path.join(root, "dist/root/.well-known/assetlinks.json"), "utf8"));
    for (const x of JSON.parse(fs.readFileSync(live, "utf8"))) assert.ok(pk(built).includes(x.target.package_name), x.target.package_name);
  }
});

test("gizlilik sayfası uygulamanın bugünkü davranışını anlatır", () => {
  const h = fs.readFileSync(path.join(site, "privacy.html"), "utf8"), cfg = JSON.parse(fs.readFileSync(path.join(root, "app.config.json"), "utf8"));
  assert.doesNotMatch(h, /\{\{|<!--/);
  assert.ok(h.includes(new URL(cfg.siteUrl).host) && h.includes("mihenklabs.github.io/tilmiz"));
  // paketlerin indiği adresler sayfada yazan adresle aynı köken olmalı
  for (const u of [cfg.sesUrl, cfg.hafizUrl, cfg.ceviriUrl]) assert.ok(h.includes(new URL(u).host), u);
  for (const re of [/Google yedeklemesi açıksa/, /Eski adresten ilerleme getirme/, /her zaman silmez/, /GitHub IP adresini görür/, /yapay zekâyla/, /hâfız okuyuşu/, /cihaz içi tanımayı/, /Google Formlar/]) assert.match(h, re);
  assert.doesNotMatch(h, /Uygulamayı sildiğinde/);
});
