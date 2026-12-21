// The Dot Field's public types. The guide, with an example for every use, is at the top of index.ts.

// ───────────────────────────── maps ─────────────────────────────

/** One dot of a map: column, row, size (0 to 1, a share of the widest dot) and, when it has its own colour, "rrggbb". */
export type Cell = [col: number, row: number, size: number, hex?: string];

/** The unified format, still. `dot` is the widest dot's width as a share of the pitch. */
export interface StillMap {
  cols: number;
  rows: number;
  dot: number;
  cells: Cell[];
}

/** The unified format, animated. */
export interface AnimMap {
  cols: number;
  rows: number;
  dot: number;
  fps: number;
  frames: Cell[][];
}

/** What scripts/bake-dots.mjs writes into maps/: the same figure, packed (the script's header explains the packing). */
export interface PackedMap {
  cols: number;
  rows: number;
  dot: number;
  fps?: number;
  ox?: number;
  oy?: number;
  w?: number;
  pal?: (string | null)[];
  f: string[];
}

/** One frame, unpacked into typed arrays. */
export interface Frame {
  /** How many dots. */
  n: number;
  /** Column and row of each dot, counted from the box's top left (may be negative: a cell outside the box). */
  col: Float32Array;
  row: Float32Array;
  /** 0 to 1. */
  size: Float32Array;
  /** Palette index. */
  pal: Uint8Array;
  /** The cell's index on the map's whole grid (w across), for pairing frame to frame. */
  at: Int32Array;
}

/** A map ready for the engine: what unpack() returns, and what every method that takes a map also accepts. */
export interface DotMap {
  cols: number;
  rows: number;
  dot: number;
  fps: number;
  /** null is "the sprite's own colour". */
  pal: (string | null)[];
  frames: Frame[];
  /** The whole grid the frames are drawn on (the box plus any cells outside it). */
  w: number;
  h: number;
}

export type MapInput = StillMap | AnimMap | PackedMap | DotMap;

// ───────────────────────────── values ─────────────────────────────

/**
 * A colour: "#rgb", "#rrggbb", "rrggbb", any CSS colour, a token's name ("--persimmon", read from
 * :root when it is asked for), or [r, g, b, a?] with each from 0 to 1.
 */
export type ColorInput = string | readonly [number, number, number, number?];

/** red, green, blue, alpha, each 0 to 1. */
export type RGBA = [number, number, number, number];

export interface Point {
  x: number;
  y: number;
}

/**
 * Where a sprite's centre is:
 *   an element     its box, measured live (it follows the page as it scrolls);
 *   { x, y }       a point of the window;
 *   { pageX, pageY } a point of the page (it scrolls with the page);
 *   'pointer'      the pointer, followed on a spring;
 *   'center'       the middle of the window.
 */
export type Place = Element | Point | { pageX: number; pageY: number } | 'pointer' | 'center';

/** An easing by name, or your own: 'out' is the site's expo-out. */
export type Ease = 'out' | 'inout' | 'linear' | 'back' | ((t: number) => number);

/**
 * The order in which dots set off when a change is staggered:
 *   'angle' sweeps round the centre, 'out' from the centre outward, 'in' the other way,
 *   'x' left to right, 'y' top to bottom, 'random', or a point of the window to spread from.
 */
export type Order = 'angle' | 'out' | 'in' | 'x' | 'y' | 'random' | Point;

/** How the dots of two figures are matched: sorted by angle and radius, or each to its nearest. */
export type Pairing = 'angle' | 'nearest';

export interface PointerOptions {
  /** How far the pointer reaches, in px (90). */
  radius?: number;
  /** How far the nearest dots are pushed, in px (16). */
  push?: number;
  /** How much the nearest dots brighten, 0 to 1 (0.25). */
  light?: number;
}

// ───────────────────────────── a sprite ─────────────────────────────

export interface Look {
  /** px. The site's pitch (--dot) by default. */
  pitch?: number;
  /**
   * The figure's size as a multiple of the pitch: whole numbers keep it on the site's grid.
   * A morph keeps the size unless it names another.
   */
  scale?: number;
  /** Radians, about the centre. */
  rotation?: number;
  /** 0 to 1, over the whole sprite. */
  alpha?: number;
  /** Out of focus: 0 sharp, 1 a soft disc about twice as wide. WebGL only. */
  blur?: number;
  /** A lamp's halo round each dot, added to what is under it: 0 to 1. For dots on night. WebGL only. */
  glow?: number;
  /** The colour of cells that have none of their own. The ground's text colour (--fg) by default. */
  color?: ColorInput;
  /**
   * The palette of the sprite's map, replaced index by index (null keeps the map's). It belongs to
   * that map only: a morph to another map names its own.
   */
  colors?: (ColorInput | null)[];
  /** The spring every dot rides: stiffness in 1/s² (170), damping as a ratio (1 is critical: no wobble). */
  stiffness?: number;
  damping?: number;
  /** No springs: dots are exactly where they are told to be (for scrubbing to the pixel). */
  rigid?: boolean;
  /** React to the pointer. */
  pointer?: boolean | PointerOptions;
  /** Draw order: higher is in front. Reveals 0, figures 10, the logo 20, the cursor 90, the curtain 100. */
  z?: number;
}

export interface Change {
  /** ms, for the whole change (600). */
  duration?: number;
  ease?: Ease;
  /** 0 to 0.9: the share of the duration over which the dots set off one after another (0.3). */
  stagger?: number;
  order?: Order;
}

