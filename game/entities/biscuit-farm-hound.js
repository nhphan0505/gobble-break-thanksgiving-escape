// ============================================================================
// Gobble Break: The Great Thanksgiving Escape
// Module 06A — Biscuit the Plucky Coonhound: Scent Tracking & Decoy Munching AI
// Summoned by Farmer Barnaby's whistle to sniff footprints & flush cover spots,
// but irresistibly distracted whenever the Turkey tosses a Gobble Decoy!
// ============================================================================

import {
  STORYBOOK_CANVAS_DIMENSIONS,
  HOUND_PURSUER_TUNING,
  HOUND_COMIC_BARKS,
} from '../config/campaign-balance.js';
import {
  clampScalar,
  distanceBetweenPoints,
  normalizeVector2D,
  rotateAngleToward,
  resolveCircleAgainstSolidRect,
} from '../core/seeded-random-and-math.js';

export class BiscuitFarmHoundAI {
  constructor(rng) {
    this.rng = rng;
    this.resetForStage();
  }

  resetForStage() {
    this.active = false;
    this.x = -200;
    this.y = 440;
    this.vx = 0;
    this.vy = 0;
    this.facingAngle = 0;
    this.radius = HOUND_PURSUER_TUNING.bodyRadius;

    this.mode = 'inactive'; // 'inactive' | 'tracking' | 'barking_alert' | 'munching_decoy' | 'trotting_off'
    this.activeTimer = 0;
    this.munchTimer = 0;
    this.barkPulseTimer = 0;
    this.stridePhase = 0;
    this.earFlopPhase = 0;
    this.tailWagPhase = 0;

    this.targetDecoy = null;
    this.speechBubbleText = '';
    this.speechBubbleTimer = 0;
  }

  summonHoundNearFarmer(farmerX, farmerY) {
    if (this.active) return false;
    this.active = true;
    this.x = farmerX - 36;
    this.y = clampScalar(
      farmerY + 34,
      STORYBOOK_CANVAS_DIMENSIONS.laneTopY + 26,
      STORYBOOK_CANVAS_DIMENSIONS.laneBottomY - 26,
    );
    this.vx = 180;
    this.vy = 0;
    this.facingAngle = 0;
    this.mode = 'tracking';
    this.activeTimer = HOUND_PURSUER_TUNING.activePursuitDurationSec;
    this.munchTimer = 0;
    this.barkPulseTimer = 0.8;
    this.speechBubbleText = this.rng.pickRandomElement(HOUND_COMIC_BARKS.sniffing);
    this.speechBubbleTimer = 2.3;
    return true;
  }

  lureHoundToGobbleDecoy(decoyObj) {
    if (!this.active || !decoyObj) return false;
    const dist = distanceBetweenPoints(this.x, this.y, decoyObj.x, decoyObj.y);
    if (dist > (decoyObj.lureRadiusPx || 440) + 120) return false;

    this.targetDecoy = decoyObj;
    this.mode = 'munching_decoy';
    this.munchTimer = HOUND_PURSUER_TUNING.decoyMunchDurationSec;
    this.speechBubbleText = this.rng.pickRandomElement(HOUND_COMIC_BARKS.decoyDistracted);
    this.speechBubbleTimer = 2.6;
    return true;
  }

