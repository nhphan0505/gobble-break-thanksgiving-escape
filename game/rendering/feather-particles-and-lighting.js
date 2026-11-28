// ============================================================================
// Gobble Break: The Great Thanksgiving Escape
// Module 11 — Feather Particles, Close-Shave Shockwaves, Embers & Vignette
// ============================================================================

import { STORYBOOK_CANVAS_DIMENSIONS } from '../config/campaign-balance.js';
import { clampScalar, distanceBetweenPoints } from '../core/seeded-random-and-math.js';

const FEATHER_SWATCHES = ['#b45309', '#ea580c', '#fbbf24', '#fef3c7', '#dc2626'];
const MAPLE_LEAF_SWATCHES = ['#ea580c', '#dc2626', '#f59e0b', '#b91c1c'];

export class FeatherParticlesAndLightingSystem {
  constructor(rng) {
    this.rng = rng;
    this.feathers = [];
    this.sparksAndSmoke = [];
    this.soundRipples = [];
    this.floatingPopups = [];
    this.ambientLeaves = [];

    this.closeShaveScreenFlash = 0;
    this.shakeMagnitude = 0;
    this.shakeDirX = 0;
    this.shakeDirY = 0;

    this.seedInitialAutumnLeaves();
  }

  seedInitialAutumnLeaves() {
    this.ambientLeaves = [];
    for (let i = 0; i < 28; i++) {
      this.ambientLeaves.push({
        x: this.rng.nextRange(0, STORYBOOK_CANVAS_DIMENSIONS.width),
        y: this.rng.nextRange(0, STORYBOOK_CANVAS_DIMENSIONS.height),
        vx: this.rng.nextRange(-50, -18),
        vy: this.rng.nextRange(18, 45),
        rot: this.rng.nextRange(0, Math.PI * 2),
        rotSpeed: this.rng.nextRange(-2.5, 2.5),
        size: this.rng.nextRange(6, 12.5),
        color: this.rng.pickRandomElement(MAPLE_LEAF_SWATCHES),
      });
    }
  }

  clearStageTransientEffects() {
    this.feathers = [];
    this.sparksAndSmoke = [];
    this.soundRipples = [];
    this.floatingPopups = [];
    this.closeShaveScreenFlash = 0;
    this.shakeMagnitude = 0;
  }

  emitBurstingPlumageFeathers(worldX, worldY, count = 12, speedScale = 1.0) {
    for (let i = 0; i < count; i++) {
      const angle = this.rng.nextRange(0, Math.PI * 2);
      const speed = this.rng.nextRange(55, 215) * speedScale;
      this.feathers.push({
        x: worldX,
        y: worldY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 35,
        rot: this.rng.nextRange(0, Math.PI * 2),
        rotSpeed: this.rng.nextRange(-7.5, 7.5),
        age: 0,
        maxAge: this.rng.nextRange(0.55, 1.05),
        color: this.rng.pickRandomElement(FEATHER_SWATCHES),
      });
    }
  }

  emitCloseShaveSlowMoBurst(worldX, worldY) {
    this.closeShaveScreenFlash = 0.35;
    this.emitAcousticRippleRing(worldX, worldY, 135, '#fde047');
    for (let i = 0; i < 14; i++) {
      const angle = (i / 14) * Math.PI * 2 + this.rng.nextRange(-0.1, 0.1);
      const speed = this.rng.nextRange(110, 260);
      this.sparksAndSmoke.push({
        kind: 'gold_glint',
        x: worldX,
        y: worldY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: this.rng.nextRange(3, 6),
        age: 0,
        maxAge: 0.48,
      });
    }
  }

  emitButterSplashDroplets(worldX, worldY) {
    for (let i = 0; i < 8; i++) {
      const ang = this.rng.nextRange(0, Math.PI * 2);
      const spd = this.rng.nextRange(45, 125);
      this.sparksAndSmoke.push({
        kind: 'butter_drop',
        x: worldX,
        y: worldY + 8,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 30,
        radius: this.rng.nextRange(2.5, 5),
        age: 0,
        maxAge: 0.42,
      });
    }
  }

  emitRoastingOvenEmbersAndSmoke(worldX, worldY, aimAngle, count = 10) {
    for (let i = 0; i < count; i++) {
      const spread = aimAngle + this.rng.nextRange(-0.45, 0.45);
      const speed = this.rng.nextRange(80, 235);
      this.sparksAndSmoke.push({
        kind: i % 3 === 0 ? 'smoke' : 'spark',
        x: worldX,
        y: worldY,
        vx: Math.cos(spread) * speed,
        vy: Math.sin(spread) * speed - 20,
        radius: i % 3 === 0 ? this.rng.nextRange(8, 15) : this.rng.nextRange(2.5, 5),
        age: 0,
        maxAge: i % 3 === 0 ? 0.92 : 0.55,
      });
    }
  }

