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
  // ---- art. Shared materials and geometry keep this cheap; every switch carries the colour of the door it opens
  const STEEL = M(0x434a66, { metalness: 0.45, roughness: 0.4 }), STEEL_D = M(0x2a2f45, { metalness: 0.4, roughness: 0.5 });
  const BOLT = M(0xc8d0e6, { metalness: 0.7, roughness: 0.3 }), WOOD = M(0x9a6236, { roughness: 0.7 });
  const boltG = new THREE.SphereGeometry(0.06, 8, 6);
  const bolts = (g, pts, z) => pts.forEach(([x, y]) => { const m = new THREE.Mesh(boltG, BOLT); m.position.set(x, y, z); g.add(m); });
  const glowMat = col => new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending });
  const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t; };
  const hex = n => '#' + n.toString(16).padStart(6, '0');
  const rr = (y, x0, y0, w, h, r) => { y.beginPath(); y.moveTo(x0 + r, y0); y.arcTo(x0 + w, y0, x0 + w, y0 + h, r); y.arcTo(x0 + w, y0 + h, x0, y0 + h, r); y.arcTo(x0, y0 + h, x0, y0, r); y.arcTo(x0, y0, x0 + w, y0, r); y.closePath(); };
  // signs: a cream board with an ink outline (matches the name tags); small badges use the dark style
  const label = (text, col = '#fff', board = false) => {
    const c = document.createElement('canvas'), x = c.getContext('2d'); x.font = '700 30px Fredoka, sans-serif';
    c.width = Math.ceil(x.measureText(text).width) + (board ? 52 : 40); c.height = board ? 62 : 52;
    const y = c.getContext('2d'); y.font = '700 30px Fredoka, sans-serif'; y.textAlign = 'center'; y.textBaseline = 'middle';
    if (board) {
      rr(y, 3, 3, c.width - 6, c.height - 6, 16); y.fillStyle = '#fff4dc'; y.fill(); y.lineWidth = 5; y.strokeStyle = '#1b2a5e'; y.stroke();
      y.fillStyle = '#f3dcae'; y.fillRect(14, c.height - 15, c.width - 28, 4);
      y.fillStyle = '#1b2a5e'; y.fillText(text, c.width / 2, c.height / 2 - 1);
    } else {
      rr(y, 2, 2, c.width - 4, c.height - 4, 22); y.fillStyle = '#0e1d52dd'; y.fill(); y.lineWidth = 3; y.strokeStyle = '#ffffff55'; y.stroke();
      y.fillStyle = col; y.fillText(text, c.width / 2, c.height / 2 + 1);
    }
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); s.scale.set(c.width / c.height * 0.7, 0.7, 1); return s;
  };
  // hovering "step here" arrow above plates and buttons, hidden while pressed
  const hintG = new THREE.ConeGeometry(0.2, 0.36, 4);
  const hint = (g, col, y) => { const h = new THREE.Mesh(hintG, new THREE.MeshBasicMaterial({ color: col })); h.rotation.x = Math.PI; h.position.y = y; g.add(h); return h; };

  const plates = C.plates.map(p => {
    const g = new THREE.Group(), col = colorOf[p.id] ?? 0xffffff;
    const base = new THREE.Mesh(new THREE.BoxGeometry(p.w + 0.44, 0.14, 1.5), STEEL); base.position.y = 0.07; g.add(base);
    const rim = new THREE.Mesh(new THREE.BoxGeometry(p.w + 0.2, 0.06, 1.32), STEEL_D); rim.position.y = 0.16; g.add(rim);
    bolts(g, [[-(p.w + 0.3) / 2, 0.15], [(p.w + 0.3) / 2, 0.15]], 0.62); bolts(g, [[-(p.w + 0.3) / 2, 0.15], [(p.w + 0.3) / 2, 0.15]], -0.62);
    const top = new THREE.Mesh(new THREE.BoxGeometry(p.w, 0.14, 1.2), M(col, { emissive: col, emissiveIntensity: 0.15, roughness: 0.35 })); top.position.y = 0.17; g.add(top);
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(p.w + 0.8, 1.6), glowMat(col)); glow.rotation.x = -Math.PI / 2; glow.position.y = 0.02; g.add(glow);
    // weight plates: one pip per player needed, lit as each one steps on
    const pips = [];
    if (p.need > 1) {
      for (let i = 0; i < p.need; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshBasicMaterial({ color: 0x5a6080 })); m.position.set((i - (p.need - 1) / 2) * 0.3, 0.08, 0.76); g.add(m); pips.push(m); }
      const s = label('×' + p.need, '#ffd23a'); s.position.set(0, 1.25, 0.6); s.scale.multiplyScalar(0.75); g.add(s);
    }
    const h = hint(g, col, 1.0);
    g.position.set(p.x + p.w / 2, p.y, 0); scene.add(g);
    return { ...p, top, glow, pips, hint: h, on: false };
  });
  const levers = C.levers.map(l => {
    const g = new THREE.Group(), col = colorOf[l.id] ?? 0xffffff;
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.36, 0.8), STEEL); base.position.y = 0.18; g.add(base);
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.04, 0.18), STEEL_D); slot.position.y = 0.37; g.add(slot);
    const band = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.08, 0.82), new THREE.MeshBasicMaterial({ color: col })); band.position.y = 0.3; g.add(band);
    bolts(g, [[-0.38, 0.12], [0.38, 0.12]], 0.41);
    const arm = new THREE.Group(); arm.position.y = 0.36; g.add(arm);
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.08, 1.1, 10), WOOD); stick.position.y = 0.55; arm.add(stick);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.21, 16, 12), M(col, { emissive: col, emissiveIntensity: 0.35, roughness: 0.3 })); knob.position.y = 1.12; arm.add(knob);
    const shine = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff })); shine.position.set(-0.08, 1.2, 0.15); arm.add(shine);
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.2), glowMat(col)); glow.rotation.x = -Math.PI / 2; glow.position.y = 0.02; g.add(glow);
    arm.rotation.z = 0.6; g.position.set(l.x, l.y, 0); scene.add(g);
    return { ...l, arm, glow, on: false, t: 0 };
  });
  const timers = C.timers.map(b => {
    const g = new THREE.Group(), col = colorOf[b.id] ?? 0xffffff;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.98, 0.18, 28), STEEL); base.position.y = 0.09; g.add(base);
    const cap = new THREE.Group(); cap.position.y = 0.22; g.add(cap);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.64, 0.12, 28), M(0xfff4dc, { roughness: 0.5 })); cap.add(disc);
    const rimC = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.06, 8, 32), M(col, { emissive: col, emissiveIntensity: 0.3 })); rimC.rotation.x = Math.PI / 2; rimC.position.y = 0.04; cap.add(rimC);
    for (let i = 0; i < 12; i++) { const t = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.02, i % 3 ? 0.08 : 0.15), STEEL_D); const a = i / 12 * Math.PI * 2; t.position.set(Math.sin(a) * 0.5, 0.07, Math.cos(a) * 0.5); t.rotation.y = a; cap.add(t); }
    const hand = new THREE.Group(); hand.position.y = 0.08; cap.add(hand);
    const hm = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.03, 0.42), M(0x1b2a5e)); hm.position.z = -0.2; hand.add(hm);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.06, 8, 40), new THREE.MeshBasicMaterial({ color: col })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.34; g.add(ring);
    const h = hint(g, col, 1.1);
    g.position.set(b.x + 0.8, b.y, 0); scene.add(g);
    return { ...b, cap, ring, hand, hint: h, t: 0 };
  });
  // door texture: dark steel with hazard chevrons in the door's colour (one texture per colour)
  const doorTex = {};
  const doorMap = col => doorTex[col] || (doorTex[col] = canvasTex(64, 256, (y, w, h) => {
    y.fillStyle = '#2a2f4a'; y.fillRect(0, 0, w, h);
    y.fillStyle = hex(col); for (let k = -1; k < 9; k++) { y.beginPath(); y.moveTo(0, k * 32); y.lineTo(w, k * 32 + 22); y.lineTo(w, k * 32 + 36); y.lineTo(0, k * 32 + 14); y.fill(); }
    y.fillStyle = '#00000040'; y.fillRect(0, 0, 6, h); y.fillRect(w - 6, 0, 6, h);
  }));
  const doors = C.doors.map(d => {
    const g = new THREE.Group(), tex = doorMap(d.col).clone(); tex.needsUpdate = true; tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(1, d.h / 2.4);
    const face = M(0xffffff, { map: tex, metalness: 0.25, roughness: 0.55 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(d.w, d.h, 1.6), [STEEL_D, STEEL_D, STEEL, STEEL, face, STEEL_D]);
    body.position.set(d.w / 2, d.h / 2, 0); g.add(body);
    for (const yy of [0.12, d.h - 0.12]) { const cap = new THREE.Mesh(new THREE.BoxGeometry(d.w + 0.12, 0.24, 1.7), STEEL); cap.position.set(d.w / 2, yy, 0); g.add(cap); }
    const rv = []; for (let yy = 0.5; yy < d.h - 0.3; yy += 0.9) rv.push([0.1, yy], [d.w - 0.1, yy]); bolts(g, rv, 0.81);
    g.position.set(d.x, d.y, 0); scene.add(g);
    // one lamp per switch the door needs, set into its face: each lights up as that switch is pressed
    const ids = [...d.all, ...d.any];
    const lamps = ids.map((id, i) => {
      const hous = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.08, 14), STEEL); hous.rotation.x = Math.PI / 2; hous.position.set(d.w / 2, d.h - 0.45 - i * 0.48, 0.81); g.add(hous);
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 8), new THREE.MeshBasicMaterial({ color: 0x5a6080 }));
      m.position.set(d.w / 2, d.h - 0.45 - i * 0.48, 0.86); g.add(m); return { id, m };
    });
    const solid = { x: d.x, y: d.y, w: d.w, h: d.h, custom: true, nowall: !!d.smooth, door: true };
    solids.push(solid);
    return { ...d, g, solid, lamps, k: 0, open: false };
  });
  const chevTex = canvasTex(256, 40, (y, w, h) => { y.fillStyle = '#3a2614'; y.fillRect(0, 0, w, h); y.strokeStyle = '#ffd23a'; y.lineWidth = 6; y.lineCap = 'round'; y.lineJoin = 'round'; for (let cx = 22; cx < w; cx += 36) { y.beginPath(); y.moveTo(cx - 9, 10); y.lineTo(cx, 24); y.lineTo(cx + 9, 10); y.stroke(); } });
  const pounds = C.pounds.map(p => {
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(p.w + 0.3, 0.12, 1.45), STEEL); base.position.set(p.w / 2, 0.06, 0); g.add(base);
    const top = new THREE.Mesh(new THREE.BoxGeometry(p.w, 0.22, 1.3), [WOOD, WOOD, WOOD, WOOD, M(0xffffff, { map: chevTex, roughness: 0.6 }), WOOD]); top.position.set(p.w / 2, 0.17, 0); g.add(top);
    bolts(g, [[0.1, 0.25], [p.w - 0.1, 0.25]], 0.66);
    const s = label('⬇ POUND', '#ffd23a'); s.position.set(p.w / 2, 1.3, 0.5); s.scale.multiplyScalar(0.7); g.add(s);
    g.position.set(p.x, p.y, 0); scene.add(g); return { ...p, g, top };
  });
  const coilG = new THREE.TorusGeometry(0.5, 0.06, 6, 20);
  const pads = C.pads.map(p => {
    const g = new THREE.Group(), r = p.w / 2;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.12, r + 0.2, 0.14, 28), STEEL); base.position.y = 0.07; g.add(base);
    const coil = new THREE.Group(); g.add(coil);
    for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(coilG, BOLT); c.rotation.x = Math.PI / 2; c.position.y = 0.16 + i * 0.08; c.scale.setScalar(r / 0.6); coil.add(c); }
    const b = new THREE.Mesh(new THREE.CylinderGeometry(r, r + 0.05, 0.16, 28), M(0x9b52f0, { emissive: 0x6a2bc0, emissiveIntensity: 0.45, roughness: 0.35 })); b.position.y = 0.4; g.add(b);
    const ringT = new THREE.Mesh(new THREE.TorusGeometry(r * 0.7, 0.05, 6, 28), new THREE.MeshBasicMaterial({ color: 0xe8c8ff })); ringT.rotation.x = Math.PI / 2; ringT.position.y = 0.49; g.add(ringT);
    const arrow = new THREE.Group(); g.add(arrow);
    for (let i = 0; i < 2; i++) { const a = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.34, 4), new THREE.MeshBasicMaterial({ color: 0xe8c8ff, transparent: true, opacity: 1 - i * 0.35 })); a.position.y = i * 0.32; a.rotation.y = Math.PI / 4; arrow.add(a); }
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(p.w + 1, 1.8), glowMat(0xc07aff)); glow.rotation.x = -Math.PI / 2; glow.position.y = 0.02; g.add(glow);
    g.position.set(p.x + p.w / 2, p.y, 0); scene.add(g); return { ...p, g, top: b, coil, arrow, squish: 0 };
  });
  for (const s of C.signs) { const sp = label(s.text, '#1b2a5e', true); sp.position.set(s.x, s.y, 0.8); sp.scale.multiplyScalar(0.8); scene.add(sp); }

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
  function launch(id) { launchers.push(id); pounds.filter(q => q.id === id).forEach(q => { fx.ring(q.x + q.w / 2, q.y + 0.25, 0xffd23a, 2.4); fx.dust(q.x + q.w / 2, q.y + 0.2, 8, 2.2); }); pads.filter(p => p.by === id).forEach(p => { p.squish = 0.3; fx.ring(p.x + p.w / 2, p.y + 0.3, 0xc07aff, 3); }); sfx('spring'); }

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
      const tt = performance.now() / 1000, bob = Math.sin(tt * 4) * 0.1;
      for (const p of plates) {
        const n = players.filter(q => !q.bub && onPlate(q, p)).length, on = n >= p.need;
        p.pips.forEach((m, i) => m.material.color.setHex(i < n ? colorOf[p.id] ?? 0xffffff : 0x5a6080));
        p.glow.material.opacity = on ? 0.6 : 0.2 + Math.sin(tt * 3) * 0.08;
        p.hint.visible = !on; p.hint.position.y = 1.0 + bob;
        if (on && !p.on) sfx('ui');
        p.on = on; p.top.position.y += ((on ? 0.07 : 0.17) - p.top.position.y) * Math.min(1, dt * 14);
        p.top.material.emissiveIntensity = on ? 0.9 : 0.15;
      }
      for (const l of levers) {
        if (!l.on && me && !me.bub && Math.abs(me.x + me.w / 2 - l.x) < 0.8 && me.y > l.y - 0.5 && me.y < l.y + 1.6) pullLever(l, true);
        if (l.on && l.resetAfter && (l.t -= dt) <= 0) { l.on = false; sfx('switchoff'); }
        l.arm.rotation.z += ((l.on ? -0.6 : 0.6) - l.arm.rotation.z) * Math.min(1, dt * 12);
        l.glow.material.opacity = l.on ? 0.55 : 0.18 + Math.sin(tt * 3 + l.x) * 0.06;
      }
      for (const b of timers) {
        if (me && !me.bub && me.grounded && me.x + me.w > b.x && me.x < b.x + b.w && Math.abs(me.y - b.y) < 0.4) pressTimer(b, true);
        if (b.t > 0) { b.t -= dt; if (b.t <= 0) sfx('switchoff'); }
        b.cap.position.y += ((b.t > 0 ? 0.12 : 0.22) - b.cap.position.y) * Math.min(1, dt * 14);
        b.hand.rotation.y = b.t > 0 ? -(1 - b.t / b.secs) * Math.PI * 2 : 0; // the hand sweeps round as the time runs out
        b.hint.visible = !(b.t > 0); b.hint.position.y = 1.1 + bob;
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
      for (const p of pads) {
        p.squish = Math.max(0, p.squish - dt);
        const k = p.squish > 0.15 ? 0.45 : p.squish > 0 ? 1 + p.squish * 2 : 1; // squash down, then spring up
        p.coil.scale.y = k; p.top.position.y = 0.16 + 0.24 * k;
        p.arrow.position.y = 0.95 + ((tt * 1.2) % 1) * 0.5; p.arrow.children.forEach(a => { a.material.opacity = Math.max(0, 1 - ((tt * 1.2) % 1)) * 0.9; });
      }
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
