/**
 * Pure layout logic for the level select list: chapter headers, rows of tiles and a
 * full-width row for every chapter finale. Kept free of React Native so it can be tested.
 */
import { CHAPTER_SIZE, chapterName } from '../data/chapters';

export type ListItem =
  | { kind: 'header'; key: string; chapter: number; name: string; firstIndex: number; lastIndex: number }
  | { kind: 'row'; key: string; indices: number[]; wide: boolean };

/**
 * Builds the list for `levelCount` levels. A complete chapter shows its levels in rows of
 * `columns` tiles and its last level as a full-width finale row; a partial chapter is
 * rendered as plain rows.
 */
export function buildListItems(levelCount: number, columns: number): ListItem[] {
  const items: ListItem[] = [];
  for (let first = 0; first < levelCount; first += CHAPTER_SIZE) {
    const chapter = first / CHAPTER_SIZE;
    const last = Math.min(first + CHAPTER_SIZE, levelCount) - 1;
    const complete = last - first + 1 === CHAPTER_SIZE;
    items.push({ kind: 'header', key: `h${chapter}`, chapter, name: chapterName(chapter), firstIndex: first, lastIndex: last });

    const regularEnd = complete ? last - 1 : last;
    for (let start = first; start <= regularEnd; start += columns) {
      const indices: number[] = [];
      for (let i = start; i <= Math.min(start + columns - 1, regularEnd); i += 1) {
        indices.push(i);
      }
      items.push({ kind: 'row', key: `r${start}`, indices, wide: false });
    }
    if (complete) {
      items.push({ kind: 'row', key: `r${last}`, indices: [last], wide: true });
    }
  }
  return items;
}

/** Index of the list item that contains the tile of `levelIndex` (0-based level index). */
export function itemIndexOfLevel(items: readonly ListItem[], levelIndex: number): number {
  const found = items.findIndex((item) => item.kind === 'row' && item.indices.includes(levelIndex));
  return found < 0 ? 0 : found;
}

export interface ItemHeights {
  header: number;
  row: number;
  wide: number;
}

/** Top offset of every item, plus the total content height as the last element. */
export function computeOffsets(items: readonly ListItem[], heights: ItemHeights): number[] {
  const offsets: number[] = [];
  let acc = 0;
  for (const item of items) {
    offsets.push(acc);
    acc += item.kind === 'header' ? heights.header : item.wide ? heights.wide : heights.row;
  }
  offsets.push(acc);
  return offsets;
}

/**
 * Clamps the item the list should open at so that its offset is reachable: a list cannot
 * scroll past `total - viewport`. Opening further down makes the platform clamp the scroll
 * position while the virtualized list renders only from the requested item, which leaves
 * blank space above it. Returns the largest index <= `desired` that can sit at the top.
 */
export function clampStartIndex(offsets: readonly number[], desired: number, viewportHeight: number, bottomPadding = 0): number {
  const total = offsets[offsets.length - 1] + bottomPadding;
  const maxOffset = Math.max(0, total - viewportHeight);
  let index = Math.max(0, Math.min(desired, offsets.length - 2));
  while (index > 0 && offsets[index] > maxOffset) {
    index -= 1;
  }
  return index;
}
