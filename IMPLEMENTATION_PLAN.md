# Uygulama planı

Ana referans HAMMER_FALL_GAME_DESIGN.md. Aşamaların güncel durumu PROGRESS.md içinde.

İlk dört aşamanın yerel kapsamı uygulandı. Beşinci aşamada sıradaki çalışma fiziksel telefonlarda uzun oturum testi ve cihaz bazında kare sürelerinin ölçülmesi. Uzayan parkurlarda tepki süresi ve geliştirme temposu oyuncularla değerlendirilecek.

1. **Prototip** — Vite ve strict TypeScript kurulumu, Three.js sahnesi, tek vuruş, önceden hesaplanan kırılmalar, kamera takibi ve sonuç. İlk parkurun ilk çekiçle bitirilebildiğini doğrula.
2. **İlerleme** — Merkezi denge, üç geliştirme, 100 dünya, tekil bonuslar, seviye seçimi ve sürümlü kayıt. Tekrar oynama, bozuk kayıt, yarıda kesilen tur ve reklamsız erişimi test et.
3. **Sunum** — 21 çekiç görünümü, jeton ve cam efektleri, ses, ayarlar ve uyarlanabilir HUD. Dar, geniş ve yatay ekranlarda girişleri ve hareket tercihlerini denetle.
4. **Platform** — Yerel adaptör ve tek kullanımlık ödül işlemleri. İptal, hata, eşzamanlı istek ve tekrar ödül testleri. Gerçek SDK için önce ilgili erişim ve belgeler doğrulanmalı.
5. **Doğrulama** — Üretim derlemesi, aktarım boyutu, tekrarlı turlar, bellek, mobil cihazlarda 30/60 FPS ve tarayıcı uyumluluğu. Platform kabulü ve yayın ayrı süreçlerdir.

## Görev dağılımı

- Mekanik ve ekonomi ajanı saf hesapları, yapılandırmayı ve matematiksel testleri yürütür.
- Model ajanı çekiç geometrisini, malzemeleri ve çizim maliyetini yönetir.
- Parkur ajanı camları, kapsülleri, parçacıkları ve nesne havuzlarını yönetir.
- Gökyüzü ve arayüz ajanı manzaraları, hareket katmanlarını, bölüm kartlarını ve önizleme belleğini denetler.
- Koordinatör mimariyi, durum geçişlerini, arayüzü, kamerayı, kayıt ve servisleri, entegrasyon ve performans testlerini yürütür.

## Oynanış eki — Düşüş sırasında yön verme

Kullanıcının ikinci tasarım isteği doğrultusunda aşağıdaki değişiklikler uygulandı.

1. Her derinlikte üç şerit var. Ortadan başlayan çekiç, yön girişiyle komşu şeride takla atar. Her sırada tek vuruş yapılır.
2. Altın kavanoz temel jeton ödülüne ek olarak 5 HC verir. Gelir ve reklam çarpanları bu bonusu etkilemez.
3. Üstteki noktalar gücü, Power, Income ve Momentum kartlarındaki beşer bölme her kartın kendi seviyesini gösterir. 1. seviyede bir, 3 ve 8'de üç, 5 ve 10'da beş bölme yanar. Çekiç 5. güç seviyesinde Taş'a dönüşür. Sonraki her beş seviyede yeni bir model açılır. Son model 100. seviyedeki Titan'dır.
4. Yetersiz güçte cam çatlar. Çekiç seker, kalan ve gereken güç gösterilir. Son kutu başarıyla kırılırsa bu durma efekti oynatılmaz.
5. Yüksekten düşüş sırasında ufuk yavaş, yakındaki bulutlar hızlı yükselir. Azaltılmış harekette takla, sekme ve arka plan kayması kaldırılır. Şerit değiştirme süresi ve ödül kuralları korunur.

## Özel kavanozlar ve mesafe

