// ============================================================================
// Gobble Break: The Great Thanksgiving Escape
// Module 02 — Seeded PRNG, UTC Daily Seed Hash, Pendulum & 2D Collision Math
// ============================================================================

export class DeterministicMulberryRng {
  constructor(seedValue = 20261128) {
    this.initialSeed = (Number(seedValue) || 20261128) >>> 0;
    this.state = this.initialSeed;
  }

  reseed(seedValue) {
    this.initialSeed = (Number(seedValue) || 20261128) >>> 0;
    this.state = this.initialSeed;
  }

  nextFloat() {
    let t = (this.state += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  nextRange(minValue, maxValue) {
    return minValue + (maxValue - minValue) * this.nextFloat();
  }

  nextInt(minInclusive, maxInclusive) {
    return Math.floor(this.nextRange(minInclusive, maxInclusive + 0.999999));
  }

  nextSign() {
    return this.nextFloat() < 0.5 ? -1 : 1;
  }

  pickRandomElement(items) {
    if (!items || items.length === 0) return null;
    return items[Math.floor(this.nextFloat() * items.length) % items.length];
  }
}

export function hashStringToUint32(inputText) {
  const text = String(inputText || 'gobble-break');
  let hash = 2166136261 >>> 0;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  return (hash >>> 0) || 20261128;
}

export function computeUtcDailySeedPack(referenceDate = new Date()) {
  const year = referenceDate.getUTCFullYear();
  const month = String(referenceDate.getUTCMonth() + 1).padStart(2, '0');
  const day = String(referenceDate.getUTCDate()).padStart(2, '0');
  const dateKey = `${year}-${month}-${day}`;
  const seed = hashStringToUint32(`HARVEST-DAILY-${dateKey}`);
  const code = `HRV-${(seed % 90000 + 10000).toString(10)}`;
  return { dateKey, seed, code };
}

export function clampScalar(value, minValue, maxValue) {
  return value < minValue ? minValue : value > maxValue ? maxValue : value;
}

export function lerpScalar(startValue, endValue, alpha) {
  return startValue + (endValue - startValue) * clampScalar(alpha, 0, 1);
}

export function dampScalar(currentValue, targetValue, smoothingLambda, dtSeconds) {
  return lerpScalar(currentValue, targetValue, 1 - Math.exp(-smoothingLambda * dtSeconds));
}

export function stepSpringDamper1D(position, velocity, target, stiffness, damping, dtSeconds) {
  const force = (target - position) * stiffness;
  const nextVelocity = (velocity + force * dtSeconds) * Math.exp(-damping * dtSeconds);
  const nextPosition = position + nextVelocity * dtSeconds;
  return { position: nextPosition, velocity: nextVelocity };
}

export function wrapAngleRadians(angleRadians) {
  let wrapped = angleRadians;
  while (wrapped > Math.PI) wrapped -= Math.PI * 2;
  while (wrapped < -Math.PI) wrapped += Math.PI * 2;
  return wrapped;
}

export function rotateAngleToward(currentAngle, targetAngle, maxTurnRadians) {
  const delta = wrapAngleRadians(targetAngle - currentAngle);
  if (Math.abs(delta) <= maxTurnRadians) return targetAngle;
  return currentAngle + Math.sign(delta) * maxTurnRadians;
}

export function distanceBetweenPoints(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}

export function distanceSquaredBetweenPoints(ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  return dx * dx + dy * dy;
}

export function normalizeVector2D(vx, vy) {
  const magnitude = Math.hypot(vx, vy);
  if (magnitude < 1e-6) {
    return { x: 0, y: 0, length: 0 };
  }
  return { x: vx / magnitude, y: vy / magnitude, length: magnitude };
}

export function checkCircleOverlap(ax, ay, radiusA, bx, by, radiusB) {
  const combinedRadius = radiusA + radiusB;
  return distanceSquaredBetweenPoints(ax, ay, bx, by) <= combinedRadius * combinedRadius;
}

export function resolveCircleAgainstSolidRect(circleX, circleY, radius, rect) {
  const closestX = clampScalar(circleX, rect.x, rect.x + rect.w);
  const closestY = clampScalar(circleY, rect.y, rect.y + rect.h);
  const dx = circleX - closestX;
  const dy = circleY - closestY;
  const distSq = dx * dx + dy * dy;
  if (distSq >= radius * radius) {
    return { collided: false, x: circleX, y: circleY, normalX: 0, normalY: 0 };
  }

  const dist = Math.sqrt(distSq);
  if (dist > 1e-5) {
    const push = radius - dist;
    const nx = dx / dist;
    const ny = dy / dist;
    return {
      collided: true,
      x: circleX + nx * push,
      y: circleY + ny * push,
      normalX: nx,
      normalY: ny,
    };
  }

  const leftPen = Math.abs(circleX - rect.x);
  const rightPen = Math.abs(rect.x + rect.w - circleX);
  const topPen = Math.abs(circleY - rect.y);
  const bottomPen = Math.abs(rect.y + rect.h - circleY);
  const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);

  if (minPen === leftPen) return { collided: true, x: rect.x - radius, y: circleY, normalX: -1, normalY: 0 };
  if (minPen === rightPen) return { collided: true, x: rect.x + rect.w + radius, y: circleY, normalX: 1, normalY: 0 };
  if (minPen === topPen) return { collided: true, x: circleX, y: rect.y - radius, normalX: 0, normalY: -1 };
  return { collided: true, x: circleX, y: rect.y + rect.h + radius, normalX: 0, normalY: 1 };
}

export function isPointInsideSectorCone(px, py, originX, originY, directionAngleRad, coneLength, halfAngleRad, targetRadius = 0) {
  const dx = px - originX;
  const dy = py - originY;
  const distance = Math.hypot(dx, dy);
  if (distance > coneLength + targetRadius) return false;
  if (distance <= Math.max(8, targetRadius)) return true;

  const angleToTarget = Math.atan2(dy, dx);
  const angularOffset = Math.abs(wrapAngleRadians(angleToTarget - directionAngleRad));
  const angularAllowance = halfAngleRad + Math.atan2(targetRadius, Math.max(16, distance));
  return angularOffset <= angularAllowance;
}

export function doesSegmentIntersectRect(x1, y1, x2, y2, rect) {
  let tMin = 0;
  let tMax = 1;
  const dx = x2 - x1;
  const dy = y2 - y1;

  const slabs = [
    [-dx, x1 - rect.x],
    [dx, rect.x + rect.w - x1],
    [-dy, y1 - rect.y],
    [dy, rect.y + rect.h - y1],
  ];

  for (let i = 0; i < slabs.length; i++) {
    const p = slabs[i][0];
    const q = slabs[i][1];
    if (Math.abs(p) < 1e-8) {
      if (q < 0) return false;
    } else {
      const ratio = q / p;
      if (p < 0) {
        if (ratio > tMax) return false;
        if (ratio > tMin) tMin = ratio;
      } else {
        if (ratio < tMin) return false;
        if (ratio < tMax) tMax = ratio;
      }
    }
  }
  return tMin <= tMax;
}

export function hasClearLineOfSight(ax, ay, bx, by, occluderRects) {
  if (!occluderRects || occluderRects.length === 0) return true;
  for (let i = 0; i < occluderRects.length; i++) {
    const obstacle = occluderRects[i];
    if (obstacle.blocksVision && !obstacle.isOpenGate && doesSegmentIntersectRect(ax, ay, bx, by, obstacle)) {
      return false;
    }
  }
  return true;
}

export function easeOutCubic(t) {
  const clamped = clampScalar(t, 0, 1);
  return 1 - Math.pow(1 - clamped, 3);
}

export function easeOutBack(t) {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const p = clampScalar(t, 0, 1) - 1;
  return 1 + c3 * p * p * p + c1 * p * p;
}

export function parabolicJumpArc(normalizedProgress) {
  const p = clampScalar(normalizedProgress, 0, 1);
  return 4 * p * (1 - p);
}

export function evaluateQuadraticBezierPoint(x0, y0, cx, cy, x1, y1, t) {
  const u = clampScalar(t, 0, 1);
  const inv = 1 - u;
  return {
    x: inv * inv * x0 + 2 * inv * u * cx + u * u * x1,
    y: inv * inv * y0 + 2 * inv * u * cy + u * u * y1,
  };
}
