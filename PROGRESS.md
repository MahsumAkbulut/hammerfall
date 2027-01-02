# Hammer Fall ilerleme kaydı

## Momentum, takla ve 100 dünyada kademeli mesafe

- 180 ms altındaki dönüşü kaldıran koşul silindi. Flip geçişleri o anki konumu ve dönüş açısını örnekliyor. Çarpışmayı kapsayan karede çekiç camın üzerinde darbe pozunda çiziliyor. Kalan süre bir kareden kısaysa ekranda ara poz gösterilemez.
- Critical yatırımları aynı fiyat eğrisi ve 25 seviye ile Momentum kartına aktarıldı. Kayıt sürümü 2 eski depolama anahtarını koruyor. Tamamlanmış ve kısmi rekorlar önceki parkura oranla metreye çevriliyor.
- İlk dünya 12 m ve 12 sıra, son dünya 1.000 m ve 54 sıra. Platform temasına kadar hesaplanan süre 11,2 ile 31,23 saniye arasında. Ödülün sıra başına artışı 17. camda duruyor. Her ek kazanç camı ödül vermeyi sürdürüyor.
- Derinliğe göre sis, altın renkli son katman, rüzgâr ve son üç cam uyarısı eklendi. Enerji izi, kıvılcımlar, aura ve temas parlaması ortak bir çizim çağrısı kullanıyor. Yavaş kareler art arda geldiğinde WebGL çözünürlüğü kademeli azalıyor.
- Node 24.22.3 ile npm test 62/62 ve npm run build geçti. Testler 15–144 FPS örneklemeyi, hızlı yön değişimini, Momentum sınırlarını, 25 eski yükseltme seviyesini, reklamsız kampanyayı ve 12.000 kare boyunca aynı efekt tamponunun kullanımını kapsıyor.
- npm run preview ile Chromium WebGL 2 kontrolünde gölgelendirici hatası görülmedi. 360 × 740 görünümde dokunma ve klavyeyle 100. dünya 54 kırış ve tek kayıtla bitti. 1024 × 580 görünümde fare, düşük grafik, azaltılmış hareket, Momentum satın alma ve ikinci dünyaya geçiş kontrol edildi.
- SwiftShader yazılım çiziminde uzun tur boyunca dört saniyelik örneklerde yaklaşık 5–12 FPS ve 8–20 MB JavaScript yığını gözlendi. Bu değerler GPU belleğini kapsamıyor. Fiziksel cihazlarda 60 FPS ve uzun oturum kararlılığı henüz doğrulanmadı.

## Gökyüzünden düşüş, yıldızsız camlar ve daha geniş aralıklar

- SkyArt, Horizon ve Landscape madenin yerine gökyüzü, dağlar, deniz ve adalar çiziyor. Dünya numarası on renk paletinden birini seçiyor ve her dünyanın ışığını, bulutlarını ve kıyılarını ayrı düzenliyor. Bazı bölümlerde gökkuşağı veya kutup ışıkları görünüyor.
- Ufuk ve iki bulut katmanı için üç çizim yüzeyi yeniden kullanılıyor. En yakın bulutlar en hızlı yükseliyor. Hız çizgileri durunca kayboluyor. Düşük grafik modunda hız çizgileri, hareket azaltma tercihinde arka plan kayması kapalı.
- GlassCourse içindeki yıldız rozeti ve dekoratif parıltılar kaldırıldı. Kontrol noktası kapsülü orta ve sağ şeridin arasına taşındı. Altın kutunun 37 jetonu, +5 HC ödülü ve kırılma efekti korundu.
- Dikey aralık 6,65 birimden 8,15'e ve başlangıç kamera yüksekliğinin %42'sinden %53'üne yükseldi. SceneManager geniş ekranda düşüşe başlarken görüş alanını açıyor. Yatay ekranda güç çubuğu küçüldü. Metre, ödül, vuruş zamanlaması ve kayıt kuralları değişmedi.
- 44/44 otomatik test ve üretim derlemesi geçti. Chromium'da aynı boyutta 100 arka planın çıktısı birbirinden farklıydı. İlk dünya tekrar çizildiğinde aynı görüntü elde edildi. Dikey ve yatay yerleşimler, tur içinde ekran döndürme, 12 m rekorla sonraki dünyaya geçiş, dokunma, düşük grafik ve azaltılmış hareket kontrol edildi. Firefox'ta klavye ile 15. dünyadan 16. dünyaya geçildi ve WebGL hata kodu 0 idi. Fiziksel telefonlarda performans ölçümü açık.

