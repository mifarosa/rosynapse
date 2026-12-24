/// <reference types="node" />
/**
 * Unit tests for the pure game engine.
 *
 * Run with: npm test
 */
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import type { BoardState, Direction } from '../types';
import {
  boardStateKey,
  cloneBoard,
  countRemainingSynapses,
  countSynapses,
  createBoard,
  findMinTaps,
  getTappableIds,
  isCleared,
  isTappable,
  longestChain,
  nodeId,
  parseLayout,
  parseToken,
  playSequence,
  reflectDirection,
  rotateClockwise,
  runChain,
  pathLength,
  solveBoard,
  splitDirections,
  traceBeam,
  traceBeamTree,
} from './gameEngine';

/** Returns a copy of the board with the given nodes marked as exploded. */
function withExploded(board: BoardState, ...ids: string[]): BoardState {
  const copy = cloneBoard(board);
  for (const id of ids) {
    copy.nodes[id].exploded = true;
  }
  return copy;
}

describe('parseToken', () => {
  test('returns null for an empty cell', () => {
    assert.equal(parseToken('.'), null);
  });

  test('parses both mirror orientations', () => {
    assert.deepEqual(parseToken('/'), { kind: 'mirror', dirs: [], mirror: '/' });
    assert.deepEqual(parseToken('\\'), { kind: 'mirror', dirs: [], mirror: '\\' });
  });

  test('parses single arrow emitters', () => {
    const cases: [string, Direction][] = [
      ['^', 0],
      ['>', 1],
      ['v', 2],
      ['<', 3],
    ];
    for (const [token, dir] of cases) {
      assert.deepEqual(parseToken(token), { kind: 'emitter', dirs: [dir], mirror: null });
    }
  });

  test('sorts the directions of multi-arrow emitters', () => {
    assert.deepEqual(parseToken('<^')?.dirs, [0, 3]);
    assert.deepEqual(parseToken('v>^')?.dirs, [0, 1, 2]);
  });

  test('expands + to all four directions', () => {
    assert.deepEqual(parseToken('+'), { kind: 'emitter', dirs: [0, 1, 2, 3], mirror: null });
    assert.deepEqual(parseToken('r+'), { kind: 'rotator', dirs: [0, 1, 2, 3], mirror: null });
  });

  test('parses rotators', () => {
    assert.deepEqual(parseToken('r>'), { kind: 'rotator', dirs: [1], mirror: null });
    assert.deepEqual(parseToken('rv^'), { kind: 'rotator', dirs: [0, 2], mirror: null });
  });

  test('rejects invalid tokens', () => {
    for (const token of ['r', 'x', '^^', 'r>>', '>x', '^+']) {
      assert.throws(() => parseToken(token), /Invalid layout token/, `token "${token}"`);
    }
  });
});

describe('parseLayout', () => {
  test('ignores blank lines and surrounding whitespace', () => {
    const cells = parseLayout(`

      .  >  .
      .  .  .
      /  .  v

    `);
    assert.equal(cells.length, 3);
    assert.equal(cells[0][1]?.kind, 'emitter');
    assert.equal(cells[2][0]?.mirror, '/');
    assert.equal(cells[1][1], null);
  });

  test('rejects boards smaller than 3 or larger than 8 rows', () => {
    assert.throws(() => parseLayout('. .\n. .'), /between 3 and 9 rows/);
    const tooBig = Array.from({ length: 10 }, () => Array(10).fill('.').join(' ')).join('\n');
    assert.throws(() => parseLayout(tooBig), /between 3 and 9 rows/);
    // 9x9 is the largest supported board.
    const nine = Array.from({ length: 9 }, () => Array(9).fill('.').join(' ')).join('\n');
    assert.equal(parseLayout(nine).length, 9);
  });

  test('rejects non-square boards', () => {
    assert.throws(() => parseLayout('. . .\n. .\n. . .'), /row 1 has 2 cells, expected 3/);
  });
});

