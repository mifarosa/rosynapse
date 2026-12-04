# RoSynapse

Tek dokunuşlu zincirleme reaksiyon bulmaca oyunu. React Native, Expo SDK 58 ve TypeScript ile yazıldı. iOS ve Android'de, yalnızca dikey modda çalışır.

Projede hiçbir harici görsel, font veya ses dosyası yoktur:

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

## Kurallar

- **Yönlü sinaps** (tek, çift, 4 yönlü): Dokunulduğunda ya da bir ışın çarptığında patlar. Oklarının yönüne enerji ışını gönderir.
- **Dönen sinaps** (kesik halkalı, mercan): İlk ışında 90° saat yönünde döner, ikinci ışında patlar. Doğrudan dokunulursa o anki yönüyle patlar.
- **Ayna** (`/`, `\`): Işını 90° saptırır. Patlatılması gerekmez; tahta temizlenince parçalanır.
- Patlayan sinapsın hücresi boşalır ve ışınlar artık oradan geçer.
- Zincir her 220 ms'de bir dalga ilerler.
- Sınırlı tetikleme hakkıyla (1 veya 2) tüm sinapsları patlatınca bölüm geçilir.

## Bölüm doğrulama

15 bölümün hepsi kaba kuvvet çözücüyle doğrulanır. Her bölüm tetikleme sınırı içinde çözülebilir ve bu sınır gereken en az dokunuş sayısına eşittir. Kayıtlı çözüm tahtayı temizler ve hiçbir ışın sonsuz döngüye girmez.

```bash
npm run verify-levels
```

## Klasör yapısı

```
App.tsx                     ekran yönetimi, kayıt ve ayar yükleme
src/types/                  ortak tipler
src/engine/gameEngine.ts    saf oyun motoru (ışın izleme, dalgalar, çözücü)
src/data/levels.ts          15 bölüm
src/screens/                HomeScreen, LevelSelectScreen, GameScreen
src/components/             logo, düğümler, efektler, butonlar, arka plan
src/utils/sound.ts          bellek içi WAV üretimi + expo-audio
src/utils/haptics.ts        artan şiddetli titreşimler
src/utils/storage.ts        AsyncStorage ile ilerleme ve ayar kaydı
scripts/verify-levels.ts    bölüm doğrulama betiği
```

> Not: `expo-av`, Expo SDK 54'ten sonra kaldırıldı. Güncel Expo Go'da çalışması için resmi halefi `expo-audio` kullanılıyor. Bu modül `data:audio/wav;base64,...` URI'larını iOS'ta ve Android'de doğrudan oynatabiliyor.
