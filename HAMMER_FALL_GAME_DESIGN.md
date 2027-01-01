# Hammer Fall — Oyun Tasarım ve Teknik Geliştirme Dokümanı

> Geçici proje adı: Hammer Fall (isim uygunluğu ve marka kontrolü henüz yapılmadı). Bu doküman Codex için geliştirme referansıdır. Sayısal denge değerleri başlangıç önerileridir; oyun testleriyle ayarlanacaktır.

## 1. Proje vizyonu

Tarayıcıda çalışan, 3D, tek dokunuşla oynanabilen hyper-casual / incremental oyun. Oyuncu bir karakteri değil, doğrudan bir çekici kontrol eder. Amaç, aşağı doğru uzanan bir parkur boyunca aralıklı yerleştirilmiş, içinde oyun parası bulunan bağımsız cam kutuları tek bir güçlü vuruşla mümkün olduğunca derine kadar kırmak, kazanılan parayla çekici ve diğer özellikleri geliştirmek ve daha güçlü çekiçlerin kilidini açmaktır.

Hedef platformlar: CrazyGames, Y8 ve uygun geliştirici erişimi bulunması halinde TikTok Games. Oyun mobil ve masaüstü tarayıcılarında çalışmalıdır. Gerçek para, uygulama içi satın alma, abonelik, nakit çekme veya gerçek para ödülü bulunmayacaktır.

## 2. Teknoloji yığını

| Teknoloji | Görev |
|---|---|
| Three.js | 3D sahne, kamera, ışık, modeller, parçacıklar |
| TypeScript | Tip güvenli oyun mantığı ve modüler mimari |
| Vite | Geliştirme sunucusu ve üretim derlemesi |
| HTML5 / CSS | Responsive HUD, menüler ve erişilebilir butonlar |
| GSAP | Çekiç, kamera, ödül ve arayüz animasyonları |
| Howler.js | Vuruş, cam kırılma, para ve arayüz sesleri |
| LocalStorage | Yerel ilerleme ve ayar kaydı |
| Blender (isteğe bağlı) | GLB/glTF çekiç modelleri |

İlk sürümde React, Unity, Godot, sunucu, veritabanı veya fizik motoru gerekmez. Cam kırılması önceden hazırlanmış parçalar ve kontrollü animasyonlarla simüle edilir. Rapier ancak ileride ölçülmüş bir ihtiyaç oluşursa değerlendirilir.

### Kurulum

```bash
npm create vite@latest hammer-fall -- --template vanilla-ts
cd hammer-fall
npm install
npm install three gsap howler
npm install -D @types/three @types/howler
npm run dev
```

Mevcut proje varsa yeniden oluşturma; mevcut package.json dosyasını incele. Node.js sürümünün seçilen Vite sürümüyle uyumlu olduğunu kontrol et. Üretim için `npm run build`, yerel üretim testi için `npm run preview` kullanılır. Yayın çıktısı `dist/` klasörüdür.

## 3. Temel oyun döngüsü

1. Oyuncu çekici, cam blokları, mevcut bakiyeyi ve üç geliştirme butonunu görür.
2. İsterse oyun parasıyla geliştirme satın alır veya mevcutsa ödüllü reklam seçeneğini kullanır.
3. Vuruş butonuna basar ya da oyun alanına dokunur.
4. Çekiç aşağı doğru hızlanır; kamera yumuşak biçimde takip eder.
5. Çekiç gücü yettiği sürece parkurdaki kutuları sırayla kırar. Her kırılan bloktan oyun parası kazanılır.
6. Kalan güç sonraki camı kırmaya yetmediğinde çekiç durur. Tur tamamlanır.
7. Sonuç ekranında kırılan cam sayısı, kazanılan para, kişisel rekor ve varsa isteğe bağlı reklamla iki kat ödül seçeneği gösterilir.
8. Ödül bakiyeye eklenir, yeni tur hazırlanır ve oyuncu tekrar geliştirme yapabilir.