- Her tur ve seviyede yerleşim kayıt verisinden türetilir. İlk iki sıra yeni oyuncuya güvenli orta rota, altın hedef, tuzak, boş cam ve şarjı tanıtır. Sonraki sıralarda bir adım içinde jeton alınabilir.
- Önce cam dayanıklılığını düş. Yalnızca kırılan kavanozun içeriğini uygula. Boş cam jeton vermez. Tuzak 15 güç azaltır. Şarj 18 güç ekler. Kalkan tek tuzağı engeller. Hasar ve kalkan yalnızca o tur için geçerlidir.
- Kırılan sıra oranını bölümün toplam metresiyle çarpıp en yakın tam metreye yuvarla. Mevcut bestDepthByLevel alanı rekoru korur. Görsel aralıklar ekrana göre değişir. İniş süresi dünya ve sıraya göre kademeli kısalır.
- Başlangıçta iki dokunma bölgesi gösterilir. Yardım menüsü klavye, kaydırma ve kavanoz etkilerini anlatır. Rekor, anlık derinlik ve hedefler farklı işaretlerle gösterilir.
- Tüm kavanozlar ortak dikdörtgen gövdeyi kullanır. İçerik, renk ve amblem türü belirler. Dikey sıra aralığı 8,15 sahne birimi ile başlangıç kamera yüksekliğinin %53’ünden büyük olanıyla başlar ve hız arttıkça %8’e kadar genişler. Geniş ekranlarda kamera düşüşle birlikte geri çekilir. Böylece bir sonraki sıra vuruş anında görünür.
- Mavi kutuda 6, altın kutuda 37 jeton çizilir. Altın camın üzerinde yıldız bulunmaz. Kapsül orta ve sağ şerit arasındadır. Özel cam kırıldığında türüne göre yıldız, yıldırım, kalkan veya kırmızı çarpı görünür. Kalkan devreye girince turkuaz onay işareti çıkar. Efekt sayısı havuz kapasitesiyle sınırlıdır.
- EVOLVING sırasında eski ve yeni çekiç birlikte çizilir. Aydınlık geçiş sapın altından başa doğru ilerler. Satın alma önce kaydedilir. Geçiş tamamlanınca kontroller açılır. Azaltılmış harekette dönüş ve ışınlar atlanır.

## Uzun oyun

- 100 dünyada 12–54 sıra ve üç kontrol noktası var. Eski kayıtların dünya ve ödül kimlikleri korunur. İlk beş dünyada öğrenme, 6–10 arasında kolay, 11–20 arasında orta, 21–35 arasında zor ve 36–50 arasında ileri düzey parkurlar bulunur. Ardından zorluk kademeli artar.
- Camların toplam dayanıklılığı 1, 5, 10, 20, 35, 50 ve 100. dünyalarda sırasıyla 15, 30, 66, 174, 354, 546 ve 1200 olur. Bu sınırlar arasında dayanıklılık, tuzak sayısı, ödül ve iniş aralığını birlikte değiştir. İlk on bölümün orta şeridinde tuzak yoktur. İlk sıra sonrası tepki aralığı 900 ms ile başlar ve 540 ms altına inmez.
- Power ve Income en fazla 100, Momentum en fazla 25 olur. İlk fiyatlar sırasıyla 35, 45 ve 55 HC. Her beşinci Power artışına 3 ek güç, her beşinci Income artışına 0,1 ek çarpan dahil edilir. Momentum her başarılı vuruşta 8–20 puan dolar. Tam dolulukta tasarruf seviyesi %8 ile %32 arasında değişir. Dengeyi ilk dünya, tüm yükseltmeler ve reklamsız 100 dünya simülasyonlarıyla doğrula.
- Uzak dağlar, şelaleli yüzen adalar, kuleler ve kristaller ile yakın bulutlar farklı hızlarda kayar. Oyun ve bölüm kartları aynı dünya numarasından aynı göğü üretir.
- Seçim ekranında kilitli dünyalar dahil her dünyanın kendi göğü görünür. Yalnızca görünür ve yakındaki önizlemeleri üret. Mevcut dünya odakta olsun.

## Cam görünümü, koleksiyon ve bölüm kutlaması

1. Altı cam türü aynı yuvarlatılmış dikdörtgen gövdeyi paylaşır. Arka duvar ve iç taban, ön alanın kenar ışığından ve yansımasından ayrı çizilir. Şerit ve ödül kuralları korunur.
2. Ana ekrandaki çekiç kartı model adını, seviyeyi ve beş evrim noktasını gösterir. Karttan açılan koleksiyonda 21 model, mevcut model, açılmış model sayısı, bir sonraki hedef ve kilitlerin açılacağı güç seviyeleri bulunur. Güç seviyesi etkin modeli otomatik belirler.
3. Son camdan sonra çekiç yavaşlayıp damalı bitiş platformuna iner. Ödülü ve yeni dünyayı yalnızca inişten sonra kaydet. Işık ve konfetinin ardından tamamlama yazısı, bakiye aktarımı, istatistikler ve sonraki dünya düğmesi gelir.
4. Güç ekranın sabit bölümündeki renkli çubukta okunur. Camların ayrı işaretlerinde tüketim ve tehlike gösterilir. Kırılmada cam türü ve Momentum seviyesine göre efekt ve ses kullanılır. Başarısızlıkta gereken güç ve kalan güç gösterilir.
5. Kamera geçişini, kayıt tekrarını, görünmez sekmeyi, düşük grafikleri, azaltılmış hareketi ve dokunmatik yönlendirmeyi üretim derlemesinde doğrula.

