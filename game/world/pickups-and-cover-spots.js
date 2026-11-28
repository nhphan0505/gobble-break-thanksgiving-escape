// ============================================================================
// Gobble Break: The Great Thanksgiving Escape
// Module 08 — Corn & Golden Acorns, Gobble Decoys, Smoke Clouds & Cover Spots
// ============================================================================

import {
  SCORING_REWARDS_TABLE,
  TURKEY_HERO_BASE_TUNING,
} from '../config/campaign-balance.js';
import {
  distanceBetweenPoints,
  normalizeVector2D,
  evaluateQuadraticBezierPoint,
} from '../core/seeded-random-and-math.js';

export class HarvestPickupsAndCoverManager {
  constructor() {
    this.bobPhase = 0;
    this.activeGobbleDecoys = [];
    this.smokeBasterClouds = [];
  }

  resetForStage() {
    this.activeGobbleDecoys = [];
    this.smokeBasterClouds = [];
  }

  spawnThrownGobbleDecoy(throwSpec) {
    const midX = (throwSpec.originX + throwSpec.targetX) * 0.5;
    const midY = Math.min(throwSpec.originY, throwSpec.targetY) - 74;

    const decoy = {
      originX: throwSpec.originX,
      originY: throwSpec.originY,
      ctrlX: midX,
      ctrlY: midY,
      targetX: throwSpec.targetX,
      targetY: throwSpec.targetY,
      x: throwSpec.originX,
      y: throwSpec.originY,
      inFlight: true,
      flightAge: 0,
      flightDuration: TURKEY_HERO_BASE_TUNING.gobbleDecoyFlightSec,
      activeTimer: throwSpec.activeDurationSec || TURKEY_HERO_BASE_TUNING.gobbleDecoyActiveSec,
      lureRadiusPx: throwSpec.lureRadiusPx || TURKEY_HERO_BASE_TUNING.gobbleDecoyNoiseRadiusPx,
      squawkPulseTimer: 0.05,
      wobblePhase: 0,
      luredFarmerOnce: false,
    };
    this.activeGobbleDecoys.push(decoy);
    return decoy;
  }

  spawnHerbButterSmokeCloud(worldX, worldY, radiusPx, blindSeconds) {
    this.smokeBasterClouds.push({
      x: worldX,
      y: worldY,
      radiusPx: radiusPx || TURKEY_HERO_BASE_TUNING.smokeBasterCloudRadiusPx,
      blindSeconds: blindSeconds || TURKEY_HERO_BASE_TUNING.smokeBlindDurationSec,
      age: 0,
      maxAge: TURKEY_HERO_BASE_TUNING.smokeBasterCloudDurationSec,
      swirlPhase: 0,
    });
  }

