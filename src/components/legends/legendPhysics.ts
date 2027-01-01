/**
 * Shared Astra 6.3-grade procedural game physics helpers.
 * Zero per-frame heap allocations for hot-path math.
 */

export interface Vec3State {
  x: number;
  y: number;
  z: number;
}

export interface SlopeSample {
  nx: number;
  ny: number;
  nz: number;
  slope: number; // 0 = flat, 1 = vertical
}

/**
 * Computes surface normal and slope steepness from any analytical heightfield.
 */
export function sampleTerrainNormal(
  x: number,
  z: number,
  heightFn: (px: number, pz: number) => number,
  eps = 0.75
): SlopeSample {
  const hL = heightFn(x - eps, z);
  const hR = heightFn(x + eps, z);
  const hD = heightFn(x, z - eps);
  const hU = heightFn(x, z + eps);

  const tx = hL - hR;
  const ty = 2 * eps;
  const tz = hD - hU;
  const invLen = 1 / (Math.hypot(tx, ty, tz) || 1);
  const nx = tx * invLen;
  const ny = ty * invLen;
  const nz = tz * invLen;
  return { nx, ny, nz, slope: Math.max(0, Math.min(1, 1 - ny)) };
}

/**
 * Second-order spring-damper solver for squash/stretch, recoil, camera & cape feel.
 */
export class SpringScalar {
  value: number;
  velocity = 0;

  constructor(initial = 1) {
    this.value = initial;
  }

  step(target: number, dt: number, stiffness = 180, damping = 18): number {
    const force = (target - this.value) * stiffness - this.velocity * damping;
    this.velocity += force * dt;
    this.value += this.velocity * dt;
    return this.value;
  }

  impulse(velDelta: number): void {
    this.velocity += velDelta;
  }
}

/**
 * Smooth frame-rate-independent exponential damping.
 */
export function damp(current: number, target: number, lambda: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-lambda * dt));
}

/**
 * Solid elastic circle-vs-circle separation & positional correction.
 * Returns overlap > 0 when collision occurred.
 */
export function resolveCircleSeparation(
  ax: number,
  az: number,
  ar: number,
  bx: number,
  bz: number,
  br: number
): { hit: boolean; nx: number; nz: number; push: number } {
  const dx = ax - bx;
  const dz = az - bz;
  const dist = Math.hypot(dx, dz);
  const minDist = ar + br;
  if (dist >= minDist) {
    return { hit: false, nx: 0, nz: 0, push: 0 };
  }
  if (dist < 0.0001) {
    return { hit: true, nx: 1, nz: 0, push: minDist };
  }
  return {
    hit: true,
    nx: dx / dist,
    nz: dz / dist,
    push: minDist - dist,
  };
}

/**
 * Applies physical acceleration, ground friction, air drag, and terminal velocity.
 */
export function integrateHorizontalVelocity(
  vx: number,
  vz: number,
  inputX: number,
  inputZ: number,
  maxSpeed: number,
  accel: number,
  drag: number,
  dt: number
): { vx: number; vz: number } {
  const inputLen = Math.hypot(inputX, inputZ);
  let nvx = vx;
  let nvz = vz;

  if (inputLen > 0.01) {
    const dirX = inputX / inputLen;
    const dirZ = inputZ / inputLen;
    const targetX = dirX * maxSpeed;
    const targetZ = dirZ * maxSpeed;
    nvx = damp(nvx, targetX, accel, dt);
    nvz = damp(nvz, targetZ, accel, dt);
  } else {
    nvx = damp(nvx, 0, drag, dt);
    nvz = damp(nvz, 0, drag, dt);
    if (Math.hypot(nvx, nvz) < 0.08) {
      nvx = 0;
      nvz = 0;
    }
  }
  return { vx: nvx, vz: nvz };
}

/**
 * Coyote-time & jump-buffer responsive jump controller.
 */
export class JumpController {
  coyoteTimer = 0;
  bufferTimer = 0;
  jumpsRemaining = 2;

  constructor(
    private maxJumps = 2,
    private coyoteWindow = 0.14,
    private bufferWindow = 0.14
  ) {
    this.jumpsRemaining = maxJumps;
  }

  requestJump(): void {
    this.bufferTimer = this.bufferWindow;
  }

