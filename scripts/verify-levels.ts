/**
 * Proves every level is solvable: runs the exhaustive solver on each layout and
 * replays the stored solution. Exits with code 1 if any check fails.
 *
 * Usage: npm run verify-levels            (failures and a summary)
 *        npm run verify-levels -- --verbose (one line per level)
 */
import { LEVELS } from '../src/data/levels';
import {
  countSynapses,
  createBoard,
  findMinTaps,
  getTappableIds,
  nodeId,
  playSequence,
  solveBoard,
} from '../src/engine/gameEngine';

const verbose = process.argv.includes('--verbose');
let failures = 0;
let currentLevel = '';
const fail = (message: string) => {
  failures += 1;
  console.error(`Level ${currentLevel}\n  FAIL: ${message}`);
};

const seenIds = new Set<number>();

for (const level of LEVELS) {
  currentLevel = `${level.id} - ${level.title}`;
  if (seenIds.has(level.id)) {
    fail(`duplicate level id ${level.id}`);
  }
  seenIds.add(level.id);

  const board = createBoard(level.layout);
  // Merged-state search proves solvability and that the tap limit is the minimum, even for
  // 4-5 tap puzzles on 9x9 boards.
  const minimum = findMinTaps(board, level.taps);
  if (minimum.minTaps === null) {
    fail('no solution within the tap limit');
    continue;
  }
  if (minimum.minTaps !== level.taps) {
    fail(`tap limit is ${level.taps} but the minimum is ${minimum.minTaps}`);
  }
  // Small boards are additionally cross-checked with the exhaustive solver, which also counts
  // every winning sequence.
  const exhaustive = Math.pow(countSynapses(board), level.taps) <= 200_000;
  const result = exhaustive ? solveBoard(board, level.taps) : null;
  if (result && result.minTaps !== level.taps) {
    fail(`exhaustive solver disagrees: minimum is ${result.minTaps}`);
  }
  if (level.solution.length > level.taps) {
    fail('stored solution uses more taps than allowed');
  }

  const replay = playSequence(board, level.solution);
  if (!replay.cleared) {
    fail('stored solution does not clear the board');
  }
  const loops = replay.results.reduce(
    (sum, chain) =>
      sum + chain.waves.reduce((acc, wave) => acc + wave.beams.filter((b) => b.outcome === 'loop').length, 0),
    0,
  );
  if (loops > 0) {
    fail(`stored solution contains ${loops} looping beam(s)`);
  }
  const storedIds = level.solution.map(([r, c]) => nodeId(r, c)).join(',');
  if (result && !result.solutions.some((s) => s.join(',') === storedIds)) {
    fail('solver did not list the stored solution');
  }

  if (verbose) {
    console.log(
      `Level ${currentLevel}\n  ok - synapses: ${countSynapses(board)}, tappable: ${getTappableIds(board).length}, ` +
        `states searched: ${minimum.statesExpanded}` +
        (result ? `, winning sequences: ${result.solutions.length} of ${result.sequencesTried} tried` : ''),
    );
  }
}

if (failures > 0) {
  console.error(`\n${failures} check(s) failed.`);
  process.exit(1);
}
console.log(`\nAll ${LEVELS.length} levels verified.`);