## Camların yenilenmesi, çekiç koleksiyonu ve bölüm geçişleri

- GlassCourse ve JarArt ortak cam gövdesinde yuvarlatılmış kalın kenarlar, iç taban, renkli yan yüzler ve yansımalar kullanıyor. Tarayıcıda ön yüzü engelleyen GLSL anahtar kelimesi düzeltildi. Jeton sayıları ve ödül hesabı korundu.
- HammerCollection, HUD ve Game üzerinden ana ekrandaki model kartı 21 çekici gösteren koleksiyonu açıyor. Görseller oyunun 3D modellerinden tools/hammer-atlas.html ile tek bir 168 kB WebP dosyasında üretildi. Kilitler mevcut güç seviyesinden hesaplanıyor. Yeni kayıt alanı veya bağımlılık yok.
- HUD ve victory.css, başarılı sonucun ardından bölüm numarası, kupa ve en fazla 22 konfeti gösteriyor. Düşük grafik modunda 8 parça kullanılıyor. Azaltılmış harekette animasyon oynatılmıyor. Son dünya ayrıca tamamlanma mesajı gösteriyor.
- Landscape ve SceneManager her dünya için ayrı renk ve dekor düzeni oluşturuyor. İki çizim katmanı yeni dünyada tekrar kullanılıyor. Otomatik test 100 farklı orta tonu ve 100 farklı kiriş yerleşimini doğruluyor.
- 43/43 test, TypeScript ve üretim derlemesi geçti. Chromium'da koleksiyon, kilitler, 5. güç seviyesindeki açılış, başarısız turun sonucu, 1. ve 100. dünya kutlamaları, düşük grafik ve azaltılmış hareket denendi. Firefox'ta Venom modelinin açık, sonraki altı modelin kilitli olduğu ve 15. dünyadan 16. dünyaya geçiş doğrulandı. WebGL hata kodu 0 idi. Fiziksel mobil cihaz performansı ölçülmedi.

## 100 dünya, kart göstergeleri ve özel vuruşlar

- Dünya sayısı 5'ten 100'e çıktı. balance, worldLevels ve UpgradeSystem ilk beş parkuru ve ilk 20 geliştirme fiyatını koruyor. 100. dünyada 18 sıra var. En yüksek normal güç 1218, son parkurun toplam dayanıklılığı 1199,8125. Kritik vuruş zorunlu değil. SaveService, eski finali geçen oyuncuya 6. dünyayı açıyor.
- Power ve Income için üst sınır 100 oldu. Critical 25'te %40 ile tamamlanıyor. HUD her kartın kendi beşli ilerlemesini ve seviye menüsünde mevcut dünyanın konumunu gösteriyor. hammerTiers ve Hammer ile 21 model ve 20 dönüşüm destekleniyor. Landscape on farklı maden renk düzeni kullanıyor.
- GlassCourse ve SceneManager dikey aralığı en az 6,65 birime ve kamera yüksekliğinin en az %42'sine çıkardı. Mavi camda 6, altın camda 37 jeton bulunuyor. Effects özel vuruşlarda beş ayrı amblem ve renk kullanıyor. Altın camda normal grafik modunda 16 jeton, mavi camda 8 jeton saçılıyor. RoundResolver kalkanın tuzağı engellediği vuruşu işaretliyor. Altın ödülü önceki gibi +5 HC.
- 40/40 otomatik test, strict TypeScript ve Vite üretim derlemesi geçti. Ekonomi ajanının en ucuz geliştirmeyi alan 200 reklamsız simülasyonunda oyunun tamamı geçildi. Son dünyanın tamamlanma medyanı jetonlu şeride yönelince 283 tur, merkezde kalınca 322 tur oldu. Bunlar simülasyon sonuçlarıdır.
- Firefox'ta 1–100 arası kartların ayrı dolulukları ve 20 çekiç dönüşümü doğrulandı. WebGL hata kodu 0 idi. Chromium üretim önizlemesinde önceki final kaydından 6. dünyaya geçiş, 99 ve 100 arasında seçim, üç kartta MAX, son turda 18 m rekoru ve özel vuruşlar kontrol edildi.
- Chromium'da 320×568, 360×640, 390×844, 568×320, 640×960, 768×1024, 844×390, 1024×768 ve 1280×800 ekranlar incelendi. 640×960 boyutunda Income taşması ve geniş ekranda güç çubuğunun çekici örtmesi giderildi. Gerçek telefonlarda performans ölçümü açık.

