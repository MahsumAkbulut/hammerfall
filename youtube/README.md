# Hammer Fall · YouTube Playables

Bu bir test adayıdır. YouTube üzerinden yayın veya onay alınmadı.

## Başvuru için İngilizce metin

**Hammer Fall** · Arcade · Single player · English

Steer a winged hammer through 100 levels of floating glass. Switch lanes to smash treasure, grab shields and dodge red traps. Spend your coins on power, income and wings. Can you reach the final platform?

**Controls** — Tap either side, swipe, or use A/D or the arrow keys to switch lanes.

## Dosyalar ve kontrol

- Playables.zip oyun paketidir. Kökünde index.html bulunur. Üretmek için Node 22.19+, npm ve zip ile proje kökünde `npm ci` ve `npm run build:youtube` çalıştır.
- Icon.png kare ikon, Hammer-Fall.png yatay tanıtım, Logo.png başlık görselidir. Portalın güncel ölçü ve boyut koşullarını yüklemeden önce karşılaştır.
- [Geliştirici sayfası](https://developers.google.com/youtube/gaming/playables) üzerinden hesap erişimini kontrol et. Erişim talebinde oynanabilir örnek istenirse [web demosunu](https://mahsumakbulut.github.io/hammerfall/) paylaş. Web demosunda test ödülleri var. YouTube paketi yalnızca SDK ödüllü reklam işlevini sunuyorsa reklam seçeneklerini gösterir. Test ödülü vermez.
- Portal izin veriyorsa oyun paketini test alanına yükle. Gerçek SDK ile ilk açılışı, ses kapatmayı, duraklatmayı, ikinci açılışta kayıtların geri gelmesini, dokunmatik ve klavye kontrollerini doğrula.
- Ses ve görsel haklarını, içerik beyanlarını ve platform koşullarını kontrol et. Doğrulama hatalarını giderdikten sonra incelemeye gönder.

## Ödüllü reklamlar

YouTube sürümünde ytgame.ads.requestRewardedAd çağrısına upgrade-power, upgrade-income, upgrade-wings, double, chest veya revive gönderilir. Yalnızca true ödül verir. Portalda hesap iznini, kimlikleri ve dönüş biçimini gerçek SDK ile doğrula. İptal, bağlantı hatası ve reklamsız oturumlarda oyun ödülsüz devam eder.
