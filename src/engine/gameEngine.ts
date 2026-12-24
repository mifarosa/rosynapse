/**
 * RoSynapse game engine.
 *
 * Pure TypeScript (no React Native imports) so it can be unit-tested and used by
 * the level verification script in Node.
 *
 * Rules
 * -----
 * - The player taps a synapse (emitter or rotator). It explodes immediately (wave 0).
 * - An exploding synapse fires one energy beam per arrow. A beam travels cell by cell:
 *     - empty cells and already exploded nodes are passed through,
 *     - mirrors reflect it by 90 degrees and it keeps travelling,
 *     - prisms split it in two: both halves continue perpendicular to the incoming beam,
 *     - the first live synapse it meets absorbs it ("hit"),
 *     - leaving the grid ends the beam ("exit").
 * - Every branch of a split beam hits on its own, so two branches can rotate and then
 *   detonate the same rotator within one wave.
 * - A hit emitter explodes in the next wave.
 * - A hit rotator counts the hit: the first hit rotates its arrows 90deg clockwise,
 *   the second hit makes it explode (with the rotated arrows) in the next wave.
 *   A tapped rotator explodes right away in its current orientation.
 * - All nodes exploding in the same wave are removed before their beams are traced,
 *   so simultaneous explosions never block each other.
 * - The level is cleared when every synapse has exploded. Mirrors and prisms never need to explode.
 *
 * The chain is fully deterministic and independent of beam processing order:
 * rotations do not change which cells block beams, and hit counting is commutative.
 * Branches of one beam share a visited set: a branch that reaches a (cell, direction)
 * state already covered by the same beam ends as a "loop", so splitting always terminates.
 */
import type {
  BeamTrace,
  BoardState,
  ChainResult,
  ChainWave,
  ChargeEvent,
  Direction,
  GridPos,
  MirrorType,
  NodeKind,
  RotationEvent,
  SolveResult,
  SynapseNode,
} from '../types';

export const DIRECTIONS: readonly Direction[] = [0, 1, 2, 3];

/** Row / column deltas indexed by Direction (N, E, S, W). */
const DELTA_ROW = [-1, 0, 1, 0] as const;
const DELTA_COL = [0, 1, 0, -1] as const;

const ARROW_TO_DIRECTION: Record<string, Direction> = {
  '^': 0,
  '>': 1,
  v: 2,
  '<': 3,
};

/** Mirror reflection tables indexed by the incoming travel direction. */
const REFLECT_SLASH: readonly Direction[] = [1, 0, 3, 2]; // '/': N<->E, S<->W
const REFLECT_BACKSLASH: readonly Direction[] = [3, 2, 1, 0]; // '\': N<->W, E<->S

/** Supported board sizes (rows = columns). 9x9 is the largest board that still leaves tappable cells on a phone. */
export const MIN_BOARD_SIZE = 3;
export const MAX_BOARD_SIZE = 9;

/** Hard safety cap for chain length (a chain can never exceed the node count). */
const MAX_WAVES = 256;

interface ParsedCell {
  kind: NodeKind;
  dirs: Direction[];
  mirror: MirrorType | null;
}

export function nodeId(row: number, col: number): string {
  return `${row}:${col}`;
}

export function rotateClockwise(dir: Direction): Direction {
  return ((dir + 1) % 4) as Direction;
}

export function reflectDirection(dir: Direction, mirror: MirrorType): Direction {
  return mirror === '/' ? REFLECT_SLASH[dir] : REFLECT_BACKSLASH[dir];
}

function sortDirections(dirs: Direction[]): Direction[] {
  return [...dirs].sort((a, b) => a - b);
}

/** Parses a single layout token. Returns null for an empty cell. */
export function parseToken(token: string): ParsedCell | null {
  if (token === '.') {
    return null;
  }
  if (token === '/' || token === '\\') {
    return { kind: 'mirror', dirs: [], mirror: token };
  }
  if (token === '*') {
    return { kind: 'prism', dirs: [], mirror: null };
  }

  let kind: NodeKind = 'emitter';
  let body = token;
  if (body.startsWith('r')) {
    kind = 'rotator';
    body = body.slice(1);
  }
  if (body === '+') {
    return { kind, dirs: [0, 1, 2, 3], mirror: null };
  }
  if (body.length === 0) {
    throw new Error(`Invalid layout token "${token}"`);
  }

  const dirs = new Set<Direction>();
  for (const ch of body) {
    const dir = ARROW_TO_DIRECTION[ch];
    if (dir === undefined || dirs.has(dir)) {
      throw new Error(`Invalid layout token "${token}"`);
    }
    dirs.add(dir);
  }
  return { kind, dirs: sortDirections([...dirs]), mirror: null };
}

