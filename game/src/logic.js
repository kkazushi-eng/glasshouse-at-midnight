// The Glasshouse at Midnight — pure puzzle logic.
// No DOM, no canvas, no timers: the browser shell (main.js) owns presentation,
// this module owns the truth. Headless tests drive exactly these functions,
// so a solve path proven here is a solve path a player can walk.

export const ROOMS = [
  { id: 'palm',   name: 'Palm Court' },
  { id: 'orchid', name: 'Orchid Gallery' },
  { id: 'shed',   name: 'Potting Shed' },
  { id: 'tower',  name: 'Rain Tower' },
];

export const ITEMS = {
  shears: { name: 'Pruning shears', icon: 'shears',
    blurb: 'Heavy brass shears, still keen. They could bite through any vine in the house.' },
  prism:  { name: 'Glass prism', icon: 'prism',
    blurb: 'A flawless triangular prism. Held to the light it throws a small, patient rainbow.' },
  brassKey: { name: 'Small brass key', icon: 'key',
    blurb: 'A small brass key stamped with a leaf. It smells faintly of cedar.' },
  oilCan: { name: 'Oil can', icon: 'oil',
    blurb: 'A long-spouted oil can, half full. For hinges, valves and other stubborn iron.' },
  crank:  { name: 'Winch crank', icon: 'crank',
    blurb: 'A heavy iron crank with a wooden grip. It fits a square socket.' },
  ironKey: { name: 'Iron gate key', icon: 'ironkey',
    blurb: 'The great iron key to the Palm Court gate, cool and smelling of moonflowers.' },
};

// The moon-dial order, as painted in the Palm Court stained glass.
export const MOON_ORDER = ['half', 'crescent', 'full', 'gibbous'];
export const CABINET_CODE = '417';

export function newGame() {
  return {
    room: 0,                 // index into ROOMS
    started: false,
    escaped: false,
    elapsed: 0,              // seconds, advanced by the shell
    hintsUsed: 0,
    inventory: [],           // item ids, in pickup order
    selected: null,          // item id currently in hand
    flags: {
      chartRead: false,      // watering chart seen (code clue)
      glassRead: false,      // stained glass seen (moon clue)
      cabinetOpen: false,
      ivyCut: false,
      dialOpen: false,       // moon niche opened
      drawerOpen: false,
      valveOiled: false,
      waterFlowing: false,
      crankTaken: false,
      domeOpen: false,
      prismPlaced: false,
      bloomed: false,
      gateOpen: false,
    },
    moonProgress: [],        // moons pressed so far, in order
    journal: [],             // {title, text} clues, in discovery order
    seen: {},                // one-shot narration bookkeeping
  };
}

export function has(state, item) { return state.inventory.includes(item); }

function give(state, item) {
  if (!has(state, item)) state.inventory.push(item);
}
function takeAway(state, item) {
  state.inventory = state.inventory.filter((i) => i !== item);
  if (state.selected === item) state.selected = null;
}
function note(state, title, text) {
  if (!state.journal.some((j) => j.title === title)) state.journal.push({ title, text });
}

// Every action returns { ok, message, event } — message is narration for the
// player, event is a sound/animation cue for the shell ('pickup', 'unlock',
// 'fail', 'splash', 'bloom', 'escape', ...). Nothing here ever soft-locks:
// a wrong move only ever costs a sentence.
function say(message, event = 'click', ok = true) { return { ok, message, event }; }
function refuse(message) { return { ok: false, message, event: 'fail' }; }

export function move(state, dir) {
  state.room = (state.room + dir + ROOMS.length) % ROOMS.length;
  // Whatever is in your hand stays in your hand through the archway.
  return say(`You slip through the archway into the ${ROOMS[state.room].name}.`, 'step');
}

// --- examining -------------------------------------------------------------