describe('createBoard', () => {
  const board = createBoard(`
    >  .  /
    .  r^ .
    .  .  +
  `);

  test('creates nodes with ids, kinds and positions', () => {
    assert.equal(board.size, 3);
    assert.deepEqual(board.order, ['0:0', '0:2', '1:1', '2:2']);
    assert.equal(board.nodes['0:0'].kind, 'emitter');
    assert.equal(board.nodes['0:2'].kind, 'mirror');
    assert.equal(board.nodes['1:1'].kind, 'rotator');
    assert.deepEqual(board.nodes['2:2'].dirs, [0, 1, 2, 3]);
    assert.equal(board.nodes['1:1'].row, 1);
    assert.equal(board.nodes['1:1'].col, 1);
  });

  test('fills the grid with node ids and null for empty cells', () => {
    assert.deepEqual(board.grid, [
      ['0:0', null, '0:2'],
      [null, '1:1', null],
      [null, null, '2:2'],
    ]);
  });

  test('starts every node unexploded with no hits', () => {
    for (const id of board.order) {
      assert.equal(board.nodes[id].exploded, false);
      assert.equal(board.nodes[id].hits, 0);
    }
  });

  test('keeps initialDirs independent from dirs', () => {
    const node = board.nodes['1:1'];
    assert.deepEqual(node.initialDirs, node.dirs);
    assert.notEqual(node.initialDirs, node.dirs);
  });
});

describe('cloneBoard', () => {
  test('copies node records so mutations do not leak back', () => {
    const board = createBoard(`
      r>  .  .
      .   .  .
      .   .  v
    `);
    const copy = cloneBoard(board);
    copy.nodes['0:0'].exploded = true;
    copy.nodes['0:0'].hits = 1;
    copy.nodes['0:0'].dirs.push(2);

    assert.equal(board.nodes['0:0'].exploded, false);
    assert.equal(board.nodes['0:0'].hits, 0);
    assert.deepEqual(board.nodes['0:0'].dirs, [1]);
    // Static structure is shared on purpose.
    assert.equal(copy.grid, board.grid);
    assert.equal(copy.order, board.order);
  });
});

describe('direction helpers', () => {
  test('nodeId formats row and column', () => {
    assert.equal(nodeId(3, 5), '3:5');
  });

  test('rotateClockwise turns N -> E -> S -> W -> N', () => {
    assert.deepEqual(([0, 1, 2, 3] as Direction[]).map(rotateClockwise), [1, 2, 3, 0]);
  });

  test("'/' mirror swaps N<->E and S<->W", () => {
    assert.deepEqual(([0, 1, 2, 3] as Direction[]).map((d) => reflectDirection(d, '/')), [1, 0, 3, 2]);
  });

  test("'\\' mirror swaps N<->W and E<->S", () => {
    assert.deepEqual(([0, 1, 2, 3] as Direction[]).map((d) => reflectDirection(d, '\\')), [3, 2, 1, 0]);
  });
});

describe('board queries', () => {
  const board = createBoard(`
    >  .  /
    .  r^ .
    .  .  v
  `);

  test('mirrors and unknown ids are never tappable', () => {
    assert.equal(isTappable(board, '0:2'), false);
    assert.equal(isTappable(board, '1:0'), false);
    assert.equal(isTappable(board, 'nope'), false);
  });

  test('exploded synapses are not tappable', () => {
    const state = withExploded(board, '0:0');
    assert.equal(isTappable(board, '0:0'), true);
    assert.equal(isTappable(state, '0:0'), false);
    assert.deepEqual(getTappableIds(state), ['1:1', '2:2']);
  });

  test('counts synapses and remaining synapses, ignoring mirrors', () => {
    assert.equal(countSynapses(board), 3);
    assert.equal(countRemainingSynapses(board), 3);
    const state = withExploded(board, '0:0', '1:1');
    assert.equal(countSynapses(state), 3);
    assert.equal(countRemainingSynapses(state), 1);
    assert.equal(isCleared(state), false);
    assert.equal(isCleared(withExploded(board, '0:0', '1:1', '2:2')), true);
  });

  test('a board with only mirrors is already cleared', () => {
    assert.equal(isCleared(createBoard('/ . .\n. . .\n. . \\')), true);
  });
});