Her tur tek vuruşla gerçekleşir. Tur mevcut seviyenin başlangıcından başlar; önceki turun en iyi mesafesi rekor olarak saklanır, fiziksel başlangıç noktası olarak kullanılmaz. Seviye sonuna ulaşılırsa sonraki seviye açılır ve yeni tur oradan başlar. Vuruş sırasında yeniden dokunmak ek vuruş üretmez. İlk sürümde zamanlama veya nişan alma zorunlu değildir. Tur hedefi yaklaşık 3–8 saniyedir; uzun animasyonlar ilerlemeyi yavaşlatmamalıdır.

## 4. Oyun parası ve ekonomi

Geçici para birimi adı **Hammer Coin (HC)**. Arayüzde özel, stilize bir jeton ikonu ve sayısal bakiye kullanılır. Dolar, euro, TL veya gerçek para sembolleri kullanılmaz. Camların içinde gerçek banknot yerine oyun dünyasına ait jetonlar bulunur. Para birimi gerçek paraya çevrilemez.

Oyuncu yalnızca oynayarak ve isteğe bağlı ödüllü reklamlarla para kazanır. Reklam izlemeyen oyuncu da bütün temel çekiçleri ve geliştirmeleri açabilmelidir. Oyun içi geliştirme satın almak, yalnızca kazanılmış sanal jetonları harcamak anlamına gelir; IAP değildir.

### Başlangıç denge önerisi

- Başlangıç bakiyesi: 0 HC.
- Tüm geliştirme seviyeleri: 1.
- Başlangıç çekiç gücü: 30.
- Çekiç gücü: `30 + 12 * (powerLevel - 1)`.
- i numaralı camın dayanıklılığı: `10 + 2 * (i - 1)`; i, 1'den başlar.
- Cam başına temel ödül: `10 + 2 * (i - 1)` HC.
- Kazanç çarpanı: `1 + 0.20 * (incomeLevel - 1)`.
- Kritik ihtimali: `min(0.40, 0.05 + 0.015 * (criticalLevel - 1))`.
- Kritik vuruş gerçekleşirse turun başlangıç gücü ikiye katlanır.
- Her cam kırıldığında dayanıklılığı kalan güçten düşülür. Kalan güç dayanıklılıktan azsa tur biter.
- Normal tur ödülü: kırılan cam kutularının temel ödülleri toplamı × kazanç çarpanı, aşağı yuvarlanır. İlk kez geçilen kontrol noktalarının sabit bonusları ayrıca eklenir; tekrar geçişlerde bu bonuslar verilmez.

Örnek: başlangıç gücü 30 ile 10 ve 12 dayanıklılıklı iki cam kırılır; kalan 8 güç üçüncü cama yetmez. Normal ödül 22 HC olur. Kritik vuruşta güç 60 olur ve dört cam kırılır; ödül 52 HC olur.

### Geliştirme maliyetleri

`cost = ceil(baseCost * growth ** (currentLevel - 1))`

| Geliştirme | İlk maliyet | Büyüme |
|---|---:|---:|
| Çekiç gücü | 40 HC | 1.22 |
| Kazanç | 50 HC | 1.24 |
| Kritik vuruş | 60 HC | 1.25 |

Bu değerler kesin değildir. İlk geliştirme birkaç tur içinde erişilebilir olmalı; ilerleyen aşamalarda maliyet ve kazanç eğrileri birlikte test edilmelidir. Tüm ekonomi sabitleri tek bir yapılandırma dosyasında tutulmalıdır. Kritik ihtimali üst sınıra ulaşınca geliştirme butonu MAX göstermelidir. Negatif bakiye, NaN ve güvenli sayı sınırını aşan değerler engellenmelidir.

## 5. Üç geliştirme sistemi

### 5.1 Hammer Power — Çekiç Gücü

Her geliştirme kırılabilecek cam sayısını artırır. Her beş satın alınan güç geliştirmesinde çekiç yeni bir görünüme evrilir. Başlangıç seviyesi 1 olduğundan ilk evrim seviye 6'da gerçekleşir. Evrim güç seviyesini sıfırlamaz.

