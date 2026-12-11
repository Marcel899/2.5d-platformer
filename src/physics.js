// Pure, engine-agnostic 2D platformer physics (x right, y up). No rendering deps.
// The game is rendered in 3D, but gameplay lives on the z=0 plane.

export const TUNING = {
  // Jump is defined by height & time-to-apex; gravity/velocity are derived.
  jumpHeight: 3.4,        // units
  timeToApex: 0.36,       // seconds
  fallGravityMult: 1.75,   // heavier fall = snappier arcs
  jumpCutMult: 0.45,      // vy multiplier when jump released while rising
  apexHangThreshold: 2.0, // |vy| under this near apex...
  apexGravityMult: 0.6,   // ...gets reduced gravity (floaty apex)
  maxFall: 24,

  maxRun: 9.5,
  groundAccel: 120,       // snappier start
  groundDecel: 110,       // stops without sliding
  turnAccel: 230,         // accelerating against current velocity
  airAccel: 75,           // more air control
  airDecel: 30,

  coyoteTime: 0.12,
  jumpBuffer: 0.15,

  wallSlideMax: 2.4,     // slower slide: more time to react
  wallJumpX: 10.5,
  wallJumpY: 17.5,
  wallJumpLock: 0.1,      // seconds of reduced air control after wall jump
  wallStickTime: 0.18,   // grace period to press away & still wall-jump
  wallJumpMax: 20,       // wall jumps allowed before touching the ground
  wallJumpSame: 2,       // jumps off the same wall in a row before you must bounce to the other wall

  dashSpeed: 22,
  dashTime: 0.14,
  dashCooldown: 0.65,
};

export const derived = (t = TUNING) => {
  const g = (2 * t.jumpHeight) / (t.timeToApex * t.timeToApex);
  return { gravity: g, jumpVel: g * t.timeToApex };
};

const approach = (v, target, delta) =>
  v < target ? Math.min(v + delta, target) : Math.max(v - delta, target);

export const overlaps = (a, b) =>
  a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

// Solid: {x,y,w,h, oneWay?:bool, vx?,vy? (per-step velocity of moving platform)}
export class Body {
  constructor(x, y, w = 0.8, h = 1.5) {
    Object.assign(this, { x, y, w, h, vx: 0, vy: 0 });
    this.grounded = false;
    this.wall = 0;        // -1 touching wall on left, +1 on right
    this.ground = null;   // platform standing on
  }
}

export class PlayerController {
  constructor(body, tuning = TUNING) {
    this.b = body;
    this.t = { ...tuning };   // per-player copy so power-ups can change it
    this.maxAirJumps = 0;     // >0 with the Double Jump power-up
    this.airJumps = 0;
    this.d = derived(tuning);
    this.coyote = 0;
    this.buffer = 0;
    this.lock = 0;
    this.wallStick = 0;
    this.lastWall = 0;
    this.jumping = false;
    this.facing = 1;
    this.dashT = 0;
    this.dashCd = 0;
    this.canDash = true;
    this.dropThrough = 0;
    this.events = [];
    this.pound = null;    // ground pound: 'wind' (brief hang) -> 'fall' (slam down)
    this.poundT = 0;
    this.glide = false;   // Leaf Glider: hold jump while falling to float
    this.copter = false;  // Gust Cap: jump again in the air for a spinning lift
    this.spinReady = false;
    this.boostT = 0; this.boostDir = 1;
    this.wjSide = 0; this.wjCount = 0; this.wjSame = 0; // last wall jumped from (-1/1), wall jumps since landing, jumps in a row off that wall
  }

