// Dots to Rive Markup Language. No dependencies.
//
// A scene folder holds two hand-written files and one written by this:
//
//   scene.config.mjs     which figures the scene has: their sources, where they sit, their groups,
//                        their frame animations (export default { pitch, figures })
//   scene.template.xml   the scene as RML, written by hand, with slots where the dots go and
//                        names where RML wants numeric ids
//   scene.rml            the two put together (node site/rive/tools/build.mjs <folder>): never edit it
//
// Slots are XML comments on a line of their own:
//
//   <!-- @dots bird -->                 the figure: a Node "bird" (id @bird) holding a Node per group
//                                       (id @bird.wing ...), each holding its dots
//   <!-- @dots bird.wing under="12.5,6.5,-1.5708" -->
//                                       one group alone, to put under a bone or a node of your own:
//                                       under says where that parent sits in the figure's space
//                                       (x, y in grid units, then its rotation in radians), and
//                                       the group is placed so that its dots stay where they were.
//                                       x, y, rotation, scaleX, scaleY, opacity set the group
//                                       node's own attributes instead
//   <!-- @dots bird.wing bind="@vm-@vm.ink" color="121211" -->
//                                       a merged group of one colour, with its fill reachable:
//                                       bind ties the fill's colour to a colour of the view model
//                                       (the page sets it: ink on paper, paper on night), fill="@name"
//                                       gives the fill's SolidColor that id, so a timeline of yours
//                                       can key its colorValue, and color (rrggbb) is the colour
//                                       written into the file in place of the source's
//   <!-- @keys bird.rest -->            KeyedObjects for inside a LinearAnimation you write: the rest
//                                       pose of every dot (and the figure's y) that any animation moves
//   <!-- @keys bird.flap -->            ... and one animation's keys
//   <!-- @animation bird.flap name="Flap" -->
//                                       the whole LinearAnimation (id @bird.flap), fps and length
//                                       from the source; name, loop ("loop", "oneShot", "pingPong"),
//                                       quantize, speed can be given
//
// Names for ids: write id="@hop" and objectId="@hop" (or stateToId, animationId, a bind path
// "@vm-@vm.hover") anywhere in the template. Each name becomes a numeric id, the same one
// wherever it is used. A name used but never given to an element with id="@name" is an error.
// Numeric ids (0:7) still work beside them: names are numbered 1:1, 1:2, ...
//
// Names the generator gives (use them in keys and binds you write by hand):
//   @bird                 the figure's Node, at the figure's place (at, in grid units, times the pitch).
//                         If any frame animation bobs (a frame with a dy), the generator keys its y:
//                         move the figure with a Node of your own round the slot instead.
//   @bird.wing            a group's Node, at 0, 0 in the figure: key its x and y as plain offsets
//   @bird.wing.pivot      inside it, only when the group has a pivot: a Node at the pivot, holding
//                         the dots. Key its rotation and scale; the group turns about the pivot.
//   @bird.c5r3            the dot in column 5, row 3 (with the colour, @bird.c5r3.bdbcb7, where two
//                         colours share a cell; a negative column or row is written m1). In a merged
//                         group it is the dot's Ellipse (x, y, width, height can be keyed); in a group
//                         with mode "each" it is the dot's own Shape (x, y, opacity, scaleX, scaleY),
//                         @bird.c5r3.path is its Ellipse and @bird.c5r3.color its SolidColor.
//                         A dot gets its id only when a generated key or the template names it.
//   @bird.rest, @bird.flap  the LinearAnimations that <!-- @animation ... --> writes
//
// The config (scene.config.mjs):
//   export default {
//     pitch: 10,                          // artboard units per grid unit: keep 10
//     figures: {
//       bird: {
//         figure: svgFigure('logo/magpie-dots-small.svg'),   // the rest pose (sources.mjs)
//         at: [1, 2],                     // where the figure's cell 0, 0 has its top left corner on
//                                         // the artboard, in grid units
//         mode: 'merged',                 // 'merged' (default): a group's dots of one colour are
//                                         // ellipses in one Shape under one Fill, about 22 bytes a
//                                         // dot. 'each': a Shape, Ellipse, Fill and SolidColor a dot,
//                                         // about 40 bytes, for dots keyed by opacity or colour.
//         groups: {                       // in drawing order: the first group is drawn on top
//           wing: { cells: [[4, 0], ...], match: (dot) => dot.rest === 0, pivot: [12.5, 6.5], mode: 'each' },
//           tail: [[0, 7], [1, 7]],       // a plain list of cells is enough
//         },                              // cells: groupsFromMap() draws them as text. match: a rule,
//                                         // given { col, row, d, color, rest } (rest is 0 for a dot
//                                         // only an animation shows). pivot: grid units, in the figure
//         rest: 'body',                   // the group of every dot no group claims (default 'body')
//         animations: {
//           flap: {                       // frames: each dot is keyed on and off, stepped, at the
//             frames: pathFrames('logo/magpie-dots-small-flap.json', { colors: bird.colors }),
//             key: 'width',               // source's fps. key: 'width' (default in a merged group: the
//                                         // ellipse's width goes to 0, one property a dot), 'size'
//                                         // (width and height, used by itself when sizes change),
//                                         // 'opacity' (default with mode 'each')
//             loop: 'loop', fps: 12, quantize: true,   // defaults: loop, the source's fps, quantized
//           },
//           burst: {                      // tracks: keys you compute, for each dot
//             fps: 60, duration: 36, loop: 'oneShot',
//             tracks: (dot) => ({         // return nothing to leave a dot alone
//               dx: [[0, 0, [0.16, 1, 0.3, 1]], [30, 2.5]],   // [frame, value, ease]: offsets from
//               dy: [[0, 0, [0.16, 1, 0.3, 1]], [30, -1]],    // the dot's place, in grid units
//               size: [[0, 1, 'linear'], [36, 0.3]],          // 1 is the dot as drawn
//               opacity: [[0, 1], [12, 1, 'linear'], [36, 0]],  // mode 'each' only; so is
//               color: [[0, 'ff7c32'], [20, 'e2481b']],         // color (rrggbb)
//             }),                         // ease: none or 'hold' (a step), 'linear', or the four
//           },                            // numbers of a cubic-bezier, for the segment that follows
//         },
//       },
//     },
//   };
// Every generated animation of a figure keys every dot property that any of them moves (at
// frame 0, to its rest value, where it does not move it itself), and @bird.rest keys them all at
// rest: whichever state a layer comes from, the pose is whole. An animation you write by hand
// for the same layer must do the same for what it moves: <!-- @keys bird.rest --> inside it.

