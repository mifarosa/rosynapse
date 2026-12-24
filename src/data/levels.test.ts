/// <reference types="node" />
/**
 * Sanity checks for the level data. The exhaustive optimality proof lives in
 * scripts/verify-levels.ts; these tests keep the cheap invariants in `npm test`.
 */
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { countSynapses, createBoard, isTappable, nodeId, playSequence } from '../engine/gameEngine';
import { FIRST_GENERATED_ID } from './generatedLevels';
import { LEVELS, LEVEL_COUNT, getLevel } from './levels';

describe('levels', () => {
  test('ids are 1..N in order', () => {
    assert.deepEqual(
      LEVELS.map((level) => level.id),
      Array.from({ length: LEVEL_COUNT }, (_, i) => i + 1),
    );
  });

  test('getLevel clamps out-of-range indices', () => {
    assert.equal(getLevel(-5).id, 1);
    assert.equal(getLevel(LEVEL_COUNT + 10).id, LEVEL_COUNT);
  });

  for (const level of LEVELS) {
    describe(`level ${level.id} - ${level.title}`, () => {
      const board = createBoard(level.layout);

      test('has text, a positive tap limit and at least one synapse', () => {
        assert.ok(level.title.trim().length > 0);
        assert.ok(level.hint.trim().length > 0);
        assert.ok(level.taps >= 1);
        assert.ok(countSynapses(board) > 0);
      });

      test('stored solution only taps synapses and fits the tap limit', () => {
        assert.ok(level.solution.length >= 1 && level.solution.length <= level.taps);
        for (const [row, col] of level.solution) {
          assert.ok(isTappable(board, nodeId(row, col)), `cell ${row}:${col} is not a synapse`);
        }
      });

      test('stored solution clears the board without looping beams', () => {
        const replay = playSequence(board, level.solution);
        assert.equal(replay.cleared, true);
        const loops = replay.results
          .flatMap((chain) => chain.waves)
          .flatMap((wave) => wave.beams)
          .filter((beam) => beam.outcome === 'loop');
        assert.equal(loops.length, 0);
      });
    });
  }

  test('titles are unique and hints fit the hint area', () => {
    assert.equal(new Set(LEVELS.map((level) => level.title)).size, LEVELS.length);
    for (const level of LEVELS) {
      assert.ok(level.hint.length <= 120, `level ${level.id} hint has ${level.hint.length} characters`);
    }
  });

  test('every level has a distinct board', () => {
    const seen = new Set(LEVELS.map((level) => level.layout.trim().split('\n').map((row) => row.trim().split(/\s+/).join(' ')).join('|')));
    assert.equal(seen.size, LEVELS.length);
  });

  describe('generated levels', () => {
    const generated = LEVELS.filter((level) => level.id >= FIRST_GENERATED_ID);

    for (const level of generated) {
      test(`level ${level.id}: every mirror, prism and rotator matters and only emitters are tapped`, () => {
        const board = createBoard(level.layout);
        const replay = playSequence(board, level.solution);
        const touched = new Set<string>();
        for (const beam of replay.results.flatMap((chain) => chain.waves).flatMap((wave) => wave.beams)) {
          beam.mirrorIds.forEach((id) => touched.add(id));
          if (beam.outcome === 'split' && beam.targetId !== null) {
            touched.add(beam.targetId);
          }
        }
        const passive = board.order.filter((id) => ['mirror', 'prism'].includes(board.nodes[id].kind));
        assert.deepEqual([...touched].sort(), [...passive].sort());
        for (const [row, col] of level.solution) {
          assert.equal(board.nodes[nodeId(row, col)].kind, 'emitter', 'solution taps a rotator directly');
        }
        assert.ok(board.size <= 9);
        assert.ok(level.taps <= 5);
      });
    }
  });
});