  // input: {x:-1..1, down:bool, jumpPressed, jumpHeld, dashPressed}
  step(dt, input, solids) {
    const { b, t, d } = this;
    this.events.length = 0;
    const wasGrounded = b.grounded;

    // ---- timers
    this.coyote = b.grounded ? t.coyoteTime : Math.max(0, this.coyote - dt);
    this.buffer = input.jumpPressed ? t.jumpBuffer : Math.max(0, this.buffer - dt);
    this.lock = Math.max(0, this.lock - dt);
    this.dashCd = Math.max(0, this.dashCd - dt);
    this.dropThrough = Math.max(0, this.dropThrough - dt);
    if (b.wall && !b.grounded) { this.wallStick = t.wallStickTime; this.lastWall = b.wall; }
    else this.wallStick = Math.max(0, this.wallStick - dt);
    if (b.grounded) { this.canDash = true; this.airJumps = this.maxAirJumps; this.spinReady = true; this.wjSide = 0; this.wjCount = 0; this.wjSame = 0; }

    // ---- ground pound: down in mid-air -> short hang, then a hard slam straight down
    if (input.downPressed && !b.grounded && !this.pound && this.dashT <= 0) {
      this.pound = 'wind'; this.poundT = 0.16; this.events.push('poundstart');
    }
    if (this.pound) {
      if (this.pound === 'wind') { b.vx = 0; b.vy = 0; if ((this.poundT -= dt) <= 0) this.pound = 'fall'; }
      else b.vy = -30;
      moveAndCollide(b, dt, solids, false);
      if (b.grounded) { this.pound = null; this.events.push('poundland'); if (!wasGrounded) this.events.push('land'); }
      return;
    }
    if (input.x) this.facing = Math.sign(input.x);

    // ---- dash
    if (input.dashPressed && this.canDash && this.dashCd === 0) {
      this.dashT = t.dashTime; this.dashCd = t.dashCooldown; this.canDash = false;
      b.vx = this.facing * t.dashSpeed; b.vy = 0;
      this.events.push('dash');
    }

    if (this.boostT > 0) { // speed pad: holds a high speed for a moment, jumping still allowed
      this.boostT -= dt; b.vx = this.boostDir * 17;
    }
    if (this.dashT > 0) {
      this.dashT -= dt;
      if (this.dashT <= 0) b.vx = this.facing * t.maxRun;
    } else {
      // ---- horizontal
      const target = this.boostT > 0 ? b.vx : input.x * t.maxRun;
      let accel;
      if (b.grounded) accel = input.x === 0 ? t.groundDecel
        : Math.sign(input.x) !== Math.sign(b.vx) && b.vx !== 0 ? t.turnAccel : t.groundAccel;
      else accel = input.x === 0 ? t.airDecel : t.airAccel;
      if (b.grounded && b.ground && b.ground.ice) accel *= 0.12; // slippery: slow to start, slow to stop
      if (this.lock > 0) accel *= 0.25;
      b.vx = approach(b.vx, target, accel * dt);

      // ---- jumping
      if (this.buffer > 0 && this.coyote > 0) {
        b.vy = d.jumpVel; this.buffer = 0; this.coyote = 0; this.jumping = true;
        b.grounded = false;
        if (input.down && b.ground && b.ground.oneWay) { b.vy = 0; this.dropThrough = 0.2; this.jumping = false; this.airJumps = 0; } // no jumping back up after a drop
        else this.events.push('jump');
      } else if (this.buffer > 0 && this.wallStick > 0 && (this.lastWall !== this.wjSide || this.wjSame < t.wallJumpSame) && this.wjCount < t.wallJumpMax) {
        // two jumps per wall: after that you must bounce to the OTHER wall before this one works again (up to wallJumpMax in a row)
        this.wjSame = this.lastWall === this.wjSide ? this.wjSame + 1 : 1;
        this.wjSide = this.lastWall; this.wjCount++;
        b.vy = t.wallJumpY; b.vx = -this.lastWall * t.wallJumpX;
        this.facing = -this.lastWall;
        this.buffer = 0; this.wallStick = 0; this.lock = t.wallJumpLock; this.jumping = true;
        this.events.push('walljump');
      } else if (input.jumpPressed && this.copter && this.spinReady && !b.grounded) {
        b.vy = 17; this.spinReady = false; this.buffer = 0; this.jumping = false; this.events.push('spin');
      } else if (input.jumpPressed && this.airJumps > 0 && !b.grounded) {
        b.vy = d.jumpVel * 0.92; this.airJumps--; this.buffer = 0; this.jumping = true;
        this.events.push('doublejump');
      }
      if (this.jumping && !input.jumpHeld && b.vy > 0) { b.vy *= t.jumpCutMult; this.jumping = false; }
      if (b.vy <= 0) this.jumping = false;

      // ---- gravity
      let g = d.gravity;
      if (b.vy < 0) g *= t.fallGravityMult;
      else if (Math.abs(b.vy) < t.apexHangThreshold && input.jumpHeld) g *= t.apexGravityMult;
      b.vy -= g * dt;
      let maxFall = t.maxFall;
      const pushingWall = b.wall && Math.sign(input.x) === b.wall;
      if (pushingWall && b.vy < 0) maxFall = t.wallSlideMax;
      // glider / spin cap: holding jump on the way down floats you
      if ((this.glide || (this.copter && !this.spinReady)) && input.jumpHeld && b.vy < 0 && !pushingWall) maxFall = this.glide ? 2.2 : 3.2;
      if (b.vy < -maxFall) b.vy = -maxFall;
    }

    moveAndCollide(b, dt, solids, this.dropThrough > 0);
    if (b.grounded && !wasGrounded) this.events.push('land');
  }
}

