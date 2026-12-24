/// <reference types="node" />
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { CHAPTER_SIZE } from '../data/chapters';
import { buildListItems, clampStartIndex, computeOffsets, itemIndexOfLevel } from './levelList';

describe('buildListItems', () => {
  test('a complete chapter is a header, 8 rows of 3 and a wide finale row', () => {
    const items = buildListItems(CHAPTER_SIZE, 3);
    assert.equal(items.length, 1 + 8 + 1);
    assert.equal(items[0].kind, 'header');
    const rows = items.slice(1);
    assert.deepEqual(rows[0].kind === 'row' && rows[0].indices, [0, 1, 2]);
    assert.deepEqual(rows[7].kind === 'row' && rows[7].indices, [21, 22, 23]);
    assert.deepEqual(rows[8].kind === 'row' && rows[8].indices, [24]);
    assert.equal(rows[8].kind === 'row' && rows[8].wide, true);
    assert.ok(rows.slice(0, 8).every((item) => item.kind === 'row' && !item.wide));
  });

  test('every level appears exactly once across rows', () => {
    const count = CHAPTER_SIZE * 3 + 7;
    const seen = buildListItems(count, 3).flatMap((item) => (item.kind === 'row' ? item.indices : []));
    assert.deepEqual(
      [...seen].sort((a, b) => a - b),
      Array.from({ length: count }, (_, i) => i),
    );
  });

  test('a partial chapter has no wide row and keeps plain rows', () => {
    const items = buildListItems(CHAPTER_SIZE + 4, 3);
    const last = items[items.length - 1];
    assert.ok(last.kind === 'row' && !last.wide && last.indices.length === 1 && last.indices[0] === CHAPTER_SIZE + 3);
    const headers = items.filter((item) => item.kind === 'header');
    assert.equal(headers.length, 2);
    assert.ok(headers[1].kind === 'header' && headers[1].firstIndex === CHAPTER_SIZE && headers[1].lastIndex === CHAPTER_SIZE + 3);
  });

  test('keys are unique', () => {
    const keys = buildListItems(500, 3).map((item) => item.key);
    assert.equal(new Set(keys).size, keys.length);
  });
});

describe('itemIndexOfLevel and computeOffsets', () => {
  const items = buildListItems(CHAPTER_SIZE * 2, 3);

  test('finds the row that holds a level', () => {
    const index = itemIndexOfLevel(items, 4);
    const item = items[index];
    assert.ok(item.kind === 'row' && item.indices.includes(4));
    const finale = items[itemIndexOfLevel(items, 24)];
    assert.ok(finale.kind === 'row' && finale.wide);
    assert.equal(itemIndexOfLevel(items, 9999), 0);
  });

  test('offsets accumulate item heights and end with the total', () => {
    const heights = { header: 50, row: 100, wide: 70 };
    const offsets = computeOffsets(items, heights);
    assert.equal(offsets.length, items.length + 1);
    assert.equal(offsets[0], 0);
    assert.equal(offsets[1], 50);
    assert.equal(offsets[2], 150);
    // Per chapter: 1 header + 8 rows + 1 wide row.
    assert.equal(offsets[offsets.length - 1], 2 * (50 + 8 * 100 + 70));
  });
});

describe('clampStartIndex', () => {
  // Five items of height 100: offsets 0..400, total 500.
  const offsets = [0, 100, 200, 300, 400, 500];

  test('keeps an index whose offset can reach the top', () => {
    assert.equal(clampStartIndex(offsets, 2, 300), 2);
  });

  test('moves up so the list never scrolls past its end', () => {
    // Max offset is 500 - 300 = 200, so index 4 (offset 400) falls back to 2.
    assert.equal(clampStartIndex(offsets, 4, 300), 2);
  });

  test('counts the bottom padding as scrollable content', () => {
    assert.equal(clampStartIndex(offsets, 4, 300, 100), 3);
  });

  test('opens at the top when everything fits on screen', () => {
    assert.equal(clampStartIndex(offsets, 3, 900), 0);
  });
});