/** Parses a whitespace separated square layout into cells. */
export function parseLayout(layout: string): (ParsedCell | null)[][] {
  const rows = layout
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .map((line) => line.split(/\s+/));

  const size = rows.length;
  if (size < MIN_BOARD_SIZE || size > MAX_BOARD_SIZE) {
    throw new Error(`Layout must have between ${MIN_BOARD_SIZE} and ${MAX_BOARD_SIZE} rows, got ${size}`);
  }
  rows.forEach((row, index) => {
    if (row.length !== size) {
      throw new Error(`Layout row ${index} has ${row.length} cells, expected ${size}`);
    }
  });
  return rows.map((row) => row.map(parseToken));
}

/** Builds a fresh board from a layout string. */
export function createBoard(layout: string): BoardState {
  const cells = parseLayout(layout);
  const nodes: Record<string, SynapseNode> = {};
  const order: string[] = [];

  const grid = cells.map((row, r) =>
    row.map((cell, c) => {
      if (!cell) {
        return null;
      }
      const id = nodeId(r, c);
      nodes[id] = {
        id,
        kind: cell.kind,
        row: r,
        col: c,
        dirs: [...cell.dirs],
        initialDirs: [...cell.dirs],
        mirror: cell.mirror,
        hits: 0,
        exploded: false,
      };
      order.push(id);
      return id;
    }),
  );

  return { size: cells.length, nodes, order, grid };
}

/**
 * Copies a board. Node positions never change, so `grid` and `order`
 * are shared; only the mutable node records are duplicated.
 */
export function cloneBoard(board: BoardState): BoardState {
  const nodes: Record<string, SynapseNode> = {};
  for (const id of board.order) {
    const node = board.nodes[id];
    nodes[id] = { ...node, dirs: [...node.dirs] };
  }
  return { size: board.size, nodes, order: board.order, grid: board.grid };
}

/** Synapses (emitters and rotators) must all explode; mirrors and prisms are passive. */
export function isSynapse(node: SynapseNode): boolean {
  return node.kind === 'emitter' || node.kind === 'rotator';
}

/** A node can be tapped when it is a live synapse. Mirrors and prisms are never tappable. */
export function isTappable(board: BoardState, id: string): boolean {
  const node = board.nodes[id];
  return node !== undefined && isSynapse(node) && !node.exploded;
}

export function getTappableIds(board: BoardState): string[] {
  return board.order.filter((id) => isTappable(board, id));
}

export function countRemainingSynapses(board: BoardState): number {
  let remaining = 0;
  for (const id of board.order) {
    const node = board.nodes[id];
    if (isSynapse(node) && !node.exploded) {
      remaining += 1;
    }
  }
  return remaining;
}

export function countSynapses(board: BoardState): number {
  return board.order.reduce((sum, id) => sum + (isSynapse(board.nodes[id]) ? 1 : 0), 0);
}

export function isCleared(board: BoardState): boolean {
  return countRemainingSynapses(board) === 0;
}

/** The two directions a prism sends a beam travelling in `dir` (ascending order). */
export function splitDirections(dir: Direction): [Direction, Direction] {
  const a = rotateClockwise(dir);
  const b = ((dir + 3) % 4) as Direction;
  return a < b ? [a, b] : [b, a];
}

/** Length of a grid polyline in cells. */
export function pathLength(path: readonly GridPos[]): number {
  let length = 0;
  for (let i = 1; i < path.length; i += 1) {
    length += Math.abs(path[i].row - path[i - 1].row) + Math.abs(path[i].col - path[i - 1].col);
  }
  return length;
}

interface Segment {
  trace: BeamTrace;
  /** Travel direction when the segment ended (used to split at prisms). */
  endDir: Direction;
}

/**
 * Traces one segment from `start` in direction `dir` until it hits a live synapse,
 * reaches a prism, leaves the grid or revisits a state in `visited`.
 */