// Axis-separated sweep. Moving platforms carry the body they support.
export function moveAndCollide(b, dt, solids, ignoreOneWay = false) {
  // carry from platform we stood on last step
  if (b.grounded && b.ground && (b.ground.dx || b.ground.dy)) {
    b.x += b.ground.dx || 0;
    b.y += b.ground.dy || 0;
  }

  const EPS = 1e-4;
  b.wall = 0;

  // X
  b.x += b.vx * dt;
  for (const s of solids) {
    if (s.oneWay || !overlaps(b, s)) continue;
    // push out along the smaller penetration (never tunnels through to the far side)
    const penL = b.x + b.w - s.x, penR = s.x + s.w - b.x;
    if (penL < penR) b.x = s.x - b.w - EPS; else b.x = s.x + s.w + EPS;
    b.vx = 0;
  }
  // wall probe
  const probe = (dx) => solids.some(s => !s.oneWay && !s.nowall && overlaps({ x: b.x + dx, y: b.y + 0.1, w: b.w, h: b.h - 0.2 }, s)); // smooth walls can't be clung to
  if (probe(0.05)) b.wall = 1; else if (probe(-0.05)) b.wall = -1;

  // Y
  const prevBottom = b.y;
  b.y += b.vy * dt;
  b.grounded = false; b.ground = null;
  for (const s of solids) {
    if (!overlaps(b, s)) continue;
    if (s.oneWay) {
      const top = s.y + s.h;
      if (ignoreOneWay || b.vy > 0 || prevBottom < top - 0.05 - Math.abs(s.dy || 0)) continue;
      b.y = top; b.vy = 0; b.grounded = true; b.ground = s;
      continue;
    }
    if (b.vy <= 0) { b.y = s.y + s.h; b.grounded = true; b.ground = s; }
    else {
      // corner correction: clipping a ceiling edge by a little slides you past instead of bonking
      const inL = b.x + b.w - s.x, inR = s.x + s.w - b.x, NUDGE = 0.32;
      const clear = nx => !solids.some(o => o !== s && !o.oneWay && overlaps({ x: nx, y: b.y, w: b.w, h: b.h }, o));
      if (inL < NUDGE && clear(s.x - b.w - EPS)) { b.x = s.x - b.w - EPS; continue; }
      if (inR < NUDGE && clear(s.x + s.w + EPS)) { b.x = s.x + s.w + EPS; continue; }
      b.y = s.y - b.h - EPS;
    }
    b.vy = 0;
  }
  // ground probe (keeps grounded true while standing still / on descending platform)
  if (!b.grounded && b.vy <= 0) {
    const feet = { x: b.x, y: b.y - 0.06, w: b.w, h: 0.06 };
    for (const s of solids) {
      if (!overlaps(feet, s)) continue;
      if (s.oneWay && (ignoreOneWay || b.y < s.y + s.h - 0.06)) continue;
      b.y = s.y + s.h; b.vy = 0; b.grounded = true; b.ground = s; break;
    }
  }
}