export function examine(state, spot) {
  const f = state.flags;
  switch (spot) {
    case 'gate':
      if (f.gateOpen) return say('The gate stands open. Rain, gravel, and the whole wet night beyond.', 'click');
      if (has(state, 'ironKey'))
        return say('The great iron lock. The key in your pocket feels suddenly heavier. Select it, then click the gate.', 'click');
      return say('Locked fast — a great iron gate, and beyond it the gravel drive shining with rain. You need its key.', 'rattle');
    case 'fountain':
      if (f.waterFlowing && !f.crankTaken)
        return say('Clear water now sheets over the basin — and something iron glints under the ripples. Click to reach in.', 'splash');
      if (f.waterFlowing)
        return say('The fountain sings quietly to itself. The basin is empty now but for coins and moonlight.', 'splash');
      return say('A dry fountain, its basin full of silt and dead leaves. The pipes have been silent a long time.', 'click');
    case 'statue':
      return say('A marble gardener, eternally pouring from an empty ewer. Someone has chalked a heart on her boot.', 'click');
    case 'stainedGlass': {
      f.glassRead = true;
      note(state, 'Stained-glass moons',
        'Four moons in coloured glass, left to right: Half, Crescent, Full, Gibbous. Under them, in gold leaf: “The moon keeps her own order.”');
      return say('Four moons in stained glass: Half, Crescent, Full, Gibbous — “The moon keeps her own order.” Noted in your journal.', 'chime');
    }
    case 'palms':
      return say('Palms older than the house, sighing against the glass. A label reads: “Do not tap. They startle.”', 'rustle');
    case 'orchids':
      return say('Orchids in the lamplight — white, violet, one the exact colour of a warning. They watch you politely.', 'click');
    case 'cabinet':
      if (f.cabinetOpen)
        return say(has(state, 'prism')
          ? 'The cabinet stands open: seed packets, twine, and an empty velvet nest where the prism lay.'
          : 'Inside, on green velvet, a glass prism catches the lamplight. Click to take it.', 'click');
      return say('A locked glass cabinet. Three brass wheels guard it, each 0–9. Something precious glints inside.', 'rattle');
    case 'ivy':
      if (f.ivyCut)
        return say(f.dialOpen
          ? 'Cut ivy, and behind it the open moon niche, empty now.'
          : 'Behind the cut ivy: a round brass dial set with four moons. Click it to look closer.', 'click');
      return say('A curtain of ivy, thick as a hedge, swallowing half the wall. Something round bulges behind it.', 'rustle');
    case 'bench':
      return say(has(state, 'shears')
        ? 'The potting bench: terracotta shards, a chipped mug, forty years of soil worked into the grain.'
        : 'On the potting bench, among the terracotta: a pair of heavy brass shears. Click to take them.', 'click');
    case 'chart': {
      f.chartRead = true;
      note(state, 'Watering chart',
        'A faded chart in a careful hand: “Orchids — Monday 4 drops, Wednesday 1, Friday 7. Never on Sunday. They sulk.”');
      return say('A watering chart: “Orchids — Monday 4 drops, Wednesday 1, Friday 7.” Noted in your journal.', 'chime');
    }
    case 'drawer':
      if (f.drawerOpen)
        return say(has(state, 'oilCan')
          ? 'The drawer holds string, labels, and one heroic spider. The oil can is yours now.'
          : 'Inside the drawer: an oil can, half full. Click to take it.', 'click');
      return say('A deep drawer under the bench, locked. The keyhole is stamped with a tiny leaf.', 'rattle');
    case 'sacks':
      return say('Sacks of compost, a sleeping cat made entirely of confidence, and the smell of rain on soil.', 'click');
    case 'valve':
      if (f.waterFlowing) return say('The valve wheel turns sweetly now. Somewhere below, water remembers its route.', 'splash');
      if (f.valveOiled) return say('Oiled and gleaming. One good turn should wake the fountain. Click to turn it.', 'click');
      return say('A rusted valve wheel, seized solid, feeding the fountain pipes. It wants oil before it wants force.', 'rattle');
    case 'winch':
      if (f.domeOpen) return say('The winch holds the dome shutter open to the night sky. Rain freckles the floor.', 'click');
      if (has(state, 'crank')) return say('A winch with an empty square socket. The crank in your hand would fit. Select it, then click the winch.', 'click');
      return say('A winch for the dome shutter, its crank missing. The square socket stares at you.', 'rattle');
    case 'pedestal':
      if (f.prismPlaced)
        return say(f.bloomed
          ? 'The prism rests in its cradle, still splitting moonlight into a quiet rainbow.'
          : 'The prism sits in the cradle, waiting for real moonlight.', 'click');
      if (has(state, 'prism')) return say('A brass cradle on a stone pedestal, angled at the dome. The prism would sit there. Select it, then click.', 'click');
      return say('A brass cradle on a stone pedestal, angled up at the dome. It is shaped to hold something triangular.', 'click');
    case 'moonflower':
      if (f.bloomed)
        return say(has(state, 'ironKey')
          ? 'The moonflower glows on, generous and empty. It has given what it had.'
          : 'The great white bloom is open — and nested in its heart, a great iron key. Click to take it.', 'bloom');
      return say('A moonflower bud, tight as a fist. The label says: “Blooms for moonlight, properly bent.”', 'click');
    case 'dome':
      return say(f.domeOpen
        ? 'The dome stands open. The moon looks in like she owns the place. Perhaps she does.'
        : 'A glass dome shuttered with iron leaves. The winch below must work it.', 'click');
    default:
      return say('Nothing here but rain-light and leaves.', 'click');
  }
}

