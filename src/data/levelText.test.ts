/// <reference types="node" />
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { CHAPTER_SIZE, chapterIndexOf, chapterName, isChapterFinale, positionInChapter } from './chapters';
import { LEVEL_COUNT } from './levels';
import { describeGeneratedLevel, generatedTitle } from './levelText';

const BOARD = `
  >  .  *  .  .
  .  .  .  .  .
  .  r^ .  /  .
  .  .  .  .  .
  .  .  v  .  <
`;

describe('chapters', () => {
  test('maps level ids to chapters and positions', () => {
    assert.equal(chapterIndexOf(1), 0);
    assert.equal(chapterIndexOf(CHAPTER_SIZE), 0);
    assert.equal(chapterIndexOf(CHAPTER_SIZE + 1), 1);
    assert.equal(positionInChapter(CHAPTER_SIZE + 1), 1);
    assert.equal(positionInChapter(CHAPTER_SIZE * 4), CHAPTER_SIZE);
    assert.equal(isChapterFinale(CHAPTER_SIZE), true);
    assert.equal(isChapterFinale(CHAPTER_SIZE - 1), false);
  });

  test('has a name for every chapter in the game and falls back after that', () => {
    const chapters = chapterIndexOf(LEVEL_COUNT) + 1;
    for (let chapter = 0; chapter < chapters; chapter += 1) {
      assert.ok(!chapterName(chapter).startsWith('Bölüm '), `chapter ${chapter} has no name`);
    }
    assert.equal(chapterName(chapters + 5), `Bölüm ${chapters + 6}`);
  });

  test('the game ends exactly on a chapter finale', () => {
    assert.equal(isChapterFinale(LEVEL_COUNT), true);
  });
});

describe('describeGeneratedLevel', () => {
  test('titles combine chapter name and position', () => {
    assert.equal(generatedTitle(76), `${chapterName(3)} 1`);
    assert.equal(describeGeneratedLevel(77, BOARD, 1).title, `${chapterName(3)} 2`);
  });

  test('hints mention only what the board contains', () => {
    const withPrism = describeGeneratedLevel(80, BOARD, 1).hint;
    assert.match(withPrism, /4 sinaps|prizma/);
    assert.match(withPrism, /1 prizma|prizma/);
    const plain = describeGeneratedLevel(80, '> . .\n. . .\n. . v', 1).hint;
    assert.doesNotMatch(plain, /prizma|ayna|dönen/);
  });

  test('hints reflect the tap count and the chapter finale', () => {
    assert.match(describeGeneratedLevel(76, BOARD, 2).hint, /iki|İki/);
    assert.match(describeGeneratedLevel(76, BOARD, 3).hint, /üç|Üç/);
    assert.match(describeGeneratedLevel(76, BOARD, 4).hint, /dört|Dört/);
    assert.match(describeGeneratedLevel(76, BOARD, 5).hint, /beş|Beş/);
    assert.match(describeGeneratedLevel(100, BOARD, 1).hint, /^Bölüm finali\./);
  });

  test('every hint stays within the hint area', () => {
    for (let id = 76; id <= 250; id += 1) {
      for (const taps of [1, 2, 3, 4, 5]) {
        assert.ok(describeGeneratedLevel(id, BOARD, taps).hint.length <= 120);
      }
    }
  });
});