function traceSegment(
  board: BoardState,
  sourceId: string,
  start: GridPos,
  startDir: Direction,
  visited: Set<number>,
): Segment {
  const size = board.size;
  let row = start.row;
  let col = start.col;
  let dir = startDir;

  const path: GridPos[] = [{ row, col }];
  const mirrorIds: string[] = [];
  const end = (outcome: BeamTrace['outcome'], targetId: string | null): Segment => ({
    trace: { sourceId, path, mirrorIds, outcome, targetId, startDistance: 0, treeDistance: 0 },
    endDir: dir,
  });

  for (;;) {
    row += DELTA_ROW[dir];
    col += DELTA_COL[dir];

    if (row < 0 || col < 0 || row >= size || col >= size) {
      path.push({ row, col });
      return end('exit', null);
    }

    // A repeated (cell, direction) state means a closed mirror loop or a branch merging
    // into a path the same beam already covered.
    const stateKey = (row * size + col) * 4 + dir;
    if (visited.has(stateKey)) {
      path.push({ row, col });
      return end('loop', null);
    }
    visited.add(stateKey);

    const id = board.grid[row][col];
    if (id === null) {
      continue;
    }
    const node = board.nodes[id];
    if (node.exploded) {
      continue;
    }
    if (node.kind === 'mirror' && node.mirror !== null) {
      path.push({ row, col });
      mirrorIds.push(id);
      dir = reflectDirection(dir, node.mirror);
      continue;
    }
    path.push({ row, col });
    if (node.kind === 'prism') {
      return end('split', id);
    }
    return end('hit', id);
  }
}

/**
 * Follows a beam fired from `sourceId` in direction `startDir` until it hits a
 * live synapse, leaves the grid, starts looping between mirrors or reaches a prism.
 * Only the first segment is returned; use `traceBeamTree` to follow prism splits.
 */
export function traceBeam(board: BoardState, sourceId: string, startDir: Direction): BeamTrace {
  const source = board.nodes[sourceId];
  const { trace } = traceSegment(board, sourceId, { row: source.row, col: source.col }, startDir, new Set());
  trace.treeDistance = pathLength(trace.path);
  return trace;
}

/**
 * Follows a beam and every branch created by prisms, breadth first.
 * Returns all segments; segments with outcome `split` are followed by their children.
 */
export function traceBeamTree(board: BoardState, sourceId: string, startDir: Direction): BeamTrace[] {
  const source = board.nodes[sourceId];
  const visited = new Set<number>();
  const segments: BeamTrace[] = [];
  const queue: { start: GridPos; dir: Direction; startDistance: number }[] = [
    { start: { row: source.row, col: source.col }, dir: startDir, startDistance: 0 },
  ];

  for (let head = 0; head < queue.length; head += 1) {
    const { start, dir, startDistance } = queue[head];
    const { trace, endDir } = traceSegment(board, sourceId, start, dir, visited);
    trace.startDistance = startDistance;
    segments.push(trace);
    if (trace.outcome === 'split') {
      const prismPos = trace.path[trace.path.length - 1];
      const childStart = startDistance + pathLength(trace.path);
      for (const childDir of splitDirections(endDir)) {
        queue.push({ start: prismPos, dir: childDir, startDistance: childStart });
      }
    }
  }

  const treeDistance = segments.reduce((max, seg) => Math.max(max, seg.startDistance + pathLength(seg.path)), 0);
  for (const seg of segments) {
    seg.treeDistance = treeDistance;
  }
  return segments;
}

/**
 * Simulates the full chain reaction started by tapping `startId`.
 * The input board is never mutated; the settled board is returned in the result.
 */
export function runChain(board: BoardState, startId: string): ChainResult {
  const state = cloneBoard(board);
  const waves: ChainWave[] = [];

  if (!isTappable(state, startId)) {
    return { waves, board: state, explodedCount: 0, cleared: isCleared(state) };
  }

  let current: string[] = [startId];
  let explodedCount = 0;

  while (current.length > 0 && waves.length < MAX_WAVES) {
    for (const id of current) {
      state.nodes[id].exploded = true;
    }
    explodedCount += current.length;

    const beams: BeamTrace[] = [];
    const rotations: RotationEvent[] = [];
    const charges: ChargeEvent[] = [];
    const upcoming: string[] = [];
    const scheduled = new Set<string>();

    for (const id of current) {
      const source = state.nodes[id];
      for (const beam of source.dirs.flatMap((dir) => traceBeamTree(state, id, dir))) {
        beams.push(beam);
        if (beam.outcome !== 'hit' || beam.targetId === null) {
          continue;
        }

        const target = state.nodes[beam.targetId];
        if (scheduled.has(target.id)) {
          // Already detonating next wave: extra beams are simply absorbed.
          continue;
        }

        if (target.kind === 'emitter') {
          scheduled.add(target.id);
          upcoming.push(target.id);
        } else if (target.kind === 'rotator') {
          target.hits += 1;
          charges.push({ nodeId: target.id, hits: target.hits });
          if (target.hits === 1) {
            const fromDirs = [...target.dirs];
            target.dirs = sortDirections(target.dirs.map(rotateClockwise));
            rotations.push({ nodeId: target.id, fromDirs, toDirs: [...target.dirs] });
          } else {
            scheduled.add(target.id);
            upcoming.push(target.id);
          }
        }
      }
    }

    waves.push({ index: waves.length, exploded: [...current], beams, rotations, charges });
    current = upcoming;
  }

  return { waves, board: state, explodedCount, cleared: isCleared(state) };
}

