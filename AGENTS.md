# Hammer Fall geliştirme kuralları

Ana kaynak HAMMER_FALL_GAME_DESIGN.md dosyasının tamamıdır. Önemli tasarım kararlarını kullanıcıyla Türkçe görüş. Teknik ayrıntıları bağımsız çöz. Kullanıcı onayı olmadan yayın, hesap açılışı veya ücretli hizmet kullanma.

- TypeScript strict kullan. Oyun hesabını src/core altında saf tut. Denge değerlerini src/config altında tut. Tur başında startStrike ile tek kritik kontrolü yap. Lanes.ts ile aynı kayıt için aynı kavanoz dağılımını üret. Vurulan kavanozları resolvePath üzerinden değerlendir. Geçici hasar, şarj ve kalkan etkilerini sonraki tura taşıma.
- Kullanıcının üç şerit, takla, evrim, özel kavanozlar ve metre cinsinden rekor revizyonları için IMPLEMENTATION_PLAN.md içindeki oynanış ekini uygula. Ekranın piksel ölçüsü kayıtlı mesafeyi etkilememeli.
- Her kart için kendi seviyesinden upgradeStep ile 1–5 arası doluluk hesapla. Yalnızca güç seviyesinin beşin katlarına gelmesi çekiç modelini değiştirir. İlk evrim seviye 5'tedir.
- Koleksiyonun kilitlerini tierIndex ve unlockLevel üzerinden hesapla. Çekiç modellerini ya da sırasını değiştirince Vite geliştirme sunucusunda /tools/hammer-atlas.html sayfasından görseli yeniden üret ve src/ui/hammers.webp dosyasını güncelle.
- Cam malzemelerini gerçek WebGL çizimiyle doğrula. Derleme kontrolüne ek olarak tarayıcı konsolunda gölgelendirici hatalarını kontrol et. Arka planı dünya numarasından üret ve aynı dünyaya dönünce aynı sahneyi göster.
- Gökyüzü ve bulut katmanlarını yalnızca dünya, ekran ölçüsü veya grafik ayarı değiştiğinde yeniden oluştur. Kaydırmayı mevcut sahne döngüsünden yönet. Dolu camların üstüne yıldız veya rozet yerleştirme. Kontrol noktası kapsülünü camların arasında tut.
- Son camı kırmak ile platforma ulaşmayı ayır. Başarılı turu Landing.sample ilk kez impact verdiğinde kaydet. Son düşüşü rekor metrelerine ekleme. Başarısız turda sonuç yalnızca bir kez işlenir.
- Dayanıklılık için resistanceAt ve sıra arası saniye için flightTime kullan. Camın altındaki işareti güç ve kalkan değiştikçe güncelle. İlk dünyayı başlangıç çekiciyle her rotada bitirebilmeyi test et.
- Bölüm kartlarını paintPreview ile oluştur. Önizlemeler aktif oyunun katmanlarını değiştirmemeli. Menü kapandığında gözlemci, bekleyen çizimler ve küçük tuvaller temizlenmeli.
- Dünya sayısı ve dayanıklılık eğrisi için balance.campaign kullan. Dünya, fiyat veya üst sınır değişikliklerinde eski kayıtları, 100 dünyada reklamsız erişimi ve en yüksek seviyedeki kartları test et.
- Tüm kavanoz türlerinde aynı dikdörtgen cam geometrisini paylaş. Efektleri kırılan kavanozun türüne ve tur hesabındaki kalkan sonucuna bağla. Çizilen jeton sayısı ödülü belirlemez.
- Tek animasyon döngüsü kullan. Piksel oranını ve efekt sayısını sınırla. Görünmez sekmede zamanı durdur. Yeni nesneler eklerken tekrar kullanım ve kaynak temizliğini kontrol et.
- Arayüz metinlerini src/i18n altında tut. Dokunma, fare, klavye, dar ekran ve azaltılmış hareketi kontrol et.
- Tamamlanan turu tek kayıtla işle. Reklam erişimi yokken oyun çalışmalı. Gerçek para işlemleri kapsam dışıdır.
- Bağımsız görevlerde dosya sahipliğini belirle. Ajanlar kendi modüllerini test eder, koordinatör entegrasyonu doğrular.
- Her aşamada npm test ve npm run build çalıştır. npm run preview ile üretim çıktısını kontrol et. Değişiklikleri, test kanıtlarını ve eksikleri PROGRESS.md içine işle. Kapsam değişirse IMPLEMENTATION_PLAN.md dosyasını güncelle.
- Doğrulanmış geliştirme ortamı Node 22.19.0 ve npm 10.9.3. Temiz kurulumda npm ci kullan. Testlerin doğrudan yüklediği saf TypeScript modüllerinde dosya uzantılarını koru.