| Güç seviyesi | Çekiç görünümü |
|---|---|
| 1–5 | Ahşap |
| 6–10 | Taş |
| 11–15 | Demir |
| 16–20 | Altın |
| 21–25 | Kristal |
| 26–30 | Lav |
| 31–35 | Galaksi |

İlk sürüm için 7 görünüm ve güç seviyesi 35 üst sınırı önerilir. Yeni görünümün açılması için ayrıca ödeme gerekmez. Evrim anında kısa bir kutlama, model değişimi ve yeni vuruş efekti gösterilir. İleride yeni modeller veri tablosuna eklenebilmelidir.

### 5.2 Income — Kazanç Artışı

Her kırılan camdan kazanılan HC miktarını artırır. Çekicin gücünü veya kırılan cam sayısını değiştirmez. Oyuncu yükseltme öncesi ve sonrası kazanç çarpanını görebilir. İlk sürüm için seviye 35 sınırı önerilir.

### 5.3 Critical Hit — Kritik Vuruş

Her tur başında bir kez rastgele kritik vuruş kontrolü yapılır. Başarılı olursa çekiç gücü ikiye katlanır. Özel renk, kısa ses ve CRITICAL yazısı ile gösterilir. Kritik vuruş için gerçek para harcanmaz; ödül yalnızca oyun içi ilerlemedir. Rastgelelik reklam sonucuna veya harcama davranışına göre değiştirilmez. %40 üst sınırına ulaşıldığında geliştirme tamamlanır.

## 6. Cam kutuları, parkur ve seviye ilerlemesi

### 6.1 Fiziksel düzen

- Camlar üst üste temas eden levhalar veya bir kule değildir. Her biri içi görülebilen, hacimli, bağımsız bir cam kutudur. Kutular aşağı doğru uzanan parkurda aralarında boşluk olacak şekilde yerleştirilir.
- Normal kutular kare tabanlı küp veya dikdörtgen prizma olabilir. Boyut, renk, kalınlık ve şekil seviyeler ilerledikçe değişir. Çekiç bütün kutuların vuruş hattına erişebilmelidir.
- Kutuların içinde stilize oyun jetonları görünür. Özel yuvarlak cam kapsüller, normal kutulardan belirgin biçimde ayrılır ve büyük tek seferlik ödülleri temsil eder.
- Kamera çekici aşağı doğru takip eder; parkurun yanında ilerleme çizgisi, kontrol noktaları ve kişisel rekor işareti bulunur.
- Cam kırılması kontrollü parça animasyonuyla yapılır. Jetonlar HUD'a uçar. Son kutu çatlayabilir fakat kırılmadıkça normal ödül vermez.
- Yeni turda kutular yeniden oluşur; önceki hasar taşınmaz. Alınmış özel ödüller ise yeniden oluşmaz: kapsül boş veya onay işaretli görünür.
- İlk prototipte Three.js geometrileri yeterlidir; insan veya başka oynanabilir karakter yoktur.

### 6.2 Seviyeler ve üç kontrol noktası

Dünya seviyeleri ile çekiç geliştirme seviyeleri birbirinden bağımsızdır. Her dünya seviyesinde sonlu sayıda normal kutu ve üç özel yuvarlak kapsül bulunur. Başlangıç önerisi: 12 normal kutu, kontrol noktaları %33, %67 ve %100 (4., 8. ve 12. kutudan sonra). Yüzdeler ve kutu sayıları veri tablosundan değiştirilebilir. Kapsüller ayrı bir güç maliyeti gerektirmez; ilgili kutu kırıldığında geçilmiş sayılır.

| Kontrol noktası | İlk seviye bonusu | Koşul |
|---|---:|---|
| 1 — Bronz | 100 HC | İlk kez 4. kutuya ulaş |
| 2 — Gümüş | 250 HC | İlk kez 8. kutuya ulaş |
| 3 — Altın / Bitiş | 500 HC | İlk kez 12. kutuya ulaş |