describe('traceBeam', () => {
  test('exits the grid and records the cell just outside', () => {
    const board = createBoard(`
      .  .  .
      >  .  .
      .  .  .
    `);
    const beam = traceBeam(board, '1:0', 1);
    assert.equal(beam.outcome, 'exit');
    assert.equal(beam.targetId, null);
    assert.deepEqual(beam.path, [
      { row: 1, col: 0 },
      { row: 1, col: 3 },
    ]);
    assert.deepEqual(beam.mirrorIds, []);
  });

  test('stops at the first live synapse', () => {
    const board = createBoard(`
      >  .  v  <
      .  .  .  .
      .  .  .  .
      .  .  .  .
    `);
    const beam = traceBeam(board, '0:0', 1);
    assert.equal(beam.outcome, 'hit');
    assert.equal(beam.targetId, '0:2');
    assert.deepEqual(beam.path, [
      { row: 0, col: 0 },
      { row: 0, col: 2 },
    ]);
  });

  test('passes through exploded synapses', () => {
    const board = withExploded(
      createBoard(`
        >  .  v  <
        .  .  .  .
        .  .  .  .
        .  .  .  .
      `),
      '0:2',
    );
    const beam = traceBeam(board, '0:0', 1);
    assert.equal(beam.outcome, 'hit');
    assert.equal(beam.targetId, '0:3');
  });

  test('reflects off mirrors and records each turn', () => {
    const board = createBoard(`
      >  .  \\  .
      .  .  .  .
      v  .  /  .
      .  .  .  .
    `);
    // East -> '\' turns south -> '/' turns west -> hits the emitter at 2:0.
    const beam = traceBeam(board, '0:0', 1);
    assert.equal(beam.outcome, 'hit');
    assert.equal(beam.targetId, '2:0');
    assert.deepEqual(beam.mirrorIds, ['0:2', '2:2']);
    assert.deepEqual(beam.path, [
      { row: 0, col: 0 },
      { row: 0, col: 2 },
      { row: 2, col: 2 },
      { row: 2, col: 0 },
    ]);
  });

  test('detects a beam trapped between mirrors', () => {
    // The beam circles the 3x3 ring once the source cell is gone.
    const board = withExploded(
      createBoard(`
        /  >  \\
        .  .  .
        \\ .  /
      `),
      '0:1',
    );
    const beam = traceBeam(board, '0:1', 1);
    assert.equal(beam.outcome, 'loop');
    assert.equal(beam.targetId, null);
    assert.deepEqual(beam.mirrorIds, ['0:2', '2:2', '2:0', '0:0']);
  });
});

