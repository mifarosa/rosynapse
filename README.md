# RoSynapse

Tek dokunuşlu zincirleme reaksiyon bulmaca oyunu. React Native, Expo SDK 58 ve TypeScript ile yazıldı. iOS ve Android'de, yalnızca dikey modda çalışır.

Oyun içinde hiçbir harici görsel, font veya ses dosyası kullanılmaz (yalnızca mağaza için gereken uygulama ikonu ve açılış görseli `assets/` altındadır):

- **Grafikler:** `View`, `Animated` ve `react-native-svg` ile çizilir.
- **Titreşimler:** `expo-haptics` ile verilir.
- **Sesler:** Bellek içinde üretilen base64 WAV verisi `expo-audio` ile çalınır.

## Çalıştırma

```bash
npm install
```

```bash
npx expo start
```

Expo Go uygulamasıyla QR kodunu okutun ya da emülatör/simülatör için `a` / `i` tuşuna basın.

Expo Go'da oyun tamamen çalışır ama **reklamlar görünmez** (AdMob'un yerel modülü Expo Go'da yok). Reklamları denemek için bir geliştirme derlemesi gerekir:

```bash
eas build --platform ios --profile development
```

## Reklamlar (iOS / Android)

`react-native-google-mobile-ads` (AdMob) kullanılır. Reklamlar oyunu bölmez:

| Yerleşim | Ne zaman |
| --- | --- |
| Ödüllü reklam | Oyuncu **İPUCU ▶**'ya basarsa; izlerse ilk doğru hamle parlar |
| Geçiş reklamı | 4. bölümden sonra, en fazla her 3 bölümde bir ve en az 2 dakika arayla, yalnızca **SONRAKİ**'ye basınca |
| Banner | Sadece bölüm seçme ekranının altında; oyun ekranında hiç yok |

Açılışta önce Google'ın onay formu (GDPR/UMP), sonra iOS'ta Apple'ın izleme izni (ATT) sorulur. Gerekiyorsa ana menüde **GİZLİLİK TERCİHLERİ** bağlantısı çıkar.

**Yayına almadan önce gerçek kimlikleri girin.** Şu an Google'ın resmi test kimlikleri kullanılıyor:

1. https://apps.admob.com adresinde iOS ve Android için iki uygulama oluşturun.
2. Uygulama kimliklerini (`ca-app-pub-…~…`) `app.json` içinde `react-native-google-mobile-ads` eklentisinin `iosAppId` / `androidAppId` alanlarına yazın.
3. Banner, geçiş ve ödüllü reklam birimi kimliklerini (`ca-app-pub-…/…`) `src/ads/adConfig.ts` dosyasına yazın. Geliştirme derlemelerinde (`__DEV__`) her zaman test reklamları gösterilir.
4. AdMob'da "Privacy & messaging" altından GDPR mesajını yayınlayın.
5. App Store Connect'teki gizlilik etiketlerinde (App Privacy) reklam amaçlı "Identifiers / Device ID", "Usage Data" ve "Diagnostics" verilerini beyan edin. Google Play'de de Data safety formunu doldurun.

## PWA (reklamsız web sürümü)

Web derlemesi `src/ads/index.tsx` dosyasını kullanır; bu dosyada hiç reklam kodu yoktur. Paket, AdMob kütüphanesini içermez.

```bash
npm run build:pwa
```

Bu komut `dist-pwa/` klasörünü üretir:

- `index.html`, oyun paketi (`app/`) ve ikonlar (`icons/`)
- `manifest.webmanifest`: ana ekrana eklenince tam ekran, dikey, RoSynapse ikonuyla açılır
- `sw.js`: tüm dosyaları önbelleğe alan servis çalışanı, böylece oyun çevrimdışı da açılır

Tüm yollar görelidir. `dist-pwa/` **içeriğini** sitenizin herhangi bir klasörüne yükleyin (örneğin `https://siteniz.com/rosynapse/`). Kurulum ve çevrimdışı çalışma için site **HTTPS** olmalıdır. Her yeni derlemede önbellek sürümü değişir; oyuncular bir sonraki açılışta güncel sürümü alır.

Yerelde denemek için:

```bash
npx serve dist-pwa
```

Geliştirme sırasında `npm run web` ile tarayıcıda canlı çalıştırabilirsiniz.

## TestFlight'a yükleme

Derleme Expo'nun bulut sunucularında (EAS) yapılır, Mac gerekmez. Gerekenler:

- Apple Developer Program üyeliği.
- Ücretsiz bir Expo hesabı: https://expo.dev/signup

1. EAS komut satırı aracını kur ve giriş yap:
   ```bash
   npm install -g eas-cli
   ```
   ```bash
   eas login
   ```