/**
 * Exhaustively searches every tap sequence of length <= maxTaps.
 * Boards are tiny (at most 36 cells), so brute force is instant.
 */
export function solveBoard(board: BoardState, maxTaps: number): SolveResult {
  const solutions: string[][] = [];
  let sequencesTried = 0;

  const walk = (state: BoardState, sequence: string[]) => {
    for (const id of getTappableIds(state)) {
      sequencesTried += 1;
      const result = runChain(state, id);
      const nextSequence = [...sequence, id];
      if (result.cleared) {
        solutions.push(nextSequence);
      } else if (nextSequence.length < maxTaps) {
        walk(result.board, nextSequence);
      }
    }
  };

  walk(board, []);
  const minTaps = solutions.length > 0 ? Math.min(...solutions.map((s) => s.length)) : null;
  return { solvable: solutions.length > 0, minTaps, solutions, sequencesTried };
}

/**
 * Compact key of everything that can change during play: which synapses exploded and how many
 * hits each rotator took. Equal keys mean equal futures, so different tap orders that reach
 * the same position are searched only once.
 */
export function boardStateKey(board: BoardState): string {
  let key = '';
  for (const id of board.order) {
    const node = board.nodes[id];
    if (node.kind === 'emitter') {
      key += node.exploded ? 'x' : 'o';
    } else if (node.kind === 'rotator') {
      key += node.exploded ? 'x' : String(node.hits);
    }
  }
  return key;
}

export interface MinTapsResult {
  /** Fewest taps that clear the board within the limit, or null when none does. */
  minTaps: number | null;
  /** One shortest winning tap sequence (node ids), or null. */
  solution: string[] | null;
  /** Distinct board states that were expanded. */
  statesExpanded: number;
  /** True when the search stopped at `maxStates` before it could rule out a shorter solution. */
  truncated: boolean;
}

/**
 * Breadth-first search for the fewest taps that clear the board. States reached by different
 * tap orders are merged, which makes 4-5 tap puzzles on large boards searchable where
 * `solveBoard` (all sequences) would take far too long.
 */
export function findMinTaps(board: BoardState, maxTaps: number, maxStates = Infinity): MinTapsResult {
  if (isCleared(board)) {
    return { minTaps: 0, solution: [], statesExpanded: 0, truncated: false };
  }
  let layer = new Map<string, { board: BoardState; sequence: string[] }>();
  layer.set(boardStateKey(board), { board, sequence: [] });
  let statesExpanded = 0;

  for (let depth = 1; depth <= maxTaps; depth += 1) {
    const next = new Map<string, { board: BoardState; sequence: string[] }>();
    for (const { board: state, sequence } of layer.values()) {
      if (statesExpanded >= maxStates) {
        return { minTaps: null, solution: null, statesExpanded, truncated: true };
      }
      statesExpanded += 1;
      for (const id of getTappableIds(state)) {
        const result = runChain(state, id);
        if (result.cleared) {
          return { minTaps: depth, solution: [...sequence, id], statesExpanded, truncated: false };
        }
        if (depth < maxTaps) {
          const key = boardStateKey(result.board);
          if (!next.has(key)) {
            next.set(key, { board: result.board, sequence: [...sequence, id] });
          }
        }
      }
    }
    layer = next;
  }
  return { minTaps: null, solution: null, statesExpanded, truncated: false };
}

/** Applies a sequence of taps (by grid position) and returns every chain result. */
export function playSequence(
  board: BoardState,
  taps: readonly (readonly [number, number])[],
): { results: ChainResult[]; board: BoardState; cleared: boolean } {
  let state = board;
  const results: ChainResult[] = [];
  for (const [row, col] of taps) {
    const result = runChain(state, nodeId(row, col));
    results.push(result);
    state = result.board;
  }
  return { results, board: state, cleared: isCleared(state) };
}

/** Total number of explosions in the longest single chain of a result list. */
export function longestChain(results: readonly ChainResult[]): number {
  return results.reduce((best, result) => Math.max(best, result.explodedCount), 0);
}