// --- taking & using --------------------------------------------------------

export function take(state, spot) {
  const f = state.flags;
  switch (spot) {
    case 'bench':
      if (has(state, 'shears')) return examine(state, spot);
      give(state, 'shears');
      return say('Taken: pruning shears. Satisfyingly heavy.', 'pickup');
    case 'cabinet':
      if (!f.cabinetOpen) return examine(state, spot);
      if (has(state, 'prism')) return examine(state, spot);
      give(state, 'prism');
      return say('Taken: the glass prism. It throws a rainbow across your sleeve.', 'pickup');
    case 'drawer':
      if (!f.drawerOpen) return examine(state, spot);
      if (has(state, 'oilCan')) return examine(state, spot);
      give(state, 'oilCan');
      return say('Taken: oil can, half full and ready.', 'pickup');
    case 'fountain':
      if (f.waterFlowing && !f.crankTaken) {
        f.crankTaken = true;
        give(state, 'crank');
        return say('You reach into the cold basin and lift out a winch crank, silt and all. Taken.', 'pickup');
      }
      return examine(state, spot);
    case 'moonflower':
      if (f.bloomed && !has(state, 'ironKey')) {
        give(state, 'ironKey');
        return say('Taken: the iron gate key, warm from the flower’s heart. The Palm Court gate awaits.', 'pickup');
      }
      return examine(state, spot);
    case 'ivy':
      if (f.ivyCut && f.dialOpen && !has(state, 'brassKey') && !f.drawerOpen) {
        give(state, 'brassKey');
        return say('Taken: a small brass key, stamped with a leaf.', 'pickup');
      }
      return examine(state, spot);
    default:
      return examine(state, spot);
  }
}