  updatePickupsDecoysAndCoverSpots(dtSeconds, stageWorld, turkeyHero, farmerPursuer, callbacks = {}) {
    this.bobPhase += dtSeconds * 3.9;

    // 1. Update rustle timers & peek tracking on cover spots (Cornrow, Haystack, Soup Pot, Tablecloth)
    for (let i = 0; i < stageWorld.coverSpots.length; i++) {
      const spot = stageWorld.coverSpots[i];
      if (spot.rustleTimer > 0) {
        spot.rustleTimer = Math.max(0, spot.rustleTimer - dtSeconds);
      }
      if (turkeyHero.isHiddenInCover && turkeyHero.activeCoverSpot === spot) {
        if (!spot.visitedByHero) {
          spot.visitedByHero = true;
          if (typeof callbacks.onUniqueCoverVisited === 'function') {
            callbacks.onUniqueCoverVisited(spot);
          }
        }
        const moveMag = Math.hypot(turkeyHero.vx, turkeyHero.vy);
        if (moveMag > 16) {
          spot.rustleTimer = Math.max(spot.rustleTimer, 0.14);
        }
      }
    }

    // 2. Update Harvest Pickups (Corn Kernels, Golden Acorns, Shields & Peppers)
    const magnetRadius = turkeyHero.modifiers.pickupMagnetRadiusPx;
    for (let i = stageWorld.pickups.length - 1; i >= 0; i--) {
      const item = stageWorld.pickups[i];
      if (item.collected) continue;

      const dist = distanceBetweenPoints(turkeyHero.x, turkeyHero.y, item.x, item.y);
      if (dist <= magnetRadius + turkeyHero.radius) {
        const pull = normalizeVector2D(turkeyHero.x - item.x, turkeyHero.y - item.y);
        const pullSpeed = 305 * (1 - dist / (magnetRadius + turkeyHero.radius + 20)) + 98;
        item.x += pull.x * pullSpeed * dtSeconds;
        item.y += pull.y * pullSpeed * dtSeconds;
      }

      if (dist <= turkeyHero.radius + item.radius) {
        item.collected = true;
        this.applyCollectedItemEffect(item, turkeyHero, callbacks);
        stageWorld.pickups.splice(i, 1);
      }
    }

    // 3. Update Environmental Noise Decoys (Scarecrow Bells & Hanging Copper Pots)
    for (let i = 0; i < stageWorld.noiseDecoys.length; i++) {
      const decoy = stageWorld.noiseDecoys[i];
      if (decoy.cooldownTimer > 0) {
        decoy.cooldownTimer = Math.max(0, decoy.cooldownTimer - dtSeconds);
      }
      if (decoy.wobbleTimer > 0) {
        decoy.wobbleTimer = Math.max(0, decoy.wobbleTimer - dtSeconds);
      }

      const dist = distanceBetweenPoints(turkeyHero.x, turkeyHero.y, decoy.x, decoy.y);
      if (dist <= decoy.radius + turkeyHero.radius + 8 && decoy.cooldownTimer <= 0) {
        decoy.cooldownTimer = 5.5;
        decoy.wobbleTimer = 1.25;
        if (typeof callbacks.onNoiseDecoyTriggered === 'function') {
          callbacks.onNoiseDecoyTriggered(decoy);
        }
      }
    }

    // 4. Update Player-Thrown Gobble Decoys (Right-Click / Key E)
    for (let i = this.activeGobbleDecoys.length - 1; i >= 0; i--) {
      const gd = this.activeGobbleDecoys[i];
      if (gd.inFlight) {
        gd.flightAge += dtSeconds;
        const t = Math.min(1, gd.flightAge / gd.flightDuration);
        const pt = evaluateQuadraticBezierPoint(
          gd.originX,
          gd.originY,
          gd.ctrlX,
          gd.ctrlY,
          gd.targetX,
          gd.targetY,
          t,
        );
        gd.x = pt.x;
        gd.y = pt.y;
        if (t >= 1) {
          gd.inFlight = false;
          gd.squawkPulseTimer = 0;
          if (typeof callbacks.onPlayerDecoyLanded === 'function') {
            callbacks.onPlayerDecoyLanded(gd);
          }
        }
      } else {
        gd.activeTimer -= dtSeconds;
        gd.wobblePhase += dtSeconds * 22;
        gd.squawkPulseTimer -= dtSeconds;

        if (gd.squawkPulseTimer <= 0) {
          gd.squawkPulseTimer = 0.85;
          if (typeof callbacks.onPlayerDecoySquawkPulse === 'function') {
            callbacks.onPlayerDecoySquawkPulse(gd);
          }
        }

        if (gd.activeTimer <= 0) {
          this.activeGobbleDecoys.splice(i, 1);
        }
      }
    }

    // 5. Update Herb-Butter Smoke Baster Clouds (blind Farmer Barnaby on contact!)
    for (let i = this.smokeBasterClouds.length - 1; i >= 0; i--) {
      const cloud = this.smokeBasterClouds[i];
      cloud.age += dtSeconds;
      cloud.swirlPhase += dtSeconds * 4.5;

      if (farmerPursuer) {
        const distToFarmer = distanceBetweenPoints(cloud.x, cloud.y, farmerPursuer.x, farmerPursuer.y);
        if (distToFarmer <= cloud.radiusPx + farmerPursuer.radius) {
          const newlyBlinded = farmerPursuer.applyHerbButterSmokeBlind(cloud.blindSeconds);
          if (newlyBlinded && typeof callbacks.onFarmerSmokeBlinded === 'function') {
            callbacks.onFarmerSmokeBlinded(farmerPursuer.x, farmerPursuer.y);
          }
        }
      }

      if (cloud.age >= cloud.maxAge) {
        this.smokeBasterClouds.splice(i, 1);
      }
    }
  }

  applyCollectedItemEffect(item, turkeyHero, callbacks) {
    if (item.kind === 'corn') {
      turkeyHero.stamina = Math.min(turkeyHero.maxStamina, turkeyHero.stamina + 24);
      if (typeof callbacks.onPickupCollected === 'function') {
        callbacks.onPickupCollected(item, SCORING_REWARDS_TABLE.sweetCornCobScore, '+3 CORN 🌽');
      }
    } else if (item.kind === 'golden_acorn' || item.kind === 'golden_plume') {
      turkeyHero.stamina = turkeyHero.maxStamina;
      if (typeof callbacks.onPickupCollected === 'function') {
        callbacks.onPickupCollected(item, SCORING_REWARDS_TABLE.goldenAcornScore, 'GOLDEN ACORN! +450');
      }
    } else if (item.kind === 'cranberry_shield') {
      if (!turkeyHero.hasCranberryShield) {
        turkeyHero.hasCranberryShield = true;
      } else if (turkeyHero.lives < turkeyHero.maxLives) {
        turkeyHero.lives += 1;
      }
      if (typeof callbacks.onPickupCollected === 'function') {
        callbacks.onPickupCollected(item, SCORING_REWARDS_TABLE.cranberryShieldScore, 'CRANBERRY SHIELD!');
      }
    } else if (item.kind === 'pepper_turbo') {
      turkeyHero.pepperTurboTimer = 4.5;
      turkeyHero.stamina = turkeyHero.maxStamina;
      if (typeof callbacks.onPickupCollected === 'function') {
        callbacks.onPickupCollected(item, SCORING_REWARDS_TABLE.pepperTurboScore, 'SPICY TURBO SPRINT!');
      }
    }
  }
}