  emitAcousticRippleRing(worldX, worldY, maxRadius = 220, color = '#fbbf24') {
    this.soundRipples.push({
      x: worldX,
      y: worldY,
      maxRadius,
      age: 0,
      maxAge: 0.56,
      color,
    });
  }

  spawnFloatingScorePopup(worldX, worldY, labelText, color = '#fde047', isHeroicBig = false) {
    this.floatingPopups.push({
      x: worldX,
      y: worldY - 24,
      vy: isHeroicBig ? -64 : -52,
      text: labelText,
      color,
      isHeroicBig,
      age: 0,
      maxAge: isHeroicBig ? 1.25 : 1.05,
    });
  }

  triggerDirectionalCameraMicroShake(intensityPx = 7, dirX = 0, dirY = 0) {
    this.shakeMagnitude = Math.max(this.shakeMagnitude, intensityPx);
    this.shakeDirX = dirX;
    this.shakeDirY = dirY;
  }

  computeCameraShakeOffset() {
    if (this.shakeMagnitude <= 0.25) return { x: 0, y: 0 };
    const jitterX = (this.rng.nextFloat() * 2 - 1) * this.shakeMagnitude + this.shakeDirX * 2;
    const jitterY = (this.rng.nextFloat() * 2 - 1) * this.shakeMagnitude + this.shakeDirY * 2;
    return { x: jitterX, y: jitterY };
  }

  updateParticlesAndCameraShake(dtSeconds) {
    if (this.shakeMagnitude > 0) {
      this.shakeMagnitude = Math.max(0, this.shakeMagnitude - 28 * dtSeconds);
    }
    if (this.closeShaveScreenFlash > 0) {
      this.closeShaveScreenFlash = Math.max(0, this.closeShaveScreenFlash - dtSeconds * 1.8);
    }

    for (let i = this.feathers.length - 1; i >= 0; i--) {
      const f = this.feathers[i];
      f.age += dtSeconds;
      f.vx *= 0.93;
      f.vy = f.vy * 0.93 + 95 * dtSeconds;
      f.x += f.vx * dtSeconds;
      f.y += f.vy * dtSeconds;
      f.rot += f.rotSpeed * dtSeconds;
      if (f.age >= f.maxAge) this.feathers.splice(i, 1);
    }

    for (let i = this.sparksAndSmoke.length - 1; i >= 0; i--) {
      const p = this.sparksAndSmoke[i];
      p.age += dtSeconds;
      p.x += p.vx * dtSeconds;
      p.y += p.vy * dtSeconds;
      if (p.kind === 'smoke') p.radius += 14 * dtSeconds;
      if (p.age >= p.maxAge) this.sparksAndSmoke.splice(i, 1);
    }

    for (let i = this.soundRipples.length - 1; i >= 0; i--) {
      this.soundRipples[i].age += dtSeconds;
      if (this.soundRipples[i].age >= this.soundRipples[i].maxAge) {
        this.soundRipples.splice(i, 1);
      }
    }

    for (let i = this.floatingPopups.length - 1; i >= 0; i--) {
      const pop = this.floatingPopups[i];
      pop.age += dtSeconds;
      pop.y += pop.vy * dtSeconds;
      if (pop.age >= pop.maxAge) this.floatingPopups.splice(i, 1);
    }

    for (let i = 0; i < this.ambientLeaves.length; i++) {
      const leaf = this.ambientLeaves[i];
      leaf.x += leaf.vx * dtSeconds;
      leaf.y += (leaf.vy + Math.sin(leaf.rot * 2) * 10) * dtSeconds;
      leaf.rot += leaf.rotSpeed * dtSeconds;

      if (leaf.x < -20) leaf.x = STORYBOOK_CANVAS_DIMENSIONS.width + 18;
      if (leaf.y > STORYBOOK_CANVAS_DIMENSIONS.height + 20) {
        leaf.y = -16;
        leaf.x = this.rng.nextRange(0, STORYBOOK_CANVAS_DIMENSIONS.width);
      }
    }
  }