const fmt = (n) => {
  const s = Number(n.toFixed(4)).toString();
  return s === '-0' ? '0' : s;
};
const argb = (color) => `FF${color.toUpperCase()}`;
const cellKey = (dot) => `${dot.col},${dot.row},${dot.color}`;

/** Normalise one figure of a config: its dots, groups, and animations compiled to tracks. */
export function prepareFigure(name, spec, pitch) {
  const figure = spec.figure;
  if (!figure?.dots) throw new Error(`figure "${name}": give it figure: svgFigure(...) or cellsFigure(...)`);
  const at = spec.at ?? [0, 0];
  const warnings = [];

  // Every dot the figure ever shows: the rest pose's, then any that only a frame shows.
  const dots = new Map();
  for (const dot of figure.dots) dots.set(cellKey(dot), { ...dot, rest: dot.d, key: cellKey(dot) });
  const animations = {};
  let bobs = false;
  for (const [animName, anim] of Object.entries(spec.animations ?? {})) {
    if (anim.frames) {
      for (const frame of anim.frames.frames) {
        if (frame.dy) bobs = true;
        for (const dot of frame.dots) {
          const known = dots.get(cellKey(dot));
          if (!known) dots.set(cellKey(dot), { ...dot, rest: 0, key: cellKey(dot) });
          else if (dot.d > known.d) known.d = dot.d;
        }
      }
    }
    animations[animName] = anim;
  }

  // Ids: @figure.c<col>r<row>, with the colour added where two colours share a cell.
  const perCell = new Map();
  for (const dot of dots.values()) perCell.set(`${dot.col},${dot.row}`, (perCell.get(`${dot.col},${dot.row}`) ?? 0) + 1);
  const cellName = (n) => (n < 0 ? `m${-n}` : String(n));
  for (const dot of dots.values()) {
    const shared = perCell.get(`${dot.col},${dot.row}`) > 1;
    dot.id = `@${name}.c${cellName(dot.col)}r${cellName(dot.row)}${shared ? `.${dot.color}` : ''}`;
  }

  // Groups, in the order given: the first is drawn on top. A group is a list of cells, or
  // { cells, match, pivot, mode }: match(dot) picks dots by rule, pivot is the group node's place
  // (grid units, in the figure's own space: [9.5, 6.5] is the centre of cell 9, 6).
  const restName = spec.rest ?? 'body';
  const groups = new Map();
  const groupOf = new Map();
  const addGroup = (groupName, options = {}) => {
    if (!groups.has(groupName)) groups.set(groupName, { name: groupName, pivot: options.pivot ?? [0, 0], mode: options.mode ?? spec.mode ?? 'merged', dots: [] });
    return groups.get(groupName);
  };
  for (const [groupName, value] of Object.entries(spec.groups ?? {})) {
    const options = Array.isArray(value) ? { cells: value } : value;
    addGroup(groupName, options);
    const wanted = new Set((options.cells ?? []).map(([col, row]) => `${col},${row}`));
    const found = new Set();
    for (const dot of dots.values()) {
      const cell = `${dot.col},${dot.row}`;
      const listed = wanted.has(cell);
      if (listed) found.add(cell);
      if (!listed && !(options.match && options.match(dot))) continue;
      if (groupOf.has(dot.key)) {
        if (listed) warnings.push(`${name}: cell ${cell} is in "${groupOf.get(dot.key)}" and in "${groupName}": the first wins`);
      } else groupOf.set(dot.key, groupName);
    }
    for (const cell of wanted) if (!found.has(cell)) warnings.push(`${name}.${groupName}: no dot at cell ${cell} in any pose`);
  }
  for (const dot of dots.values()) {
    const groupName = groupOf.get(dot.key) ?? restName;
    dot.group = groupName;
    addGroup(groupName).dots.push(dot);
  }
  for (const group of groups.values()) {
    group.dots.sort((a, b) => a.row - b.row || a.col - b.col || a.color.localeCompare(b.color));
    if (group.mode !== 'merged' && group.mode !== 'each') throw new Error(`${name}.${group.name}: mode is "merged" or "each", not "${group.mode}"`);
  }

  // Animations as tracks: for each dot, for each property, [[frame, value, ease]].
  const compiled = {};
  for (const [animName, anim] of Object.entries(animations)) {
    compiled[animName] = anim.frames ? compileFrames(name, animName, anim, dots, groups, warnings) : compileTracks(name, animName, anim, dots);
  }

  // What any animation moves, and where it rests: the rest pose's keys.
  const moved = new Map(); // dot key -> Set of properties
  for (const anim of Object.values(compiled)) {
    for (const [key, tracks] of anim.dotTracks) {
      if (!moved.has(key)) moved.set(key, new Set());
      for (const property of Object.keys(tracks)) moved.get(key).add(property);
    }
  }
  return { name, at, pitch, dots, groups, animations: compiled, moved, bobs, warnings, figure };
}

