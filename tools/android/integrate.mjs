// Bubblewrap'in ürettiği projeye yerel hatırlatma kodunu (android/) ekler. Tekrar çalıştırmak güvenlidir.
// Kullanım: node tools/android/integrate.mjs <proje-klasörü>
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../..");

function copyDir(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, e.name), d = path.join(dst, e.name);
    if (e.isDirectory()) copyDir(s, d); else fs.copyFileSync(s, d);
  }
}

function patch(file, edits) {
  let s = fs.readFileSync(file, "utf8");
  for (const [marker, anchor, insert] of edits) {
    if (s.includes(marker)) continue; // zaten eklenmiş
    if (!s.includes(anchor)) throw new Error(`${path.basename(file)}: "${anchor.trim().slice(0, 60)}" bulunamadı (Bubblewrap şablonu değişmiş olabilir)`);
    s = s.replace(anchor, insert(anchor));
  }
  fs.writeFileSync(file, s);
}

export function integrate(proj) {
  const app = path.join(proj, "app/src/main");
  const pkgDir = path.join(app, "java/io/github/mihenklabs/tilmiz");
  if (!fs.existsSync(path.join(pkgDir, "LauncherActivity.java"))) throw new Error("LauncherActivity.java yok: paket adı ya da proje klasörü yanlış");
  copyDir(path.join(root, "android/src/main/java"), path.join(app, "java"));
  copyDir(path.join(root, "android/src/main/res"), path.join(app, "res")); // widget ve kısayol simgeleri

  // 1) LauncherActivity: postMessage köprüsünü ekle (açılış ekranı ve yedek davranış Bubblewrap'te kalır)
  patch(path.join(pkgDir, "LauncherActivity.java"), [
    ["import io.github.mihenklabs.tilmiz.reminders.PlanBridge;", "import android.os.Bundle;\n",
      a => a + "\nimport androidx.browser.customtabs.CustomTabsCallback;\nimport com.google.androidbrowserhelper.trusted.TwaLauncher;\nimport io.github.mihenklabs.tilmiz.reminders.PlanBridge;\n"],
    ["private PlanBridge planBridge;", "    @Override\n    protected void onCreate(",
      a => `    // Tilmiz: web sayfasından hatırlatma planını alan postMessage köprüsü (tools/android/integrate.mjs)
    private PlanBridge planBridge;

    @Override
    protected CustomTabsCallback getCustomTabsCallback() {
        if (planBridge == null) planBridge = new PlanBridge(this, super.getCustomTabsCallback());
        return planBridge;
    }

    @Override
    protected TwaLauncher createTwaLauncher() {
        TwaLauncher launcher = super.createTwaLauncher();
        getCustomTabsCallback();
        planBridge.setLauncher(launcher);
        return launcher;
    }

` + a],
  ]);

  // 2) Manifest: alıcılar ve açılışta yeniden kurma izni
  patch(path.join(app, "AndroidManifest.xml"), [
    ["android.permission.RECEIVE_BOOT_COMPLETED", '<uses-permission android:name="android.permission.POST_NOTIFICATIONS"/>',
      a => a + '\n    <uses-permission android:name="android.permission.RECEIVE_BOOT_COMPLETED"/>'],
    ["androidx.browser.customtabs.PostMessageService", "    </application>",
      a => `        <!-- Chrome postMessage kanalı için bağlandığı hizmet (PlanBridge) -->
        <service android:name="androidx.browser.customtabs.PostMessageService" android:exported="true" />
` + a],
    [".reminders.ReminderReceiver", "    </application>",
      a => `        <!-- Tilmiz hatırlatmaları (tools/android/integrate.mjs) -->
        <receiver android:name=".reminders.ReminderReceiver" android:exported="false" />
        <receiver android:name=".reminders.BootReceiver" android:exported="false">
            <intent-filter>
                <action android:name="android.intent.action.BOOT_COMPLETED" />
                <action android:name="android.intent.action.MY_PACKAGE_REPLACED" />
            </intent-filter>
        </receiver>
` + a],
  ]);

  // 2b) Ana ekran widget'ı (widget/TilmizWidget.java)
  patch(path.join(app, "AndroidManifest.xml"), [
    [".widget.TilmizWidget", "    </application>",
      a => `        <!-- Tilmiz ana ekran widget'ı (tools/android/integrate.mjs) -->
        <receiver android:name=".widget.TilmizWidget" android:exported="false" android:label="Tilmiz Arapça">
            <intent-filter>
                <action android:name="android.appwidget.action.APPWIDGET_UPDATE" />
            </intent-filter>
            <meta-data android:name="android.appwidget.provider" android:resource="@xml/tilmiz_widget_info" />
        </receiver>
` + a],
  ]);

  // 2c) Simgeye uzun basınca kısayollar (Bubblewrap'in generateShorcutsFile görevi shortcuts.xml'i bundan üretir)
  const site = JSON.parse(fs.readFileSync(path.join(root, "app.config.json"), "utf8")).siteUrl || "https://mihenklabs.github.io/tilmiz/";
  const sc = [["Çalış", "calis"], ["Dersler", "dersler"], ["Pratik", "pratik"], ["Çeviri", "ceviri"]]
    .map(([n, h]) => `[name: '${n}', short_name: '${n}', url: '${site}#${h}', icon: 'kisayol_${h}']`).join(", ");
  patch(path.join(proj, "app/build.gradle"), [
    ["kisayol_calis", "    shortcuts: [],", () => `    shortcuts: [${sc}],`],
    // Kısayol menüsünde İngilizce "Site Settings" (tarayıcı izi) çıkmasın
    ["enableSiteSettingsShortcut: 'false'", "enableSiteSettingsShortcut: 'true',", () => "enableSiteSettingsShortcut: 'false',"],
  ]);

  // 2d) Ad ve sürüm app.config.json / package.json'dan (simge altındaki ad = shortName). Her çalıştırmada güncellenir.
  const cfg = JSON.parse(fs.readFileSync(path.join(root, "app.config.json"), "utf8"));
  const ver = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8")).version;
  const [ma, mi = 0, pa = 0] = ver.split(".").map(Number), code = ma * 10000 + mi * 100 + pa;
  const q = s => s.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
  const g = path.join(proj, "app/build.gradle");
  let gs = fs.readFileSync(g, "utf8");
  for (const [re, val] of [[/^(\s*name: )'[^']*'/m, `$1'${q(cfg.name)}'`], [/^(\s*launcherName: )'[^']*'/m, `$1'${q(cfg.shortName)}'`], [/^(\s*versionCode )\d+/m, `$1${code}`], [/^(\s*versionName )"[^"]*"/m, `$1"${ver}"`]]) {
    if (!re.test(gs)) throw new Error("build.gradle: " + re + " bulunamadı");
    gs = gs.replace(re, val);
  }
  // 2e) Adres (app.config.json siteUrl): TWA kökeni, başlangıç yolu, manifest ve kısayol adresleri; assetlinks yeni kökende olmalı
  const SITE = cfg.siteUrl || `https://${cfg.githubUser}.github.io/${cfg.repo}/`, su = new URL(SITE);
  const OLD = gs.match(/^\s*hostName: '([^']*)'/m), OLDL = gs.match(/^\s*launchUrl: '([^']*)'/m);
  if (OLD && OLDL) { const oldBase = `https://${OLD[1]}${OLDL[1]}`; if (oldBase !== SITE) gs = gs.split(oldBase).join(SITE); }
  gs = gs.replace(/^(\s*hostName: )'[^']*'/m, `$1'${su.host}'`).replace(/^(\s*launchUrl: )'[^']*'/m, `$1'${su.pathname}'`);
  fs.writeFileSync(g, gs);
  const tm = path.join(proj, "twa-manifest.json");
  if (fs.existsSync(tm)) { const m = JSON.parse(fs.readFileSync(tm, "utf8")); const ob = `https://${m.host}${m.startUrl}`; for (const k of ["iconUrl", "maskableIconUrl", "monochromeIconUrl", "webManifestUrl", "fullScopeUrl"]) if (typeof m[k] === "string") m[k] = m[k].split(ob).join(SITE); Object.assign(m, { name: cfg.name, launcherName: cfg.shortName, appVersion: ver, appVersionCode: code, host: su.host, startUrl: su.pathname }); fs.writeFileSync(tm, JSON.stringify(m, null, 2) + "\n"); }

  // 3) Google Play uygulama içi değerlendirme kitaplığı (PlanBridge.review)
  patch(path.join(proj, "app/build.gradle"), [
    ["com.google.android.play:review", "dependencies {\n",
      a => a + "    implementation 'com.google.android.play:review:2.0.2'\n"],
  ]);

  // 4) Yayın imzası: anahtar ve şifre depoda değil, ortam değişkenlerinde (tools/android/release.ps1 sorar)
  patch(path.join(proj, "app/build.gradle"), [
    ["TILMIZ_KEYSTORE", "    buildTypes {\n        release {\n",
      a => `    signingConfigs {
        release {
            if (System.getenv("TILMIZ_KEYSTORE")) {
                storeFile file(System.getenv("TILMIZ_KEYSTORE"))
                storePassword System.getenv("TILMIZ_KS_PASS")
                keyAlias System.getenv("TILMIZ_KEY_ALIAS") ?: "tilmiz"
                keyPassword System.getenv("TILMIZ_KEY_PASS") ?: System.getenv("TILMIZ_KS_PASS")
            }
        }
    }
` + a + `            if (System.getenv("TILMIZ_KEYSTORE")) signingConfig signingConfigs.release
`],
  ]);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (!process.argv[2]) { console.error("Kullanım: node tools/android/integrate.mjs <proje-klasörü>"); process.exit(1); }
  integrate(path.resolve(process.argv[2]));
  console.log("Hatırlatma kodu eklendi.");
}