// Use the selected item on a hotspot. Wrong pairings are refused kindly.
export function useOn(state, item, spot) {
  const f = state.flags;
  if (!item) return examine(state, spot);
  if (item === 'shears' && spot === 'ivy') {
    if (f.ivyCut) return say('The ivy is already cut. The moon dial waits behind it.', 'click');
    f.ivyCut = true;
    note(state, 'Behind the ivy',
      'Cutting the ivy revealed a round brass dial set with four moons: crescent, half, gibbous and full.');
    return say('Snip, snip, snip. The ivy curtain falls — and behind it, a round brass dial set with four moons.', 'snip');
  }
  if (item === 'brassKey' && spot === 'drawer') {
    if (f.drawerOpen) return say('The drawer is already open.', 'click');
    f.drawerOpen = true;
    takeAway(state, 'brassKey');
    return say('The little key turns with a cedar-scented click. Inside: an oil can. Click the drawer to take it.', 'unlock');
  }
  if (item === 'oilCan' && spot === 'valve') {
    if (f.waterFlowing) return say('The valve needs no more oil. It is practically showing off.', 'click');
    if (f.valveOiled) return say('Already oiled. Now it wants a turn, not a bath.', 'click');
    f.valveOiled = true;
    return say('Oil creeps into the rust. The wheel shudders, considers, and loosens. Click it to turn.', 'oil');
  }
  if (item === 'crank' && spot === 'winch') {
    if (f.domeOpen) return say('The dome is already open to the moon.', 'click');
    takeAway(state, 'crank');
    f.domeOpen = true;
    return maybeBloom(state,
      'The crank bites, the winch groans, and the iron leaves of the dome fold back. Moonlight pours in.');
  }
  if (item === 'prism' && spot === 'pedestal') {
    if (f.prismPlaced) return say('The prism already sits in its cradle.', 'click');
    takeAway(state, 'prism');
    f.prismPlaced = true;
    return maybeBloom(state,
      'The prism settles into the brass cradle with a soft, exact click.');
  }
  if (item === 'ironKey' && spot === 'gate') {
    if (f.gateOpen) return say('Already open. Freedom is getting rained on without you.', 'click');
    f.gateOpen = true;
    state.escaped = true;
    return say('The great key turns. The gate swings wide on the wet night — you are out, and the glasshouse keeps its secrets.', 'escape');
  }
  const hints = {
    ivy: 'The ivy wants something sharp.',
    drawer: 'The drawer wants its little leaf-stamped key.',
    valve: 'The valve wants oil, not that.',
    winch: 'The winch wants its crank.',
    pedestal: 'The cradle wants something triangular and clear.',
    gate: 'The gate wants its great iron key.',
    cabinet: 'The cabinet wants its three numbers, not that.',
  };
  return refuse(`That does nothing here. ${hints[spot] ?? 'Try it somewhere it belongs.'}`);
}

function maybeBloom(state, lead) {
  const f = state.flags;
  if (f.domeOpen && f.prismPlaced && !f.bloomed) {
    f.bloomed = true;
    note(state, 'The moonflower',
      'Moonlight through the prism fell on the bud, and the moonflower opened around a great iron key.');
    return say(`${lead} The beam strikes the prism, bends — and the moonflower opens around a great iron key.`, 'bloom');
  }
  if (f.domeOpen && !f.prismPlaced)
    return say(`${lead} The beam falls on an empty brass cradle. Something triangular belongs there.`, 'unlock');
  if (f.prismPlaced && !f.domeOpen)
    return say(`${lead} But the dome is still shuttered — the prism has no moonlight to bend.`, 'unlock');
  return say(lead, 'unlock');
}

// Turn the oiled valve (a plain click once it is oiled).
export function turnValve(state) {
  const f = state.flags;
  if (f.waterFlowing) return examine(state, 'valve');
  if (!f.valveOiled) return examine(state, 'valve');
  f.waterFlowing = true;
  note(state, 'The fountain wakes',
    'With the valve oiled and turned, water returned to the Palm Court fountain — and washed something iron clean in the basin.');
  return say('You haul the wheel round. Pipes knock, gurgle — and below, in the Palm Court, the fountain wakes.', 'splash');
}

// --- the two combination locks --------------------------------------------

export function enterCode(state, digits) {
  if (state.flags.cabinetOpen) return say('The cabinet is already open.', 'click');
  if (String(digits) === CABINET_CODE) {
    state.flags.cabinetOpen = true;
    return say('4… 1… 7. The lock sighs open. Inside, on green velvet: a glass prism. Click to take it.', 'unlock');
  }
  return refuse('The wheels spin back to zero. Not that number — the house keeps its own arithmetic.');
}

export function pressMoon(state, moon) {
  const f = state.flags;
  if (f.dialOpen) return say('The niche stands open. The moons have done their work.', 'click');
  const expected = MOON_ORDER[state.moonProgress.length];
  if (moon !== expected) {
    state.moonProgress = [];
    return refuse('A dull clunk, and the dial resets. The moon keeps her own order — perhaps it is painted somewhere.');
  }
  state.moonProgress.push(moon);
  if (state.moonProgress.length === MOON_ORDER.length) {
    f.dialOpen = true;
    state.moonProgress = [];
    return say('Half, Crescent, Full, Gibbous — the dial turns and a niche opens. Inside: a small brass key. Click the ivy to take it.', 'unlock');
  }
  return say(`The ${moon} moon sinks in with a soft click. ${MOON_ORDER.length - state.moonProgress.length} to go.`, 'chime');
}