  update(dt: number, onGround: boolean): boolean {
    if (onGround) {
      this.coyoteTimer = this.coyoteWindow;
      this.jumpsRemaining = this.maxJumps;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }

    if (this.bufferTimer > 0) {
      this.bufferTimer = Math.max(0, this.bufferTimer - dt);
      if (this.coyoteTimer > 0) {
        this.coyoteTimer = 0;
        this.bufferTimer = 0;
        this.jumpsRemaining = Math.max(0, this.maxJumps - 1);
        return true;
      }
      if (this.jumpsRemaining > 0 && !onGround) {
        this.bufferTimer = 0;
        this.jumpsRemaining -= 1;
        return true;
      }
    }
    return false;
  }
}

export interface CircleCollider {
  x: number;
  z: number;
  r: number;
  /** Optional min/max Y range so airborne players/gliders can fly over low boulders/houses. */
  minY?: number;
  maxY?: number;
  /** If true, player can land and stand/walk on top of maxY when jumping above it. */
  walkable?: boolean;
  /** If false, collider is temporarily disabled (e.g. broken pot or shattered boulder). */
  active?: boolean;
}

export interface BoxCollider {
  x: number;
  z: number;
  halfW: number;
  halfD: number;
  /** Optional Y-axis rotation in radians (matches Three.js mesh.rotation.y). */
  rotY?: number;
  minY?: number;
  maxY?: number;
  /** If true, player can land and stand/walk on top of maxY when jumping above it. */
  walkable?: boolean;
  /** If false, collider is temporarily disabled. */
  active?: boolean;
}

/**
 * Shortest signed angular difference from angle a to b in [-PI, PI].
 */
export function angleDiff(a: number, b: number): number {
  return Math.atan2(Math.sin(b - a), Math.cos(b - a));
}

/**
 * Samples the highest walkable solid obstacle top beneath (qx, qz) that the hero's feet can land on.
 */
export function sampleObstacleTopY(
  qx: number,
  qz: number,
  radius: number,
  footY: number,
  circles: CircleCollider[],
  boxes: BoxCollider[] = [],
  stepAllowance = 0.62
): number {
  let best = -Infinity;
  for (let i = 0; i < circles.length; i++) {
    const c = circles[i];
    if (c.active === false || !c.walkable || c.maxY === undefined) continue;
    if (footY < c.maxY - stepAllowance) continue;
    const dx = qx - c.x;
    const dz = qz - c.z;
    const effR = c.r + radius * 0.45;
    if (dx * dx + dz * dz <= effR * effR && c.maxY > best) {
      best = c.maxY;
    }
  }
  for (let i = 0; i < boxes.length; i++) {
    const b = boxes[i];
    if (b.active === false || !b.walkable || b.maxY === undefined) continue;
    if (footY < b.maxY - stepAllowance) continue;
    const dx = qx - b.x;
    const dz = qz - b.z;
    let lx = dx;
    let lz = dz;
    if (b.rotY) {
      const cos = Math.cos(b.rotY);
      const sin = Math.sin(b.rotY);
      lx = dx * cos - dz * sin;
      lz = dx * sin + dz * cos;
    }
    if (
      Math.abs(lx) <= b.halfW + radius * 0.45 &&
      Math.abs(lz) <= b.halfD + radius * 0.45 &&
      b.maxY > best
    ) {
      best = b.maxY;
    }
  }
  return best;
}

/**
 * Resolves circle entity against static solid cylindrical and (optionally rotated) box obstacles.
 * Respects optional vertical bounds and active flags so players can jump over low props and never clip through walls.
 */