## Beş adımlı çekiç evrimi ve dikdörtgen camlar

Firefox üretim testinde 1–35 arasındaki tüm seviyelerde noktalar doğru sırayla doldu. 5, 10, 15, 20, 25 ve 30. seviyelerde altı dönüşüm gerçekleşti. WebGL hata kodu 0 idi.

- hammerTiers ve HUD üzerinde seviyeye göre 1–5 noktayı yakan gösterge düzeltildi. Beşli tamamlandığında açılan çekiç işaretleniyor. Game ve SceneManager, HammerEvolution üzerinden 1,4 saniyelik geçişi mevcut çizim döngüsünde yürütüyor. Azaltılmış hareket için 0,42 saniyelik malzeme geçişi var.
- JarArt ve GlassCourse içindeki özel kavanozlar ortak dikdörtgen gövdeye taşındı. Dikey sıra aralığı masaüstünde 4,5'ten 5,5 birime, uzun telefon ekranlarında kamera yüksekliğinin %28'inden %34'üne çıktı. Güç çubuğu üstteki boş alana alındı.
- 33/33 test ve üretim derlemesi geçti. Chromium'da 3, 5, 8 ve 10. seviyelerin noktaları, dönüşüm sırasında vuruş engeli, yeniden yükleme, hareket azaltma ve telefon ile masaüstü yerleşimleri doğrulandı. Sahne testi eski modelin ve geçiş efektinin temizlendiğini denetliyor.

## Özel kavanozlar ve refleks güncellemesi

Tam parkur denemesinde rekor 10 m'den 12 m'ye yükseldi, ikinci dünya açıldı ve birinci dünyaya dönünce 12 m işareti korundu.

- Lanes, RoundResolver, Game ve balance üzerinden her turun seçilen rotaya göre hesaplanması sağlandı. JarArt, GlassCourse ve Effects altı kavanoz türünü, farklı gövdeleri ve içeriğe göre saçılan parçaları yönetiyor. SceneManager satırları açıyor ve kademeli hızlanmayı uyguluyor.
- HUD, icons, en ve style.css içinde ok düğmeleri kaldırıldı. Dokunma hareketleri, başlangıç çağrısı, yardım ekranı, anlık güç, kalkan, hedef simgeleri ve metreli rekor eklendi. Eski kayıtlar kullanılabiliyor.
- 31/31 otomatik test ve üretim derlemesi geçti. Chromium testinde ilk orta şerit şarjla 3 m'ye ulaştı. Kayıtlı 10 m rekor, sağdaki tuzakta biten 1 m turundan ve yeniden yüklemeden sonra korundu. 320×568, 390×844, 844×390 ve 1280×800 incelendi. Firefox başsız testinde dört turda kare geri çağrıları 59,94–60,12 Hz aralığında kaldı. Fiziksel mobil cihaz testi açık.

## Üç şeritli oyun güncellemesi