describe('runChain', () => {
  test('does nothing for a non-tappable start node', () => {
    const board = createBoard(`
      >  .  /
      .  .  .
      .  .  v
    `);
    for (const id of ['0:2', '1:1', 'missing']) {
      const result = runChain(board, id);
      assert.deepEqual(result.waves, []);
      assert.equal(result.explodedCount, 0);
      assert.equal(result.cleared, false);
    }
    const done = runChain(withExploded(board, '0:0'), '0:0');
    assert.deepEqual(done.waves, []);
  });

  test('never mutates the input board', () => {
    const board = createBoard(`
      >   r^  .
      .   .   .
      .   .   .
    `);
    const before = JSON.stringify(board);
    const result = runChain(board, '0:0');
    assert.equal(JSON.stringify(board), before);
    assert.equal(result.board.nodes['0:0'].exploded, true);
    assert.equal(result.board.nodes['0:1'].hits, 1);
  });

  test('a single emitter explodes alone when its beam leaves the grid', () => {
    const board = createBoard(`
      >  .  .
      .  .  .
      .  .  .
    `);
    const result = runChain(board, '0:0');
    assert.equal(result.waves.length, 1);
    assert.deepEqual(result.waves[0].exploded, ['0:0']);
    assert.equal(result.waves[0].beams[0].outcome, 'exit');
    assert.equal(result.explodedCount, 1);
    assert.equal(result.cleared, true);
  });

  test('propagates through emitters one wave at a time', () => {
    const board = createBoard(`
      >  .  v
      .  .  .
      ^  .  <
    `);
    const result = runChain(board, '0:0');
    assert.deepEqual(
      result.waves.map((wave) => wave.exploded),
      [['0:0'], ['0:2'], ['2:2'], ['2:0']],
    );
    assert.deepEqual(
      result.waves.map((wave) => wave.index),
      [0, 1, 2, 3],
    );
    assert.equal(result.explodedCount, 4);
    assert.equal(result.cleared, true);
    // The last beam passes the exploded start cell and leaves the grid.
    assert.equal(result.waves[3].beams[0].outcome, 'exit');
  });

  test('fires one beam per arrow, in ascending direction order', () => {
    const board = createBoard(`
      .  v  .
      <  +  >
      .  ^  .
    `);
    const result = runChain(board, '1:1');
    assert.deepEqual(
      result.waves[0].beams.map((beam) => beam.targetId),
      ['0:1', '1:2', '2:1', '1:0'],
    );
    assert.deepEqual(result.waves[1].exploded, ['0:1', '1:2', '2:1', '1:0']);
    assert.equal(result.cleared, true);
  });

  test('nodes exploding in the same wave do not block each other', () => {
    // Wave 1: 2:2 (via the mirror) and 2:0 explode together.
    // The beam from 2:0 must pass through 2:2 to reach 2:3.
    const board = createBoard(`
      v>  .  \\  .
      .   .  .   .
      >   .  v   v
      .   .  .   .
    `);
    const result = runChain(board, '0:0');
    assert.deepEqual(result.waves[1].exploded, ['2:2', '2:0']);
    assert.deepEqual(result.waves[2].exploded, ['2:3']);
    assert.deepEqual(result.waves[0].beams[0].mirrorIds, ['0:2']);
    assert.equal(result.cleared, true);
  });

  test('an emitter hit by several beams explodes only once', () => {
    const board = createBoard(`
      v>  .  v
      .   .  .
      >   .  <
    `);
    const result = runChain(board, '0:0');
    assert.deepEqual(
      result.waves[1].beams.map((beam) => beam.targetId),
      ['2:2', '2:2'],
    );
    assert.deepEqual(result.waves[2].exploded, ['2:2']);
    assert.equal(result.waves.length, 3);
    assert.equal(result.explodedCount, 4);
    assert.equal(result.cleared, true);
  });

  test('the first beam on a rotator rotates it clockwise without exploding it', () => {
    const board = createBoard(`
      >  r^v  .
      .  .    .
      .  .    .
    `);
    const result = runChain(board, '0:0');
    const rotator = result.board.nodes['0:1'];
    assert.equal(result.waves.length, 1);
    assert.deepEqual(result.waves[0].charges, [{ nodeId: '0:1', hits: 1 }]);
    assert.deepEqual(result.waves[0].rotations, [{ nodeId: '0:1', fromDirs: [0, 2], toDirs: [1, 3] }]);
    assert.equal(rotator.exploded, false);
    assert.equal(rotator.hits, 1);
    assert.deepEqual(rotator.dirs, [1, 3]);
    assert.deepEqual(rotator.initialDirs, [0, 2]);
    assert.equal(result.cleared, false);
  });

  test('two hits in the same wave rotate and then detonate a rotator', () => {
    const board = createBoard(`
      v>  v   .
      >   r^  .
      .   .   .
    `);
    const result = runChain(board, '0:0');
    assert.deepEqual(result.waves[1].exploded, ['0:1', '1:0']);
    assert.deepEqual(result.waves[1].charges, [
      { nodeId: '1:1', hits: 1 },
      { nodeId: '1:1', hits: 2 },
    ]);
    assert.equal(result.waves[1].rotations.length, 1);
    assert.deepEqual(result.waves[2].exploded, ['1:1']);
    // It explodes with the rotated arrow (east), not the original one (north).
    assert.deepEqual(result.waves[2].beams[0].path.at(-1), { row: 1, col: 3 });
    assert.equal(result.cleared, true);
  });

  test('a rotator remembers its hit between taps', () => {
    const board = createBoard(`
      .  v   .
      >  r>  .
      .  .   .
    `);
    const first = runChain(board, '1:0');
    assert.deepEqual(first.board.nodes['1:1'].dirs, [2]);
    assert.equal(first.cleared, false);

    const second = runChain(first.board, '0:1');
    assert.deepEqual(second.waves[0].charges, [{ nodeId: '1:1', hits: 2 }]);
    assert.deepEqual(second.waves[0].rotations, []);
    assert.deepEqual(second.waves[1].exploded, ['1:1']);
    // Rotated to face south: the beam leaves through the bottom edge.
    assert.deepEqual(second.waves[1].beams[0].path.at(-1), { row: 3, col: 1 });
    assert.equal(second.cleared, true);
  });

  test('a tapped rotator explodes right away in its current orientation', () => {
    const board = createBoard(`
      r>  .  v
      .   .  .
      .   .  .
    `);
    const result = runChain(board, '0:0');
    assert.deepEqual(result.waves[0].exploded, ['0:0']);
    assert.deepEqual(result.waves[0].charges, []);
    assert.equal(result.waves[0].beams[0].targetId, '0:2');
    assert.equal(result.cleared, true);
  });

  test('a looping beam ends the chain without hitting anything', () => {
    const board = createBoard(`
      /  >  \\
      .  .  .
      \\ .  /
    `);
    const result = runChain(board, '0:1');
    assert.equal(result.waves.length, 1);
    assert.equal(result.waves[0].beams[0].outcome, 'loop');
    assert.equal(result.cleared, true);
  });
});