export function resolveStaticColliders(
  x: number,
  y: number,
  z: number,
  radius: number,
  height: number,
  circles: CircleCollider[],
  boxes: BoxCollider[] = []
): { x: number; z: number; hit: boolean; nx: number; nz: number } {
  let rx = x;
  let rz = z;
  let hitAny = false;
  let lastNx = 0;
  let lastNz = 0;

  for (let i = 0; i < circles.length; i++) {
    const c = circles[i];
    if (c.active === false) continue;
    if (c.maxY !== undefined && y >= c.maxY - 0.14) continue;
    if (c.minY !== undefined && y + height <= c.minY) continue;
    const dx = rx - c.x;
    const dz = rz - c.z;
    const minDist = radius + c.r;
    const distSq = dx * dx + dz * dz;
    if (distSq >= minDist * minDist) continue;
    const dist = Math.sqrt(distSq);
    if (dist < 0.0001) {
      rx += minDist;
      lastNx = 1;
      lastNz = 0;
    } else {
      const nx = dx / dist;
      const nz = dz / dist;
      const push = minDist - dist;
      rx += nx * push;
      rz += nz * push;
      lastNx = nx;
      lastNz = nz;
    }
    hitAny = true;
  }

  for (let i = 0; i < boxes.length; i++) {
    const b = boxes[i];
    if (b.active === false) continue;
    if (b.maxY !== undefined && y >= b.maxY - 0.14) continue;
    if (b.minY !== undefined && y + height <= b.minY) continue;

    const rotY = b.rotY ?? 0;
    const cos = rotY ? Math.cos(rotY) : 1;
    const sin = rotY ? Math.sin(rotY) : 0;
    const relX = rx - b.x;
    const relZ = rz - b.z;
    // World -> local space (Three.js rotateY(a) sends (1,0,0) -> (cos a, 0, -sin a))
    const lx = relX * cos - relZ * sin;
    const lz = relX * sin + relZ * cos;

    const closestX = Math.max(-b.halfW, Math.min(lx, b.halfW));
    const closestZ = Math.max(-b.halfD, Math.min(lz, b.halfD));
    const dx = lx - closestX;
    const dz = lz - closestZ;
    const distSq = dx * dx + dz * dz;
    if (distSq >= radius * radius) continue;

    let pushLocalX = 0;
    let pushLocalZ = 0;
    let nLocalX = 0;
    let nLocalZ = 0;

    if (distSq < 0.00001) {
      const overlapX = b.halfW + radius - Math.abs(lx);
      const overlapZ = b.halfD + radius - Math.abs(lz);
      if (overlapX < overlapZ) {
        const s = lx >= 0 ? 1 : -1;
        pushLocalX = s * overlapX;
        nLocalX = s;
      } else {
        const s = lz >= 0 ? 1 : -1;
        pushLocalZ = s * overlapZ;
        nLocalZ = s;
      }
    } else {
      const dist = Math.sqrt(distSq);
      nLocalX = dx / dist;
      nLocalZ = dz / dist;
      const push = radius - dist;
      pushLocalX = nLocalX * push;
      pushLocalZ = nLocalZ * push;
    }

    // Local -> world space
    const wx = pushLocalX * cos + pushLocalZ * sin;
    const wz = -pushLocalX * sin + pushLocalZ * cos;
    rx += wx;
    rz += wz;
    lastNx = nLocalX * cos + nLocalZ * sin;
    lastNz = -nLocalX * sin + nLocalZ * cos;
    hitAny = true;
  }

  return { x: rx, z: rz, hit: hitAny, nx: lastNx, nz: lastNz };
}

/**
 * Reflects a horizontal velocity vector off a surface normal with restitution.
 */
export function reflectVelocityXZ(
  vx: number,
  vz: number,
  nx: number,
  nz: number,
  restitution = 0.55
): { vx: number; vz: number } {
  const vn = vx * nx + vz * nz;
  if (vn >= 0) return { vx, vz };
  return {
    vx: vx - (1 + restitution) * vn * nx,
    vz: vz - (1 + restitution) * vn * nz,
  };
}

/**
 * Deterministic fixed-timestep physics accumulator (60 Hz default)
 * so gravity, jump apex, slope sliding, and bounces feel identical at every refresh rate.
 */
export class FixedTimestepAccumulator {
  private acc = 0;
  constructor(
    public readonly stepDt = 1 / 60,
    private readonly maxSubSteps = 4
  ) {}

  consume(frameDt: number, stepFn: (dt: number) => void): void {
    this.acc += Math.min(0.05, Math.max(0, frameDt));
    let steps = 0;
    while (this.acc >= this.stepDt && steps < this.maxSubSteps) {
      stepFn(this.stepDt);
      this.acc -= this.stepDt;
      steps += 1;
    }
    if (steps >= this.maxSubSteps) {
      this.acc = 0;
    }
  }

  get alpha(): number {
    return Math.min(1, Math.max(0, this.acc / this.stepDt));
  }
}

export type CameraEventKind =
  | 'sword'
  | 'heavy'
  | 'parry'
  | 'hit'
  | 'dash'
  | 'jump'
  | 'land'
  | 'bossRoar'
  | 'bossEnrage'
  | 'unlock'
  | 'chest';

