// Co-op levels and team mechanics.
//  plate   [hold]   open while a player stands on it (need: 2 = weight plate, two players at once)
//  lever            pull once: stays on (resetAfter: springs back after N seconds)
//  timer   button   step on it: open for N seconds
//  door             opens when ALL of `all` are active, or ANY of `any`; `latch` keeps it open for good
//  pound + pad      ground-pound the pound plate and whoever stands on the linked pad is launched sky-high
//  smooth walls     can't be wall-jumped (marked nowall): to get up there, stand on a buddy's head
import { THEMES } from './levels.js';

function level(name, theme, hint, build, chain = false) {
  const L = { name, hint, chain, theme: { ...THEMES[theme], key: theme }, solids: [[-12, -2, 2, 40, 'invisible']], movers: [], coins: [], enemies: [], boxes: [], spikes: [], fires: [], orbs: [],
    portals: [], zones: [], rocks: [], gems: [], seq: [], checkpoints: [[0, 0]], goal: null,
    coop: { plates: [], levers: [], timers: [], doors: [], pads: [], pounds: [], signs: [] } };
  const C = L.coop;
  const api = {
    ground: (x, w, top, smooth) => L.solids.push(smooth ? [x, -2, w, top + 2, undefined, 'nowall'] : [x, -2, w, top + 2]),
    smooth: (x, w, top) => L.solids.push([x, -2, w, top + 2, undefined, 'nowall']), // ground block whose sides can't be wall-jumped
    slab: (x, top, w, h = 1.2, k = 'stone') => L.solids.push(k === 'nowall' ? [x, top - h, w, h, 'stone', 'nowall'] : [x, top - h, w, h, k]),
    coin: (...pts) => pts.forEach(p => L.coins.push(p)),
    row: (x0, y, n, dx = 1.2) => { for (let i = 0; i < n; i++) L.coins.push([x0 + i * dx, y]); },
    gem: (x, y) => L.gems.push([x, y]),
    plate: (id, x, top, need = 1, w = 1.8) => C.plates.push({ id, x, y: top, w, need }),
    lever: (id, x, top, resetAfter = 0) => C.levers.push({ id, x, y: top, resetAfter }),
    timer: (id, x, top, secs) => C.timers.push({ id, x, y: top, secs, w: 1.6 }),
    door: (x, y, w, h, o) => C.doors.push({ x, y, w, h, all: [], any: [], latch: false, ...o }),
    pound: (id, x, top, w = 2) => C.pounds.push({ id, x, y: top, w }),
    pad: (by, x, top, w = 1.8, vy = 30) => C.pads.push({ by, x, y: top, w, vy }),
    sign: (x, y, text) => C.signs.push({ x, y, text }),
    spikes: (x, top, w) => L.spikes.push([x, top, w]),
    foe: (kind, x, top, a, b) => L.enemies.push([kind, x, top, a, b]),
    goal: (x, top) => { L.goal = [x, top]; },
    crumble: (x, top, w = 2) => L.solids.push([x, top - 0.5, w, 0.5, 'crumble']),
    mover: (x, top, w, axis, range, speed) => L.movers.push([x, top - 0.5, w, 0.5, axis, range, speed]),
    end: x => L.solids.push([x, -2, 2, 40, 'invisible']),
  };
  build(api);
  // start on top of whatever floor is under x = 0
  const floor = L.solids.filter(s => s[0] <= 0.4 && s[0] + s[2] >= 0.4 && s[4] !== 'invisible').reduce((m, s) => Math.max(m, s[1] + s[3]), 0);
  L.checkpoints = [[0, floor]];
  return L;
}