  renderWorldSpaceParticlesAndPopups(ctx) {
    // Acoustic & Close-Shave rings
    for (let i = 0; i < this.soundRipples.length; i++) {
      const ring = this.soundRipples[i];
      const t = ring.age / ring.maxAge;
      ctx.save();
      ctx.strokeStyle = ring.color;
      ctx.globalAlpha = (1 - t) * 0.72;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(ring.x, ring.y, ring.maxRadius * t, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Smoke, Oven Sparks, Butter Droplets & Close-Shave Glints
    for (let i = 0; i < this.sparksAndSmoke.length; i++) {
      const p = this.sparksAndSmoke[i];
      const alpha = clampScalar(1 - p.age / p.maxAge, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha;
      if (p.kind === 'smoke') {
        ctx.fillStyle = 'rgba(68, 64, 60, 0.45)';
      } else if (p.kind === 'butter_drop') {
        ctx.fillStyle = '#fef08a';
      } else if (p.kind === 'gold_glint') {
        ctx.fillStyle = '#ffffff';
      } else {
        ctx.fillStyle = '#fde047';
      }
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Bursting Multi-Color Turkey Feathers
    for (let i = 0; i < this.feathers.length; i++) {
      const f = this.feathers[i];
      const alpha = clampScalar(1 - f.age / f.maxAge, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(f.x, f.y);
      ctx.rotate(f.rot);
      ctx.fillStyle = f.color;
      ctx.strokeStyle = '#2d1509';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 8.2, 3.7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Floating Comic Score / CLOSE SHAVE! +250 Popups
    for (let i = 0; i < this.floatingPopups.length; i++) {
      const pop = this.floatingPopups[i];
      const alpha = clampScalar(1 - pop.age / pop.maxAge, 0, 1);
      const popScale = pop.isHeroicBig ? 1 + Math.sin(Math.min(1, pop.age * 6) * Math.PI) * 0.22 : 1;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(pop.x, pop.y);
      ctx.scale(popScale, popScale);
      ctx.font = pop.isHeroicBig ? '900 15.5px "Georgia", serif' : '900 12.5px "Georgia", serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#1e0d05';
      ctx.lineWidth = pop.isHeroicBig ? 4.2 : 3.2;
      ctx.strokeText(pop.text, 0, 0);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, 0, 0);
      ctx.restore();
    }
  }

  renderScreenSpaceLeavesAndDangerVignette(ctx, farmerPursuer, turkeyHero, timeSeconds) {
    const w = STORYBOOK_CANVAS_DIMENSIONS.width;
    const h = STORYBOOK_CANVAS_DIMENSIONS.height;

    // Parallax drifting autumn maple leaves
    for (let i = 0; i < this.ambientLeaves.length; i++) {
      const leaf = this.ambientLeaves[i];
      ctx.save();
      ctx.translate(leaf.x, leaf.y);
      ctx.rotate(leaf.rot);
      ctx.fillStyle = leaf.color;
      ctx.globalAlpha = 0.74;
      ctx.beginPath();
      ctx.moveTo(0, -leaf.size);
      ctx.lineTo(leaf.size * 0.75, 0);
      ctx.lineTo(0, leaf.size * 0.85);
      ctx.lineTo(-leaf.size * 0.75, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Warm storybook edge vignette
    const vignette = ctx.createRadialGradient(w * 0.5, h * 0.5, h * 0.34, w * 0.5, h * 0.5, w * 0.65);
    vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vignette.addColorStop(1, 'rgba(20, 8, 3, 0.45)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, w, h);

    // Golden Close-Shave! Slow-Motion Border Shimmer
    if (this.closeShaveScreenFlash > 0) {
      ctx.save();
      ctx.strokeStyle = `rgba(253, 224, 71, ${this.closeShaveScreenFlash * 1.4})`;
      ctx.lineWidth = 14;
      ctx.strokeRect(0, 0, w, h);
      ctx.restore();
    }

    // Pulsing Crimson Danger Border when Farmer Barnaby is closing in!
    if (farmerPursuer && turkeyHero && !turkeyHero.isHiddenInCover) {
      const dist = distanceBetweenPoints(farmerPursuer.x, farmerPursuer.y, turkeyHero.x, turkeyHero.y);
      if (dist < 245 && (farmerPursuer.state === 'sighted' || farmerPursuer.state === 'cornering')) {
        const proximity = 1 - dist / 245;
        const pulse = (0.35 + Math.abs(Math.sin(timeSeconds * 9)) * 0.45) * proximity;
        ctx.save();
        ctx.strokeStyle = `rgba(220, 38, 38, ${pulse})`;
        ctx.lineWidth = 18;
        ctx.strokeRect(0, 0, w, h);
        ctx.restore();
      }
    }
  }
}