const REST = { dx: () => 0, dy: () => 0, size: (dot) => (dot.rest ? dot.rest / dot.d : 0), w: (dot) => (dot.rest ? 1 : 0), opacity: (dot) => (dot.rest ? 1 : 0), color: (dot) => dot.color };

function compileFrames(figureName, animName, anim, dots, groups, warnings) {
  const set = anim.frames;
  const count = set.frames.length;
  const groupMode = new Map([...groups.values()].flatMap((group) => group.dots.map((dot) => [dot.key, group.mode])));
  const perFrame = set.frames.map((frame) => new Map(frame.dots.map((dot) => [cellKey(dot), dot.d])));
  const dotTracks = new Map();
  for (const dot of dots.values()) {
    const sizes = perFrame.map((frame) => frame.get(dot.key) ?? 0);
    const varies = sizes.some((d) => d !== 0 && d !== dot.d) || (dot.rest !== 0 && dot.rest !== dot.d);
    const mode = groupMode.get(dot.key);
    // How a dot goes on and off: "width" keys only the ellipse's width (0 or d: an ellipse with
    // no width draws nothing), "size" keys width and height, "opacity" keys a dot's own shape.
    let how = anim.key ?? (varies ? 'size' : mode === 'each' ? 'opacity' : 'width');
    if (how === 'opacity' && mode !== 'each') throw new Error(`${figureName}.${animName}: key "opacity" needs mode "each" (a shape per dot)`);
    if (how !== 'size' && varies) {
      warnings.push(`${figureName}.${animName}: dot ${dot.id} changes size between frames, so it is keyed by size, not ${how}`);
      how = 'size';
    }
    const property = how === 'width' ? 'w' : how;
    const values = sizes.map((d) => (how === 'size' ? d / dot.d : d ? 1 : 0));
    dot.onOff = dot.onOff ?? how; // how its rest pose is written when it rests switched off
    dotTracks.set(dot.key, { [property]: values.map((value, frame) => [frame, value]) });
  }
  // Only dots that some animation of the figure changes are keyed at all: see emitKeys.
  const rootTrack = set.frames.map((frame, i) => [i, frame.dy ?? 0]);
  return {
    kind: 'frames',
    fps: anim.fps ?? set.fps,
    duration: anim.duration ?? count,
    loop: anim.loop ?? 'loop',
    quantize: anim.quantize ?? true,
    name: anim.name,
    dotTracks,
    rootTrack,
  };
}

