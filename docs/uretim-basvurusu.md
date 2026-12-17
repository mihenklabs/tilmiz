# Üretime erişim başvurusu – TASLAK (Tilmiz – Arapça Öğren)

Play Console → Kontrol paneli → “Üretime erişim başvurusu” formu için cevap taslağı. Formu kullanıcı doldurur ve gönderir.
Köşeli parantezli yerleri (`[…]`) kullanıcı kendi bilgisiyle düzeltmeli; burada tahmin yazılmadı.
Depo herkese açık olduğu için testçi adresleri bu dosyada yok (yalnızca Play Console listesinde).

## Test geçmişi (gerçek tarihler)
- 28 Kasım 2026: kapalı test (Alpha) onaylandı; ülkeler Türkiye ve Birleşik Krallık.
- 1 Aralık 2026: “en az 12 test kullanıcısı” şartı tamamlandı, 14 günlük süre başladı (en erken başvuru ~15 Aralık).
- Testçi listesi: 17 kişi (“Tilmiz testçileri”; 11 Aralık'ta 2 kişi eklendi).
- Test boyunca site üzerinden 40'tan fazla güncelleme yayınlandı (uygulama TWA olduğu için testçilere yeni paket gerekmeden ulaştı); 17 Aralık'ta 1.0.1 (10001) paketi dahili teste yüklendi.

## Formdaki sorular ve önerilen cevaplar

**Testçileri nasıl buldunuz?**
Kişisel çevremizden: [aile, arkadaşlar, okul/iş çevresi – kullanıcı netleştirsin]. Testçi takas siteleri incelendi ama kullanılmadı.

**Testçi bulmak ne kadar kolaydı?**
[Kolay / orta / zor – kullanıcı seçsin]. 12 kişiye ulaşmak birkaç gün sürdü; sonra iki kişi daha eklendi.

**Testçiler uygulamayı nasıl kullandı (katılım)?**
Testçiler uygulamayı günlük kelime çalışması, dil bilgisi dersleri ve ayet-hadis okuma için kullandı. Katılım: [Play Console'daki etkin testçi sayısı ve kullanıcının gözlemi]. Uygulama veri toplamadığı için kullanım istatistiğimiz yok; yalnızca Play'in kendi sayıları var.

**Aldığınız geri bildirimler ve özeti**
Geri bildirimler doğrudan mesajla ve uygulama içindeki isimsiz “Bize ulaşın” formuyla geldi. Başlıcaları:
- Play'den kurulan uygulamada adres çubuğu görünüyordu → Digital Asset Links düzeltildi (29 Kasım).
- Telefonda yazı büyütülünce takvim ve menü taşıyordu → düzeltildi (30 Kasım); sonra bütün ekranlar için otomatik taşma/dokunma/renk testi eklendi (13 Aralık).
- Ekran düzeni karışık bulundu → 4 sekmeli yeni düzen, daha sade plan, yıldızlı tekrar (30 Kasım–5 Aralık).
- Hatırlatmalar uygun olmayan saatte (öğlen) geliyordu → hatırlatma saati kullanıcının alışkanlığından öğreniliyor (15 Aralık).
- Kendi eğittiğimiz Arapça ses modeli kötü bulundu → ses paketi yayından kaldırıldı; cihaz sesi kullanılıyor. Ayetlerde hâfız kaydı eklendi (15 Aralık).
- İstekler: ana ekran widget'ı ve simge kısayolları (1.0.1'de), değerlendirme ve bildirim izni hatırlatması (10 Aralık).
- **Açık sorun:** bir testçinin Samsung Galaxy A35 telefonunda (güncel Android, Chrome yüklü) uygulama açılışta bir hata uyarısıyla kapanıyor. Android 15/16 emülatörlerinde (telefon ve tablet düzeni) tekrarlanamadı; Play vitals'ta 28 günde kilitlenme kaydı yok. Ekran görüntüsü bekleniyor; inceleme sürüyor.

**Yaptığınız değişiklikler**
Yukarıdaki düzeltmelere ek olarak: çevrimdışı çeviri paketi, sözlük, pekiştirme (yıldızlı tekrar) sistemi, ana ekran widget'ı, simge kısayolları, uyarlanabilir ve temalı simge, yeni mağaza görselleri, uygulama içi değerlendirme.

**Hedef kitle**
Arapça öğrenmek isteyen Türkçe konuşanlar: Kur'an Arapçasını anlamak isteyenler, öğrenciler, yetişkinler; 7 yaş ve üzeri (Aileler Politikası). Ücretsiz, reklamsız, hesap gerektirmez, veri toplamaz.

**Uygulamanın değeri**
Türkçe için ücretsiz ve reklamsız kapsamlı bir Arapça uygulaması az. 11.700'den fazla elle kontrol edilmiş kelime, aralıklı tekrar, A1–C2 26 dil bilgisi dersi, 70 ayet ve hadis kelime kelime, internetsiz çalışma.

**İlk yıl beklenen kurulum sayısı**
[Kullanıcı karar versin; dürüst bir tahmin: 1.000–10.000.] Reklam bütçesi yok; tanıtım ağızdan ağıza, web sitesi ve arama motorları üzerinden.

**Üretime hazır olduğunu nereden biliyorsunuz?**
- 14 günlük kapalı testte testçilerin bildirdiği sorunlar düzeltildi; yalnızca Samsung A35 açılış sorunu açık (yukarıda).
- Her değişiklik 102 otomatik testten ve 192 ekranlık gerçek tarayıcı testinden (taşma, büyük yazı, dokunma alanı, renk karşıtlığı) geçmeden yayınlanmıyor.
- Play vitals'ta kilitlenme ve ANR kaydı yok.
- Uygulama gerçek cihazlarda ve Android emülatörlerinde (Android 15, 16) denendi.

## Kullanıcının adımları (sırayla)
1. **Başvuru:** Bu taslaktan formu doldur ve gönder (✔ kullanıcı 17 Aralık'ta başlattı).
2. **1.0.1'i kapalı teste yükle:** 1.0.1 (10001) Play kitaplığında hazır (17 Aralık'ta dahili teste yüklendi). Kapalı test kanalına almak kullanıcı onayıyla yapılır.
3. **Mağaza girişini güncelle:** ad “Tilmiz – Arapça Öğren”, `store/` klasöründeki yeni simge, öne çıkan görsel ve 6 ekran görüntüsü (`npm run assets` yeniden üretir), `docs/magaza-metinleri.md` metni.
4. **Onay gelince:** üretim sürümü 1.0.1 ile oluşturulur; yayınlama kullanıcı onayıyla.
