import type { LevelDef } from '../types';
import { FIRST_GENERATED_ID, GENERATED_ENTRIES } from './generatedLevels';
import { describeGeneratedLevel } from './levelText';

/**
 * RoSynapse levels.
 *
 * Layout tokens (see LevelDef.layout):
 *   .  empty      ^ > v <  emitter arrows (combine for doubles)      +  4-way emitter
 *   r? rotating synapse (e.g. r>, r^v)                              /  \  mirrors
 *   *  prism (splits a beam into the two perpendicular directions)
 *
 * Every level was checked with the exhaustive solver in src/engine/gameEngine.ts
 * (run `npm run verify-levels`): it is solvable within its tap limit, the stored
 * solution clears the board and no beam of the solution ever loops forever.
 * The tap limit always equals the minimum number of taps required.
 */
/** Hand-tuned levels 1-75: the tutorial and the first three chapters. */
export const HAND_LEVELS: LevelDef[] = [
  {
    id: 1,
    title: 'İlk Kıvılcım',
    hint: 'Bir sinapsa dokun: ok yönünde enerji fırlatır ve vurduğu sinapsı da patlatır. Hepsini tek dokunuşla patlat!',
    taps: 1,
    layout: String.raw`
      .  .  .  .  <
      >  .  .  v  .
      .  .  .  .  .
      .  .  .  >  ^
      .  .  .  .  .
    `,
    solution: [[1, 0]],
  },
  {
    id: 2,
    title: 'Geri İzle',
    hint: 'Zincirin başı her zaman kenarda değildir. Okları tersten takip et: hiçbir okun göstermediği sinaps nerede?',
    taps: 1,
    layout: String.raw`
      v  .  <  .  .
      .  .  .  .  .
      .  .  ^  .  v
      .  .  .  .  .
      >  .  .  .  ^
    `,
    solution: [[2, 2]],
  },
  {
    id: 3,
    title: 'Çatallanma',
    hint: 'Çift oklu sinaps enerjiyi iki yöne birden gönderir. Zincir ikiye bölünür!',
    taps: 1,
    layout: String.raw`
      v  .  <>  .  v
      .  .  .   .  .
      .  .  ^   .  .
      .  .  .   .  .
      >  .  .   .  <
    `,
    solution: [[2, 2]],
  },
  {
    id: 4,
    title: 'Dört Rüzgâr',
    hint: 'Dört yönlü sinaps her yöne ışın saçar. Ama tek başına her şeye yetişebilir mi?',
    taps: 1,
    layout: String.raw`
      >  .  v  .  .
      .  .  .  .  .
      v  .  +  .  ^
      .  .  .  .  .
      >  .  v  .  <
    `,
    solution: [[0, 0]],
  },
  {
    id: 5,
    title: 'İlk Ayna',
    hint: 'Aynalar ışını 90° saptırır. Aynaların patlaması gerekmez; onlar yalnızca yolu çizer.',
    taps: 1,
    layout: String.raw`
      /  .  .  .  \
      .  .  .  .  .
      ^  .  v  .  <
      .  .  .  .  .
      .  .  >  .  .
    `,
    solution: [[2, 0]],
  },
  {
    id: 6,
    title: 'Ayna Koridoru',
    hint: 'Patlayan sinapsın hücresi boşalır; ışınlar artık oradan geçip ötesine ulaşır.',
    taps: 1,
    layout: String.raw`
      .   .   .  /  v<
      .   .   .  .  v
      /   ^<  .  <  /
      ^v  .   .  ^  .
      .   .   .  .  .
    `,
    solution: [[1, 4]],
  },
  {
    id: 7,
    title: 'Dönen Sinaps',
    hint: 'Halkalı sinaps ilk ışında 90° saat yönünde döner, ikinci ışında patlar. Doğrudan dokunursan olduğu gibi patlar.',
    taps: 1,
    layout: String.raw`
      .   .  .   .  .
      .   .  .   .  .
      >v  .  r^  .  ^
      .   .  .   .  .
      >   .  ^   .  .
    `,
    solution: [[2, 0]],
  },
  {
    id: 8,
    title: 'Çift Darbe',
    hint: 'İki dönen sinaps, iki ayrı darbe. Hangisi önce döner, hangisi nereye bakar?',
    taps: 1,
    layout: String.raw`
      .   .    .  .  .
      <>  r<>  .  \  .
      .   .    .  .  .
      ^>  v<   .  ^  .
      v   r^v  .  .  .
    `,
    solution: [[3, 1]],
  },
  {
    id: 9,
    title: 'İki Kıvılcım',
    hint: 'Bu bölümde 2 tetikleme hakkın var. İlk zincir bittikten sonra ikinci kıvılcımı ateşle.',
    taps: 2,
    layout: String.raw`
      .   .  .  ^   .   .
      /   .  >  .   v   .
      ^   .  .  .   .   .
      ^>  .  .  .   .   .
      +   .  \  .   ^>  .
      v   .  >  .   .   .
    `,
    solution: [
      [0, 3],
      [4, 0],
    ],
  },
  {
    id: 10,
    title: 'Hafıza',
    hint: 'Dönmüş bir sinaps ikinci tetiklemede de dönmüş kalır. Sıralama her şeydir.',
    taps: 2,
    layout: String.raw`
      >v  r>  .  +    .   .
      /   +   .  .    <>  .
      ^   ^   .  .    .   .
      .   .   .  .    .   .
      .   \   .  r>v  .   .
      .   .   .  .    ^   <
    `,
    solution: [
      [5, 5],
      [0, 0],
    ],
  },
  {
    id: 11,
    title: 'Kristal Oda',
    hint: 'Aynalar, dönen sinapslar ve dört yönlü patlamalar bir arada. Işınların yolunu kafanda çiz.',
    taps: 1,
    layout: String.raw`
      .  .   .  .    .   .
      .  /   .  v    .   \
      .  .   .  .    .   .
      +  ^v  .  >    v   .
      .  .   .  r^v  ^<  .
      .  \   .  +    ^<  .
    `,
    solution: [[3, 0]],
  },
  {
    id: 12,
    title: 'Sinaps Ağı',
    hint: 'Kalabalık bir ağ, tek bir doğru başlangıç. Sabırla izle.',
    taps: 1,
    layout: String.raw`
      .   .   .  .  .  .
      .   .   .  \  .  .
      r>  >v  .  +  +  v
      <   .   .  ^  ^  .
      .   .   .  .  .  /
      .   >   .  .  .  \
    `,
    solution: [[2, 1]],
  },
  {
    id: 13,
    title: 'Yankı',
    hint: 'İki tetikleme, iki dönen sinaps ve dört ayna. Her iki zincir de birbirine yol açmalı.',
    taps: 2,
    layout: String.raw`
      .    .  v  <  >  .
      +    +  .  \  .  .
      .    .  .  .  .  .
      r^v  .  .  \  .  +
      .    .  /  v  ^  +
      r<>  .  .  .  <  /
    `,
    solution: [
      [0, 3],
      [4, 5],
    ],
  },
  {
    id: 14,
    title: 'Gül Labirenti',
    hint: 'On iki sinaps, tek kıvılcım. Patlamaların açtığı boşluklar yeni yollar yaratır.',
    taps: 1,
    layout: String.raw`
      .    .  .   .   +  .
      ^    +  >v  ^>  .  .
      .    +  .   .   v  .
      r<>  .  <   .   +  .
      \    .  /   .   /  .
      <    .  rv  .   .  .
    `,
    solution: [[1, 1]],
  },
  {
    id: 15,
    title: 'Gül Çekirdeği',
    hint: 'Altı sıranın ustalık sınavı. Tek dokunuş, kusursuz bir zincir; ardından tahta büyüyor.',
    taps: 1,
    layout: String.raw`
      .  v   r>v  .  v<  .
      .  ^v  ^>   .  v<  v
      .  \   r>v  .  .   .
      .  .   .    .  .   \
      .  v   +    v  .   .
      /  .   v<   .  .   .
    `,
    solution: [[0, 4]],
  },
  {
    id: 16,
    title: 'Kırılma',
    hint: 'Beş ayna, on dört sinaps. Işının her kırılışı yeni bir hedefe yol açar; tek dokunuşla hepsini yak.',
    taps: 1,
    layout: String.raw`
      /   .   .  +   ^v  .
      v<  <   /  <>  /   .
      .   v   .  <   .   .
      ^   v<  .  .   .   .
      ^   ^>  \  .   r>  .
      ^>  \   .  .   ^   .
    `,
    solution: [[2, 3]],
  },
  {
    id: 17,
    title: 'Çark',
    hint: 'İlk zincir dönen sinapsların çoğunu yalnızca çevirir. İkinci kıvılcımı onları yeniden vuracak yere sakla.',
    taps: 2,
    layout: String.raw`
      +   .  r>v  .   .  .
      /   >  +    .   .  .
      ^>  .  .    r^  .  .
      r<  .  ^    +   /  .
      .   .  .    >   .  .
      .   >  >    >v  +  \
    `,
    solution: [
      [2, 0],
      [3, 3],
    ],
  },
  {
    id: 18,
    title: 'Genişleyen Ağ',
    hint: 'Tahta yedi sıraya çıktı. Zincirin başını bulmak için okları tersten izle; tuzak başlangıçlar çok.',
    taps: 1,
    layout: String.raw`
      .    >    .   .   .   v  .
      .    r>v  ^<  .   /   .  .
      /    v<   .   .   +   .  /
      ^><  ^    .   ^<  v<  .  >
      \    +    ^>  .   .   .  >v
      .    r<>  .   .   .   .  .
      .    <>   .   .   \   .  .
    `,
    solution: [[3, 4]],
  },
  {
    id: 19,
    title: 'Ayna Sarayı',
    hint: 'Altı ayna ışınları tahtanın dört yanına taşır. İki tetik var, ama sıralama yanlışsa zincir kopar.',
    taps: 2,
    layout: String.raw`
      /  <  ^v  >v  .   ^  >
      .  .  .   .   /   \  .
      .  .  .   .   ^   .  .
      .  .  v<  .   ^v  .  /
      \  .  ^   +   rv  .  >
      .  ^  \   +   .   .  r<>
      .  .  .   .   .   ^  ^<
    `,
    solution: [
      [5, 1],
      [3, 4],
    ],
  },
  {
    id: 20,
    title: 'Üç Kıvılcım',
    hint: 'İlk kez üç tetikleme hakkın var. Her zincir bir sonrakine yol açmalı; yalnızca tek bir doğru sıra var.',
    taps: 3,
    layout: String.raw`
      .   .  /  .    .   .   >v
      .   >  /  rv<  <   .   <
      >v  .  >  .    .   v   .
      /   .  .  <>   .   >   .
      .   .  .  r<>  v<  r<  ^
      .   .  .  .    ^   .   <
      .   .  .  \    +   /   .
    `,
    solution: [
      [4, 6],
      [1, 1],
      [2, 0],
    ],
  },
  {
    id: 21,
    title: 'Gül Ağı',
    hint: 'İlk perdenin finali. On dokuz sinaps, tek dokunuş, kusursuz bir zincir.',
    taps: 1,
    layout: String.raw`
      <   .  ^   .    .   >v  v
      \   .  v<  r^>  .   .   +
      /   .  .   ^v   .   ^   .
      ^v  .  .   .    .   .   .
      /   .  .   ^    ^v  ^   .
      .   .  .   rv   .   /   r>v
      \   .  +   .    <   <   v
    `,
    solution: [[3, 0]],
  },
  {
    id: 22,
    title: 'Ayna Dansı',
    hint: 'Altı ayna, hiç dönen sinaps yok. Işını aynadan aynaya izle; tek dokunuş yeter.',
    taps: 1,
    layout: String.raw`
      .  .  /  \   .  .
      v  >  ^  <   .  +
      .  >  /  .   .  .
      >  \  +  <>  .  .
      .  \  ^  .   .  \
      .  .  ^  >   .  .
    `,
    solution: [[1, 2]],
  },
  {
    id: 23,
    title: 'Isınma Turu',
    hint: 'İki tetik. İlk kıvılcım küçük bir zincir başlatır; asıl patlama ikinci dokunuşta gelir.',
    taps: 2,
    layout: String.raw`
      r^  \   .  >v   >  .
      .   <   .  .    +  .
      .   +   .  \    <  .
      .   .   .  /    .  .
      >   >   .  ^><  .  r>
      .   ^<  .  v<   .  +
    `,
    solution: [
      [1, 4],
      [2, 1],
    ],
  },
  {
    id: 24,
    title: 'Dönme Dolap',
    hint: 'Dört dönen sinaps tek bir zincirde. Her biri önce döner, sonra yeni yönüyle patlar.',
    taps: 1,
    layout: String.raw`
      .   .   r^<  .   .  r>  .
      .   .   .    v   .  .   .
      .   .   .    .   .  .   .
      ^>  .   .    >v  .  /   .
      .   .   v    +   .  .   +
      ^<  r^  ^    .   .  +   \
      .   .   ^    r^  .  /   +
    `,
    solution: [[5, 0]],
  },
  {
    id: 25,
    title: 'Gecikmeli Ateş',
    hint: 'İlk zincir bir dönen sinapsı yalnızca çevirir. İkinci kıvılcım onu yeni yönüyle patlatmalı.',
    taps: 2,
    layout: String.raw`
      .  >   \    .    .  .   .
      .  .   .    <    .  .   .
      .  \   .    v<   <  .   r>
      >  ^<  .    .    .  ^<  ^
      .  .   .    ^>v  .  .   v
      \  <>  r<>  ^v   .  .   /
      .  ^   ^>   .    .  /   .
    `,
    solution: [
      [2, 4],
      [6, 1],
    ],
  },
  {
    id: 26,
    title: 'Üçlü Düğüm',
    hint: 'Küçük tahta, üç tetik. Her dokunuş bir sonrakine yol açar; doğru sıra tek.',
    taps: 3,
    layout: String.raw`
      ^v  /  .   v  \  .
      <   +  >   .  .  .
      .   .  .   .  .  v
      .   .  v<  .  +  <>
      .   <  v   .  \  .
      <>  /  r^  .  .  <
    `,
    solution: [
      [1, 1],
      [0, 0],
      [2, 5],
    ],
  },
  {
    id: 27,
    title: 'Yedi Ayna',
    hint: 'Yedi ayna, on dört sinaps. Işın tahtayı baştan sona dolaşır; başlangıcı bul.',
    taps: 1,
    layout: String.raw`
      ^v  /   .  .  .  .   \
      r<  .   .  .  .  \   .
      .   .   .  .  >  /   .
      ^>  ^<  .  .  .  \   .
      v   .   .  .  .  .   /
      >   ^<  .  .  <  ^<  v
      <>  .   >  .  ^  .   /
    `,
    solution: [[5, 5]],
  },
  {
    id: 28,
    title: 'Dişli Kutusu',
    hint: 'Dört dönen sinaps ve iki tetik. Büyük zinciri kur, geride kalanları sonra topla.',
    taps: 2,
    layout: String.raw`
      .   .   <    /   <   .  \
      .   v   .    .   .   .  .
      rv  rv  +    <   <>  .  ^
      .   .   r^v  .   .   .  /
      .   ^   .    ^<  .   .  .
      .   >v  .    ^v  .   .  +
      .   .   v    rv  .   .  .
    `,
    solution: [
      [4, 3],
      [1, 1],
    ],
  },
  {
    id: 29,
    title: 'Uzun Yol',
    hint: 'On dokuz sinaps, tek dokunuş. Zincir on iki dalga boyunca hiç kopmamalı.',
    taps: 1,
    layout: String.raw`
      .  /    .    .   +  \   .
      .  /    v    <>  >  .   <
      .  ^>   .    .   .  .   >
      .  .    >v   .   +  v   .
      .  rv<  .    .   .  >   rv
      .  >v   .    .   ^  ^<  v
      .  /    rv<  .   .  .   ^<
    `,
    solution: [[2, 1]],
  },
  {
    id: 30,
    title: 'Üç Adım',
    hint: 'Üç tetik. Dönen sinapslardan biri erken döner ama ancak son kıvılcımda patlar.',
    taps: 3,
    layout: String.raw`
      .  .   .    \  ^v  \   .
      .  .   v    .  r<  .   .
      .  .   .    .  v   v<  ^<
      .  >   v    v  +   ^   .
      +  <>  .    /  .   .   .
      .  .   r^>  .  .   .   .
      .  ^   >    .  \   \   .
    `,
    solution: [
      [2, 6],
      [6, 1],
      [1, 2],
    ],
  },
  {
    id: 31,
    title: 'Aynalı Koridor',
    hint: 'Sekiz ayna! İlk dokunuş küçük bir kapı açar, ikincisi bütün ağı yakar.',
    taps: 2,
    layout: String.raw`
      .   /   /  .   ^  .   .
      .   .   v  /   .  v   .
      .   ^<  .  .   .  /   /
      /   +   v  r<  .  .   .
      .   v   ^  .   .  v   .
      .   >   .  /   /  .   ^
      ^v  >   .  .   +  v<  <>
    `,
    solution: [
      [1, 2],
      [4, 5],
    ],
  },
  {
    id: 32,
    title: 'Yirmi Kıvılcım',
    hint: 'Yirmi sinaps, tek dokunuş, on üç dalgalık bir zincir.',
    taps: 1,
    layout: String.raw`
      .  /   .    \    .  >   .
      .  .   .    .    .  .   >v
      .  .   \    >v   <  .   .
      .  r^  v    ^    .  .   .
      .  ^v  r^v  +    v  <   +
      >  >   /    .    .  ^<  >
      .  .   ^    r>v  /  \   <>
    `,
    solution: [[3, 3]],
  },
  {
    id: 33,
    title: 'Ağır Çark',
    hint: 'Beş dönen sinaps. Biri ilk zincirde yalnızca döner; ikinci kıvılcım onu tamamlar.',
    taps: 2,
    layout: String.raw`
      .    .  \   .  +   .   r>
      r^>  .  v<  <  >v  .   r<
      .    .  .   .  .   .   .
      >v   /  +   .  .   .   <
      .    .  \   .  .   ^<  +
      >    .  .   >  <>  r<  r<
      .    .  /   +  .   .   .
    `,
    solution: [
      [0, 4],
      [6, 3],
    ],
  },
  {
    id: 34,
    title: 'Kırık Prizma',
    hint: 'Altı ayna, üç tetik. Sıra değişirse ışınlar boşa gider.',
    taps: 3,
    layout: String.raw`
      /   <>  .   .  .  .   ^v
      .   v<  +   .  ^  ^   >v
      ^<  .   \   .  >  r^  \
      .   \   .   .  .  .   v
      .   +   .   .  .  ^   >
      ^   .   >   .  .  .   /
      .   .   ^>  .  \  .   .
    `,
    solution: [
      [1, 2],
      [6, 2],
      [4, 1],
    ],
  },
  {
    id: 35,
    title: 'Sabır',
    hint: 'İlk dokunuş yalnızca dört sinaps patlatır. Acele etme: büyük zincir ikinci kıvılcımı bekliyor.',
    taps: 2,
    layout: String.raw`
      <   r>v  >v  .   v   rv  .
      >v  .    ^   .   .   r<  .
      .   ^<   .   <>  ^<  .   ^>
      \   .    >v  .   /   .   .
      .   >v   \   .   v   /   v
      .   .    <   .   .   .   .
      .   \    .   .   ^v  .   <>
    `,
    solution: [
      [4, 6],
      [3, 2],
    ],
  },
  {
    id: 36,
    title: 'Döner Kalp',
    hint: 'Beş dönen sinaps tek zincirde. Her dönüş zincirin yönünü değiştirir.',
    taps: 1,
    layout: String.raw`
      .    +   /    .   .    .  .
      .    v   r^<  .   r>v  .  ^
      /    ^v  .    <>  /    .  .
      ^    .   .    ^   .    .  .
      .    v   +    .   .    >  <
      r<>  +   r>   .   .    .  ^
      \    rv  .    .   .    +  ^
    `,
    solution: [[3, 3]],
  },
  {
    id: 37,
    title: 'Saat Mekanizması',
    hint: 'Üç tetik, dört dönen sinaps. İlk zincirler çarkları kurar, sonrakiler onları çözer.',
    taps: 3,
    layout: String.raw`
      .  .   r^  <   rv  .   .
      .  .   >   .   ^   .   \
      .  .   ^   .   .   .   .
      \  .   .   r<  +   ^   .
      .  >v  >   .   .   /   .
      ^  >   .   .   .   v<  .
      .  .   r^  ^<  .   <>  ^<
    `,
    solution: [
      [3, 4],
      [4, 1],
      [2, 2],
    ],
  },
  {
    id: 38,
    title: 'Ayna Bahçesi',
    hint: 'Yedi ayna ve iki tetik. Büyük zincirden sonra geride kalan küçük düğümü unutma.',
    taps: 2,
    layout: String.raw`
      .   /   >   .  .   ^   \
      >v  .   .   <  .   .   .
      .   .   <>  v  ^   .   >
      /   .   .   .  /   ^v  v
      .   ^v  .   .  r>  rv  >
      .   .   <   +  +   .   .
      .   /   ^   .  \   +   /
    `,
    solution: [
      [2, 3],
      [6, 2],
    ],
  },
  {
    id: 39,
    title: 'Derin Ağ',
    hint: 'Yirmi iki sinaps. Tek dokunuşla başlayan zincir on dört dalga sürer.',
    taps: 1,
    layout: String.raw`
      .  .  v    <   +    .    \
      .  .  .    r>  .    \    /
      .  .  ^    .   rv<  <    .
      .  .  r>v  .   <    +    <
      .  .  ^    <>  .    ^v<  <>
      v  .  \    .   .    r>v  <
      .  .  \    >   +    ^    >
    `,
    solution: [[3, 6]],
  },
  {
    id: 40,
    title: 'Kıvılcım Zinciri',
    hint: 'Üç tetik. İlk iki dokunuş küçüktür ama dönen sinapsları son büyük zincire hazırlar.',
    taps: 3,
    layout: String.raw`
      .   ^<  .  .    .    ^v  .
      .   .   .  +    .    .   /
      .   v   .  /    >    v   r^>
      .   .   v  ^><  .    /   +
      .   \   .  >    r^v  .   .
      +   ^   .  \    .    <>  r<>
      r<  .   .  .    ^    >   /
    `,
    solution: [
      [5, 5],
      [1, 3],
      [6, 5],
    ],
  },
  {
    id: 41,
    title: 'Labirent',
    hint: 'Yedi ayna, dört yönlü dört sinaps. Önce küçük bir zincirle yolu aç.',
    taps: 2,
    layout: String.raw`
      +    ^>  rv  v  .  .   \
      .    .   ^v  >  .  v   ^
      rv<  .   +   /  .  ^>  >
      .    ^   .   .  <  .   .
      +    .   ^   \  ^  .   r^
      /    .   .   +  /  .   .
      .    .   \   .  \  >   .
    `,
    solution: [
      [2, 5],
      [2, 2],
    ],
  },
  {
    id: 42,
    title: 'Sekiz Ayna',
    hint: 'Sekiz ayna, tek dokunuş. Işın on dört dalga boyunca yansıyıp duracak.',
    taps: 1,
    layout: String.raw`
      >   .   .   .  .   /   rv
      .   ^   r^  >  .   +   r<
      .   .   .   .  .   .   /
      \   .   .   .  \   <>  +
      ^>  >v  .   /  v<  .   v<
      .   \   <>  \  v   +   .
      .   .   \   ^  +   .   .
    `,
    solution: [[4, 0]],
  },
  {
    id: 43,
    title: 'Üç Darbe',
    hint: 'Üç tetik, dört dönen sinaps. Sonraki kıvılcımlar, önceki zincirlerin çevirdiklerini patlatır.',
    taps: 3,
    layout: String.raw`
      .   .   rv  <   .  ^   <
      .   .   .   ^v  .  .   <
      .   .   .   .   +  /   .
      .   .   r>  .   .  >   ^
      rv  .   v<  .   <  ^<  .
      >v  r^  /   ^v  .  .   .
      ^   +   .   .   .  .   /
    `,
    solution: [
      [2, 4],
      [4, 5],
      [6, 1],
    ],
  },
  {
    id: 44,
    title: 'Yedi Çark',
    hint: 'Yedi dönen sinaps! Önce küçük bir zincir, ardından büyük bir dönüş fırtınası.',
    taps: 2,
    layout: String.raw`
      r>   .  r^   v<  .   \   .
      .    .  r<>  /   .   ^<  .
      r<>  .  v    .   <>  <   /
      .    .  .    >   ^   ^>  .
      .    .  +    .   v   ^>  r<
      \    .  r^v  r<  .   .   ^
      .    +  .    .   ^>  .   .
    `,
    solution: [
      [6, 1],
      [1, 5],
    ],
  },
  {
    id: 45,
    title: 'Yıldız Haritası',
    hint: 'Yirmi üç sinaps, yedi ayna, tek dokunuş. Zincirin başını bulmak için okları tersten izle.',
    taps: 1,
    layout: String.raw`
      .    <  ^   <   +  .    +
      .    .  \   .   /  r>v  ^v
      \    >  v   <   +  .    ^
      .    .  .   .   .  \    .
      v    .  r>  ^<  ^  ^>v  .
      r<>  +  <   \   .  /    .
      ^    v  .   r<  /  .    .
    `,
    solution: [[4, 5]],
  },
  {
    id: 46,
    title: 'Ayna Üçlemesi',
    hint: 'Üç tetik, altı ayna. Ortadaki kıvılcım en büyük zinciri başlatır.',
    taps: 3,
    layout: String.raw`
      .   .   ^   ^>  v   .   .
      .   .   v<  .   ^v  <>  .
      v   \   >   .   \   .   .
      .   +   .   .   >   \   .
      \   \   ^   /   .   <   v
      r>  ^<  .   +   .   <   .
      .   r>  .   v<  .   .   .
    `,
    solution: [
      [0, 3],
      [1, 5],
      [3, 1],
    ],
  },
  {
    id: 47,
    title: 'Fırtına Öncesi',
    hint: 'Beş dönen sinaps, iki tetik. Büyük zincirin geride bıraktıklarını iyi hesapla.',
    taps: 2,
    layout: String.raw`
      \    <   .  ^v   .  <>  v
      r^v  >   .  >v   .  .   rv
      \    ^   .  .    \  <   .
      .    +   .  r^>  .  .   r>
      .    <>  .  .    .  .   .
      .    .   .  \    +  ^<  ^v<
      >    .   .  .    >  /   r<
    `,
    solution: [
      [3, 1],
      [6, 0],
    ],
  },
  {
    id: 48,
    title: 'Ters Akış',
    hint: 'Üç tetik. Büyük zincir ortadaki kıvılcımla gelir; bir dönen sinaps ondan önce çevrilmeli.',
    taps: 3,
    layout: String.raw`
      <  .  v   <   r>v  .   v<
      .  .  \   .   .    .   .
      v  \  ^v  ^>  /    .   .
      .  ^  .   >   .    v   .
      .  \  >   <>  v<   >   .
      .  .  .   .   .    >v  .
      >  .  r^  .   >v<  .   r<>
    `,
    solution: [
      [2, 3],
      [4, 3],
      [3, 3],
    ],
  },
  {
    id: 49,
    title: 'Altı Çark',
    hint: 'Altı dönen sinaps, yirmi üç sinaps, tek dokunuş. Bir dalgada beş patlama seni bekliyor.',
    taps: 1,
    layout: String.raw`
      .   .   /    .  ^   \    .
      .   ^   ^    .  +   .    .
      /   +   >    .  ^>  .    +
      r<  .   .    .  .   ^    /
      /   v<  v<   <  .   .    .
      r^  .   r^<  >  .   rv<  .
      r^  ^   +    .  >v  rv   ^
    `,
    solution: [[4, 3]],
  },
  {
    id: 50,
    title: 'Ayna Kulesi',
    hint: 'Sekiz ayna. Küçük bir ilk zincir, büyük ağa giden yolu açar.',
    taps: 2,
    layout: String.raw`
      >  <>  <    .  <>  >v  r<
      .  .   /    ^  .   rv  .
      .  .   .    .  >v  >   .
      /  /   +    .  \   .   >
      .  .   +    .  <   >   .
      ^  >   .    \  ^   .   .
      \  .   r<>  /  \   <   ^
    `,
    solution: [
      [2, 4],
      [6, 5],
    ],
  },
  {
    id: 51,
    title: 'Gizli Bağ',
    hint: 'Üç tetik. Her zincir bir dönen sinapsı sonraki kıvılcıma emanet eder.',
    taps: 3,
    layout: String.raw`
      .    <>  v  r^  <   ^   .
      /    \   .  .   ^>  r<  .
      ^    .   ^  .   .   ^v  .
      r^>  /   <  ^v  .   v<  .
      +    .   .  .   .   <   v<
      .    r>  .  ^>  .   .   /
      +    .   .  /   ^v  .   .
    `,
    solution: [
      [2, 2],
      [2, 5],
      [6, 4],
    ],
  },
  {
    id: 52,
    title: 'Çark Fırtınası',
    hint: 'Altı dönen sinaps. İlk dokunuş ikisini çevirir; ikinci kıvılcım onları ve tüm ağı patlatır.',
    taps: 2,
    layout: String.raw`
      r>  .   .   .   .   <   r>v
      .   +   v<  .   ^   .   .
      <   r>  .   .   v<  v   .
      /   .   .   \   ^   ^>  ^
      .   .   \   +   r>  .   .
      <>  >   r^  rv  .   .   ^v
      ^   ^>  .   .   /   .   .
    `,
    solution: [
      [2, 5],
      [4, 3],
    ],
  },
  {
    id: 53,
    title: 'Büyük Ağ',
    hint: 'Yirmi dört sinaps, tek dokunuş, on altı dalgalık bir zincir.',
    taps: 1,
    layout: String.raw`
      .    /   .   +   /  v   .
      rv   ^<  v<  .   .  .   /
      r^>  .   <   ^<  ^  r^  +
      .    r<  .   .   .  ^<  \
      ^<   .   .   v   \  v   .
      >    .   r<  +   .  /   .
      >v   >   >   rv  +  .   /
    `,
    solution: [[2, 3]],
  },
  {
    id: 54,
    title: 'Rüzgâr Gülü',
    hint: 'Üç tetik, dört yönlü dört sinaps, beş dönen sinaps. Ortadaki kıvılcım fırtınayı başlatır.',
    taps: 3,
    layout: String.raw`
      .  v   v  .   .   .   v
      .  .   .  .   .   .   .
      .  .   .  r^  v   .   .
      .  r>  .  +   .   +   r^v
      .  >   >  \   <   r<  ^
      /  .   .  <   +   ^<  v<
      .  \   .  r^  <>  +   \
    `,
    solution: [
      [0, 2],
      [3, 5],
      [4, 6],
    ],
  },
  {
    id: 55,
    title: 'Yansıyan Hafıza',
    hint: 'Sekiz ayna, beş dönen sinaps. İlk zincirin çevirdiklerini ikinci kıvılcım patlatır.',
    taps: 2,
    layout: String.raw`
      ^    r>v  .    \  .   .  .
      rv   ^    >    +  r^  .  <
      /    .    r>v  <  ^<  .  <
      ^v   .    .    \  .   .  /
      v    +    .    /  .   /  ^<
      r^>  .    .    .  +   .  ^>
      \    ^>   .    <  <>  /  ^<
    `,
    solution: [
      [6, 6],
      [1, 2],
    ],
  },
  {
    id: 56,
    title: 'Kırılgan Denge',
    hint: 'Üç tetik, yedi ayna. Sıranın tek bir adımı bile yanlışsa zincir kopar.',
    taps: 3,
    layout: String.raw`
      /   >   >   \  /   .   ^>
      .   .   /   .  ^v  .   ^
      .   .   ^   .  .   .   v
      v   .   ^>  .  v   v<  v
      .   r>  .   +  ^   \   r<
      ^   .   \   .  \   <   .
      r^  ^   ^   .  .   .   .
    `,
    solution: [
      [6, 2],
      [0, 1],
      [3, 5],
    ],
  },
  {
    id: 57,
    title: 'Son Hazırlık',
    hint: 'Yirmi dört sinaps ve iki tetik. İlk zincir ağın çoğunu yakar; geride kalanı iyi seç.',
    taps: 2,
    layout: String.raw`
      \  ^   .    <  /    r^   r>
      \  .   <    .  .    .    v
      ^  v   .    .  +    >    /
      v  <>  r<>  .  .    .    .
      .  +   ^    /  ^><  ^><  r<
      +  r^  .    .  ^v<  ^    ^v
      .  <   \    .  .    .    /
    `,
    solution: [
      [5, 5],
      [4, 1],
    ],
  },
  {
    id: 58,
    title: 'Üçüncü Perde',
    hint: 'Üç tetik, altı ayna. Son kıvılcım, önceki zincirlerin çevirdiği iki sinapsı patlatır.',
    taps: 3,
    layout: String.raw`
      .    .   v  <   /  ^v  v<
      .    <>  <  <   .  +   \
      r^v  .   .  v<  .  .   r>
      ^><  .   .  .   ^  .   >v
      ^    .   .  /   ^  .   r^
      .    .   \  .   .  ^   .
      >    /   .  +   .  rv  /
    `,
    solution: [
      [6, 0],
      [0, 3],
      [2, 3],
    ],
  },
  {
    id: 59,
    title: 'Eşik',
    hint: 'Yirmi beş sinaps. İlk kıvılcım iki çarkı kurar, ikincisi on dört dalgalık bir zincirle bitirir.',
    taps: 2,
    layout: String.raw`
      .    r<   /   \   .  /    .
      /    ^v<  .   .   .  <    rv<
      r^<  >    .   .   .  rv<  ^<
      +    ^>   >   >   <  .    v
      ^    .    .   ^v  >  /    .
      /    .    <>  ^   .  <    r^>
      .    r^<  .   <   ^  .    ^>v
    `,
    solution: [
      [3, 2],
      [5, 5],
    ],
  },
  {
    id: 60,
    title: 'RoSynapse',
    hint: 'Sinaps ağının finali. Yirmi altı sinaps, tek dokunuş, kusursuz bir zincir. Sırada prizmalar var.',
    taps: 1,
    layout: String.raw`
      r<   <   .  >    v  r^v  <
      /    >   .  r<>  .  v<   .
      v<   ^<  >  >v   v  r^>  .
      .    ^v  v  +    v  .    .
      .    rv  .  ^    .  .    .
      +    /   .  .    v  r<>  .
      r^<  /   \  .    /  +    /
    `,
    solution: [[2, 4]],
  },
  {
    id: 61,
    title: 'Prizma',
    hint: 'Lila elmas bir prizmadır: ışını ikiye böler. İki parça, gelen ışına dik iki yönde ilerler.',
    taps: 1,
    layout: String.raw`
      .  +  *   ^<  >
      .  .  .   .   .
      .  .  ^<  .   .
      .  .  <   .   .
      .  .  .   .   .
    `,
    solution: [[0, 3]],
  },
  {
    id: 62,
    title: 'Çift Prizma',
    hint: 'İki prizma ve bir ayna. Her bölünmede iki kolu da takip et.',
    taps: 1,
    layout: String.raw`
      .  .   .  .  .
      .  .   v  v  .
      *  <>  *  <  .
      .  .   .  .  .
      ^  .   \  .  <
    `,
    solution: [[1, 3]],
  },
  {
    id: 63,
    title: 'İki Kol',
    hint: 'Prizmanın iki kolu aynı dönen sinapsa çarparsa onu tek dalgada hem döndürür hem patlatır.',
    taps: 1,
    layout: String.raw`
      .  r>  r>v  <>  \
      .  .   *    .   /
      .  v   .    .   .
      .  \   \    <   ^v
      .  .   .    .   .
    `,
    solution: [[3, 3]],
  },
  {
    id: 64,
    title: 'Kırılan Işık',
    hint: 'İki prizma, on sinaps. Bir prizmanın kolları dönen sinapsı tek dalgada tamamlar.',
    taps: 1,
    layout: String.raw`
      r^>  .  >   \  .  .
      <>   .  >v  v  v  .
      .    .  v   .  .  .
      .    .  .   v  .  .
      .    >  .   *  *  \
      .    .  .   .  +  .
    `,
    solution: [[0, 2]],
  },
  {
    id: 65,
    title: 'Önce Kıvılcım',
    hint: 'İki tetik, iki prizma. İlk zincir küçük, ikincisi büyük; sıra önemli.',
    taps: 2,
    layout: String.raw`
      .  .   *   <>  \   .
      .  .   v<  +   >   .
      .  <>  *   .   \   .
      .  .   .   <   .   v
      .  <   ^<  .   >   <
      .  .   .   .   r<  .
    `,
    solution: [
      [3, 5],
      [1, 3],
    ],
  },
  {
    id: 66,
    title: 'Üç Prizma',
    hint: 'Üç prizma, on üç sinaps, tek dokunuş. Işın bölündükçe dallanarak yayılır.',
    taps: 1,
    layout: String.raw`
      .   *   v<  .  /   r^v
      .   .   *   .  .   ^
      .   ^v  +   <  <>  /
      >v  \   .   .  *   r^>
      .   >v  .   v  ^   .
      .   .   .   ^  .   .
    `,
    solution: [[3, 0]],
  },
  {
    id: 67,
    title: 'Dallanma',
    hint: 'İki tetik, üç dönen sinaps. Prizmaların kolları çarkları tek dalgada patlatabilir.',
    taps: 2,
    layout: String.raw`
      <   <   >v  .    .  r>
      .   v   .   .    .  .
      ^v  r^  <   \    .  .
      >   *   /   <    +  .
      .   \   <   r<>  .  *
      .   .   .   .    .  <
    `,
    solution: [
      [3, 4],
      [1, 1],
    ],
  },
  {
    id: 68,
    title: 'Işık Ağacı',
    hint: 'Üç prizma, on altı sinaps. Tek kıvılcım on bir dalgalık bir ışık ağacına dönüşür.',
    taps: 1,
    layout: String.raw`
      ^<   r^>  >  .  +   \   .
      *    .    .  .  .   .   \
      .    r^>  .  .  <>  <   >
      ^    .    v  .  .   .   .
      r^<  .    ^  .  .   <>  .
      .    .    +  /  .   .   *
      .    +    .  *  <   .   .
    `,
    solution: [[4, 2]],
  },
  {
    id: 69,
    title: 'Yansıma ve Kırılma',
    hint: 'Dört ayna ve üç prizma. Büyük zinciri kur, geride kalanları ikinci kıvılcımla topla.',
    taps: 2,
    layout: String.raw`
      >   *   .   v<  .    .   rv
      .   ^v  .   <   .    v<  .
      .   ^<  .   /   .    <>  .
      .   ^   .   .   .    v   .
      >v  .   .   .   /    .   *
      *   .   ^<  r<  .    >   .
      ^v  \   .   <>  rv<  \   .
    `,
    solution: [
      [5, 2],
      [1, 5],
    ],
  },
  {
    id: 70,
    title: 'Üç Işık',
    hint: 'Üç tetik, iki prizma. Son kıvılcım, önceki zincirlerin çevirdiği iki sinapsı patlatır.',
    taps: 3,
    layout: String.raw`
      .   <  .  .    .  v   .
      >v  >  .  .    .  .   v
      .   .  .  +    .  \   r>
      /   .  .  .    .  *   >v
      .   .  .  .    ^  .   .
      <   *  .  >    .  ^<  .
      \   <  .  r^<  ^  ^v  r^
    `,
    solution: [
      [1, 0],
      [5, 3],
      [0, 5],
    ],
  },
  {
    id: 71,
    title: 'Dört Prizma',
    hint: 'Dört prizma, on dokuz sinaps, tek dokunuş. Bir dalgada dört patlama seni bekliyor.',
    taps: 1,
    layout: String.raw`
      v   +  *   \  .   .  .
      v   /  .   .  v<  .  *
      .   ^  +   .  v   .  <>
      r^  >  r^  /  *   .  .
      v   .  *   \  .   .  .
      >   .  .   <  +   .  .
      .   >  +   .  ^<  .  rv
    `,
    solution: [[1, 4]],
  },
  {
    id: 72,
    title: 'Kırılma Noktası',
    hint: 'İki tetik. Büyük zincirin yarım bıraktığı dönen sinapsı ikinci kıvılcım tamamlar.',
    taps: 2,
    layout: String.raw`
      rv  +   r>  <   *  .   r^<
      +   \   .   .   .  ^>  >
      \   r>  ^>  >   .  \   .
      .   >   .   ^v  *  ^<  .
      *   .   >   .   .  .   <
      .   .   >v  ^   .  .   .
      <>  \   .   .   .  <>  .
    `,
    solution: [
      [5, 2],
      [1, 0],
    ],
  },
  {
    id: 73,
    title: 'Üçlü Kırılma',
    hint: 'Üç tetik, üç prizma. Ortadaki kıvılcım, ilk zincirin çevirdiği iki sinapsı patlatır.',
    taps: 3,
    layout: String.raw`
      .    >   .   ^v  .  .   .
      ^v   v   .   .   /  r^  <
      \    >   .   v   v  .   .
      .    >v  .   .   v  .   >
      *    <   r^  +   .  .   .
      r^<  .   .   <   <  \   .
      *    .   .   .   *  <>  v<
    `,
    solution: [
      [0, 1],
      [1, 0],
      [1, 1],
    ],
  },
  {
    id: 74,
    title: 'Işık Fırtınası',
    hint: 'Yirmi bir sinaps, dört prizma. Küçük bir ilk zincir, on üç dalgalık fırtınanın yolunu açar.',
    taps: 2,
    layout: String.raw`
      v<  <   .    /  ^   .  *
      .   r<  .    /  .   .  >v
      r^  .   r>   .  ^<  .  *
      *   .   *    .  \   <  ^v
      .   .   r^>  .  +   .  ^
      v   >   >    v  .   .  .
      \   \   rv   ^  +   .  v
    `,
    solution: [
      [3, 5],
      [5, 1],
    ],
  },
  {
    id: 75,
    title: 'Prizma Kalbi',
    hint: 'Son ağ. Yirmi dört sinaps, dört prizma, altı dönen sinaps; tek dokunuş, kusursuz bir zincir.',
    taps: 1,
    layout: String.raw`
      v<   *   r^  .   .   <  <
      .    *   +   ^v  v<  v  rv
      /    >   /   >v  v<  \  .
      >    ^>  r^  .   r<  +  r<>
      .    .   .   .   .   .  .
      ^    .   .   .   >v  .  *
      r^>  *   >   v<  >   .  \
    `,
    solution: [[2, 4]],
  },
];

function parseSolution(text: string): [number, number][] {
  return text.split(',').map((part) => {
    const [row, col] = part.split(':').map(Number);
    return [row, col];
  });
}

/** Levels from FIRST_GENERATED_ID on, expanded from the compact generated data. */
const GENERATED_LEVELS: LevelDef[] = GENERATED_ENTRIES.map(([taps, rows, solution], index) => {
  const id = FIRST_GENERATED_ID + index;
  const layout = rows.split('|').join('\n');
  return { id, ...describeGeneratedLevel(id, layout, taps), taps, layout, solution: parseSolution(solution) };
});

export const LEVELS: LevelDef[] = [...HAND_LEVELS, ...GENERATED_LEVELS];

export const LEVEL_COUNT = LEVELS.length;

export function getLevel(index: number): LevelDef {
  return LEVELS[Math.max(0, Math.min(LEVELS.length - 1, index))];
}