// --- objective, hints, scoring --------------------------------------------

// The next thing worth doing, in story order. Drives the objective line and
// the tiered hint system, so the two can never disagree.
export function nextStep(state) {
  const f = state.flags;
  if (state.escaped) return 'escaped';
  if (has(state, 'ironKey')) return 'gate';
  if (f.bloomed) return 'takeIronKey';
  if (f.domeOpen && f.prismPlaced) return 'bloom'; // unreachable, kept for safety
  if (f.domeOpen && !f.prismPlaced) return has(state, 'prism') ? 'placePrism' : 'findPrism';
  if (f.prismPlaced && !f.domeOpen) return has(state, 'crank') ? 'crankWinch' : 'findCrank';
  if (f.waterFlowing && !f.crankTaken) return 'takeCrank';
  if (has(state, 'crank') && has(state, 'prism')) return 'crankWinch';
  if (has(state, 'crank')) return 'findPrism';
  if (f.valveOiled && !f.waterFlowing) return 'turnValve';
  if (has(state, 'oilCan')) return 'oilValve';
  if (f.drawerOpen) return 'takeOil';
  if (has(state, 'brassKey')) return 'openDrawer';
  if (f.dialOpen) return 'takeBrassKey';
  if (f.ivyCut) return 'moonDial';
  if (has(state, 'shears')) return 'cutIvy';
  return 'findShears';
}

const OBJECTIVES = {
  findShears: 'Find a way out. Start by exploring — the Potting Shed looks promising.',
  cutIvy: 'Something round bulges behind the ivy in the Orchid Gallery.',
  moonDial: 'Work the moon dial. Its order is painted somewhere in the house.',
  takeBrassKey: 'Take the small brass key from the niche.',
  openDrawer: 'A leaf-stamped key for a leaf-stamped drawer, in the Potting Shed.',
  takeOil: 'Take the oil can from the drawer.',
  oilValve: 'The Rain Tower valve is seized with rust. Oil first, force second.',
  turnValve: 'Turn the oiled valve and wake the fountain.',
  takeCrank: 'Something iron glints in the fountain basin.',
  findPrism: 'A locked cabinet in the Orchid Gallery guards something triangular.',
  findCrank: 'The winch needs its crank. Water might wash one clean.',
  placePrism: 'Set the prism in the brass cradle, in the moonlight.',
  crankWinch: 'Fit the crank to the winch and open the dome.',
  bloom: 'Watch the moonflower.',
  takeIronKey: 'Take the iron key from the moonflower’s heart.',
  gate: 'The Palm Court gate. Out into the wet, wonderful night.',
  escaped: 'Out. The glasshouse keeps its secrets.',
};
export function objective(state) { return OBJECTIVES[nextStep(state)]; }

