# Eski adresteki ilerlemeyi geri getirme

Uygulama 20 Aralık 2026'da `mihenklabs.github.io/tilmiz/` adresinden `tilmiz-arapca.github.io` adresine taşındı. Tarayıcı kayıtları
adrese bağlıdır, bu yüzden eski adresteki ilerleme yeni adreste kendiliğinden görünmez.

> **Eski yayın kapatılmamalı.** Kurtarma, `https://mihenklabs.github.io/tilmiz/kurtar.html` yayında olduğu sürece çalışır: eski kaydı
> yalnızca o adresteki bir sayfa okuyabilir. `mihenklabs/tilmiz` deposu arşivlenmemeli, Pages'i kapatılmamalı.

## Sıra
1. **Android yedeği** (`src/notify.js` `natBackupMsg`, `src/app.js` `tryEmptyAndroidRestore`): Play uygulamasında yeni kayıt boşsa telefondaki yedek sormadan yüklenir.
2. **Kendiliğinden arama** (`seekOldRecord`): yedek yoksa gizli bir çerçevede eski adresin `kurtar.html#kontrol` sayfası açılır. Yeni kayıt boşsa eski kayıt alınır; iki tarafta da ilerleme varsa kullanıcıya sorulur. Tarayıcı, başka sitenin çerçevesine kaydı göstermeyebilir; o zaman 3. yol gerekir.
3. **"Eski ilerlememi geri getir" düğmesi** (`recoveryCard`; boş Çalış ekranında ve Ayarlar'da): aynı sekmede eski adrese gidilir, kayıt tek kullanımlık anahtarla (AES-GCM, 5 dakika geçerli) şifrelenip adresin `#geri-` bölümünde geri taşınır (`receiveTransfer`). Sunucuya gönderilmez.
4. **Elle:** `kurtar.html` sayfasından yedek dosyası indirilir, Ayarlar → Yedekten yükle.

Kayıtlar birleştirilmez. Üzerine yazmadan önce şimdiki kaydın kopyası `elifba-kelime-v1-aktarim-oncesi-<zaman>` anahtarında saklanır (`applyOldRecord`).
`elifba-kelime-v1-aktarim-tamam` işareti kendiliğinden aramayı bir kez yapıldıktan ya da sıfırlamadan sonra durdurur.

## Sıfırlama
"İlerlemeyi sıfırla" telefondaki yedeği de boşaltır (`natBackup(true, true)`). Köprü o an kapalıysa `S.nbReset` sayesinde bir sonraki açılışta boşaltılır
ve eski yedek önerilmez. Bunun dışında boş kayıt yedeğe hiç yazılmaz. Testler: `test/kurtar.test.mjs`, `test/denetim.test.mjs`.