- SceneManager, Game, Lanes ve GlassCourse üç şeridi, takla hareketini, şerit başına tek kırılmayı ve son camdaki çatlağı yönetiyor. Effects parçacıkları seçilen şeritten çıkarıyor. Sekiz sırada 24 kutu geri dönüştürülüyor.
- Landscape içinde dağ manzarasının yerini kaydırmalı kristal madeni aldı. HUD, stil dosyası ve İngilizce metinlere yön tuşları, güç çubuğu, beş evrim noktası ve bonus dökümü eklendi.
- Yön tuşları, A/D, oyun alanının sağına veya soluna dokunma, yatay kaydırma ve ekrandaki oklar destekleniyor. Yeni şerit bonusu tur kaydına bir kez ekleniyor. Önceki kayıt şeması uyumlu.
- 29/29 otomatik test ve üretim derlemesi geçti. Chromium'da iki altın hedefle 32 HC, dördüncü güç satın alımında dört nokta ve beşincide taş çekiç doğrulandı. Firefox'ta dört başlangıç turu yaklaşık 4,24 saniye sürdü. Kare geri çağrıları yaklaşık 60 Hz düzeyinde ve tur sonu DOM sayısı 122'de sabit kaldı. Gerçek telefon ölçümleri açık.

## İlk sürüm 0.1.0

Yerel oyun çalışıyor. Ana kaynak HAMMER_FALL_GAME_DESIGN.md dosyasının 324 satırıdır. İlk incelemede dizinde yalnızca bu belge vardı. Node 22.19.0, npm 10.9.3 ve Vite 8.0.16 ile doğrulandı.

| Aşama | Durum | Çıktı |
| --- | --- | --- |
| 1 — Prototip | Tamamlandı | Three.js, tek vuruş, kamera takibi, parçalanma ve sonuç. İlk Chromium turunda iki kutu ve 22 HC. |
| 2 — İlerleme | Tamamlandı | Üç geliştirme, beş dünya, kontrol noktaları, rekorlar ve tek güncellemeyle kalıcı kayıt. |
| 3 — Sunum | Yerelde çalışıyor | Yedi çekiç, anlık ilerleme, parça havuzları, programatik manzara, müzik, sesler, ayarlar ve İngilizce HUD. |
| 4 — Platform | Yerel kapsam tamamlandı | PlatformAdapter ve ödül servisi. LocalAdapter reklam sunmaz. Sahte sağlayıcı yalnızca testlerde. |
| 5 — Test ve yayın | Kısmen doğrulandı | Yerel üretim derlemesi ve tarayıcı kontrolleri geçti. Gerçek mobil cihaz ölçümleri ve platforma özgü süreçler açık. |

## Kurulum ve doğrulama

- Kilitli bağımlılıkları kurmak için `npm ci`, geliştirmek için `npm run dev` kullan.
- `npm test` Node'un yerleşik test çalıştırıcısıyla ekonomi, ödül, kayıt ve sahneyi denetler. Son çalıştırmada 23/23 geçti.
- `npm run build` strict TypeScript denetimini ve üretim derlemesini uyarısız tamamladı. `npm run preview` ile dist/ sunuldu. Yollar alt dizinde çalışacak şekilde göreli.
- Yerel derlemede JS toplamı gzip ile yaklaşık 191 kB. CSS, HTML, yazı tipi ve üç MP3 dahil yaklaşık 436 kB aktarım öngörülüyor. Gerçek boyut sunucunun sıkıştırma ayarlarına bağlı.

## Değişiklikler ve teknik kararlar

- index.html, package.json, package-lock.json, tsconfig.json, vite.config.ts ve .gitignore proje temelini oluşturur. Geometri ve WebGL ayrı önbelleğe alınabilir paketlere ayrıldı. Three.js sahneyi, GSAP hız eğrilerini, Howler sesi yönetir. Lilita One yerel WOFF2 olarak paketlendi. Tarayıcı otomasyon araçları proje bağımlılıklarının dışındadır.
- src/config ve src/core içinde merkezi denge, saf tur hesabı, geliştirmeler, ilerleme ve durum geçişleri yer alır. Belgedeki örnek kritik başlangıçta 52 HC normal ödüle ilk bronz geçiş için 100 HC eklenir. Kesirli kontrol noktası ödülleri aşağı yuvarlanır.
- src/scene altında kamera, çekiç, cam parkuru, efekt ve manzara kodu bulunur. Çekiç tek mesh. Beş kutu tekrar kullanılır. Aynı anda en çok 72 parça ve 18 jeton saçılır. Piksel oranı 1,5 ile, düşük modda 1 ile sınırlı. Düşük mod ve bekleme sırasında hedef 30 FPS. Gizli sekmede çizim ve ses durur.
- src/main.ts, src/ui, src/i18n ve src/style.css tarayıcı girişini ve ekranları sağlar. Dil altyapısında İngilizce var. public/sounds içinde Sound ile bu proje için üretilen orijinal müzik, darbe ve aynı kayıttan kesilen jeton sesi yer alır.
- src/services ve src/platform altında kayıt, ses, reklam ve yerel adaptör bulunur. `hammer-fall:save:v1` anahtarı kullanılır. Depolama engelinde oturum belleği devreye girer.
- tests/core.test.mjs, tests/reward.test.mjs, tests/save.test.mjs ve tests/scene.test.mjs otomatik testleri içerir.

