/**
 * Titles and hints for generated levels. Hints are derived from the real board contents
 * so they never promise something the level does not contain.
 */
import { countSynapses, createBoard } from '../engine/gameEngine';
import { chapterIndexOf, chapterName, isChapterFinale, positionInChapter } from './chapters';

export interface LevelText {
  title: string;
  hint: string;
}

const pick = <T,>(items: readonly T[], seed: number): T => items[seed % items.length];

/** Title of a generated level, e.g. "Gece Bahçesi 7". */
export function generatedTitle(levelId: number): string {
  return `${chapterName(chapterIndexOf(levelId))} ${positionInChapter(levelId)}`;
}

export function describeGeneratedLevel(levelId: number, layout: string, taps: number): LevelText {
  const board = createBoard(layout);
  const synapses = countSynapses(board);
  const count = (kind: string) => board.order.filter((id) => board.nodes[id].kind === kind).length;
  const rotators = count('rotator');
  const mirrors = count('mirror');
  const prisms = count('prism');
  const finale = isChapterFinale(levelId);

  const opening =
    taps === 1
      ? pick(
          [
            `${synapses} sinaps, tek dokunuş. Zincirin başını bul.`,
            `Tek tetik, ${synapses} sinaps: doğru başlangıç tek.`,
            `Tek dokunuşla ${synapses} sinapsın hepsini patlat.`,
          ],
          levelId,
        )
      : taps === 2
        ? pick(
            [
              `İki tetik, ${synapses} sinaps. Sıra önemli.`,
              `${synapses} sinaps, iki tetik: önce hangisini ateşleyeceksin?`,
              `İki dokunuş hakkın var; ikisi birbirini tamamlamalı.`,
            ],
            levelId,
          )
        : taps === 3
        ? pick(
            [
              `Üç tetik, ${synapses} sinaps. Her zincir bir sonrakine yol açmalı.`,
              `${synapses} sinaps, üç tetik; en az üç dokunuş gerekir.`,
              `Üç kıvılcım: erken ateşlenen zincir sonrakini hazırlar.`,
            ],
            levelId,
          )
        : taps === 4
          ? pick(
              [
                `Dört tetik, ${synapses} sinaps. Her dokunuş bir sonrakini hazırlamalı.`,
                `${synapses} sinaps, dört tetik: planı baştan kur.`,
                `Dört kıvılcım hakkın var; hepsine ihtiyacın olacak.`,
              ],
              levelId,
            )
          : pick(
              [
                `Beş tetik, ${synapses} sinaps. Zincirleri sırayla düşün.`,
                `${synapses} sinaps ve beş kıvılcım: sıra her şey.`,
                `Beş dokunuş hakkın var; hepsine ihtiyacın olacak.`,
              ],
              levelId,
            );

  let detail = '';
  if (prisms > 0) {
    detail = pick(
      [`${prisms} prizma ışını böler; iki kolu da izle.`, `Prizmalar ışını ikiye ayırır: ${prisms} prizma var.`],
      levelId,
    );
  } else if (mirrors >= 6) {
    detail = `${mirrors} ayna: ışının yolunu kafanda çiz.`;
  } else if (rotators >= 4) {
    detail = `${rotators} dönen sinaps, her biri iki darbe ister.`;
  } else if (rotators > 0) {
    detail = 'Dönen sinapslar ancak ikinci ışında patlar.';
  }

  const hint = finale ? `Bölüm finali. ${opening}` : detail ? `${opening} ${detail}` : opening;
  return { title: generatedTitle(levelId), hint };
}
