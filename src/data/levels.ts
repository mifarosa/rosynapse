import type { LevelDef } from '../types';

/**
 * RoSynapse levels.
 *
 * Layout tokens (see LevelDef.layout):
 *   .  empty      ^ > v <  emitter arrows (combine for doubles)      +  4-way emitter
 *   r? rotating synapse (e.g. r>, r^v)                              /  \  mirrors
 *
 * Every level was checked with the exhaustive solver in src/engine/gameEngine.ts
 * (run `npm run verify-levels`): it is solvable within its tap limit, the stored
 * solution clears the board and no beam of the solution ever loops forever.
 * The tap limit always equals the minimum number of taps required.
 */
export const LEVELS: LevelDef[] = [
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
    title: 'Prizma',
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
    hint: 'Altı sıralık son ağ. Tek dokunuş, kusursuz bir zincir; ardından tahta büyüyor.',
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
    title: 'RoSynapse',
    hint: 'Son sinaps ağı. On dokuz sinaps, tek dokunuş, kusursuz bir zincir.',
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
];

export const LEVEL_COUNT = LEVELS.length;

export function getLevel(index: number): LevelDef {
  return LEVELS[Math.max(0, Math.min(LEVELS.length - 1, index))];
}