## Momentum ve düşüş revizyonu

- Tur başında güç sabittir. Momentum sıfırdan başlar. Korumasız tuzak ve başarısız vuruş 45 puan düşürür. Kesirli indirim bir sonraki cama aktarılır ve her cam en az bir güç harcatır.
- Kayıt sürümü 2 aynı depolama anahtarını kullanır. Eski Critical seviyesi aynı fiyat ve sınırla devralınır. Eski rekorlar önceki sıra oranına göre metreye dönüşür.
- Bölüm numarasının bir eksiği n için hedef mesafe 12 + 3n + 0,0705n² metredir. Sıra sayısı, direnç ve süre ayrı ayarlanır. Son üç sıraya girişte ses ve yazı gösterilir.
- Takla o anki açıdan devam eder. Yatay konumdan bağımsız dönüş ve yay, çarpışmadan önce biter. Azaltılmış harekette aynı şerit ve tur hesabı korunur.

### GitHub Pages denge güncellemesi
12–1000 metre ve 12–54 sıra korunur. 5–29 tuzak bulunur. İki ardışık kalkansız tuzak gücü tüketir. Momentum yatırımı görsel Aura seviyesine aktarılır. Her beş bölümde gösterge çekici, her beş Aura yükseltmesinde kıvılcım sayısı değişir. Cam altı işaretler kaldırılır.

### Kanatlar
Aura yerine sapta kristal kanatlar görünür. Bölüm 5 ve katlarında renk ve biçim, her beş kart yükseltmesinde süsleme değişir. Eski Aura seviyeleri korunur.

### Wings koleksiyonu
Kanat modeli artık yalnız Wings kartının her beş seviyesinde değişir. Kart 100 seviyeye kadar yükselir. 21 modelin kilidi ve takılı model sol üstteki Wings düğmesinden görülür.

### Kanat evrimi animasyonu
Her beşinci Wings yükseltmesinde çekiçle aynı dönüş, ışık geçişi ve açılış bildirimi kullanılır. Kanatlar çekiçle birlikte hareket eder.

### Yönlü takla ve geç komut
Şerit seçimi anında gerçekleşir. Yanal hareket ve takla ayrı sürelerle örneklenir. Temasa 200 ms altında süre kaldığında çekiç seçilen şeride darbe pozunda ulaşır, dönüş sekme sırasında görünür. Yeni komut bekleyen yönü değiştirir. Azaltılmış hareket ayarında dönüş ve parlamalar kapalıdır.

### Ekonomi ve deneme teklifleri
Income en pahalı karttır. Wings her beş seviyede iki güç verir. Gelir, cam etkileri, seri, ilk geçiş sandığı ve kusursuz tur tek tur hesabında birleşir. 20. bölümden itibaren çift tuzak sıraları vardır. 10–70 arasında yedi yeni özel cam açılır. Bölüm istatistikleri yalnızca cihazda tutulur.
TEST butonları yerel onayla çalışır. Reklam SDK’sı ve gerçek reklam yoktur. Test onayları kayıtlı bakiyeyi etkiler. Tur sonu 2× ve sandık 3× çarpanları birbiriyle çarpılmaz. Kart başına ücretsiz test hakkı UTC günü başına Power 3, Income 2, Wings 3’tür.

### Sınırsız kart teklifleri
Kart testlerinin günlük sınırı kaldırıldı. Altın yetersizken her onay bir seviye verir. Kart üst sınırı 100 kalır.

## Cam efektleri (tamamlandı)

Cam kaplamaları mevcut malzemelerde çiziliyor. Kalkan ve darbe için iki nesne yeniden kullanılıyor. Diğer özel camların açılma seviyeleri korundu.

Tur öncesi Boosts menüsü ve bonusları kapsamdan çıkarıldı.

YouTube Playables için ayrı derleme ve SDK bağlantısı eklendi. Yayın için portal erişimi, gerçek SDK doğrulaması ve inceleme gerekiyor.

Her yayın hedefi ödüllü reklamları kendi PlatformAdapter uygulamasıyla yönetir. Test ödülleri yalnızca web demosunda sunulur.

maraplaygames açılışı sayfa yüklemesinde bir kez gösterilir. Azaltılmış hareket seçeneğinde bekleme yoktur.