Ödüller örnektir. Her sonraki seviyede kutu dayanıklılığı, normal kazanç ve özel ödüller yapılandırılabilir biçimde artar. Başlangıç için seviye çarpanı `1 + 0.25 * (worldLevel - 1)` önerilir; maliyet ve güç eğrileriyle birlikte test edilmelidir. İlk sürümde 5 dünya seviyesi hedeflenir; son seviyede tekrar oynama ve geliştirme mümkündür. Yeni seviyeler veri eklenerek açılabilmelidir. Güç üst sınırı ve seviye zorluğu, reklam izlemeden tüm seviyelerin tamamlanabileceği şekilde test edilmelidir.

### 6.3 Tek seferlik ödüller ve rekor

Her kontrol noktası `worldLevel:checkpointId` şeklinde benzersiz bir kimliğe sahiptir. İlk geçişte bonus bakiyeye eklenir ve kimlik aynı kayıt işleminde alınmış olarak işaretlenir. Sonraki turlarda aynı noktaya ulaşmak bonus vermez; normal kutu ödülleri her tur kazanılmaya devam eder. Kazanç geliştirmesi ve 2× reklam yalnızca normal tur kazancına uygulanır; özel bonuslar sabittir ve çoğaltılmaz.

Örnek: Oyuncu ilk turda 4 kutu kırıp 100 HC bonus alır. Sonraki turda 6 kutu kırarsa normal kutu kazancını alır, ilk bonusu tekrar almaz ve rekoru 6/12 olur. Daha sonra 8 kutuya ulaşınca ikinci bonusu ilk kez alır. 12 kutuya ulaşınca son bonus ve sonraki seviye açılır. Bir turda birden fazla yeni noktaya ulaşılırsa her birinin bonusu bir kez verilir.

Parkurun yanındaki ilerleme göstergesi anlık mesafeyi, üç kontrol noktasını ve önceki en iyi mesafeyi ayrı işaretlerle gösterir. HUD örneği: `LEVEL 1 · BEST 6/12 · 50%`. Rekor yalnızca daha iyi sonuçla güncellenir. Yeni tur anlık ilerlemeyi sıfırlar; rekor ve alınan ödüller korunur. Seviye tamamlanınca sonuç ekranında NEXT LEVEL gösterilir; sonraki seviye başlangıcında çekiç, bakiye ve geliştirmeler korunur. Tamamlanmış seviyeler tekrar oynanabilir; özel ödüller tekrar verilmez.

## 7. Arayüz ve kontrol

Mobil öncelikli 9:16 düzen; masaüstünde responsive oyun alanı, uygun yan boşluklar veya genişletilmiş sahne. Tarayıcı penceresi yeniden boyutlandığında kamera ve HUD güncellenir. Dikey ekran tercih edilir ancak yatay cihazlarda oyun kullanılabilir kalmalıdır.

- Üst HUD: jeton bakiyesi, dünya seviyesi, çekiç seviyesi, ayarlar.
- Orta alan: çekiç, cam kutusu parkuru, vuruş ve ödül efektleri; yanında anlık ilerleme, üç kontrol noktası ve en iyi skor.
- Alt alan: üç geliştirme kartı; ikon, ad, seviye, maliyet ve varsa reklam seçeneği.
- Ana buton: SMASH / VUR.
- Tur sonu: kazanılan HC, kırılan camlar, rekor, devam ve isteğe bağlı 2× ödül.
- Ayarlar: müzik ve efekt sesi, dil altyapısı, düşük grafik seçeneği.

Fare, dokunmatik ve klavyede Space/Enter desteği. UI butonlarına basmak yanlışlıkla vuruş başlatmamalı. Dokunma hedefleri yeterince büyük olmalı; animasyon azaltma tercihi desteklenmeli. İlk sürümde İngilizce arayüz önerilir; metinler çeviri dosyasında tutulur.