## Test sonuçları ve düzeltmeler

- 100 tur ve 1.200 kırılmada sahnedeki sabit nesneler yeniden kullanıldı ve iki parçacık havuzu boşaldı. Yedi modelde temas yüksekliği doğrulandı.
- Chromium ile 320×568, 390×844, 844×390 ve 1280×800 kontrol edildi. Ayarlar sonrası Space odağı sorunu düzeltildi. Çift dokunma, klavye, satın alma, yeniden yükleme, yarım tur, dünya açma ve eski seviyeye dönüş denendi. Birinci dünya tekrarında yalnızca 252 HC eklendi.
- Firefox'ta 3D çizim ve vuruş doğrulandı. Dört başlangıç turu 2,90–2,91 saniye sürdü. Bu oturumdaki requestAnimationFrame sıklığı yaklaşık 60 Hz, tur sonrası DOM sayısı 107'de sabitti. Bu ölçüm cihaz GPU süresini göstermez.
- macOS WKWebView içinde 390×844 boyutta bir tur 22 HC verdi. WebGL hata kodu 0 idi.
- Ekonomi ajanının en ucuz geliştirmeyi alan 1.000 reklamsız simülasyonunda son dünyayı tamamlamanın medyanı 39 turdu. Kritik şansı en fazla %40. Son iki dünyanın toplam dayanıklılıkları 441 ve 504, normal güç tavanı 438. Bitirmek için kritik gerekir. Belgedeki değerler korundu.
- Bozuk veri, sürüm geçişi, depolama kısıtı, tekrar ödeme, iptal, başarısız reklam ve eşzamanlı istek testleri geçti.

## Açık işler

Gerçek iOS Safari ve Android Chrome üzerinde dokunma, ses kilidi, bellek ve 30/60 FPS hedefleri ölçülecek. SDK erişimi ve yayın koşulları doğrulandıktan sonra platforma özel adaptörler değerlendirilecek. Yerel sürümde hesap açılışı, yayın veya ödeme entegrasyonu yapılmadı.

## GitHub Pages

- GitHub Pages yayın kaynağı GitHub Actions olarak doğrulandı. Vite derleme ve önizleme yolu `/hammerfall/`, geliştirme yolu `/` olarak ayarlandı.
- `main` dalında test ve derleme başarılı olursa iş akışı `dist` klasörünü yayımlar. Canlı yayın ilk çalıştırmadan sonra doğrulanacak.
- Node 24.22.3 ile `npm ci`, `npm test` (57/57) ve `npm run build` başarılı. `npm run preview` üzerinden `/hammerfall/` altında sunulan 11 dosyanın içeriği derleme çıktısıyla birebir eşleşti.

### GitHub Pages sürümü
20fc8e3 üzerine uyarlama tamamlandı. 400 orta şerit denemesi, yönlendirmeli reklamsız kampanya, eski Momentum kayıtlarının Aura seviyesine aktarılması ve 12 test dosyası geçti. Üretim derlemesi ve /hammerfall/ yolunda Chromium WebGL dokunma testi başarılı. Fiziksel telefon denenmedi.

### Kanatlar
Üretim önizlemesinde 360×740 Chromium WebGL ile 1, 5 ve 10. bölümlerde üç farklı kanat ve dokunarak 6→7 yükseltmesi doğrulandı. npm test ve npm run build geçti. Fiziksel cihaz denenmedi.