describe('solveBoard', () => {
  // Needs two taps: one to rotate the rotator, one to detonate it.
  const board = createBoard(`
    .  v   .
    >  r>  .
    .  .   .
  `);

  test('reports unsolvable when the tap limit is too low', () => {
    const result = solveBoard(board, 1);
    assert.equal(result.solvable, false);
    assert.equal(result.minTaps, null);
    assert.deepEqual(result.solutions, []);
    assert.equal(result.sequencesTried, 3);
  });

  test('finds every winning sequence within the tap limit', () => {
    const result = solveBoard(board, 2);
    assert.equal(result.solvable, true);
    assert.equal(result.minTaps, 2);
    assert.deepEqual(
      result.solutions.map((s) => s.join(',')).sort(),
      ['0:1,1:0', '1:0,0:1'],
    );
    assert.equal(result.sequencesTried, 9);
  });

  test('stops exploring a sequence once it clears the board', () => {
    const single = createBoard(`
      >  .  v
      .  .  .
      .  .  .
    `);
    const result = solveBoard(single, 3);
    assert.equal(result.minTaps, 1);
    // 0:0 clears the board alone, so no longer sequence starts with it.
    assert.deepEqual(
      result.solutions.map((s) => s.join(',')).sort(),
      ['0:0', '0:2,0:0'],
    );
  });
});

