# Tilmiz (eski adı Elifbâ Kelime) – proje devir notu (Codex için)

Bu dosya, claude.ai sohbetinde geliştirilen uygulamanın Codex ile kullanıcının kişisel bilgisayarında devam ettirilmesi için hazırlandı. Kullanıcıyla Türkçe konuş.

## Mihenk Labs ortak kuralları

_Kullanıcının talimatıyla Proje Yöneticisi oturumu yazdı (14 Aralık 2026). Tüm Mihenk Labs projelerinde aynıdır; değiştirmek için kullanıcıya sor._

1. **Yayın:** Değişiklikler yayınlanabilir (main'e push, GitHub Pages, Play dahili test). Ancak Play'de **kapalı test, açık test veya üretim** sürecini kullanıcı onay vermeden başlatma ya da bir üst kanala taşıma.
2. **Klasörler:** Projeler `D:\Codex\` altında toplanıyor; eski `D:\` yolları gizli bağlantı (junction) ile çalışır. `D:\` köküne yeni klasör/dosya açma; geçici işler `D:\Codex\tmp`.
3. **Gizli bilgiler:** Şifre, anahtar ve imza parolaları hiçbir dosyaya yazılmaz; imza şifresini kullanıcı girer.
4. **Bildirimler:** Günde en fazla 1–2, 21:00–08:00 arası sessiz.
5. **Koordinasyon:** Proje Yöneticisi oturumu portföyü takip eder ve kullanıcının isteğiyle görev iletir. Görevi bitirince ona kısa özet gönder. Talimat dosyası, izin ayarı veya test süreci başlatma gibi konularda yine kullanıcıya sor.
6. **Bilgi paylaşımı:** Başka projelere de yarayacak bir özellik, araç veya karar çıkarsa özetinde belirt.
7. **Hoca onayı yok:** İçerik için hoca/uzman kontrol paketi hazırlanmaz.

## Uygulama
Türkçe konuşanlar için ücretsiz, reklamsız Arapça öğrenme uygulaması.

### Depo yapısı
- `src/index.html` (şablon), `src/style.css`, `src/app.js` (tüm uygulama kodu; veriyi `DATA("ad")` ile okur).
- `data/*.json`: kelime ve diğer veriler, satır başına bir kayıt (diff okunur). `data/_order.json` gömme sırası.
- `src/pwa/`: Play/GitHub Pages dosyaları (manifest, `sw.js` şablonu, ikonlar, privacy.html, LICENSE, README, .well-known).
- `app.config.json`: uygulama/geliştirici adı; metinlerde `{{APP_NAME}}`, `{{APP_SHORT}}`, `{{DEV_NAME}}` yer tutucuları derlemede doldurulur.
- `tools/build.mjs` → `dist/tilmiz.html` (tek dosya, claude.ai sürümü), `dist/root/` (geliştirici kök sitesi) ve `dist/site/` (PWA; veri içerik özetli ayrı dosyalarda, service worker önbelleği otomatik sürümlenir).
- `test/`: node:test + jsdom. `npm test` derler ve testleri çalıştırır; git pre-commit kancası (`.githooks`) ve GitHub Actions da çalıştırır.
- `store/` mağaza görselleri (`tools/assets/` tarayıcıda canvas ile üretir; launch.json "assets"), `docs/magaza-metinleri.md`, `docs/REHBER-PlayStore.md` yayın rehberi. `_eski/` (git dışı) orijinal tek dosya ve zip.
- Klasörler (30 Kasım 2026): Tilmiz'e ait D: klasörleri `D:\Tilmiz` altında: Android (SDK, JDK, AVD, tilmiz-twa), mihenklabs.github.io, tilmiz-imza (tilmiz-twa/app'ten `../../../tilmiz-imza` göreli yolu bu düzene bağlı), yedek imza. Henüz taşınmadı: `D:\tts-egitim` (eğitim sürerken taşınamaz; taşınınca train.sh ROOT, tools/tts belgeleri ve bu dosya güncellenmeli) ve `D:\ElifBe` (en son; yeni oturum `D:\Tilmiz\ElifBe`'de açılmalı, Codex belleği `C:\Users\ASUS\.Codex\projects\D--ElifBe\memory` yeni proje klasörüne kopyalanmalı).
- Node: `C:\Program Files\nodejs` (bash'te PATH'e eklemek gerekebilir), Python 3.12 kullanıcı kurulumu.

### Özellikler (hepsi çalışıyor, jsdom testleriyle denendi)
- Kelime çalışması: aralıklı tekrar (kutu 1–8; aralıklar 1 dk, 10 dk, 1, 3, 7, 16, 35, 90 gün), Ar→Tr, Tr→Ar, dinleme soruları, otomatik geçiş, geri gitme, hatalı çeviri bildirme, kullanıcının anlamı kendisinin düzeltmesi (S.cm).
- 11.719 kelime (`words` JSON: [arapça, okunuş, türkçe, ingilizce, tür, çoğul/muzari]); öğrenme sırası `order`; hepsi elle yazıldı ya da tek tek kontrol edildi; 834 kelime “(seyrek kullanılır)” işaretli; 57 kelime 7+ yaş için gizli (`mat`).
- Pratik: Elifbâ (alfabe, hareke, 4 alıştırma), 26 dil bilgisi dersi A1–C2 (adım adım öğretim + özet kural + 8 soru), cümle pratiği (şablonla üretilir), fiil çekimi + tablolar, harf dizme, üçlü çeviri (Ar/Tr/En), kök aileleri, 71 ayet/hadis kelime kelime, 12 günlük diyalog.
- Gelişim: CEFR seviyesi, altyazı ve Kur’an kapsama oranı, XP + günlük hedef + 20 rozet, 30 günlük grafik, seviye tespit sınavı, günlük/haftalık plan ve “Ne çalışayım?” önerisi.
- Ayarlar: ses (cihaz TTS; claude.ai’de Codex sesi), doğru/yanlış ses efektleri (Web Audio), hareke gizleme, yedekle/geri yükle, destek paketleri (yalnızca Play sürümünde, Digital Goods API + PaymentRequest; ürünler `kahve_30`, `destek_100`, `destek_250`; tüketilebilir; ebeveyn onay sorusu var), hakkında/lisanslar.
- Kayıt: localStorage; claude.ai’de ayrıca db eşitlemesi (parçalı). Play sürümünde yalnızca cihaz + yedek dosyası.

### Kesinleşmiş kararlar
- Ad: uygulama **Tilmiz**, geliştirici **Mihenk Labs**, GitHub `mihenklabs`, paket `io.github.mihenklabs.tilmiz`. Uygulama `mihenklabs.github.io/tilmiz/` (depo `tilmiz`, Pages Actions ile), kök depo `mihenklabs.github.io` yalnızca tanıtım + assetlinks (`dist/root`). localStorage anahtarı `elifba-kelime-v1` uyumluluk için değişmez. Uygulamadaki “Elifbâ” alfabe bölümünün adıdır, kalır.
- Ücretsiz + isteğe bağlı bağış; reklam yok, abonelik yok.
- Hedef kitle 7+ (Play yaş grupları 6–8 ve üzeri → Aileler Politikası). Veri toplanmaz, üçüncü taraf SDK yok.
- Lisans: proje GPL-3.0-or-later. Atıflar: Vikisözlük/kaikki (CC BY-SA 4.0), Quranic Arabic Corpus (GNU GPL, corpus.quran.com bağlantısı zorunlu), FrequencyWords (CC BY-SA 4.0), Amiri/Rubik (OFL).
- Dil bilgisi ve cümle alıştırmaları yalnızca kullanıcının öğrendiği kelimeleri kullanır (kutu ≥ 3), seyrek ve gizli kelimeler hariç.

## Yapılacaklar – durum (26 Kasım 2026)
1. ✅ Kaynak/veri ayrımı, git, jsdom testleri (npm test, pre-commit, Actions), hızlı açılış (site: index 31 KB, çekim ve örnek cümleler geç yüklenir, yerel yazı tipleri).
2. ✅ Ad: Tilmiz / Mihenk Labs (araştırma: Play, GitHub, alan adı). TÜRKPATENT araması kullanıcıda.
3. ✅ Simge, mağaza görselleri (tools/assets), metinler (docs/magaza-metinleri.md), rehber.
4. ✅ Sözlük (Kelimeler → Sözlük).
5. ⏳ (1 Aralık 16:43: tools/tts/train_loop.sh ile devam ediyor: her turda son.ckpt, CUDA OOM vb. çökmede son kayıttan yeniden başlar (en çok 30 deneme; D:/tts-egitim/loop.log; durdurmak için D:/tts-egitim/STOP dosyası ya da python süreçlerini kapat). Sabah 09:10 OOM ile durmuştu.) (30 Kasım 23:20: kullanıcı isteğiyle kayıttan sonra durduruldu; son.ckpt = tur 34 (35 tur bitti). Devam: PowerShell'den Start-Process ... RESUME=1 bash tools/tts/train.sh (train.sh başındaki satır). Sonraki adım: ~40. turda dinle.) (30 Kasım akşam: Colab bırakıldı, kullanıcı kararıyla 1050 Ti’de devam: Drive son.ckpt (tur 29) D:/tts-egitim/out/ckpt/son.ckpt’ye indirildi, RESUME=1 bash tools/tts/train.sh, ~55 dk/tur, her 5 turda son.ckpt. Hata bulundu: devamda piper hparams’taki warmstart_ckpt’yi on_fit_start’ta yeniden uygulayıp ağırlıkları LJ’ye sıfırlıyordu → Colab’daki her devam ilerlemeyi siliyordu; train_run.py düzeltildi (ef8beaa). Önceki not: Colab GPU vermedi (kota/doluluk), kullanıcı kararı: GPU açılınca Colab’da devam; yerel 1050 Ti ~55 dk/tur, son.ckpt Drive’da ~850 MB. Colab hesabı mihenklabs (authuser=1), altuncumeren değil! 29 Kasım: son.ckpt’ten devam etti, 32. turda bırakıldı; Drive’da her 5 turda kayıt. Yeniden: Colab sekmesi → Tümünü çalıştır, Drive izni kullanıcıda; ~40. turda 7. hücre Dinle.) (27 Kasım 2026) Eğitim Google Colab’a taşındı (kullanıcının hesabı, T4): tools/tts/colab_train.ipynb (make_colab.py üretir), açmak: https://colab.research.google.com/github/mihenklabs/tilmiz/blob/main/tools/tts/colab_train.ipynb → Tümünü çalıştır (Drive izni kullanıcıda). Drive: MyDrive/tilmiz-tts (data/clartts-22k.tar önbellek, base/, ckpt/son.ckpt her 5 turda, out/). tools/tts/train_run.py piper’ın val_mos hatasını önler. İlk oturumda veri hazırlanırken bilgisayar kapatıldı; sonraki oturumda Tümünü çalıştır → önbellek yoksa veri yeniden hazırlanır, son.ckpt varsa devam eder. Sonra: 7. hücre Dinle, 8. hücre voice.zip → uygulamaya ses paketi. Karar: kendi sesimiz (lisans temiz). ClArTTS (CC BY 4.0, D:/tts-egitim/data hazır) + Piper ljspeech medium başlangıcı (LJ Speech kamu malı) ile ince ayar GTX 1050 Ti'de sürüyor: `bash tools/tts/train.sh` (devam: RESUME=1), log D:/tts-egitim/train.log, çıktı D:/tts-egitim/out. Sonra: dinleyip en iyi kontrol noktasını seç → ONNX → kelime/cümle ses dosyaları (Opus) → uygulamada ses paketi. Atıf: ClArTTS CC BY 4.0.
6. ✅ Tatoeba örnek cümleleri (data/sentences.json, tools/tatoeba.mjs, 7+ filtresi). Tam Wiktionary: kaikki İngilizce Vikisözlük'ten örnekler İngilizce; Türkçeye çeviri gerektirdiği için eklenmedi.
7. ✅ Sesli pratik (src/voice.js): örneği dinle → kaydet → kendi sesini/örnekle art arda dinle → kendin değerlendir; konuşma tanıma yok, kayıt yalnızca bellekte. Gizlilik politikasında mikrofon bölümü.
8. ✅ Çeviri modeli yok. Ayet/hadis: data/texts-src.json (QuranEnc Rowwad v1.0.4, HadeethEnc; GPL dışı, data/LICENSE-texts-src.md, metin değiştirilmez); 9 hadiste kaynakta Türkçe yok → kendi çevirimiz. Diğer cümleler: 5 alt ajanla tek tek kontrol, data/sentences-tr.json (298 düzeltme, 976 alternatif), diyaloglarda alternatifler, 258 hatalı/uygunsuz cümle çıkarıldı (docs/arastirma/ceviri-kontrolu.md).
9. ✅ Öneri düğmesi (mailto), contactEmail mihenklabs@gmail.com (e-posta, GitHub mihenklabs ve Play “Mihenk Labs” hesapları açıldı).
10. ✅ Aylık takvim ve seviye ilerleme çubukları.
11. ✅ 375/320 px, açık/karanlık tarama; gerçek telefonda kontrol yayından sonra.
12. ⏳ (28 Kasım 2026) Play: geliştirici hesabı altuncumeren@gmail.com Google hesabında (Mihenk Labs, hesap 5969695293084892388; mihenklabs@gmail.com’da Play yok). Uygulama oluşturuldu (4974132092907614283): mağaza girişi + 5 ekran görüntüsü (9:16) + simge/öne çıkan görsel, kategori Eğitim, iletişim mihenklabs@gmail.com / mihenklabs.github.io, 10 beyan (reklam yok, veri toplanmaz, Aile politikası, hedef 6+, IARC 3+/PEGI 3, Öğretmen Onaylı yok), kapalı test Alpha 28 Kasım’da onaylandı, etkin (katılım: play.google.com/apps/testing/io.github.mihenklabs.tilmiz). Ülkeler: Türkiye + Birleşik Krallık (onaylandı). Liste “Tilmiz testçileri” 17 adres (11 Aralık; 2 yeni adres eklendi). 1 Aralık: Play panelinde “En az 12 test kullanıcısı kaydolsun” görevi TAMAMLANDI → 14 günlük süre başladı (en erken ~15 Aralık üretime başvuru). Veri güvenliği güncellemesi onaylanıp yayınlandı (1 Aralık). (kullanıcı yeni adres verdikçe ekle; 12+ hedef, 14–15 yedekli). Testçi takas siteleri incelendi (TesterExchange: Google Grubu, ücretsiz kredi ya da 12,99 $; Testers Community), karar kullanıcıda. 1.0.0 (10000). Görsel yükleme: raw.githubusercontent’ten fetch + DataTransfer (Play CSP localhost’u engelliyor). Play imzalama SHA-256 (67:8E…D5:53) fingerprints’e eklendi, debug izi silindi (30 Kasım; adres çubuğu sorunu). Sırada: 12 testçinin katılımı (Play panelinde “kayıtlı” sayısı) × 14 gün, sonra üretim başvurusu.
13. ✅ İçerik tablosu: npm run content:export → icerik-kontrol.xlsx; content:import ile geri.
14. ✅ Kişiye özel hatırlatmalar: emülatörde uçtan uca denendi (site yayında): plan sayfadan uygulamaya geçiyor, AlarmManager bildirimi geliyor, dokununca Çalış açılıyor. Önemli ayrıntılar: Chrome warmup() olmadan validateRelationship/postMessage reddediliyor (PlanBridge kendi bağlantısıyla ısıtır); manifestte androidx PostMessageService gerekli; sayfa portu android-app:// kaynaklı boş mesajdan alır, “tilmiz-native-hello” porttan gelir. Emülatör: ANDROID_AVD_HOME=D:/Tilmiz/Android/avd emulator -avd tilmiz35; sayfa denetimi adb forward tcp:9222 localabstract:chrome_devtools_remote.

Yayın planı ve Play Console erişimi: docs/PLAN.md.

## Yeni düzen (1 Aralık 2026, yayında)
- 4 sekme: Çalış (kartlar + tek satır plan/Hızlı başla + "yeni açıldı"; antrenman başlayınca ikisi gizlenir), Dersler (dil bilgisi, Fiiller, telaffuz, Elifbâ en altta; sıradaki ders kartı), Pratik (ayet-hadis okumaya hazırlar üstte, diyalog, cümle, sesli, üçlü çeviri, harf dizme, kök), Gelişim (Özet | Kelimelerim; bölümler tek satır özet + dokununca ayrıntı). Üstte ⚙ Ayarlar ve Çeviri ikonu.
- Kelimeler 1–4★ (STAR/STAR_FIRST, INT kutu 7=30 gün, 8=60 gün; yanlışta bir kademe düşer, 10 dk sonra yeniden). 111 rozet (eski kimlikler korundu), mozaik, rozetle açılan 7 tema (S.set.acc). Titreşim (S.set.hap). Tanıtım turu (S.tour; sıfırlamada korunur).
- Çeviri ekranı (src/ceviri.js): kelime kelime sözlük + isteğe bağlı 77 MB çevrimdışı paket: motor src/pwa/ceviri (bergamot-translator 0.4.16, MPL-2.0; önbelleğe ön yüklenmez), modeller D:/Tilmiz/mihenklabs.github.io/tilmiz-ceviri (Mozilla Firefox Translations 3.0, zst; yerel kopya D:/Tilmiz/tilmiz-ceviri; serve.mjs /tilmiz-ceviri/ yolunu oradan sunar). Arapça↔Türkçe İngilizce üzerinden.
- Service worker yalnızca elifba-* önbelleklerini siler; paket önbellekleri (tilmiz-ses-v1, tilmiz-ceviri-v1) korunur.
- Bize ulaşın: Google Form "Tilmiz – Bize ulaşın" (mihenklabs hesabı, form 1t71IpUAj6qZMc2Ij2MhnKG6jVzRRAW5VUjA902AiaK8; app.config.json feedbackForm; e-posta toplamaz, yanıt e-posta bildirimi açık). Gizlilik politikası güncellendi. Play Veri güvenliği güncellendi ve incelemeye gönderildi (1 Aralık 2026): Uygulama etkinliği → Kullanıcı tarafından oluşturulan diğer içerikler; toplanır, paylaşılmaz, kısa süreli değil, isteğe bağlı, amaç Uygulama işlevselliği; aktarımda şifreli; hesap yok; Aile Politikası taahhüdü. Silme talebi sorusu (isteğe bağlı) boş bırakıldı (URL istiyor).
- Not: Windows'ta Python ile dosya yazarken newline="" kullan (CRLF build'deki modül işaretini bozuyor).

## Bekleyen fikirler (1 Aralık 2026, kullanıcı: "yarın bakarız")
Arkadaşın handoff belgesinden faydalı bulunanlar:
1. Kalıcı ekran testi: bugünkü taşma taraması (320–412 px, %100–200 yazı boyutu, bütün ekranlar) otomatik test olsun ki yeni değişiklik düzeni bozmasın (en değerlisi).
2. Küçük kullanılabilirlik kuralları: form alanları en az 16 px (iPhone yazarken yakınlaştırmasın), dokunma alanları en az 44 px, açık ve karanlık temada renk karşıtlığı kontrolü.
3. Simgeye uzun basınca kısayollar (ör. "Çalış", "Çeviri"): Play uygulamasında da çalışır ama yeni Android paketi (AAB) gerekir.
4. Codex ajanlarıyla gerçek kullanıcı gibi deneme: birkaç ajan uygulamayı kullanıp karşılaştıkları sorunları raporlasın.
5. (3 Aralık, kullanıcı kararı, ileride yapılacak) Sesli pratiğe konuşma tanıma (speech-to-text): cihaz içi tanıma ya da kendi modelimiz.
6. (3 Aralık, kullanıcı kararı) Ses modeli (TTS) eğitimine devam edilecek. 7 Aralık: 59. tur ses paketi denendi, kullanıcı "çok kötü" dedi → sunucudan KALDIRILDI (kök depo b76836c); eğitim sürecek, kullanıcı dinleyip onaylamadan ses paketi yayınlanmaz. Denemenin ayrıntıları: Drive (mihenklabs, authuser=1) tilmiz-tts/ckpt/son.ckpt = 59. tur → D:/tts-egitim/out/ckpt/son.ckpt (eski 34. tur son-tur34.ckpt), ONNX D:/tts-egitim/out/ar_tilmiz-medium.onnx, synth_pack çıktısı D:/tts-egitim/ses (CPU ~45 dk) → yerel kopya D:/Tilmiz/tilmiz-ses → D:/Tilmiz/mihenklabs.github.io/tilmiz-ses (kök depoda alt klasör, ayrı depo yok). Kelime 51 MB, cümle 102 MB. Not: Tatoeba cümlelerinin bir kısmı harekesiz, seslendirme hatalı olabilir. Eğitim ilerleyince aynı adımlarla yeni sürüm (ver değişir, uygulama güncelleme gösterir mi kontrol et).
7. (3 Aralık, kullanıcı kararı) Uygulama tarayıcı gibi görünmeyecek: Play/TWA'da adres çubuğu ya da "Chrome'da çalışıyor" izi kalmamalı (assetlinks doğrulaması, tam ekran/standalone görünüm, açılış ekranı); gerçek telefonda kontrol.
8. (13 Aralık, kullanıcı isteği) Ana ekran widget'ı (ör. bugünkü tekrar sayısı, seri, günün kelimesi; dokununca Çalış açılır): yerel Android kodu (AppWidgetProvider) gerekir → yeni AAB.
9. ✓ KAPANDI (17 Aralık, kullanıcı kararı): Samsung Galaxy A35 açılış sorunu Chrome kaynaklı, uygulama hatası değil. Aksiyon alınmayacak, ekran görüntüsü beklenmiyor. fallbackType "customtabs" kalıyor (webview ilerlemeyi böler, bildirim/widget köprüsünü bozar). (13 Aralık ilk kayıt: açılışta "tablet çöktü" uyarısı; Play vitals'ta kayıt yoktu.)
10. (16 Aralık, kullanıcı notu, ileride) Tilmiz ailesi çapraz tanıtımı: uygulamaların içinde birbirini tanıtan kart (ör. “Beğendiyseniz diğer Tilmiz uygulamalarımızı deneyin”: Tilmiz Osmanlıca, Tilmiz Tecvid). Reklam SDK'sı yok, yalnızca kendi uygulamalarımız; kök sitedeki src/root/uygulamalar.json bilgisi kullanılabilir. Diğer projelerle ortak karar (Proje Yöneticisi).
11. (16 Aralık, kullanıcı notu, ileride) Ad değişikliği: “Tilmiz” → “Tilmiz Arapça” (aile adlandırmasıyla uyumlu: Tilmiz Osmanlıca/Osmanlıca, Tilmiz Tecvid/Tecvid; shortName muhtemelen “Arapça” ya da “Tilmiz”). app.config.json name/shortName, site başlıkları/SEO, kök site, mağaza metinleri, Play mağaza girişi (Play'deki ad değişikliği kullanıcı onayıyla), yeni AAB. Paket adı ve localStorage anahtarı değişmez.
Veri güvenliği güncellemesi onaylandı (1 Aralık).

## Yeni özellikler (28 Kasım 2026)
- Yönlendirme: textReady (sözlükte karşılığı olan kelimelerin %80’i öğrenilmişse “okumaya hazır”), metin sayfasında eksik kelimeleri öne alma (prioWords → S.prio), derslerde lessonReady (L.q() denemesi), pratik merkezinde sayılar, ana ekranda “yeni açıldı” kartı (S.ann), suggest() hazır metinleri önerir. Kilit yok, yalnızca yönlendirme.
- Telaffuz: src/pron.js (PRON: 10 ses çifti, sözlükteki kelimelerle), “duyduğunu seç” (S.pr). Cihaz içi konuşma tanıma: SpeechRecognition.available({processLocally:true}); yalnızca available/downloadable ise görünür, sunucu modu hiç kullanılmaz. Söyle-kontrol et (pronJudge, harekesiz karşılaştırma), sözlükte sesle arama (#dqMic). Gerçek telefonda Arapça cihaz içi paket olup olmadığı henüz denenmedi (Codex tarayıcısında tüm diller unavailable). Kullanıcı her cihazda çevrimdışı tanıma istiyor: hazır Whisper ve fonem modelleri tek kelimede/çiftlerde başarısız (docs/arastirma/konusma-tanima.md); kendi fonem modelimizi eğitme kararı kullanıcıda.
- SEO: site <title>/description/canonical/OG/JSON-LD WebApplication + og.png; kök sitede Organization/MobileApplication/FAQPage, SSS, “Nasıl başlarım”, robots.txt, sitemap.xml. Search Console: mihenklabs.github.io/ URL önek mülkü meta etiketle doğrulandı (29 Kasım, src/root/index.html), sitemap.xml gönderildi.

## İçerik çoğaltma ve ses paketleri (28 Kasım 2026)
- Örnek cümleler: tools/sentences-own (YONERGE.md, in/NN.json 42 dilim × 250 kelime, out/NN.jsonl ajan çıktısı, check.mjs denetim, merge.mjs → data/sentences.json; kendi satırları [ar,tr,0,0,alt]). tatoeba.mjs sonunda mergeOwn çağırır. Dilim 01–23 eklendi (kendi cümle 5.519; örnekli kelime 6.894). 24–42 kullanıcı kararıyla bekletiliyor (“cümle pratiği yeterli”). Ajan notları → tools/dict-fixes/*.json (dict-fix.mjs); anlamı değişen kelimenin cümlesi başka kelimeyi kullanıyorsa skip yap. Uygunsuz anlamlı kelimeler data/mat.json’a (şu an 65; testlerdeki sayıları da güncelle). Hoca kontrolü önerilir (content-export’ta id “so:”).
- Diyaloglar 40 (tools/dialogs-new/out.json birleştirildi).
- Ses paketleri: src/sespack.js (Ayarlar → Ses paketleri; Cache Storage; sesSpeak speak() içinde cihaz sesinden önce), sunucu app.config.json sesUrl = mihenklabs.github.io/tilmiz-ses/ (ayrı depo, aynı köken). Paket üretimi tools/tts/synth_pack.py (kelime + cumle, ≤20 MB parçalar, packs.json). Ses bitince: synth_pack → tilmiz-ses deposu (Pages).
- Telaffuz 12 ders (kısa/uzun ünlü, şedde eklendi). Konuşma tanıma modeli: ses eğitimi bitince Colab’da eğitilecek (kullanıcı onayladı; Common Voice Arapça koşullarını kullanıcı kabul edecek).

## Bağış ve tanıtım sitesi (26 Kasım 2026)
- Play sürümünde bağış kapalı: app.config.json `playBilling: false`; hesap "satıcı değil" beyanı (adres/ad mağazada görünmesin diye). Açmak: satıcı beyanı + 20/B + iş sözleşmesi kontrolü, sonra true ve Android projesini yeniden üret.
- Tanıtım sitesi src/root/index.html → dist/root → D:/Tilmiz/mihenklabs.github.io deposu (kopyala, commit, push). Bağış bölümü `donateUrl` (https) dolunca görünür; `playUrl` dolunca Play düğmesi etkin. Yerel önizleme: launch.json "pages" (8092).
- Bağış yolu önerisi: GitHub Sponsors (Türkiye destekli, banka hesabına ödeme). IBAN sitede yayınlanmaz (tam ad görünür). 2860 sayılı Yardım Toplama Kanunu ve vergi için mali müşavir görüşü alınmadan açılmaz.

## Kullanıcının kendisinin yapması gerekenler
E-posta hesabı, GitHub hesabı, Google Play geliştirici hesabı (kimlik doğrulama, 25 USD ödeme, sözleşmeler), ödeme profili, imza anahtarının saklanması, 12 testçi (14 gün kapalı test), mali müşavir (GVK mükerrer 20/B), işveren sözleşmesi kontrolü, yayın kararı. Şifreleri ve anahtarları asla dosyalara yazma.