2. Projeyi Expo hesabına bağla. Bu komut `app.json` dosyasına `projectId` ekler; değişikliği commit'le:
   ```bash
   eas init
   ```
3. iOS derlemesini başlat ve bittiğinde otomatik olarak TestFlight'a gönder:
   ```bash
   eas build --platform ios --profile production --auto-submit
   ```
   İlk seferde Apple ID ile giriş istenir. EAS sertifikaları ve provisioning profilini kendisi oluşturur, App Store Connect'te uygulama kaydı yoksa onu da açar.
4. Derleme Apple'ın işlemesinden geçince (genelde 10–30 dakika) App Store Connect → TestFlight sekmesinde görünür. Kendini dahili test kullanıcısı olarak ekleyip iPhone'daki TestFlight uygulamasından kur.

### GitHub Actions ile otomatik gönderim

`.github/workflows/testflight.yml` kontrolleri (tip kontrolü, testler, bölüm doğrulama) çalıştırır, sonra iOS derlemesini EAS'ta başlatıp TestFlight'a gönderir. GitHub'daki **Actions → iOS TestFlight → Run workflow** ile ya da `v1.0.1` gibi bir etiket (tag) göndererek tetiklenir. Önce şunlar gerekir:

1. Yukarıdaki 1–3. adımları bir kez elle yap: `eas init` (ve `app.json`'daki `projectId` değişikliğini commit'le) ve ilk `eas build ... --auto-submit` (Apple girişi ve sertifikalar ilk seferde etkileşimli kurulur; otomasyon bunları EAS'tan okur).
2. https://expo.dev/accounts/[hesabın]/settings/access-tokens adresinden bir erişim anahtarı (access token) oluştur.
3. GitHub'da **Settings → Secrets and variables → Actions** altına `EXPO_TOKEN` adıyla ekle.

Derleme EAS'ta sürer; akış kuyruğa atıp biter. İlerlemeyi expo.dev'de ve App Store Connect → TestFlight'ta izlersin.

Notlar:

- Paket kimliği `com.rosynapse.game`. Apple'da bu kimlik başkasına aitse `app.json` içinde `ios.bundleIdentifier` değerini değiştir (örneğin `com.adin.rosynapse`).
- Derleme numarası her üretim derlemesinde EAS tarafından otomatik artırılır (`eas.json` → `autoIncrement`).
- `ios.config.usesNonExemptEncryption: false` ayarı sayesinde ihracat uyumluluğu sorusu sorulmaz.
- Uygulama ikonu `assets/icon.svg` kaynağından üretildi; `assets/icon.png` alfa kanalı olmayan 1024×1024 bir görseldir.

## Kurallar

- **Yönlü sinaps** (tek, çift, 4 yönlü): Dokunulduğunda ya da bir ışın çarptığında patlar. Oklarının yönüne enerji ışını gönderir.
- **Dönen sinaps** (kesik halkalı, mercan): İlk ışında 90° saat yönünde döner, ikinci ışında patlar. Doğrudan dokunulursa o anki yönüyle patlar.
- **Ayna** (`/`, `\`): Işını 90° saptırır. Patlatılması gerekmez; tahta temizlenince parçalanır.
- **Prizma** (`*`, lila elmas): Işını ikiye böler; iki parça gelen ışına dik iki yönde devam eder. Her kol ayrı çarpar, bu yüzden aynı ışının iki kolu bir dönen sinapsı tek dalgada hem döndürüp hem patlatabilir. Bir kol, aynı ışının daha önce geçtiği bir yola girerse orada söner. Patlatılması gerekmez.
- Patlayan sinapsın hücresi boşalır ve ışınlar artık oradan geçer.
- Zincir her 220 ms'de bir dalga ilerler.
- Sınırlı tetikleme hakkıyla (1 veya 2) tüm sinapsları patlatınca bölüm geçilir.

## Bölüm doğrulama

250 bölümün hepsi çözücüyle doğrulanır. Her bölüm tetikleme sınırı içinde çözülebilir ve bu sınır gereken en az dokunuş sayısına eşittir. Kayıtlı çözüm tahtayı temizler ve hiçbir ışın sonsuz döngüye girmez.

Çözücü (`findMinTaps`) aynı konuma farklı sırayla varan dokunuşları birleştirir; bu yüzden 9×9 tahtada 5 dokunuşluk bir bölüm bile kanıtlanabilir. Küçük tahtalar ayrıca tüm dokunuş dizilerini deneyen kaba kuvvet çözücüyle (`solveBoard`) çapraz kontrol edilir. 9×9 ve 5 dokunuşlu bölümlerin kanıtı birkaç saniye sürer; tüm doğrulama yaklaşık bir buçuk dakikadır.

Betik yalnızca hataları ve bir özet yazar; her bölüm için bir satır görmek için `npm run verify-levels -- --verbose`.

```bash
npm run verify-levels
```

## Bölümler

250 bölüm, 10 bölümde (chapter) toplanır; her bölüm 25 seviyedir ve sonuncusu o bölümün finalidir (seçim ekranında tam genişlikte gösterilir).

- **1–75:** Elle ayarlanmış öğretici ve ilk üç bölüm (`src/data/levels.ts`). Prizma 61. seviyede tanıtılır.
- **76–200:** Üretilmiş bölümler (`src/data/generatedLevels.ts`). Bir arama betiği gerçek oyun motoruyla tahtaları puanlayarak üretti. Zorluk bölümden bölüme artar (22 sinapstan finalde 28'e); her bölümde araya kolay "nefes" seviyeleri ve sonda zor bir final konur. Elenen adaylar: birden fazla kazanan sırası olanlar, çözümde kullanılmayan ayna ya da prizması olanlar, dönen sinapsı doğrudan dokunuşla patlatanlar ve başka bir bölümün döndürülmüş ya da yansıtılmış kopyası olanlar.
- Üretilmiş bölümlerin başlığı bölüm adı ve sırasıdır; ipucu tahtanın gerçek içeriğinden (sinaps, ayna, prizma, dönen sinaps sayısı) üretilir (`src/data/levelText.ts`).
- **201–250:** Büyük tahtalar (`src/data/generatedLevels.ts`). 9. bölüm 8×8 tahtada 3–4 dokunuş, 10. bölüm 9×9 tahtada 3–5 dokunuş içerir. Bu bölümler başka bir arama betiğiyle bulundu (ışın araması ile aday bulur, kesin kanıtı yalnızca finalistlere uygular). Eski bölümlerden farklı olarak kazanan dokunuş sırasının tek olması şartı aranmadı: yalnızca dokunuş sınırının gereken en az sayıya eşit olduğu kanıtlandı.
- Tahta en fazla 9×9, tetikleme hakkı en fazla 5'tir. 9×9'da hücreler küçük telefonlarda yaklaşık 35–39 punto olur; oyun ekranı bu yüzden büyük tahtalarda çerçeveyi inceltir.

## Testler

Oyun motorunun ve bölüm verisinin birim testleri Node'un yerleşik test koşucusuyla (`node:test` + `tsx`) çalışır, ek bir test kütüphanesi gerekmez:

```bash
npm test
```

Testler `src/**/*.test.ts` dosyalarındadır. Uygulama bu dosyaları içe aktarmadığı için Metro onları pakete eklemez.

## Klasör yapısı

```
App.tsx                     ekran yönetimi, kayıt ve ayar yükleme
src/types/                  ortak tipler
src/engine/gameEngine.ts    saf oyun motoru (ışın izleme, dalgalar, çözücü)
src/engine/*.test.ts        motor birim testleri
src/data/levels.ts          elle yazılmış 75 bölüm + üretilmişlerin birleştirilmesi
src/data/generatedLevels.ts üretilmiş bölümler 76-250 (sıkıştırılmış biçim)
src/data/chapters.ts        bölüm (chapter) adları ve yardımcıları
src/data/levelText.ts       üretilmiş bölümlerin başlık ve ipucu metinleri
src/data/*.test.ts          bölüm verisi testleri
src/utils/levelList.ts      bölüm seçim listesinin düzeni (saf mantık)
src/screens/                HomeScreen, LevelSelectScreen, GameScreen
src/components/             logo, düğümler, efektler, butonlar, arka plan
src/utils/sound.ts          bellek içi WAV üretimi + expo-audio
src/utils/haptics.ts        artan şiddetli titreşimler
src/utils/storage.ts        AsyncStorage ile ilerleme ve ayar kaydı
src/utils/layout.ts         masaüstü tarayıcıda telefon genişliğinde sahne
src/ads/index.native.tsx    AdMob: onay, ATT, banner, geçiş ve ödüllü reklam
src/ads/index.tsx           web için reklamsız boş uygulama
src/ads/adConfig.ts         reklam birimi kimlikleri ve sıklık ayarları
web/icons/                  PWA ikonları
scripts/build-pwa.mjs       reklamsız PWA derleme betiği
scripts/verify-levels.ts    bölüm doğrulama betiği
```

> Not: `expo-av`, Expo SDK 54'ten sonra kaldırıldı. Güncel Expo Go'da çalışması için resmi halefi `expo-audio` kullanılıyor. Bu modül `data:audio/wav;base64,...` URI'larını iOS'ta ve Android'de doğrudan oynatabiliyor.