function compileTracks(figureName, animName, anim, dots) {
  if (typeof anim.tracks !== 'function') throw new Error(`${figureName}.${animName}: give it frames: ... or tracks: (dot) => ({ ... })`);
  const dotTracks = new Map();
  for (const dot of dots.values()) {
    const tracks = anim.tracks(dot);
    if (!tracks) continue;
    for (const property of Object.keys(tracks)) {
      if (!(property in REST) || property === 'w') throw new Error(`${figureName}.${animName}: a dot track is dx, dy, size, opacity or color, not "${property}"`);
    }
    if (tracks.color) tracks.color = tracks.color.map(([frame, value, ease]) => [frame, String(value).replace(/^#/, '').toLowerCase(), ease]);
    dotTracks.set(dot.key, tracks);
  }
  return {
    kind: 'tracks',
    fps: anim.fps ?? 60,
    duration: anim.duration ?? Math.max(1, ...[...dotTracks.values()].flatMap((tracks) => Object.values(tracks).flatMap((keys) => keys.map((key) => key[0])))),
    loop: anim.loop ?? 'oneShot',
    quantize: anim.quantize ?? false,
    name: anim.name,
    dotTracks,
    rootTrack: null,
  };
}

// ---------------------------------------------------------------------------------------------
// Emitting

/** Which dots need an id: those a generated key or the template names. */
function neededIds(figure, templateText) {
  const need = new Set();
  for (const [key, properties] of changing(figure)) if (properties.size) need.add(key);
  for (const dot of figure.dots.values()) if (templateText.includes(dot.id)) need.add(dot.key);
  return need;
}

/** dot key -> the properties that really change in some animation (differ from rest somewhere). */
function changing(figure) {
  if (figure.changing) return figure.changing;
  const out = new Map();
  for (const anim of Object.values(figure.animations)) {
    for (const [key, tracks] of anim.dotTracks) {
      const dot = figure.dots.get(key);
      for (const [property, keys] of Object.entries(tracks)) {
        const rest = REST[property](dot);
        if (keys.some(([, value]) => value !== rest)) {
          if (!out.has(key)) out.set(key, new Set());
          out.get(key).add(property);
        }
      }
    }
  }
  figure.changing = out;
  return out;
}

function dotXml(figure, group, dot, withId) {
  const P = figure.pitch;
  const x = (dot.col + 0.5 - group.pivot[0]) * P;
  const y = (dot.row + 0.5 - group.pivot[1]) * P;
  const d = dot.d * P;
  const off = dot.rest === 0;
  const restD = dot.rest ? dot.rest * P : d;
  if (group.mode === 'merged') {
    const width = off ? 0 : restD;
    const height = off && dot.onOff === 'size' ? 0 : restD;
    return `<Ellipse x="${fmt(x)}" y="${fmt(y)}" width="${fmt(width)}" height="${fmt(height)}"${withId ? ` id="${dot.id}"` : ''}/>`;
  }
  const opacity = off && dot.onOff === 'opacity' ? ' opacity="0"' : '';
  const w = off && dot.onOff !== 'opacity' ? 0 : restD;
  const h = off && dot.onOff === 'size' ? 0 : restD;
  const ids = withId ? [` id="${dot.id}"`, ` id="${dot.id}.path"`, ` id="${dot.id}.color"`] : ['', '', ''];
  return `<Shape x="${fmt(x)}" y="${fmt(y)}"${opacity}${ids[0]}><Ellipse width="${fmt(w)}" height="${fmt(h)}"${ids[1]}/><Fill><SolidColor colorValue="${argb(dot.color)}"${ids[2]}/></Fill></Shape>`;
}

// A group is a Node at the figure's origin (id @figure.group): key its x and y as plain offsets.
// A group with a pivot holds a second Node at the pivot (id @figure.group.pivot): key that
// one's rotation and scale, and the group turns about its pivot.
function groupXml(figure, group, need, options = {}) {
  const P = figure.pitch;
  const { under, fill, bind, color: paint, ...overrides } = options;
  if (fill || bind || paint) {
    const where = `@dots ${figure.name}.${group.name}`;
    if (group.mode !== 'merged') throw new Error(`${where}: fill, bind and color are for a merged group (a dot of a group with mode "each" has its own fill, @${figure.name}.c<col>r<row>.color)`);
    const colors = new Set(group.dots.map((dot) => dot.color));
    if (colors.size > 1) throw new Error(`${where}: fill, bind and color need a group of one colour; this one has ${[...colors].join(', ')}`);
    if (fill && !/^@[A-Za-z_][\w.]*$/.test(fill)) throw new Error(`${where}: fill="${fill}" is not a name: write fill="@name"`);
    if (paint && !/^[0-9a-fA-F]{6}$/.test(paint)) throw new Error(`${where}: color="${paint}" is not six hex digits`);
  }
  const attrs = { ...overrides };
  if (under) {
    // The parent (a bone, a node of your own) sits at x, y (grid units, in the figure's space)
    // turned by r radians: undo that, so the dots stay where the figure has them.
    const [ux, uy, r = 0] = under.split(',').map(Number);
    if (![ux, uy, r].every(Number.isFinite)) throw new Error(`under="${under}": write under="x,y" or under="x,y,rotation" (grid units, radians)`);
    const cos = Math.cos(-r);
    const sin = Math.sin(-r);
    attrs.x = fmt((-ux * cos + uy * sin) * P);
    attrs.y = fmt((-ux * sin - uy * cos) * P);
    attrs.rotation = fmt(-r);
  }
  const transform = Object.entries(attrs)
    .filter(([key, value]) => !((key === 'x' || key === 'y' || key === 'rotation') && Number(value) === 0))
    .map(([key, value]) => ` ${key}="${value}"`)
    .join('');
  const pivoted = group.pivot[0] !== 0 || group.pivot[1] !== 0;
  const lines = [`<Node${transform} name="${group.name}" id="@${figure.name}.${group.name}">`];
  const body = [];
  if (group.mode === 'merged') {
    const colors = [...new Set(group.dots.map((dot) => dot.color))];
    for (const color of colors) {
      body.push(`<Shape name="${group.name} ${color}">`);
      for (const dot of group.dots) if (dot.color === color) body.push(`    ${dotXml(figure, group, dot, need.has(dot.key))}`);
      // The fill: plain, or with an id a timeline can key (fill), or bound to a colour of the
      // view model (bind; 37 is the property key of a SolidColor's colorValue).
      const solid = `<SolidColor colorValue="${argb(paint ?? color)}"${fill ? ` id="${fill}"` : ''}`;
      body.push(`    <Fill>${bind ? `${solid}><DataBindContext sourcePathIds="${bind}" propertyKey="37"/></SolidColor>` : `${solid}/>`}</Fill>`, '</Shape>');
    }
  } else {
    for (const dot of group.dots) body.push(dotXml(figure, group, dot, need.has(dot.key)));
  }
  if (pivoted) {
    lines.push(`    <Node x="${fmt(group.pivot[0] * P)}" y="${fmt(group.pivot[1] * P)}" name="${group.name} pivot" id="@${figure.name}.${group.name}.pivot">`);
    for (const line of body) lines.push(`        ${line}`);
    lines.push('    </Node>');
  } else {
    for (const line of body) lines.push(`    ${line}`);
  }
  lines.push('</Node>');
  return lines;
}

function figureXml(figure, need) {
  const P = figure.pitch;
  const lines = [`<Node x="${fmt(figure.at[0] * P)}" y="${fmt(figure.at[1] * P)}" name="${figure.name}" id="@${figure.name}">`];
  for (const group of figure.groups.values()) for (const line of groupXml(figure, group, need)) lines.push(`    ${line}`);
  lines.push('</Node>');
  return lines;
}

function keyXml(type, frame, value, ease) {
  const head = `<${type} value="${value}"${frame ? ` frame="${frame}"` : ''}`;
  if (ease === undefined || ease === 'hold') return `${head}/>`;
  if (ease === 'linear') return `${head} interpolationType="linear"/>`;
  if (Array.isArray(ease) && ease.length === 4) {
    return `${head} interpolationType="cubic"><CubicEaseInterpolator x1="${fmt(ease[0])}" y1="${fmt(ease[1])}" x2="${fmt(ease[2])}" y2="${fmt(ease[3])}"/></${type}>`;
  }
  throw new Error(`an ease is "hold", "linear" or [x1, y1, x2, y2], not ${JSON.stringify(ease)}`);
}

// Drop a key that repeats the one before it when both hold: nothing changes there.
function thin(keys) {
  return keys.filter((key, i) => {
    if (i === 0) return true;
    const before = keys[i - 1];
    const holds = (k) => k[2] === undefined || k[2] === 'hold';
    return !(key[1] === before[1] && holds(key) && holds(before));
  });
}

// One dot property's keys as RML: which object, which RML properties, which values.
function propertyTargets(figure, dot, property) {
  const P = figure.pitch;
  const group = figure.groups.get(dot.group);
  const each = group.mode === 'each';
  const x0 = (dot.col + 0.5 - group.pivot[0]) * P;
  const y0 = (dot.row + 0.5 - group.pivot[1]) * P;
  const d = dot.d * P;
  switch (property) {
    case 'dx':
      return [{ id: dot.id, name: 'x', type: 'KeyFrameDouble', map: (v) => fmt(x0 + v * P) }];
    case 'dy':
      return [{ id: dot.id, name: 'y', type: 'KeyFrameDouble', map: (v) => fmt(y0 + v * P) }];
    case 'w':
      return [{ id: each ? `${dot.id}.path` : dot.id, name: 'width', type: 'KeyFrameDouble', map: (v) => fmt(v * d) }];
    case 'size':
      return ['width', 'height'].map((name) => ({ id: each ? `${dot.id}.path` : dot.id, name, type: 'KeyFrameDouble', map: (v) => fmt(v * d) }));
    case 'opacity':
      if (!each) throw new Error(`${dot.id}: opacity needs mode "each" (a shape per dot): in a merged shape, key size`);
      return [{ id: dot.id, name: 'opacity', type: 'KeyFrameDouble', map: (v) => fmt(v) }];
    case 'color':
      if (!each) throw new Error(`${dot.id}: color needs mode "each" (a shape per dot)`);
      return [{ id: `${dot.id}.color`, name: 'colorValue', type: 'KeyFrameColor', map: (v) => argb(String(v)) }];
    default:
      throw new Error(`no dot property "${property}"`);
  }
}

/** KeyedObjects for one animation of a figure, or for its rest pose (animName "rest"). */
function emitKeys(figure, animName) {
  const moves = changing(figure);
  const anim = animName === 'rest' ? null : figure.animations[animName];
  if (animName !== 'rest' && !anim) throw new Error(`figure "${figure.name}" has no animation "${animName}" (it has: rest, ${Object.keys(figure.animations).join(', ')})`);
  const P = figure.pitch;
  const byObject = new Map(); // id -> [lines]
  const add = (id, name, lines) => {
    if (!byObject.has(id)) byObject.set(id, []);
    byObject.get(id).push(`    <KeyedProperty property="${name}">`, ...lines.map((line) => `        ${line}`), '    </KeyedProperty>');
  };
  if (figure.bobs) {
    const keys = anim?.rootTrack ? thin(anim.rootTrack) : [[0, 0]];
    add(`@${figure.name}`, 'y', keys.map(([frame, dy, ease]) => keyXml('KeyFrameDouble', frame, fmt((figure.at[1] + dy) * P), ease)));
  }
  for (const [key, properties] of moves) {
    const dot = figure.dots.get(key);
    for (const property of properties) {
      // Every animation keys every property any animation moves, so a state always starts from
      // a known pose whatever state it came from.
      const track = anim?.dotTracks.get(key)?.[property] ?? [[0, REST[property](dot)]];
      const keys = thin(track[0]?.[0] === 0 ? track : [[0, REST[property](dot)], ...track]);
      for (const target of propertyTargets(figure, dot, property)) {
        add(target.id, target.name, keys.map(([frame, value, ease]) => keyXml(target.type, frame, target.map(value), ease)));
      }
    }
  }
  const lines = [];
  for (const [id, body] of byObject) lines.push(`<KeyedObject objectId="${id}">`, ...body, '</KeyedObject>');
  return lines;
}

function emitAnimation(figure, animName, options) {
  const anim = animName === 'rest' ? { fps: 60, duration: 1, loop: 'oneShot', quantize: false } : figure.animations[animName];
  if (!anim) throw new Error(`figure "${figure.name}" has no animation "${animName}"`);
  const name = options.name ?? anim.name ?? `${figure.name} ${animName}`;
  const loop = options.loop ?? anim.loop;
  const quantize = options.quantize ?? String(anim.quantize);
  const attrs = [
    `fps="${options.fps ?? anim.fps}"`,
    `duration="${options.duration ?? anim.duration}"`,
    loop && loop !== 'oneShot' ? `loopValue="${loop}"` : '',
    quantize === 'true' ? 'quantize="true"' : '',
    options.speed ? `speed="${options.speed}"` : '',
    `name="${name}"`,
    `id="@${figure.name}.${animName}"`,
  ].filter(Boolean);
  return [`<LinearAnimation ${attrs.join(' ')}>`, ...emitKeys(figure, animName).map((line) => `    ${line}`), '</LinearAnimation>'];
}

// ---------------------------------------------------------------------------------------------
// The template

const SLOT = /^([ \t]*)<!--\s*@(dots|keys|animation)\s+([A-Za-z_][\w]*)(?:\.([A-Za-z_][\w]*))?((?:\s+[A-Za-z]\w*="[^"]*")*)\s*-->[ \t]*$/gm;
const SYMBOL = /(?<=["-])@[A-Za-z_][\w.]*/g;

/**
 * config + template -> { rml, report }.
 * config: { pitch, figures: { name: { figure, at, groups, rest, mode, animations } } }
 */
export function expand(config, template, { note = '' } = {}) {
  const pitch = config.pitch ?? 10;
  const figures = {};
  const warnings = [];
  for (const [name, spec] of Object.entries(config.figures ?? {})) {
    figures[name] = prepareFigure(name, spec, pitch);
    warnings.push(...figures[name].warnings);
  }
  const need = {};
  for (const figure of Object.values(figures)) need[figure.name] = neededIds(figure, template);

  const used = new Set();
  let rml = template.replace(SLOT, (whole, indent, kind, figureName, part, rawOptions) => {
    const figure = figures[figureName];
    if (!figure) throw new Error(`slot "@${kind} ${figureName}${part ? `.${part}` : ''}": the config has no figure "${figureName}"`);
    const options = Object.fromEntries([...rawOptions.matchAll(/([A-Za-z]\w*)="([^"]*)"/g)].map((m) => [m[1], m[2]]));
    let lines;
    if (kind === 'dots' && !part) lines = figureXml(figure, need[figureName]);
    else if (kind === 'dots') {
      const group = figure.groups.get(part);
      if (!group) throw new Error(`slot "@dots ${figureName}.${part}": no such group (it has: ${[...figure.groups.keys()].join(', ')})`);
      lines = groupXml(figure, group, need[figureName], options);
    } else if (!part) throw new Error(`slot "@${kind} ${figureName}": say which animation, "@${kind} ${figureName}.rest" or .${Object.keys(figure.animations).join(', .')}`);
    else if (kind === 'keys') lines = emitKeys(figure, part);
    else lines = emitAnimation(figure, part, options);
    used.add(`${kind} ${figureName}${part ? `.${part}` : ''}`);
    return lines.map((line) => indent + line).join('\n');
  });
  const stray = rml.match(/<!--\s*@(dots|keys|animation)\b[^>]*-->/);
  if (stray) throw new Error(`a slot that was not understood: ${stray[0]} (a slot stands alone on its line: <!-- @dots name -->)`);

  // Names to numeric ids, in the order they first appear.
  const comments = [];
  rml = rml.replace(/<!--[\s\S]*?-->/g, (comment) => {
    comments.push(comment);
    return `<!--#${comments.length - 1}#-->`;
  });
  const declared = new Map();
  for (const m of rml.matchAll(/\bid="(@[A-Za-z_][\w.]*)"/g)) {
    if (declared.has(m[1])) throw new Error(`the name ${m[1]} is given to two elements`);
    declared.set(m[1], `1:${declared.size + 1}`);
  }
  const literal = new Set([...rml.matchAll(/\bid="(\d+:\d+)"/g)].map((m) => m[1]));
  for (const id of declared.values()) if (literal.has(id)) throw new Error(`the template uses the numeric id ${id}, which names are numbered into: use 0:N for ids written by hand`);
  const missing = new Set();
  rml = rml.replace(SYMBOL, (symbol) => {
    const id = declared.get(symbol);
    if (!id) missing.add(symbol);
    return id ?? symbol;
  });
  if (missing.size) throw new Error(`used but never given to an element with id="...": ${[...missing].join(', ')}`);
  rml = rml.replace(/<!--#(\d+)#-->/g, (_, i) => comments[Number(i)]);
  if (note) rml = rml.replace(/(<Rive\b[^>]*>)/, `$1\n    <!-- ${note} -->`);

  const report = {
    warnings,
    ids: Object.fromEntries(declared),
    slots: [...used],
    figures: Object.fromEntries(
      Object.values(figures).map((figure) => [
        figure.name,
        {
          dots: figure.figure.dots.length,
          everShown: figure.dots.size,
          keyed: changing(figure).size,
          bobs: figure.bobs,
          groups: Object.fromEntries([...figure.groups.values()].map((group) => [group.name, { dots: group.dots.length, mode: group.mode, pivot: group.pivot }])),
          animations: Object.fromEntries(Object.entries(figure.animations).map(([name, anim]) => [name, { fps: anim.fps, frames: anim.duration, loop: anim.loop }])),
        },
      ]),
    ),
  };
  return { rml, report };
}

/** A figure alone as an RML fragment (no artboard): for a quick look, or to paste. */
export function fragment(figure, { name = 'figure', pitch = 10, at = [0, 0], mode = 'merged' } = {}) {
  const prepared = prepareFigure(name, { figure, at, mode }, pitch);
  return figureXml(prepared, new Set())
    .join('\n')
    .replace(/ id="@[^"]*"/g, '');
}