// Three tiers per step: a nudge, a pointer, the plain answer.
const HINTS = {
  findShears: [
    'Gardeners leave tools where they work.',
    'Try the Potting Shed — arrows or A/D move between rooms.',
    'Take the pruning shears from the potting bench in the Potting Shed.',
  ],
  cutIvy: [
    'The ivy curtain in the Orchid Gallery is hiding something round.',
    'Select the shears in your inventory, then click the ivy.',
    'Select the pruning shears, then click the ivy in the Orchid Gallery.',
  ],
  moonDial: [
    'Four moons, one order. The house has it painted.',
    'Look at the stained glass in the Palm Court, and check your journal (J).',
    'Press: Half, Crescent, Full, Gibbous.',
  ],
  takeBrassKey: ['The niche is open.', 'Click the cut ivy.', 'Click the ivy in the Orchid Gallery to take the brass key.'],
  openDrawer: [
    'Leaf stamps match leaf stamps.',
    'The locked drawer is under the potting bench.',
    'Select the small brass key, then click the drawer in the Potting Shed.',
  ],
  takeOil: ['The drawer is open.', 'Click the drawer again.', 'Click the open drawer to take the oil can.'],
  oilValve: [
    'Rust yields to oil before force.',
    'The valve wheel is in the Rain Tower.',
    'Select the oil can, then click the valve wheel in the Rain Tower.',
  ],
  turnValve: ['It is oiled. Now it wants turning.', 'Click the valve wheel.', 'Click the valve wheel in the Rain Tower.'],
  takeCrank: [
    'Running water washes things clean — and reveals them.',
    'Look in the Palm Court fountain basin.',
    'Click the fountain in the Palm Court to lift out the winch crank.',
  ],
  findPrism: [
    'Three brass wheels, three numbers. Somebody wrote numbers down.',
    'The watering chart in the Potting Shed lists drops per day. The cabinet is in the Orchid Gallery.',
    'Read the chart (Mon 4, Wed 1, Fri 7), then enter 4-1-7 on the cabinet in the Orchid Gallery and take the prism.',
  ],
  findCrank: [
    'The winch crank is somewhere wet and silted.',
    'Oil the Rain Tower valve, turn it, then check the fountain.',
    'Oil and turn the tower valve, then click the Palm Court fountain to take the crank.',
  ],
  placePrism: [
    'Moonlight, properly bent.',
    'The brass cradle in the Rain Tower is shaped for the prism.',
    'Select the prism, then click the pedestal in the Rain Tower.',
  ],
  crankWinch: [
    'Iron leaves, iron crank.',
    'The winch is in the Rain Tower, beside the dome.',
    'Select the crank, then click the winch in the Rain Tower to open the dome.',
  ],
  bloom: ['Wait for the light to do its work.', 'Check the moonflower.', 'Click the moonflower in the Rain Tower.'],
  takeIronKey: ['The flower is holding something.', 'Click the open moonflower.', 'Click the moonflower to take the iron gate key.'],
  gate: [
    'Out the way you came in — only locked, until now.',
    'The iron gate is in the Palm Court.',
    'Select the iron gate key, then click the gate in the Palm Court.',
  ],
  escaped: ['You are already out.', 'Enjoy the rain.', 'Press R to play again.'],
};

export function hint(state, tier) {
  const list = HINTS[nextStep(state)];
  return list[Math.min(Math.max(tier, 0), list.length - 1)];
}

// --- scoring ---------------------------------------------------------------

export function grade(state) {
  const seconds = Math.floor(state.elapsed);
  const penalty = state.hintsUsed * 45;
  const effective = seconds + penalty;
  let letter = 'D';
  if (effective <= 360) letter = 'S';
  else if (effective <= 540) letter = 'A';
  else if (effective <= 780) letter = 'B';
  else if (effective <= 1080) letter = 'C';
  const score = Math.max(0, 10000 - effective * 8 - state.hintsUsed * 150);
  return { letter, score, seconds, penalty, effective };
}

export function formatTime(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

// --- save / restore --------------------------------------------------------

export function serialize(state) {
  return JSON.stringify({
    v: 1, room: state.room, elapsed: state.elapsed, hintsUsed: state.hintsUsed,
    inventory: state.inventory, flags: state.flags, journal: state.journal,
    escaped: state.escaped,
  });
}

export function deserialize(json) {
  try {
    const data = JSON.parse(json);
    if (!data || data.v !== 1 || !data.flags) return null;
    const state = newGame();
    state.room = Math.min(Math.max(data.room | 0, 0), ROOMS.length - 1);
    state.elapsed = Math.max(0, Number(data.elapsed) || 0);
    state.hintsUsed = Math.max(0, data.hintsUsed | 0);
    state.inventory = (data.inventory || []).filter((i) => ITEMS[i]);
    state.flags = { ...state.flags, ...data.flags };
    state.journal = Array.isArray(data.journal) ? data.journal : [];
    state.escaped = Boolean(data.escaped);
    state.started = true;
    return state;
  } catch {
    return null;
  }
}