## 8. Reklam ve gelir modeli

Uygulama içi satın alma, gerçek para ile jeton satışı, ödeme ekranı ve ödeme SDK'sı kesinlikle eklenmeyecektir. Geliştiricinin gelir modeli, yayın platformunun izin verdiği reklam gelir paylaşımıdır.

Ödüllü reklam seçenekleri:

| Yerleşim | Ödül |
|---|---|
| Tur sonu | Normal tur ödülünün 2 katına tamamlanması (özel bonus hariç) |
| Geliştirme ekranı | İlgili geliştirmeye bir ücretsiz seviye (üst sınıra kadar) |
| İsteğe bağlı bonus | Sabit veya ilerlemeye bağlı HC ödülü (sonraki sürüm) |

Reklam tamamlanmadan ödül verilmez. Reklam kapatılırsa, başarısız olursa veya mevcut değilse oyuncu normal şekilde devam eder. Aynı reklam işlemi iki kez ödüllendirilemez. Tur sonu temel ödül bir kez kaydedilir; başarılı 2× reklam yalnızca normal tur kazancı kadar ek ödül verir; kontrol noktası bonuslarını çoğaltmaz. Yeni tura geçildikten sonra eski turun reklam ödülü tekrar alınamaz. Ücretsiz geliştirme için aynı anda yalnızca bir reklam isteği yapılabilir. Reklam sırasında oyun ve ses duraklatılır, sonrasında önceki duruma döner.

İlk sürümde zorunlu reklam kullanılmaması önerilir. İleride platformun kuralları izin verirse yalnızca doğal tur aralarında geçiş reklamı değerlendirilebilir. Reklam sıklığı ve ödül limitleri platform kuralları ve testlere göre yapılandırılmalıdır. Geliştirme modundaki sahte reklamlar üretimde gerçek ödül kaynağı olarak çalışmamalıdır.

## 9. Platform bağımsız entegrasyon

Oyun mantığı herhangi bir reklam SDK'sına doğrudan bağlanmamalıdır. `PlatformAdapter` arayüzü oluştur:

```ts
interface PlatformAdapter {
  init(): Promise<void>;
  gameplayStart(): void;
  gameplayStop(): void;
  showRewardedAd(placement: string): Promise<'completed' | 'cancelled' | 'unavailable' | 'error'>;
}
```

- `LocalAdapter`: geliştirme/test; üretimde reklam yoksa unavailable döndürür.
- `CrazyGamesAdapter`: resmi SDK doğrulandıktan sonra uygulanır.
- `Y8Adapter`: güncel SDK ve yayın koşulları doğrulandıktan sonra uygulanır.
- `TikTokAdapter`: uygun web oyun programı, geliştirici erişimi ve SDK doğrulandıktan sonra uygulanır.

Her platformun reklam, veri kaydı, yükleme boyutu, ekran yönü ve yaşam döngüsü kuralları yayın öncesi ayrı kontrol edilmelidir. Bu doküman platform kabulü veya reklam erişimi garantisi vermez. Üçüncü taraf reklam ağı ekleme; ilgili platformun izin verdiği entegrasyonu kullan. SDK yoksa temel oyun reklamsız çalışmalıdır.

## 10. Teknik mimari

```text
src/
  main.ts
  config/
    balance.ts
    hammerTiers.ts
    worldLevels.ts
  core/
    Game.ts
    GameState.ts
    RoundResolver.ts
    Economy.ts
    UpgradeSystem.ts
    ProgressionSystem.ts
  scene/
    SceneManager.ts
    Hammer.ts
    GlassCourse.ts
    CameraController.ts
    Effects.ts
  services/
    SaveService.ts
    AudioService.ts
    RewardService.ts
  platform/
    PlatformAdapter.ts
    LocalAdapter.ts
  ui/
    HUD.ts
    ProgressBar.ts
    LevelSelect.ts
    UpgradePanel.ts
    ResultPanel.ts
    SettingsPanel.ts
  i18n/
    en.ts
  style.css
public/
  models/
  textures/
  sounds/
  images/
```