  updateFarmHoundStep(dtSeconds, turkeyHero, stageWorld, activePlayerDecoys = [], callbacks = {}) {
    if (!this.active) return;

    if (this.speechBubbleTimer > 0) {
      this.speechBubbleTimer = Math.max(0, this.speechBubbleTimer - dtSeconds);
    }
    this.tailWagPhase += dtSeconds * 18;
    this.earFlopPhase += dtSeconds * 11;

    // Automatically notice any freshly landed player Gobble Decoy nearby!
    if (this.mode !== 'munching_decoy' && activePlayerDecoys.length > 0) {
      for (let i = 0; i < activePlayerDecoys.length; i++) {
        const dec = activePlayerDecoys[i];
        if (!dec.inFlight && this.lureHoundToGobbleDecoy(dec)) {
          if (typeof callbacks.onHoundDistractedByDecoy === 'function') {
            callbacks.onHoundDistractedByDecoy(this.x, this.y);
          }
          break;
        }
      }
    }

    if (this.mode === 'munching_decoy') {
      this.munchTimer -= dtSeconds;
      if (this.targetDecoy) {
        const toDecoy = normalizeVector2D(this.targetDecoy.x - this.x, this.targetDecoy.y - this.y);
        const dist = distanceBetweenPoints(this.x, this.y, this.targetDecoy.x, this.targetDecoy.y);
        if (dist > 22) {
          this.vx = toDecoy.x * HOUND_PURSUER_TUNING.chaseSpeedPxPerSec;
          this.vy = toDecoy.y * HOUND_PURSUER_TUNING.chaseSpeedPxPerSec;
          this.facingAngle = Math.atan2(this.vy, this.vx);
        } else {
          this.vx *= 0.72;
          this.vy *= 0.72;
        }
      }
      if (this.munchTimer <= 0) {
        this.mode = 'trotting_off';
        this.activeTimer = 1.4;
      }
    } else if (this.mode === 'trotting_off') {
      this.activeTimer -= dtSeconds;
      this.vx = -175;
      this.vy = 0;
      this.facingAngle = Math.PI;
      if (this.activeTimer <= 0) {
        this.active = false;
        return;
      }
    } else {
      // Active footprint scent-tracking pursuit!
      this.activeTimer -= dtSeconds;
      if (this.activeTimer <= 0) {
        this.mode = 'trotting_off';
        this.activeTimer = 1.5;
        return;
      }

      let goalX = turkeyHero.x - 18;
      let goalY = turkeyHero.y;

      // Prefer newest footprint breadcrumb if Turkey is hidden inside a Soup Pot or Haystack
      if (turkeyHero.isHiddenInCover && turkeyHero.footprintTrail.length > 0) {
        const newestPrint = turkeyHero.footprintTrail[turkeyHero.footprintTrail.length - 1];
        goalX = newestPrint.x;
        goalY = newestPrint.y;
      } else if (turkeyHero.isHiddenInCover) {
        goalX = this.x + 120;
        goalY = 430 + Math.sin(this.earFlopPhase * 0.4) * 140;
      }

      const dir = normalizeVector2D(goalX - this.x, goalY - this.y);
      const speed = turkeyHero.isHiddenInCover
        ? HOUND_PURSUER_TUNING.trotSpeedPxPerSec
        : HOUND_PURSUER_TUNING.chaseSpeedPxPerSec;

      this.vx = dir.x * speed;
      this.vy = dir.y * speed;
      if (dir.length > 0.02) {
        this.facingAngle = rotateAngleToward(
          this.facingAngle,
          Math.atan2(dir.y, dir.x),
          11 * dtSeconds,
        );
      }

      // Bark alert to ping Farmer Barnaby if Hound gets close to an unhidden Turkey!
      this.barkPulseTimer -= dtSeconds;
      const distToTurkey = distanceBetweenPoints(this.x, this.y, turkeyHero.x, turkeyHero.y);
      if (!turkeyHero.isHiddenInCover && distToTurkey < 105 && this.barkPulseTimer <= 0) {
        this.barkPulseTimer = 2.4;
        this.mode = 'barking_alert';
        this.speechBubbleText = 'WOOF! FOUND THE GOBBLER!';
        this.speechBubbleTimer = 1.8;
        if (typeof callbacks.onHoundBarkedTurkeyLocation === 'function') {
          callbacks.onHoundBarkedTurkeyLocation(turkeyHero.x, turkeyHero.y);
        }
      }

      // Gentle nip/bump knockback if Turkey walks straight into Biscuit without jumping/dashing
      if (
        !turkeyHero.isHiddenInCover &&
        !turkeyHero.canAvoidLowHazard() &&
        distToTurkey <= this.radius + turkeyHero.hurtboxRadius - 2
      ) {
        const push = normalizeVector2D(turkeyHero.x - this.x, turkeyHero.y - this.y);
        if (typeof callbacks.onHoundNippedTurkey === 'function') {
          callbacks.onHoundNippedTurkey(push.x || 1, push.y || 0);
        }
        this.mode = 'trotting_off';
        this.activeTimer = 1.2;
      }
    }

    this.x += this.vx * dtSeconds;
    this.y += this.vy * dtSeconds;
    this.y = clampScalar(
      this.y,
      STORYBOOK_CANVAS_DIMENSIONS.laneTopY + 14,
      STORYBOOK_CANVAS_DIMENSIONS.laneBottomY - 14,
    );

    for (let i = 0; i < stageWorld.obstacles.length; i++) {
      const obs = stageWorld.obstacles[i];
      if (obs.isOpenGate || obs.lowHurdle) continue;
      const resolved = resolveCircleAgainstSolidRect(this.x, this.y, this.radius, obs);
      if (resolved.collided) {
        this.x = resolved.x;
        this.y = resolved.y;
      }
    }

    const moveSpeed = Math.hypot(this.vx, this.vy);
    if (moveSpeed > 15) {
      this.stridePhase += (moveSpeed / 115) * dtSeconds * 11;
    }
  }
}
