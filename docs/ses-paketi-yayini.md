# Ses paketleri: toplu yayın adımları (Tilmiz Arapça)

Durum (20 Aralık 2026): paketler hazır ama **yayınlanmadı**. Kullanıcı kararıyla Tilmiz ailesinin bütün işleri bitince toplu yayınlanacak.
Yayın gelene kadar uygulama `packs.json` için 404 alır; Ayarlar'daki "Ses paketleri" bölümü gizli kalır ve kelimeler cihazın sesiyle okunur
(`src/sespack.js`; 404, ağ hatası, bozuk ya da yanlış biçimli yanıt `test/sespack.test.mjs` ile denetlenir).

## Ne yayınlanacak

Yerel klasör `D:\Tilmiz\tilmiz-ses` (`node tools/tts/el_pack.mjs` üretir; ham sesler `D:\Tilmiz\tilmiz-ses-el`, depo dışı):

| Dosya | Boyut |
|---|---|
| `packs.json` | birkaç KB |
| `LISANS.md` | 1 KB |
| `kelime/index.7563d3fe.json` | 0,4 MB |
| `kelime/p0.7563d3fe.bin`, `p1` | 20,0 + 19,3 MB |
| `cumle/index.016067d1.json` | 0,5 MB |
| `cumle/p0.016067d1.bin`, `p1`, `p2` | 20,0 + 20,0 + 10,2 MB |
| **Toplam** | **≈ 91 MB** (kelime 11.653 kayıt; cümle 5.300 kayıt, %85 hız) |

Sürüm kimlikleri (`7563d3fe`, `016067d1`) içerikten hesaplanır. Kalan 2.118 cümle 18 Ocak'tan sonra üretilirse cümle paketi
yeni bir sürümle yeniden kurulur. Yayın, o anki `packs.json`'daki sürümlerle yapılır.

## Nereye

Kök site deposu `mihenklabs/mihenklabs.github.io` (yerelde `D:\Tilmiz\mihenklabs.github.io`), klasör **`tilmiz-ses/`**.
Adres: `https://mihenklabs.github.io/tilmiz-ses/` (`app.config.json` → `sesUrl`). Uygulama artık kendi kökeninde
(`tilmiz-arapca.github.io`) çalışıyor. Paketler başka kökenden CORS ile alınır; GitHub Pages `Access-Control-Allow-Origin: *` gönderir.

## GitHub sınırları

- **Tek dosya:** 100 MB sınırı var, 50 MB üstünde uyarı verir. En büyük parça 20 MB (`PART_MAX`), sorun yok.
- **Yayınlanan site:** en çok 1 GB. Kök sitede şu an yaklaşık 105 MB var: çeviri modelleri 74 MB, Tecvid sesleri 26 MB, ayet sesleri 4 MB. Bu paketlerle ≈ 200 MB olur; Tecvid'in yeni paketi de gelse 1 GB'ın çok altında kalır.
- **Depo:** önerilen boyut 1 GB'ın altı. `.git` şu an 331 MB; ≈ 91 MB eklenir.
- **Paket güncellemesi:** her güncelleme geçmişte yer kaplar. Eski parçalar silinse de geçmişte durur, bu yüzden gereksiz yeniden yayından kaçının.

## Adımlar

```powershell
cd D:\Tilmiz\mihenklabs.github.io
git pull --rebase
```

```powershell
Copy-Item -Recurse -Force D:\Tilmiz\tilmiz-ses\* .\tilmiz-ses\
```

```powershell
git add tilmiz-ses
```

```powershell
git commit -m "Ses paketleri: kelime (11.653) + cümle (5.300), ElevenLabs Mazen, %85 hız"
```

```powershell
git push
```

`tilmiz-ses/` klasörü şu an depoda yok. Ayrıca `D:\Tilmiz\tilmiz-ses` yalnızca `packs.json`'da adı geçen sürümleri içermeli; `el_pack.mjs` eski sürüm klasörlerini zaten siler.
Yayın kök depo commit'iyle olur; Tilmiz deposunda ayrı bir değişiklik gerekmez (Ayarlar açıklaması ve Hakkında'daki ElevenLabs kaynağı zaten yayında).

## Yayın kabul testi

1. **Liste:** Temiz bir tarayıcı profilinde `https://mihenklabs.github.io/tilmiz-ses/packs.json` açılır ve 200 ile geçerli JSON döner. Biri `kelime`, biri `cumle` olmak üzere iki kayıt bulunur.
   - Kökenler arası erişim: `curl -sI -H "Origin: https://tilmiz-arapca.github.io" https://mihenklabs.github.io/tilmiz-ses/packs.json` çıktısında `Access-Control-Allow-Origin: *` görünür.
2. **İndirme:** Temiz profilde `https://tilmiz-arapca.github.io/#ayarlar` açılır. "Ses paketleri" bölümünde iki paket görünür; ikisi de İndir'e basılarak indirilir.
   - Geliştirici araçlarında Application → Cache Storage → `tilmiz-ses-v1` içinde iki `index.*.json` ile beş `p*.bin` bulunur.
3. **Çalma:** Uygulamada rastgele üç kelime (Çalış'ta 🔊) ve üç cümle (sözlükte örnek cümle 🔊 ya da diyalog satırı) dinlenir. Ses Mazen'in sesi olmalı, telefonun sesi olmamalı.
   - Konsolla da denetlenebilir: `sesFind("مَرْحَبًا")` ve `sesFind("كَيْفَ حَالُكَ؟")` boş olmayan bir sonuç döner.
4. **Çevrimdışı:** Uçak modunda aynı kelimeler yine paketten çalar.
5. **Android:** Play sürümünde (TWA) aynı adımlar tekrarlanır; paket indirmesi ve çalma tarayıcıdakiyle aynı olmalı.