Oyun ekonomisi ve tur hesapları Three.js'den bağımsız, saf TypeScript fonksiyonları olmalıdır. `RoundResolver` turun sonucunu baştan hesaplar; görsel katman bu sonucu sırayla canlandırır. Kare hızı veya animasyon hatası kazanılan parayı değiştirmemelidir. Rastgele sayı üreticisi testlerde enjekte edilebilir olmalıdır.

Durum makinesi: `LOADING → READY → STRIKING → RESULT → READY`. Reklam için `AD_PLAYING`, sekme görünürlüğü için `PAUSED` durumları veya eşdeğer kontrollü duraklatma mekanizması kullanılır. Geçersiz durumlarda vuruş ve geliştirme işlemleri reddedilir. Aynı anda bir tur veya reklam işlemi çalışabilir.

## 11. Kayıt sistemi

Örnek kayıt şeması:

```ts
interface SaveData {
  version: number;
  coins: number;
  powerLevel: number;
  incomeLevel: number;
  criticalLevel: number;
  totalRounds: number;
  totalGlassBroken: number;
  currentWorldLevel: number;
  highestUnlockedWorldLevel: number;
  bestDepthByLevel: Record<string, number>;
  claimedCheckpointIds: string[];
  lastSettledRoundId: string | null;
  lastBonusRoundId: string | null;
  soundEnabled: boolean;
  musicEnabled: boolean;
}
```

LocalStorage anahtarı: `hammer-fall:save:v1`. Her tamamlanan tur, başarılı geliştirme, reklam ödülü ve ayar değişikliğinde kayıt yapılır. Normal ödül, yeni kontrol noktası bonusları, alınmış kontrol noktası kimlikleri, rekor, açılan seviye ve tur kimliği aynı kayıt güncellemesinde saklanır. Eski seviyeye dönmek veya sayfayı yenilemek alınmış bonusları sıfırlamaz. Animasyon sırasında sayfa kapanırsa tamamlanmamış tur ödülü verilmez. Bozuk kayıt güvenli biçimde ele alınır; sürüm değişimlerinde migration kullanılır. Depolama engelliyse oyuncuya kayıt yapılamadığı bildirilir ve oturum içi oyun devam eder. Yerel kayıt cihazlar arası senkronizasyon veya hile koruması sağlamaz. İlk sürümde hesap, liderlik tablosu ve çevrimiçi senkronizasyon yoktur.

## 12. Performans ve varlık yönetimi

- Hedef: desteklenen cihazlarda akıcı 60 FPS; düşük donanımda oynanabilir 30 FPS.
- Piksel oranını sınırla (örneğin en fazla 1.5); düşük grafik modunda daha da azalt.
- Cam ve jeton geometrilerini/materyallerini paylaş; uygun nesnelerde InstancedMesh ve nesne havuzu kullan.
- Yalnızca kameraya yakın camları oluştur; ilerleyen katmanları gerektiğinde geri dönüştür.
- Saydam camların sıralama ve overdraw maliyetini kontrol et; ağır gerçek zamanlı yansıma ve kırılma efektlerinden kaçın.
- Parçacık sayısını sınırla; animasyon bitince nesneleri havuza iade et.
- GLB modellerini ve sesleri sıkıştır; gerekli olmayan varlıkları gecikmeli yükle.
- Sekme gizlendiğinde render ve sesleri duraklat. Yeniden başlatmada zaman farkını sınırla.
- Harici CDN bağımlılığını mümkün olduğunca azalt; üretim varlık yolları alt dizinden yayınlamaya uygun olmalı.
- İlk yükleme için geçici hedef 10 MB altında sıkıştırılmış aktarım; gerçek platform sınırları ayrıca doğrulanır.
- Tüm görsel ve ses varlıkları özgün veya ticari web oyunu kullanımına uygun lisanslı olmalıdır.

## 13. Geliştirme aşamaları