export interface MorphOptions extends Change {
  /** Which frame of an animated map (0). */
  frame?: number;
  /** The new figure's size as a multiple of the pitch (the size the sprite has now). */
  scale?: number;
  /** The new map's palette, replaced index by index. */
  colors?: (ColorInput | null)[];
  pair?: Pairing;
}

/** How a new sprite's dots arrive: there at once, grown where they stand, gathered from all round, or from a point. */
export type Enter = 'place' | 'grow' | 'scatter' | Point;

export interface SpriteOptions extends Look, Change {
  /** Where its centre is. The middle of the window by default. */
  at?: Place;
  /** With an element: where in its box the centre sits, 0 to 1 each way ([0.5, 0.5]). */
  align?: [number, number];
  /** px, added to the place. */
  offset?: [number, number];
  /**
   * 'box' takes the pitch from the element (its width over the map's columns), so the dots lie
   * exactly on an inline SVG whose viewBox is the map's grid. 'pitch' (the default) keeps the pitch.
   */
  fit?: 'pitch' | 'box';
  /** Which frame of an animated map to begin on (0). */
  frame?: number;
  /** Outlive astro:before-swap. Without it the sprite is released when its page leaves. */
  persist?: boolean;
  /** How the dots arrive ('place'). 'grow', 'scatter' and a point take the Change options. */
  enter?: Enter;
  /**
   * Whether the dots ride with the place when it moves (an element scrolling) or spring after it.
   * True for elements and page points, false for window points and the pointer.
   */
  glue?: boolean;
}

export interface PlayOptions {
  /** The map's own by default. */
  fps?: number;
  /** How many times through (Infinity). */
  times?: number;
  /** First and last frame of the run (the whole map). */
  from?: number;
  to?: number;
  /** There and back. */
  yoyo?: boolean;
}

export interface RampOptions {
  /** Only dots of this palette index (0 is the map's first colour). All dots by default. */
  only?: number;
  /** 0 to 1: how far apart in time the first and last dot turn (0.6). */
  spread?: number;
  order?: Order;
}

export interface HomeTarget {
  /**
   * Where the dots land, measured live every frame: an inline SVG (its <circle>s, or a <path> of
   * two-arc dots as the logo's), or any element's box.
   */
  to: Element;
  /** With a plain element: the figure to lay in its box (pitch = box width / map columns). Without one, the box is filled at the sprite's pitch. */
  map?: MapInput;
  frame?: number;
  /** The colour to land in. By default: the map's, else the element's computed fill or text colour. */
  color?: ColorInput;
  /** Called once every dot of this target is exactly in place: show the element now. */
  onLanded?: () => void;
  /** ms the landed dots stay on top after onLanded, while the element paints under them (80). */
  hold?: number;
  /**
   * The landed dots' radius against the target's own (1). Small dots that nearly touch (the
   * logo's, 2.6 px) come out heavier on the canvas than in the SVG, whose soft edges do not add
   * up in the gaps: there a little under 1 makes the swap invisible (LOGO_WEIGHT in maps.ts).
   */
  weight?: number;
}

export interface BurstOptions {
  /** The centre of the blast, a point of the window. The sprite's centre by default. */
  origin?: Point;
  /** px/s for the fastest dots (1400). */
  power?: number;
  /** px/s², downward (2400). */
  gravity?: number;
  /** 1/s: how fast the air slows them (2.6). */
  drag?: number;
  /** ms before the falling dots begin to fade, and how long the fade takes ([350, 500]). */
  fade?: [number, number];
  /** Subsets that fly to DOM targets instead of falling. */
  home?: HomeTarget[];
  /** ms from the burst until the last homing dot is exactly in place, about (900). Most are there well before. */
  flight?: number;
}

export interface RevealOptions {
  /**
   * When to play: 'visible' (the default) hides the picture until it scrolls into view, then plays
   * once; 'now' plays at once; 'manual' waits for halftone() and resolve().
   */
  when?: 'visible' | 'now' | 'manual';
  /** The most dots to spend (480). The grid is the coarsest whole multiple of the pitch that fits. */
  max?: number;
  /** 'ink' (the ground's text colour), 'own' (each dot the picture's colour there), or a colour. */
  color?: 'ink' | 'own' | ColorInput;
  /** Dots stand for darkness ('paper', the default) or for light ('dark'). */
  ground?: 'paper' | 'dark';
  /** ms: the dots coming in, and the picture resolving ([360, 520]). */
  duration?: [number, number];
  order?: Order;
  z?: number;
}

export interface CurtainOptions {
  /** The leading dots' colour, --persimmon by default (behind the ring they are the ground's ink). */
  color?: ColorInput;
  z?: number;
  persist?: boolean;
}

export interface FloodOptions {
  color?: ColorInput;
  /** ms (700). */
  duration?: number;
  /** With open() and close(): the point the light spreads from. The middle of the window by default. */
  origin?: Point;
}

export interface Stats {
  /** 'webgl2' or 'canvas2d'. */
  renderer: string;
  /** Dots drawn in the last frame, and dots held by sprites. */
  drawn: number;
  held: number;
  max: number;
  /** ms between frames over the last 240: median, 95th percentile, longest. */
  frame: { p50: number; p95: number; max: number };
  /** ms of the engine's own work in a frame (simulation, upload, draw call). */
  work: { p50: number; p95: number; max: number };
  frames: number;
  awake: boolean;
}
