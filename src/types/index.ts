/**
 * Shared domain types for RoSynapse.
 *
 * Grid coordinates use `row` (top -> bottom) and `col` (left -> right).
 */

/** Cardinal direction: 0 = up (north), 1 = right (east), 2 = down (south), 3 = left (west). */
export type Direction = 0 | 1 | 2 | 3;

/**
 * Mirror orientation.
 * '/'  runs from bottom-left to top-right.
 * '\\' runs from top-left to bottom-right.
 */
export type MirrorType = '/' | '\\';

/**
 * emitter  - directional synapse (single, double or 4-way arrows). Explodes when triggered.
 * rotator  - rotating synapse. First beam hit rotates it 90deg clockwise, second hit detonates it.
 * mirror   - deflector. Reflects beams by 90deg, never needs to explode.
 * prism    - splitter. Splits a beam into the two directions perpendicular to it, never needs to explode.
 */
export type NodeKind = 'emitter' | 'rotator' | 'mirror' | 'prism';

export interface GridPos {
  row: number;
  col: number;
}

export interface SynapseNode {
  id: string;
  kind: NodeKind;
  row: number;
  col: number;
  /** Current arrow directions (sorted ascending). Empty for mirrors and prisms. */
  dirs: Direction[];
  /** Arrow directions at level start, used to animate rotations. Empty for mirrors and prisms. */
  initialDirs: Direction[];
  /** Mirror orientation, or null for every other kind. */
  mirror: MirrorType | null;
  /** Number of beam hits received so far (only meaningful for rotators). */
  hits: number;
  /** Exploded nodes are removed from play: beams pass through their cell. */
  exploded: boolean;
}

export interface BoardState {
  size: number;
  nodes: Record<string, SynapseNode>;
  /** Node ids in reading order (row-major). Gives a stable render order. */
  order: string[];
  /** grid[row][col] -> node id, or null for an empty cell. */
  grid: (string | null)[][];
}

export interface LevelDef {
  /** 1-based level number, also used as the progress key. */
  id: number;
  title: string;
  /** Short tutorial / flavour line shown above the board. */
  hint: string;
  /** Number of manual triggers (taps) the player may use. */
  taps: number;
  /**
   * Board layout: one line per row, cells separated by whitespace.
   *
   * Tokens:
   *   .            empty cell
   *   ^ > v <      emitter arrows; combine them for multi-arrow emitters, e.g. `<>`, `^v`, `^>`
   *   +            4-way emitter (same as `^>v<`)
   *   r + arrows   rotating synapse, e.g. `r>`, `r^v`
   *   /  \         mirrors
   *   *            prism (beam splitter)
   */
  layout: string;
  /** A verified optimal solution (sequence of [row, col] taps). Checked by scripts/verify-levels.ts. */
  solution: [number, number][];
}

/**
 * hit   - absorbed by a live synapse (`targetId`).
 * exit  - left the grid.
 * loop  - reached a (cell, direction) state that this beam, or another branch of it, already passed.
 * split - reached a prism (`targetId`); two child segments continue from the prism cell.
 */
export type BeamOutcome = 'hit' | 'exit' | 'loop' | 'split';

/**
 * One straight-or-mirrored segment of a beam. A beam without prisms is a single
 * segment; every prism it meets ends the segment and starts two child segments.
 */
export interface BeamTrace {
  /** The synapse that fired the beam (shared by all segments of a split beam). */
  sourceId: string;
  /**
   * Grid-space polyline: the start cell (source or prism), every mirror cell where the beam
   * turns, and the end cell. For `exit` outcomes the end cell lies just outside the grid.
   */
  path: GridPos[];
  /** Mirrors in the order the segment touches them. */
  mirrorIds: string[];
  outcome: BeamOutcome;
  /** Hit synapse for `hit`, prism for `split`, otherwise null. */
  targetId: string | null;
  /** Distance in cells the beam travelled before this segment starts (0 for the first segment). */
  startDistance: number;
  /** Longest distance in cells reached by any segment of the same beam; used to time animations. */
  treeDistance: number;
}

export interface RotationEvent {
  nodeId: string;
  fromDirs: Direction[];
  toDirs: Direction[];
}

export interface ChargeEvent {
  nodeId: string;
  /** Hit count after this hit (1 = rotated, 2 = detonating next wave). */
  hits: number;
}

export interface ChainWave {
  /** 0-based wave index inside a single chain reaction. */
  index: number;
  /** Nodes that explode at the beginning of this wave. */
  exploded: string[];
  /** Beams fired by the exploding nodes. */
  beams: BeamTrace[];
  /** Rotators that turned because of this wave's beams. */
  rotations: RotationEvent[];
  /** Rotator hit counter updates caused by this wave's beams. */
  charges: ChargeEvent[];
}

export interface ChainResult {
  waves: ChainWave[];
  /** Board state after the whole chain settled. */
  board: BoardState;
  /** Number of synapses destroyed by this chain. */
  explodedCount: number;
  /** True when no synapse (emitter / rotator) is left on the board. */
  cleared: boolean;
}

export interface SolveResult {
  solvable: boolean;
  /** Fewest taps that clear the board, or null when unsolvable. */
  minTaps: number | null;
  /** Every winning tap sequence (node ids) within the tap limit. */
  solutions: string[][];
  /** Total number of distinct tap sequences that were simulated. */
  sequencesTried: number;
}

export interface LevelProgress {
  /** Fewest taps used to clear the level. */
  bestTaps: number;
  /** Longest single chain (explosions) achieved on this level. */
  bestCombo: number;
}

export interface ProgressData {
  version: 1;
  completed: Record<string, LevelProgress>;
}

export interface SettingsData {
  sound: boolean;
  haptics: boolean;
}

export type ScreenName = 'home' | 'levels' | 'game';