### Aşama 1 — Oynanabilir prototip
Three.js sahnesi, basit geometrik çekiç, cam kutusu parkuru, tek vuruş, kamera takibi, kırılma animasyonu ve tur sonucu. Gerçek reklam ve harici 3D model yok.

### Aşama 2 — İlerleme ve ekonomi
Üç geliştirme, HC bakiyesi, güç/dayanıklılık hesabı, kritik vuruş, çekiç evrimi, maliyetler, dünya seviyeleri, üç kontrol noktası, tek seferlik bonuslar, seviye rekorları ve LocalStorage kaydı.

### Aşama 3 — Görsel kalite
Yedi çekiç görünümü, cam ve jeton efektleri, sesler, responsive HUD, sonuç ekranı ve ayarlar.

### Aşama 4 — Reklam altyapısı
PlatformAdapter, ödül işlemleri, test adaptörü, reklam iptali ve tekrar ödül koruması. Gerçek SDK yalnızca ilgili belgeler doğrulandıktan sonra.

### Aşama 5 — Test ve yayın
Mobil/masaüstü performans, Safari/Chrome/Firefox uyumluluğu, kayıt testleri, platforma özel derleme ve kabul süreçleri.

## 14. Kabul kriterleri

- Yeni oyuncu hiçbir ödeme veya reklam olmadan başlayabilir ve ilerleyebilir.
- Bir vuruş yalnızca gücün yettiği camları kırar; sonuç matematiksel olarak tutarlıdır.
- Üç geliştirme doğru özellikleri değiştirir; yetersiz bakiye işlemi engeller.
- Beş güç geliştirmesinden sonra model değişir; önceki ilerleme korunur.
- Kritik vuruş tur başına bir kez hesaplanır.
- Her seviyede üç özel yuvarlak kapsül vardır; aynı kontrol noktası tekrar geçildiğinde veya sayfa yenilendiğinde bonus tekrarlanmaz.
- Normal kutu ödülleri tekrar kazanılabilir; 2× reklam özel bonusu çoğaltmaz.
- Rekor yalnızca artar; seviye sonu sonraki seviyeyi açar ve geliştirmeler korunur.
- Cam kutuları bağımsız hacimli nesnelerdir, üst üste temas eden bir kule değildir.
- Sayfa yenilendiğinde tamamlanan ilerleme korunur.
- Reklam tamamlanırsa ödül bir kez verilir; iptal veya hata halinde verilmez.
- Reklam SDK'sı bulunmadığında oyun çalışmaya devam eder.
- Mobil dokunma, masaüstü fare ve klavye ile oynanabilir.
- Tekrarlanan turlar belleğin sürekli büyümesine veya birden fazla animasyon döngüsüne neden olmaz.
- `npm run build` hatasız tamamlanır; üretim çıktısında test reklam ödülleri ve ödeme altyapısı bulunmaz.

## 15. Codex için uygulama talimatları

Bu dokümanı proje kökünde referans olarak kullan. Önce mevcut dosyaları incele, sonra aşama 1'i uygula. Bir aşamayı tamamlamadan gereksiz özellikler ekleme. TypeScript strict modunu koru. Ekonomi değerlerini merkezi config içinde tut. Geçici görselleri kodla oluştur; bulunmayan varlıklar için kırık bağlantılar üretme. Yeni bağımlılıkları gerekçelendir. Her aşamada derleme ve ilgili testleri çalıştır; değiştirilen dosyaları ve bilinen eksikleri raporla. Kullanıcı onayı olmadan platform hesabı oluşturma, yayınlama, ücretli servis veya ödeme entegrasyonu yapma.

## 16. Sonraki sürümlere bırakılan özellikler

Günlük görevler, başarımlar, ek çekiç temaları, farklı cam dünyaları, bulut kayıt ve liderlik tabloları. Bunlar MVP için zorunlu değildir. Oyun çevrimdışıyken otomatik gelir, prestij sistemi veya zorunlu reklam ilk sürüm kapsamına dahil değildir.