export interface CameraFocusTarget {
  x: number;
  y: number;
  z: number;
  timer: number;
  maxTimer: number;
  weight: number;
}

/**
 * Event-Reactive Camera Director:
 * Blends smooth velocity look-ahead, target/boss framing, jump/glide elevation zoom,
 * banking roll tilt, decaying quadratic trauma shake, and dramatic world-event focus glances.
 */
export class EventCameraRig {
  private distBias = new SpringScalar(0);
  private heightBias = new SpringScalar(0);
  private fovBias = new SpringScalar(0);
  private rollBias = new SpringScalar(0);
  private trauma = 0;
  private focus: CameraFocusTarget | null = null;
  private curLookX = 0;
  private curLookY = 2;
  private curLookZ = 0;
  private initialized = false;

  triggerEvent(
    kind: CameraEventKind,
    target?: { x: number; y: number; z: number }
  ): void {
    if (kind === 'sword') {
      this.distBias.impulse(-6.5);
      this.fovBias.impulse(-5.5);
      this.trauma = Math.min(1, this.trauma + 0.14);
    } else if (kind === 'heavy') {
      this.distBias.impulse(-10.5);
      this.heightBias.impulse(-2.2);
      this.fovBias.impulse(14);
      this.trauma = Math.min(1, this.trauma + 0.34);
    } else if (kind === 'parry') {
      this.distBias.impulse(-13);
      this.fovBias.impulse(-11);
      this.rollBias.impulse(0.28);
      this.trauma = Math.min(1, this.trauma + 0.25);
    } else if (kind === 'hit') {
      this.distBias.impulse(8);
      this.fovBias.impulse(16);
      this.rollBias.impulse((Math.random() > 0.5 ? 1 : -1) * 0.42);
      this.trauma = Math.min(1, this.trauma + 0.52);
    } else if (kind === 'dash') {
      this.distBias.impulse(5.5);
      this.fovBias.impulse(18);
    } else if (kind === 'jump') {
      this.heightBias.impulse(-3.2);
      this.fovBias.impulse(5.5);
    } else if (kind === 'land') {
      this.heightBias.impulse(4.4);
      this.trauma = Math.min(1, this.trauma + 0.16);
    } else if (kind === 'bossRoar' || kind === 'bossEnrage') {
      this.distBias.impulse(14);
      this.heightBias.impulse(7);
      this.fovBias.impulse(12);
      this.trauma = Math.min(1, this.trauma + (kind === 'bossEnrage' ? 0.65 : 0.45));
      if (target) {
        this.focus = { ...target, timer: 1.25, maxTimer: 1.25, weight: 0.42 };
      }
    } else if (kind === 'unlock' || kind === 'chest') {
      this.distBias.impulse(kind === 'unlock' ? 11 : -8);
      this.heightBias.impulse(kind === 'unlock' ? 5 : -2);
      this.fovBias.impulse(kind === 'unlock' ? 8 : -7);
      if (target) {
        this.focus = {
          ...target,
          timer: kind === 'unlock' ? 1.35 : 0.85,
          maxTimer: kind === 'unlock' ? 1.35 : 0.85,
          weight: kind === 'unlock' ? 0.48 : 0.28,
        };
      }
    }
  }