describe('playSequence and longestChain', () => {
  test('replays taps by grid position and reports every chain', () => {
    const board = createBoard(`
      .  v   .
      >  r>  .
      .  .   .
    `);
    const replay = playSequence(board, [
      [1, 0],
      [0, 1],
    ]);
    assert.equal(replay.results.length, 2);
    assert.equal(replay.cleared, true);
    assert.equal(replay.board.nodes['1:1'].exploded, true);
    assert.deepEqual(
      replay.results.map((r) => r.explodedCount),
      [1, 2],
    );
    assert.equal(longestChain(replay.results), 2);
  });

  test('longestChain of no results is zero', () => {
    assert.equal(longestChain([]), 0);
  });
});

describe('prism', () => {
  test('parses * as a passive prism', () => {
    assert.deepEqual(parseToken('*'), { kind: 'prism', dirs: [], mirror: null });
    assert.throws(() => parseToken('r*'), /Invalid layout token/);
  });

  test('is neither tappable nor counted as a synapse', () => {
    const board = createBoard(`
      >  .  *
      .  .  .
      .  .  .
    `);
    assert.equal(isTappable(board, '0:2'), false);
    assert.equal(countSynapses(board), 1);
    assert.deepEqual(getTappableIds(board), ['0:0']);
  });

  test('splitDirections returns the two perpendicular directions', () => {
    assert.deepEqual(splitDirections(0), [1, 3]);
    assert.deepEqual(splitDirections(1), [0, 2]);
    assert.deepEqual(splitDirections(2), [1, 3]);
    assert.deepEqual(splitDirections(3), [0, 2]);
  });

  test('pathLength counts cells along a polyline', () => {
    assert.equal(pathLength([{ row: 0, col: 0 }]), 0);
    assert.equal(
      pathLength([
        { row: 0, col: 0 },
        { row: 0, col: 3 },
        { row: 2, col: 3 },
      ]),
      5,
    );
  });

  test('traceBeam stops at a prism with a split outcome', () => {
    const board = createBoard(`
      .  .  .
      >  .  *
      .  .  .
    `);
    const beam = traceBeam(board, '1:0', 1);
    assert.equal(beam.outcome, 'split');
    assert.equal(beam.targetId, '1:2');
    assert.equal(beam.startDistance, 0);
    assert.equal(beam.treeDistance, 2);
  });

  test('traceBeamTree follows both branches with their distances', () => {
    const board = createBoard(`
      .  .  v  .  .
      .  .  .  .  .
      >  .  *  .  .
      .  .  .  .  .
      .  .  .  .  .
    `);
    const segments = traceBeamTree(board, '2:0', 1);
    assert.deepEqual(
      segments.map((s) => [s.outcome, s.targetId, s.startDistance]),
      [
        ['split', '2:2', 0],
        ['hit', '0:2', 2],
        ['exit', null, 2],
      ],
    );
    // The south branch leaves the 5x5 grid after 3 cells: 2 + 3 = 5.
    assert.ok(segments.every((s) => s.treeDistance === 5));
    assert.ok(segments.every((s) => s.sourceId === '2:0'));
    assert.deepEqual(segments[1].path, [
      { row: 2, col: 2 },
      { row: 0, col: 2 },
    ]);
  });

  test('a beam without prisms is a single segment', () => {
    const board = createBoard(`
      >  .  \\
      .  .  .
      .  .  v
    `);
    const segments = traceBeamTree(board, '0:0', 1);
    assert.equal(segments.length, 1);
    assert.equal(segments[0].targetId, '2:2');
    assert.equal(segments[0].treeDistance, 4);
  });

  test('both branches trigger synapses in the next wave', () => {
    const board = createBoard(`
      .  .  v  .  .
      .  .  .  .  .
      >  .  *  .  .
      .  .  .  .  .
      .  .  ^  .  .
    `);
    const result = runChain(board, '2:0');
    assert.deepEqual(result.waves[1].exploded, ['0:2', '4:2']);
    assert.equal(result.cleared, true);
  });

  test('two branches of one beam rotate and detonate a rotator in the same wave', () => {
    // North branch: / turns east, \ turns south. South branch: \ turns east, / turns north.
    // Both arrive at the rotator 2:3 during wave 0.
    const board = createBoard(`
      .  /  .  \\  .
      .  .  .  .   .
      >  *  .  r^  .
      .  .  .  .   .
      .  \\  .  /   .
    `);
    const result = runChain(board, '2:0');
    assert.deepEqual(result.waves[0].charges, [
      { nodeId: '2:3', hits: 1 },
      { nodeId: '2:3', hits: 2 },
    ]);
    assert.deepEqual(result.waves[1].exploded, ['2:3']);
    // It fires east with the rotated arrow and the board is cleared.
    assert.equal(result.waves[1].beams[0].outcome, 'exit');
    assert.equal(result.cleared, true);
  });

  test('a branch that runs into its own beam ends as a loop and the chain terminates', () => {
    const board = createBoard(`
      /   *  \\
      .   ^  .
      \\  .  /
    `);
    const result = runChain(board, '1:1');
    const beams = result.waves[0].beams;
    assert.ok(beams.length < 20);
    assert.ok(beams.some((b) => b.outcome === 'loop'));
    assert.equal(result.cleared, true);
  });
});

