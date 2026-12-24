# Üretime erişim başvurusu – TASLAK (Tilmiz – Arapça Öğren)

Play Console → Kontrol paneli → “Üretime erişim başvurusu” formu için cevap taslağı. Son güncelleme: 24 Aralık 2026.
Formu kullanıcı onaylar. **`[DOLDUR: …]` yerleri test bittikten sonra gerçek bilgiyle doldurulur; tahminle doldurulmaz.**
Depo herkese açık: testçi adları ve adresleri buraya yazılmaz.

## Durum
- **İlk başvuru (17 Aralık 2026) reddedildi:** testçi katılımı yetersizdi. Testçiler uygulamayı neredeyse hiç açmamıştı.
- **Yeni başvuru:** en erken 1 Ocak 2027. Kesin tarih, Play Console'da görünen “en az 12 testçi, kesintisiz 14 gün” sayacına bağlıdır: `[DOLDUR: sayacın başlangıç ve bitiş tarihi]`.
- **Sürüm:** 1.0.3 (10003), adres `tilmiz-arapca.github.io`. `[DOLDUR: 1.0.3'ün kapalı testte yayına girdiği tarih]`

## İlk teste göre ne değişti (kayıtlı olanlar)
Aşağıdakiler ekibin kendi denemelerinden ve bağımsız denetimden çıktı. **Testçi geri bildirimi diye yazılmamalı**; hangisini bir testçinin söylediğini yalnızca kullanıcı bilir.
- Hatırlatma saati çalışma alışkanlığından öğreniliyor (15 Aralık).
- Kendi eğittiğimiz ses modeli bırakıldı; kelime (11.653) ve cümle (5.300) ses paketleri geldi, ayetlerde hâfız okuyuşu eklendi (15–20 Aralık).
- “Bilmiyorum”dan sonra “Önceki kart” çalışmıyordu, düzeltildi (19 Aralık).
- İlerleme kaybına karşı: okunamayan kayıt silinmiyor, kaydedilemezse uyarı çıkıyor, Android uygulaması yedek tutuyor (1.0.2, 20 Aralık); eski adresteki ilerleme geri getirilebiliyor (21–22 Aralık).
- Kelime sorularında doğru sayılabilecek yanlış şıklar elendi; beş kelime hatası düzeltildi (20–24 Aralık).
- Ana ekran widget'ı, simge kısayolları, temalı simge, yeni mağaza görselleri (1.0.1, 17 Aralık).

## Formdaki sorular ve cevaplar

**Testçileri nasıl buldunuz?**
[DOLDUR: yeni testçiler nereden bulundu? Test-takas uygulaması ya da ücretli hizmet kullanıldıysa açıkça yaz.]

**Testçi bulmak ne kadar kolaydı?**
[DOLDUR: kolay / orta / zor ve tek cümle neden.]

**Testçiler uygulamayı nasıl kullandı, gerçek kullanıcılar gibi mi?**
[DOLDUR: Play Console'daki katılan ve etkin testçi sayısı; testçilerin gerçekten kullandığı bölümler.] Uygulamada analiz yazılımı olmadığı için kendi kullanım istatistiğimiz yok; sayılar yalnızca Play Console'dan gelir.

**Aldığınız geri bildirimler ve özeti**
[DOLDUR: bu testte testçilerin söyledikleri. Kaynağı da yaz: mesaj, Play'in özel geri bildirimi ya da “Bize ulaşın” formu. Geri bildirim yoksa bunu açıkça yaz.]

**Geri bildirime göre yaptığınız değişiklikler**
[DOLDUR: yukarıdaki geri bildirimlerle eşleşen düzeltmeler, tarihleriyle.]

**Hedef kitle**
Arapça öğrenmek isteyen Türkçe konuşanlar: Kur'an Arapçasını anlamak isteyenler, öğrenciler, yetişkinler; 7 yaş ve üzeri. Ücretsiz, reklamsız, hesap gerektirmez.

**Uygulamanın değeri**
Türkçe açıklamalı, ücretsiz ve reklamsız Arapça: aralıklı tekrarla 11.000'den fazla kelime, A1–C2 26 dil bilgisi dersi, 70 ayet ve hadis kelime kelime, 40 günlük diyalog, internetsiz çalışma.

**İlk yıl beklenen kurulum sayısı**
[DOLDUR: kullanıcı karar verir.] Reklam bütçesi yok; tanıtım web sitesi, arama motorları ve kişisel tavsiye ile.

**Üretime hazır olduğunu nereden biliyorsunuz?**
- Her değişiklik otomatik testlerden geçiyor; ayrıca 192 ekran gerçek tarayıcıda taşma, büyük yazı, dokunma alanı ve renk karşıtlığı için denetleniyor.
- İmzalı 1.0.2 → 1.0.3 geçişi Android 16 emülatöründe denendi: ilerleme yeni adreste geri geldi (20 Aralık).
- [DOLDUR: başvuru günü Play vitals'taki kilitlenme ve ANR durumu]
- [DOLDUR: 1.0.3'ün denendiği gerçek telefonlar]
- [DOLDUR: test sonunda açık kalan sorunlar]

## Sıra
1. 1.0.3 kapalı testte yayında, testçi listesi bağlı, en az 12 testçi katılmış olmalı.
2. Testçiler 14 gün boyunca uygulamayı gerçekten kullanmalı; geri bildirimler geldikçe buraya tarihiyle yazılmalı.
3. Mağaza metni, gizlilik adresi (`https://tilmiz-arapca.github.io/privacy.html`) ve veri güvenliği beyanı bugünkü davranışla karşılaştırılmalı.
4. Kalan `[DOLDUR]` yerleri doldurulup başvuru kullanıcı onayıyla gönderilir. Onay gelince üretim sürümü yine kullanıcı onayıyla çıkar.