  update(
    dt: number,
    time: number,
    params: {
      px: number;
      py: number;
      pz: number;
      vx: number;
      vz: number;
      baseDist: number;
      baseHeight: number;
      baseFov: number;
      baseLookX: number;
      baseLookY: number;
      baseLookZ: number;
      lockTarget?: { x: number; y: number; z: number } | null;
      bankRad?: number;
      isSideScroll?: boolean;
      orbitYaw?: number;
      orbitPitch?: number;
    }
  ): {
    camX: number;
    camY: number;
    camZ: number;
    lookX: number;
    lookY: number;
    lookZ: number;
    fov: number;
    roll: number;
  } {
    const safeDt = Math.min(0.05, Math.max(0.001, dt));
    const dOff = Math.max(-4.2, Math.min(7.5, this.distBias.step(0, safeDt, 110, 14)));
    const hOff = Math.max(-2.5, Math.min(5.0, this.heightBias.step(0, safeDt, 115, 14)));
    const fOff = Math.max(-6.0, Math.min(9.5, this.fovBias.step(0, safeDt, 105, 13)));
    const rOff = this.rollBias.step(params.bankRad ?? 0, safeDt, 135, 15);
    this.trauma = Math.max(0, this.trauma - safeDt * 1.65);

    // Frame locked enemy / boss softly alongside hero
    let lockShiftX = 0;
    let lockShiftZ = 0;
    let lockExtraDist = 0;
    let goalLookX = params.baseLookX;
    let goalLookY = params.baseLookY;
    let goalLookZ = params.baseLookZ;

    if (params.lockTarget) {
      const dx = params.lockTarget.x - params.px;
      const dz = params.lockTarget.z - params.pz;
      const d = Math.hypot(dx, dz) || 1;
      goalLookX = params.px + dx * 0.28;
      goalLookY = params.py + 1.8 + (params.lockTarget.y - params.py) * 0.25;
      goalLookZ = params.pz + dz * 0.28;
      // Subtle over-the-shoulder angle offset away from target
      if (!params.isSideScroll) {
        lockShiftX = (-dx / d) * Math.min(3.5, d * 0.14) + (dz / d) * 1.4;
        lockShiftZ = (-dz / d) * Math.min(3.5, d * 0.14);
        lockExtraDist = Math.min(4.2, d * 0.12);
      }
    }

    // Event focus landmark glance (portal unlock / tower lit / boss roar / chest)
    if (this.focus) {
      this.focus.timer -= safeDt;
      if (this.focus.timer <= 0) {
        this.focus = null;
      } else {
        const env = Math.sin((this.focus.timer / this.focus.maxTimer) * Math.PI);
        const w = this.focus.weight * env;
        goalLookX = goalLookX * (1 - w) + this.focus.x * w;
        goalLookY = goalLookY * (1 - w) + (this.focus.y + 1.5) * w;
        goalLookZ = goalLookZ * (1 - w) + this.focus.z * w;
      }
    }

    if (!this.initialized) {
      this.initialized = true;
      this.curLookX = goalLookX;
      this.curLookY = goalLookY;
      this.curLookZ = goalLookZ;
    } else {
      this.curLookX = damp(this.curLookX, goalLookX, 8.8, safeDt);
      this.curLookY = damp(this.curLookY, goalLookY, 8.8, safeDt);
      this.curLookZ = damp(this.curLookZ, goalLookZ, 8.8, safeDt);
    }

    const shakeMag = this.trauma * this.trauma * 0.85;
    const shakeX = shakeMag * (Math.sin(time * 43) * 0.65 + Math.cos(time * 29) * 0.35);
    const shakeY = shakeMag * (Math.cos(time * 37) * 0.65 + Math.sin(time * 53) * 0.35);

    const leadX = params.vx * (params.isSideScroll ? 0.16 : 0.18);
    const leadZ = params.isSideScroll ? 0 : params.vz * 0.18;

    let camX: number;
    let camY: number;
    let camZ: number;
    if (!params.isSideScroll && params.orbitYaw !== undefined && params.orbitPitch !== undefined) {
      const dist = Math.max(8, params.baseDist + lockExtraDist + dOff);
      const cp = Math.cos(params.orbitPitch);
      const sp = Math.sin(params.orbitPitch);
      camX = params.px + Math.sin(params.orbitYaw) * cp * dist + leadX * 0.45 + shakeX;
      camZ = params.pz + Math.cos(params.orbitYaw) * cp * dist + leadZ * 0.45;
      camY = params.py + 2.2 + sp * dist + hOff * 0.65 + shakeY;
    } else {
      camX = (params.isSideScroll ? params.baseLookX * 0.35 + params.px * 0.65 : params.px) + leadX + lockShiftX + shakeX;
      camY = params.baseHeight + hOff + shakeY;
      camZ = (params.isSideScroll ? 0 : params.pz) + params.baseDist + lockExtraDist + dOff + leadZ + lockShiftZ;
    }

    return {
      camX,
      camY,
      camZ,
      lookX: this.curLookX,
      lookY: this.curLookY,
      lookZ: this.curLookZ,
      fov: Math.max(42, Math.min(68, params.baseFov + fOff)),
      roll: Math.max(-0.045, Math.min(0.045, rOff + shakeMag * 0.03 * Math.sin(time * 31))),
    };
  }
}