export const CHAIN_LEN = 4.2; // chain reach between two linked players (centre to centre)
export const COOP_LEVELS = [
  // 1: learn stacking, holding plates, and a timer button that strands one player until the other frees them
  level('Buddy Steps', 'meadow', 'Stand on each other, hold plates, free your buddy', b => {
    b.ground(-10, 30, 0); b.row(4, 1.2, 4); b.sign(9, 4.2, 'Too high? Jump on your buddy\'s head!');
    // stack ledge (smooth): a slab over a low tunnel. The tunnel is shut by a door the top player holds open
    b.slab(20, 4.4, 14, 1.8, 'nowall'); b.ground(20, 26, 0);
    b.plate('p1', 29.5, 4.4); b.door(33, 0, 0.8, 2.6, { all: ['p1'] }); b.sign(27, 7.2, 'Hold the plate for your buddy');
    b.coin([24, 6], [26, 6.6], [28, 6]); b.gem(22, 7.4);
    b.slab(37, 1.6, 2.2); b.slab(40.5, 3.0, 2.2); b.row(36, 1.2, 3);
    b.smooth(44, 10, 4.4);
    // the well: one player drops in to start the timer; the other races through the timed gate to the lever
    b.ground(54, 11, 0, 'nowall'); b.timer('t1', 56.2, 0, 7); b.sign(57, 3.2, 'Step here: opens the gate for 7s');
    b.door(59.6, 0, 0.7, 4.4, { any: ['l1'], latch: true, smooth: true }); // smooth inner wall: no escaping by wall jumps
    b.slab(61.6, 1.5, 1.6); b.slab(63.2, 3.0, 1.6); b.gem(62.4, 1.2);
    b.ground(65, 30, 4.4); b.door(72, 4.4, 0.8, 4.2, { any: ['t1'] });
    b.lever('l1', 76, 4.4); b.sign(76, 7.6, 'Pull to free your buddy'); b.row(66, 5.8, 4);
    b.coin([80, 9], [82, 9.8]); b.gem(82, 9.6); b.slab(79, 6.8, 2, 0.6, 'oneway');
    b.goal(90, 4.4); b.end(95);
  }),
  // 2: weight plates, pound-launching, and a two-wall chimney to the summit
  level('Launch Party', 'autumn', 'Pound the plate to launch your buddy', b => {
    b.ground(-10, 26, 0); b.plate('w1', 9, 0, 2, 2.6); b.sign(10, 3.4, 'Both of you on the big plate!');
    b.door(17, 0, 0.8, 6, { all: ['w1'], latch: true }); b.row(2, 1.2, 4);
    b.ground(16, 30, 0); b.pound('k1', 24, 0); b.pad('k1', 29.5, 0, 1.8, 32); b.sign(26, 3.6, 'One stands on the pad, the other ground-pounds (in air: S / ⬇)');
    b.slab(32, 8, 12, 1.4, 'nowall'); b.lever('l1', 41, 8); b.coin([34, 9.4], [36, 9.8], [38, 9.4]); b.gem(35.5, 11.5);
    b.door(45, 0, 0.8, 6.6, { any: ['l1'], latch: true });
    b.ground(46, 10, 0); b.row(47, 1.2, 5);
    // chimney: two walls, climb by bouncing between them (one jump per wall, alternate!)
    b.plate('p2', 50, 0); b.door(55.2, 0, 0.8, 3, { any: ['p2', 'l2'] }); b.sign(51, 3.6, 'Hold it, then pull the lever up top for your buddy');
    b.ground(56, 3, 0); b.slab(56, 13, 0.8, 9.5); b.ground(59.2, 1.2, 13);  // shaft walls 2.4 apart
    b.coin([57.8, 4], [57.8, 7], [57.8, 10]); b.gem(58, 12.2);
    b.ground(60.4, 18, 13); b.lever('l2', 62, 13); b.gem(65, 15.6);
    b.goal(72, 13); b.end(78.4);
  }),
  // 3: two lanes, each player opens the next door for the other, back and forth
  level('Split Path', 'night', 'Upper lane opens lower doors, lower lane opens upper doors', b => {
    b.ground(-10, 112, 0); b.slab(6, 3, 2.5, 1); b.slab(10, 6, 80, 1.5, 'nowall');
    b.sign(2, 6.4, 'One goes up, one stays down'); b.row(12, 1.2, 6);
    const lanes = [['pU1', 20, 6, 25, 0], ['pL1', 30, 0, 35, 6], ['pU2', 45, 6, 50, 0], ['pL2', 55, 0, 60, 6], ['pU3', 70, 6, 75, 0]];
    for (const [id, px, ptop, dx, dlane] of lanes) {
      b.plate(id, px, ptop);
      if (dlane === 0) b.door(dx, 0, 0.8, 4.5, { all: [id] }); else b.door(dx, 6, 0.8, 5, { all: [id] });
    }
    b.slab(10, 11.5, 80, 0.6, 'nowall'); // roof over the upper lane: no hopping the doors
    b.row(36, 7.4, 6); b.row(61, 1.2, 6); b.gem(66, 7.6); b.gem(40, 1.4); b.gem(84, 7.6);
    b.foe('walker', 42, 0, 37, 48); b.foe('walker', 65, 6, 61, 69);
    b.goal(97, 0); b.end(102);
  }),
  // 4: lava! timed levers that must be pulled together, a timer sprint, and revives when it goes wrong
  level('Lava Relay', 'lava', 'Pull both levers within 3 seconds', b => {
    b.ground(-10, 22, 0); b.ground(16, 6, 0); b.ground(26, 6, 1); b.ground(36, 16, 0);
    b.row(13, 2, 3); b.row(22.5, 2.6, 3);
    b.slab(44, 4.4, 8, 1.4, 'nowall'); b.lever('a', 39, 0, 3); b.lever('b', 49, 4.4, 3);
    b.sign(44, 8, 'Both levers within 3 seconds!'); b.door(53, 0, 0.8, 9, { all: ['a', 'b'], latch: true }); b.gem(47, 6.8);
    b.ground(52, 8, 0); b.timer('t1', 55, 0, 6); b.door(80, 0, 0.8, 6, { any: ['t1'] });
    b.ground(63, 4, 1); b.ground(70, 4, 2); b.ground(77, 12, 0); b.spikes(64, 1, 1.2); b.row(61, 3, 3); b.row(68, 4, 3); b.gem(72, 6);
    b.pound('k1', 83, 0); b.pad('k1', 86.5, 0, 1.8, 32); b.sign(84.5, 3.6, 'Launch up, then hold the plate');
    b.slab(89, 8, 10, 1.4, 'nowall'); b.plate('p1', 95, 8); b.door(91, 0, 0.8, 6.6, { all: ['p1'] }); b.gem(93, 10.4);
    b.ground(89, 14, 0); b.slab(99, 2, 2); b.slab(101.5, 4, 2); b.ground(103.5, 16, 6);
    b.coin([92, 1.4], [94, 1.4], [96, 1.4]); b.goal(113, 6); b.end(119.5);
  }),
  // ---------------- Chained Mode: everyone is linked by a chain (CHAIN_LEN units). Hold ⬇ on the ground to brace.
  // 5: learn the chain: haul your buddy up a ledge, lower them into a pit, catch each other on a crumbling bridge
  level('Linked Up', 'meadow', 'You are chained together! Hold ⬇ to brace', b => {
    b.ground(-10, 30, 0); b.row(3, 1.2, 5); b.sign(6, 3.8, 'Chained! Stay close, hold ⬇ / pound button to brace');
    b.smooth(20, 20, 4.4); b.sign(14, 6.6, 'Climb your buddy, then walk on to haul them up'); b.coin([22, 5.8], [24, 6.4], [26, 5.8]);
    b.ground(40, 2.4, -0.2); b.lever('l1', 41.2, -0.2); b.gem(41.2, 2.4); b.sign(41.2, 8.6, 'Brace and lower your buddy to the lever');
    b.smooth(42.4, 14, 4.4); b.door(52, 4.4, 0.8, 4.2, { any: ['l1'], latch: true }); b.row(44, 5.8, 5);
    b.sign(62, 8.6, 'Crumbling bridge: if one falls, the other holds on!');
    b.crumble(57, 4.4); b.crumble(60.6, 4.4); b.crumble(64.2, 4.4); b.crumble(67.8, 4.4);
    b.coin([58, 5.8], [61.6, 5.8], [65.2, 5.8], [68.8, 5.8]); b.gem(64.8, 8.4);
    b.ground(71.5, 22, 4.4); b.gem(80, 6.6); b.goal(88, 4.4); b.end(93.5);
  }, true),
  // 6: timed haul: drop down for the timer button, get hauled out, then both sprint through before the gate shuts
  level('Swing Shift', 'night', 'Pull your buddy out fast: the gate is timed', b => {
    b.ground(-10, 24, 2); b.row(2, 3.2, 5);
    b.slab(17, 3, 2.6); b.slab(22.5, 4.5, 2.2); b.slab(28, 3.2, 2.4); b.slab(33.5, 4.8, 2.2); b.coin([18.3, 4.4], [23.6, 5.9], [29.2, 4.6], [34.6, 6.2]);
    b.sign(20, 7.6, 'Jump together: the chain only reaches so far'); b.gem(31, 7.4);
    b.smooth(38, 10, 4.8); b.ground(48, 2.4, 0.4); b.timer('t1', 48.4, 0.4, 9); b.gem(49.2, 3);
    b.smooth(50.4, 12, 4.8); b.door(57, 4.8, 0.8, 4.2, { any: ['t1'] }); b.sign(49.2, 8.8, 'Button opens the gate for 9 s: haul and run!');
    b.mover(66, 4.8, 3.2, 'x', 2.6, 1.1); b.sign(68, 8.4, 'Ride together'); b.row(63, 6.4, 6); b.gem(68, 9);
    b.ground(73, 22, 4.8); b.foe('walker', 82, 4.8, 75, 90); b.goal(90, 4.8); b.end(95.5);
  }, true),
  // 7: levers on both sides of a wall, a weight plate, and a crumbling bridge over lava
  level('Lava Lift', 'lava', 'Pull both levers within 3 seconds, the chain goes over the wall', b => {
    b.ground(-10, 24, 0); b.row(2, 1.2, 4);
    b.lever('a', 11.8, 0, 3); b.smooth(13, 1, 3); b.lever('b', 15.2, 0, 3); b.sign(13.5, 5.6, 'One on each side: pull both levers within 3 s');
    b.door(19, 0, 0.8, 5, { all: ['a', 'b'], latch: true }); b.gem(16.2, 2.6);
    b.ground(14, 14, 0); b.plate('w1', 22, 0, 2, 2.6); b.door(26.6, 0, 0.8, 5, { all: ['w1'], latch: true }); b.sign(23.3, 3.6, 'Both of you on the plate');
    b.ground(28, 4, 1.2); b.crumble(33.6, 2); b.crumble(37.4, 2.6); b.crumble(41.2, 2); b.crumble(45, 2.6); b.coin([34.6, 3.4], [38.4, 4], [42.2, 3.4], [46, 4]);
    b.ground(48.5, 6, 2.6); b.smooth(54.5, 9, 6.8); b.sign(52, 5.8, 'Climb your buddy and haul them up'); b.gem(58, 9.2);
    b.ground(63.5, 4, 3.4); b.crumble(69, 3.4); b.crumble(72.6, 4); b.gem(71.3, 6.4); b.ground(76, 18, 4); b.row(77, 5.4, 6);
    b.goal(90, 4); b.end(95);
  }, true),
  // ---------------- more levels (appended so saved best times keep their slots)
  // 8: ice ferries: one holds a plate to lift the gate hanging over the ferry, then they swap; a pound launch; a weight plate
  level('Frost Ferry', 'snow', 'Hold the plate so your buddy can ride through the gate', b => {
    b.ground(-10, 24, 0); b.row(2, 1.2, 4);
    b.plate('p1', 8.5, 0); b.sign(9.4, 3.6, 'Hold the plate: it lifts the ice gate over the ferry');
    b.mover(18.5, 0, 3, 'x', 4.2, 1.0); b.ground(26.5, 2, 0); b.gem(27.5, 4.4);
    b.mover(33.75, 0, 3, 'x', 4.75, 1.1); b.door(36, 1.1, 0.8, 7, { any: ['p1', 'p2'] });
    b.coin([18, 1.6], [21, 2.2], [24, 1.6], [30, 1.6], [32, 2.2], [40, 1.6]);
    b.ground(42, 42, 0); b.plate('p2', 44, 0); b.sign(45, 3.6, 'Now hold this one for your buddy');
    b.pound('k1', 50, 0); b.pad('k1', 54.5, 0, 1.8, 32); b.sign(52.5, 7.6, 'One on the pad, the other pounds');
    b.slab(57, 8, 12, 1.4, 'nowall'); b.lever('l1', 67, 8); b.foe('walker', 62, 8, 58, 66);
    b.coin([58.5, 9.4], [60, 10], [61.5, 9.4]); b.gem(64, 11.4);
    b.door(70, 0, 0.8, 6.6, { any: ['l1'], latch: true }); b.row(72, 1.2, 3);
    b.plate('w1', 75, 0, 2, 2.6); b.sign(76.3, 3.6, 'Both of you on the plate'); b.door(80.5, 0, 0.8, 6, { all: ['w1'], latch: true });
    b.ground(84, 16, 0); b.slab(87.5, 3.4, 2.2, 0.6, 'oneway'); b.gem(88.6, 5.2); b.row(91, 1.2, 3);
    b.goal(95, 0); b.end(100);
  }),
  // 9: a candy tower: boost your buddy up, pound to launch the other one higher, open the lift, finish on a weight plate
  level('Candy Tower', 'candy', 'Climb the tower together: boost, launch, then ride the lift', b => {
    b.ground(-10, 22, 0); b.row(-6, 1.2, 4); b.sign(4, 3.4, 'Too high? Jump on your buddy\'s head!');
    b.smooth(12, 7, 4.4); b.coin([13, 5.8], [17.5, 5.8]);
    b.pad('k1', 9.6, 0, 1.8, 32); b.pound('k1', 14, 4.4); b.sign(14.8, 7.6, 'Pound here to launch whoever is on the pad');
    b.slab(2, 8, 6.9, 1.4, 'nowall'); b.lever('l2', 3.5, 8); b.gem(6.5, 10.2); b.coin([5, 9.4]);
    b.door(17, 4.4, 0.8, 6, { any: ['l2'], latch: true }); b.sign(10, 11.8, 'Lever up here opens the lift');
    b.ground(19, 3.2, 0); b.slab(19.6, 2.4, 2, 0.6, 'oneway'); b.gem(20.6, 3.4);
    b.mover(19.3, 6.2, 2.6, 'y', 1.9, 0.9);
    b.smooth(22.2, 20, 8); b.row(23, 9.4, 3);
    b.plate('w1', 25, 8, 2, 2.6); b.sign(26.3, 11.6, 'Both of you on the plate'); b.door(30, 8, 0.8, 5.8, { all: ['w1'], latch: true });
    b.slab(33, 11, 2.2, 0.6, 'oneway'); b.gem(34.1, 12.8); b.row(31.5, 9.4, 3);
    b.goal(38, 8); b.end(42.2);
  }),
  // chained 4: bog stepping stones, a haul, a ferry for two, lowering your buddy to a lever, a crumbling causeway
  level('Swamp Tether', 'swamp', 'Chained! Jump together and never leave your buddy behind', b => {
    b.ground(-10, 26, 0); b.row(3, 1.2, 5); b.sign(8, 3.8, 'Chained! Jump together: the chain only reaches so far');
    b.slab(18, 1.6, 2.4); b.slab(23, 2.6, 2.2); b.slab(28, 1.8, 2.4); b.slab(33, 3, 2.2);
    b.coin([19.2, 3], [24.1, 4], [29.2, 3.2], [34.1, 4.4]); b.gem(26.4, 6.2);
    b.ground(36, 8, 2); b.smooth(44, 12, 6.2); b.sign(40, 6.4, 'Climb your buddy, then haul them up'); b.row(46, 7.6, 5);
    b.mover(60.5, 6.2, 3.6, 'x', 3.4, 1.0); b.sign(62, 9.8, 'Ride together'); b.coin([59, 8], [62, 8.6], [65, 8]);
    b.smooth(68, 8, 6.2); b.ground(76, 2.4, 2); b.lever('l1', 77.2, 2); b.gem(77.2, 4.4); b.sign(77.2, 10.4, 'Brace and lower your buddy to the lever');
    b.smooth(78.4, 12, 6.2); b.door(84, 6.2, 0.8, 4.2, { any: ['l1'], latch: true }); b.row(85.5, 7.6, 3);
    b.crumble(91.4, 6.2); b.crumble(95, 6.8); b.crumble(98.6, 6.2); b.crumble(102.2, 6.8); b.coin([92.4, 7.8], [96, 8.4], [99.6, 7.8], [103.2, 8.4]);
    b.ground(105.5, 14, 6.2); b.foe('walker', 110, 6.2, 107, 113); b.gem(108, 9.4);
    b.goal(115, 6.2); b.end(119.5);
  }, true),
  // chained 5: a crumbling staircase in the clouds, a haul to a weight plate, then lower your buddy to the clock and race the gate
  level('Cloud Tether', 'clouds', 'Chained in the clouds: quick feet on the crumbling steps', b => {
    b.ground(-10, 24, 0); b.row(2, 1.2, 5); b.sign(8, 3.8, 'The steps crumble: keep moving together');
    b.crumble(15, 1.2); b.crumble(18.8, 2.4); b.crumble(22.6, 3.6); b.crumble(26.4, 2.4);
    b.coin([16, 2.6], [19.8, 3.8], [23.6, 5], [27.4, 3.8]);
    b.ground(29.5, 4.5, 3); b.smooth(34, 8, 7.2); b.sign(31, 7.4, 'Boost and haul'); b.gem(36, 9.6);
    b.plate('w1', 36.8, 7.2, 2, 2.6); b.door(40.6, 7.2, 0.8, 4.6, { all: ['w1'], latch: true }); b.sign(38, 11, 'Both on the plate');
    b.slab(45, 5.6, 2.4); b.slab(49.6, 4.6, 2.4); b.coin([46.2, 7], [50.8, 6]);
    b.smooth(54, 6, 6); b.ground(60, 2.4, 1.8); b.timer('t1', 60.4, 1.8, 9); b.gem(61.2, 4.2);
    b.smooth(62.4, 14, 6); b.door(70, 6, 0.8, 4.2, { any: ['t1'] }); b.sign(61.2, 10, 'Lower your buddy to the clock, haul them out, then run!');
    b.row(64, 7.4, 4);
    b.crumble(77.5, 6); b.crumble(81.1, 6.6); b.crumble(84.7, 6); b.coin([78.5, 7.6], [82.1, 8.2], [85.7, 7.6]);
    b.ground(87.5, 16, 6); b.slab(91, 9.2, 2.2, 0.6, 'oneway'); b.gem(92.1, 11);
    b.goal(98, 6); b.end(103.5);
  }, true),
].map((L, i, all) => ({ ...L, id: 'coop' + i, tag: L.chain ? 'Chained ' + (all.filter(x => x.chain).indexOf(L) + 1) : 'Team ' + (all.filter(x => !x.chain).indexOf(L) + 1) }));

