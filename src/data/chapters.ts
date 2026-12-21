/**
 * Chapter structure: every 25 levels form a chapter, the last level of a chapter is its finale.
 * Chapters only group levels in the UI and give generated levels their titles.
 */
export const CHAPTER_SIZE = 25;

export const CHAPTER_NAMES: readonly string[] = [
  'Uyanış',
  'Yankı',
  'Işık',
  'Gece Bahçesi',
  'Kızıl Ağ',
  'Cam Saray',
  'Mercan Fırtınası',
  'Altın Kafes',
  'Sessiz Işık',
  'Rüzgâr Çarkı',
  'Kristal Orman',
  'Gül Tapınağı',
  'Zincir Ustası',
  'Parlak Labirent',
  'Derin Nöron',
  'Gökkuşağı',
  'Ateş Böceği',
  'Gümüş Ağ',
  'Son Dalga',
  'Sonsuz Ağ',
];

/** 0-based chapter index of a 1-based level id. */
export function chapterIndexOf(levelId: number): number {
  return Math.floor((levelId - 1) / CHAPTER_SIZE);
}

/** 1-based position of a level inside its chapter (1..CHAPTER_SIZE). */
export function positionInChapter(levelId: number): number {
  return ((levelId - 1) % CHAPTER_SIZE) + 1;
}

export function chapterName(chapterIndex: number): string {
  return CHAPTER_NAMES[chapterIndex] ?? `Bölüm ${chapterIndex + 1}`;
}

/** True for the last level of a chapter. */
export function isChapterFinale(levelId: number): boolean {
  return positionInChapter(levelId) === CHAPTER_SIZE;
}