### Wings evrimi
100 seviyede kilit, görünüm ve kayıt testleri, reklamsız kampanya, npm test (13 dosya) ve npm run build geçti. Chromium WebGL üretim önizlemesinde 360×740 dokunma ile 4→5 ve 99→100 yükseltmeleri ve koleksiyon doğrulandı. Fiziksel telefon denenmedi.

### Kanat evrimi geçişi
20 kanat geçişi ve eski modellerin serbest bırakılması test edildi. 13 test dosyası ve üretim derlemesi geçti. Chromium WebGL mobil önizlemesinde Wings 4→5, Power 4→5 (azaltılmış hareket) ve Wings 5→6 kontrol edildi.

### Şerit hareketi
Sağ şeritteki dar görünüm ve geç komutların tek kareye sıkışması düzeltildi. Sap izi ve darbe parlaması aynı 48 örneklik havuzu kullanır. 15/24/30/60/90/120/144 FPS zaman örnekleri, art arda komutlar, npm test, npm run build ve üretim önizlemesinde 360×740 Chromium WebGL klavye ve dokunma kontrolü geçti. Gerçek telefon performansı ölçülmedi.

### Ekonomi, camlar ve yerel ödül testi
Power 781.951 HC, Income 2.300.554 HC, Wings 571.137 HC toplam yükseltme maliyetine sahip. Reklamsız kampanya, günlük test sınırları, kayıt aktarımı, çift tuzakların geçilebilirliği, sandık sırası ve tekrar ödeme kontrolleri otomatik testlerde yer alıyor. Chromium WebGL mobil önizlemesinde yükseltme, güçlendirici, devam, 2× ve 5. bölüm 3× sandık kontrol edildi. Fiziksel telefon, gerçek reklam, platform hesabı ve harici analitik kapsam dışı.

### Yükseltme kartları
Altın yetersizse ve test hakkı varsa tüm kart +1 teklifini açar. 360×740 Chromium önizlemesinde sıfır ve 54 HC ile kartlar ve başarısız turdan Back to menu akışı doğrulandı. npm test ve npm run build geçti.

### Teklif sınırları
Eski sayaçlar yok sayılıyor. 14 test dosyası ve üretim derlemesi geçti. Chromium mobil önizlemede her kart beş kez yükseltildi ve Boost açıklamaları doğrulandı.

### Sınırsız yükseltme
Altın yeterliyken de ayrı TEST seçeneği görünür. Tarayıcı onayı oyun içi pencereye taşındı. Eski hakları tükenmiş kayıtta her kartta altı dokunmatik yükseltme ve üçüncü onay sonrası yeniden yükleme ile 1→7 ve 50 HC bakiyenin korunması doğrulandı.

## Cam kaplamaları ve kalkan

Para camlarına altın köşeler, boş cama sedefli yansımalar eklendi. Kalkan küresi tur durumunu izliyor. Darbe dalgaları cam türüne göre değişiyor. Buz camı ve yavaşlatma kaldırıldı. 14 test dosyası, üretim derlemesi ve mobil boyutta Chromium WebGL kontrolü geçti.

## Boosts kaldırıldı

Tur öncesi takviye seçenekleri kaldırıldı. Camlar, kalıcı geliştirmeler ve kayıtlı elmaslar korundu. Derleme, 14 test dosyası ve mobil Chromium başlatma kontrolü geçti.

## YouTube Playables adayı

Ayrı Vite modu, SDK yaşam döngüsü ve kayıt bağlantısı, reklamsız menü ve tanıtım görselleri eklendi. Chromium WebGL testinde SDK taklidiyle başlangıç, duraklatma, ses komutları ve 200 altından 165 altına yükseltme kaydı doğrulandı. Resmi portal ve SDK ağına erişim yok. Gerçek cihaz ve platform doğrulaması bekliyor.

## Platforma özgü reklamlar

YouTube paketinde SDK ödüllü reklam desteği varsa altı ödül etkin. Yerel demo test akışı korundu. 15 test dosyası ve iki derleme geçti. Chromium SDK taklidinde iptal yükseltme vermedi, başarılı işlem 200 altını korudu. Gerçek reklam erişimi doğrulanmadı.

SVG stüdyo logosu, parıltı, yükleme şeridi ve menüye geçiş eklendi. Mobil Chromium testi için sahne başlatma sırası düzeltildi.