// ---------------------------------------------------------------- runtime
const LINK = [0xffc21a, 0x4fd0ff, 0xff5a9a, 0x7aef5a, 0xc07aff, 0xff8a3a];

export function createCoop({ scene, LV, net, solids, fx, sfx }) {
  const C = LV.coop;
  const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, ...o });
  // every door gets a colour; the inputs that open it share that colour
  const colorOf = {};
  C.doors.forEach((d, i) => { d.col = LINK[i % LINK.length]; [...d.all, ...d.any].forEach(id => { colorOf[id] ??= d.col; }); });
  const label = (text, col = '#fff') => {
    const c = document.createElement('canvas'), x = c.getContext('2d'); x.font = '700 30px Fredoka, sans-serif';
    c.width = Math.ceil(x.measureText(text).width) + 40; c.height = 52;
    const y = c.getContext('2d'); y.font = '700 30px Fredoka, sans-serif'; y.textAlign = 'center'; y.textBaseline = 'middle';
    y.fillStyle = '#0e1d52cc'; y.beginPath();
    { const w = c.width - 4, h = c.height - 4, r = 22; y.moveTo(2 + r, 2); y.arcTo(2 + w, 2, 2 + w, 2 + h, r); y.arcTo(2 + w, 2 + h, 2, 2 + h, r); y.arcTo(2, 2 + h, 2, 2, r); y.arcTo(2, 2, 2 + w, 2, r); } // no roundRect on older iPads
    y.fill();
    y.fillStyle = col; y.fillText(text, c.width / 2, c.height / 2 + 1);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); s.scale.set(c.width / 52 * 0.7, 0.7, 1); return s;
  };

  const plates = C.plates.map(p => {
    const g = new THREE.Group(), col = colorOf[p.id] ?? 0xffffff;
    const base = new THREE.Mesh(new THREE.BoxGeometry(p.w + 0.3, 0.12, 1.4), M(0x3a3f5a)); base.position.y = 0.06; g.add(base);
    const top = new THREE.Mesh(new THREE.BoxGeometry(p.w, 0.14, 1.2), M(col, { emissive: col, emissiveIntensity: 0.15 })); top.position.y = 0.17; g.add(top);
    if (p.need > 1) { const s = label('×' + p.need, '#ffd23a'); s.position.set(0, 1.0, 0.6); s.scale.multiplyScalar(0.8); g.add(s); }
    g.position.set(p.x + p.w / 2, p.y, 0); scene.add(g);
    return { ...p, top, on: false };
  });
  const levers = C.levers.map(l => {
    const g = new THREE.Group(), col = colorOf[l.id] ?? 0xffffff;
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.3, 0.7), M(0x3a3f5a)); base.position.y = 0.15; g.add(base);
    const arm = new THREE.Group(); arm.position.y = 0.3; g.add(arm);
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.1, 8), M(0xd8dce8, { metalness: 0.5 })); stick.position.y = 0.55; arm.add(stick);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 10), M(col, { emissive: col, emissiveIntensity: 0.3 })); knob.position.y = 1.1; arm.add(knob);
    arm.rotation.z = 0.6; g.position.set(l.x, l.y, 0); scene.add(g);
    return { ...l, arm, on: false, t: 0 };
  });
  const timers = C.timers.map(b => {
    const g = new THREE.Group(), col = colorOf[b.id] ?? 0xffffff;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.95, 0.16, 24), M(0x3a3f5a)); base.position.y = 0.08; g.add(base);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.2, 24), M(col, { emissive: col, emissiveIntensity: 0.25 })); cap.position.y = 0.22; g.add(cap);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.06, 8, 40), new THREE.MeshBasicMaterial({ color: col })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.32; g.add(ring);
    g.position.set(b.x + 0.8, b.y, 0); scene.add(g);
    return { ...b, cap, ring, t: 0 };
  });
  const doors = C.doors.map(d => {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(d.w, d.h, 1.6), M(0x2a2f4a, { metalness: 0.3 }));
    body.position.set(d.w / 2, d.h / 2, 0); g.add(body);
    for (let y = 0.5; y < d.h; y += 1.1) { const s = new THREE.Mesh(new THREE.BoxGeometry(d.w + 0.04, 0.22, 1.64), new THREE.MeshBasicMaterial({ color: d.col })); s.position.set(d.w / 2, y, 0); g.add(s); }
    g.position.set(d.x, d.y, 0); scene.add(g);
    // one lamp per switch the door needs, set into its face: each lights up as that switch is pressed
    const ids = [...d.all, ...d.any];
    const lamps = ids.map((id, i) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8), new THREE.MeshBasicMaterial({ color: 0x5a6080 }));
      m.position.set(d.w / 2, d.h - 0.35 - i * 0.4, 0.82); g.add(m); return { id, m };
    });
    const solid = { x: d.x, y: d.y, w: d.w, h: d.h, custom: true, nowall: !!d.smooth, door: true };
    solids.push(solid);
    return { ...d, g, solid, lamps, k: 0, open: false };
  });
  const pounds = C.pounds.map(p => {
    const g = new THREE.Group();
    const b = new THREE.Mesh(new THREE.BoxGeometry(p.w, 0.22, 1.3), M(0x8a5a2a)); b.position.set(p.w / 2, 0.11, 0); g.add(b);
    const s = label('⬇ POUND', '#ffd23a'); s.position.set(p.w / 2, 1.2, 0.5); s.scale.multiplyScalar(0.75); g.add(s);
    g.position.set(p.x, p.y, 0); scene.add(g); return { ...p, g };
  });
  const pads = C.pads.map(p => {
    const g = new THREE.Group();
    const b = new THREE.Mesh(new THREE.CylinderGeometry(p.w / 2, p.w / 2 + 0.1, 0.25, 24), M(0x9b52f0, { emissive: 0x6a2bc0, emissiveIntensity: 0.4 })); b.position.y = 0.12; g.add(b);
    const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.6, 4), new THREE.MeshBasicMaterial({ color: 0xe8c8ff })); arrow.position.y = 0.9; g.add(arrow);
    g.position.set(p.x + p.w / 2, p.y, 0); scene.add(g); return { ...p, g, arrow, squish: 0 };
  });
  for (const s of C.signs) { const sp = label(s.text, '#fff'); sp.position.set(s.x, s.y, 0.8); sp.scale.multiplyScalar(0.8); scene.add(sp); }

  const active = id => plates.find(p => p.id === id)?.on || levers.find(l => l.id === id)?.on || timers.find(b => b.id === id)?.t > 0;
  const onPlate = (b, p) => b.x + b.w > p.x + 0.1 && b.x < p.x + p.w - 0.1 && Math.abs(b.y - p.y) < 0.35;

  function pullLever(l, local) {
    if (l.on) return; l.on = true; l.t = l.resetAfter; sfx('switch'); fx.sparkle(l.x, l.y + 1.3, 12, colorOf[l.id] ?? 0xffffff);
    if (local) net.event({ k: 'lever', id: l.id });
  }
  function pressTimer(b, local) {
    if (b.t > b.secs - 0.6) return; b.t = b.secs; sfx('switch'); fx.ring(b.x + 0.8, b.y + 0.3, colorOf[b.id] ?? 0xffffff, 2.5);
    if (local) net.event({ k: 'timer', id: b.id });
  }
  const launchers = [];
  function launch(id) { launchers.push(id); pads.filter(p => p.by === id).forEach(p => { p.squish = 0.3; fx.ring(p.x + p.w / 2, p.y + 0.3, 0xc07aff, 3); }); sfx('spring'); }

  net.onEvent(m => {
    if (m.lv !== net.level) return;
    if (m.k === 'lever') { const l = levers.find(l => l.id === m.id); if (l) pullLever(l, false); }
    if (m.k === 'timer') { const b = timers.find(b => b.id === m.id); if (b) pressTimer(b, false); }
    if (m.k === 'launch') launch(m.id);
  });

  return {
    // players: [{ x, y, w, h, grounded, bub, local }]
    update(dt, players, local, pc) {
      const me = players.find(p => p.local);
      for (const p of plates) {
        const n = players.filter(q => !q.bub && onPlate(q, p)).length, on = n >= p.need;
        if (on && !p.on) sfx('ui');
        p.on = on; p.top.position.y += ((on ? 0.07 : 0.17) - p.top.position.y) * Math.min(1, dt * 14);
        p.top.material.emissiveIntensity = on ? 0.9 : 0.15;
      }
      for (const l of levers) {
        if (!l.on && me && !me.bub && Math.abs(me.x + me.w / 2 - l.x) < 0.8 && me.y > l.y - 0.5 && me.y < l.y + 1.6) pullLever(l, true);
        if (l.on && l.resetAfter && (l.t -= dt) <= 0) { l.on = false; sfx('switchoff'); }
        l.arm.rotation.z += ((l.on ? -0.6 : 0.6) - l.arm.rotation.z) * Math.min(1, dt * 12);
      }
      for (const b of timers) {
        if (me && !me.bub && me.grounded && me.x + me.w > b.x && me.x < b.x + b.w && Math.abs(me.y - b.y) < 0.4) pressTimer(b, true);
        if (b.t > 0) { b.t -= dt; if (b.t <= 0) sfx('switchoff'); }
        b.cap.position.y = b.t > 0 ? 0.14 : 0.22;
        b.ring.scale.setScalar(b.t > 0 ? Math.max(0.05, b.t / b.secs) : 1);
      }
      for (const d of doors) {
        const want = d.open || (d.all.length && d.all.every(active)) || d.any.some(active);
        if (want && d.latch) d.open = true;
        const k = want ? 1 : 0;
        if (!!d.solid.off !== !!want) { sfx(want ? 'switch' : 'switchoff'); }
        d.solid.off = !!want;
        d.k += (k - d.k) * Math.min(1, dt * 8);
        d.g.position.y = d.y + d.k * (d.h + 0.2);
        d.g.scale.y = 1 - d.k * 0.85;
        for (const l of d.lamps) l.m.material.color.setHex(want || active(l.id) ? d.col : 0x5a6080);
      }
      for (const p of pads) { p.squish = Math.max(0, p.squish - dt); p.g.scale.y = 1 - p.squish * 1.5; p.arrow.position.y = 0.9 + Math.sin(performance.now() / 200) * 0.12; }
      // launches: anyone standing on a pad linked to the pounded plate flies
      if (launchers.length && local && pc) {
        for (const id of launchers) for (const p of pads) if (p.by === id && local.grounded && local.x + local.w > p.x && local.x < p.x + p.w && Math.abs(local.y - p.y) < 0.5) {
          local.vy = p.vy; local.grounded = false; pc.jumping = false; pc.canDash = true; pc.wjSide = 0; pc.wjCount = 0; pc.wjSame = 0;
          fx.sparkle(local.x + local.w / 2, local.y + 0.5, 16, 0xc07aff);
        }
        launchers.length = 0;
      }
    },
    // the local player finished a ground pound
    pounded(b) {
      for (const p of pounds) if (b.x + b.w > p.x && b.x < p.x + p.w && Math.abs(b.y - p.y) < 0.5) { net.event({ k: 'launch', id: p.id }); launch(p.id); }
    },
    // levers others pulled before we arrived (sent along with every position update)
    mask: () => levers.reduce((m, l, i) => l.on && !l.resetAfter ? m | (1 << i) : m, 0) | doors.reduce((m, d, i) => d.open && d.latch ? m | (1 << (16 + i)) : m, 0),
    applyMask(m) {
      levers.forEach((l, i) => { if (!l.resetAfter && (m & (1 << i)) && !l.on) pullLever(l, false); });
      doors.forEach((d, i) => { if (d.latch && (m & (1 << (16 + i)))) d.open = true; });
    },
    reset() {
      for (const l of levers) { l.on = false; l.t = 0; } for (const b of timers) b.t = 0; for (const d of doors) { d.open = false; }
    },
  };
}