describe('findMinTaps', () => {
  const rotatorBoard = `
    .  v   .
    >  r>  .
    .  .   .
  `;

  test('finds the fewest taps and one shortest solution', () => {
    const board = createBoard(rotatorBoard);
    const result = findMinTaps(board, 5);
    assert.equal(result.minTaps, 2);
    assert.equal(result.truncated, false);
    assert.equal(result.solution?.length, 2);
    assert.equal(playSequence(board, result.solution!.map((id) => [Number(id[0]), Number(id[2])] as [number, number])).cleared, true);
  });

  test('returns null when the tap limit is too low', () => {
    const result = findMinTaps(createBoard(rotatorBoard), 1);
    assert.equal(result.minTaps, null);
    assert.equal(result.solution, null);
  });

  test('a board without synapses needs no taps', () => {
    assert.equal(findMinTaps(createBoard('/ . .\n. . .\n. . \\'), 3).minTaps, 0);
  });

  test('reports truncation when the state budget runs out', () => {
    const result = findMinTaps(createBoard(rotatorBoard), 5, 1);
    assert.equal(result.truncated, true);
    assert.equal(result.minTaps, null);
  });

  test('agrees with the exhaustive solver on random boards', () => {
    let seed = 99;
    const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
    const tokens = ['.', '.', '.', '.', '^', '>', 'v', '<', '^>', 'v<', 'r>', 'r^v', '+', '/', '\\', '*'];
    let compared = 0;
    for (let i = 0; i < 150; i += 1) {
      const layout = Array.from({ length: 5 }, () => Array.from({ length: 5 }, () => tokens[Math.floor(rnd() * tokens.length)]).join(' ')).join('\n');
      const board = createBoard(layout);
      const exhaustive = solveBoard(board, 3);
      const merged = findMinTaps(board, 3);
      assert.equal(merged.minTaps, exhaustive.minTaps, layout);
      compared += 1;
    }
    assert.equal(compared, 150);
  });
});

describe('boardStateKey', () => {
  test('changes with explosions and rotator hits but not with mirrors', () => {
    const board = createBoard('>  r> /\n. . .\n. . v');
    const base = boardStateKey(board);
    assert.equal(boardStateKey(cloneBoard(board)), base);
    const hit = cloneBoard(board);
    hit.nodes['0:1'].hits = 1;
    assert.notEqual(boardStateKey(hit), base);
    assert.notEqual(boardStateKey(withExploded(board, '0:0')), base);
    assert.equal(boardStateKey(withExploded(board, '0:2')), base);
  });
});
