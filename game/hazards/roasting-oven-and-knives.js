// ============================================================================
// Gobble Break: The Great Thanksgiving Escape
// Module 07 — 425°F Roasting Ovens, Aerial & Spinning Carving Knives & Traps
// Triggers Close Shave! near-misses (80ms slow-mo + +250 pts + 100% Flutter!)
// ============================================================================

import {
  STORYBOOK_CANVAS_DIMENSIONS,
  HAZARD_BALANCE_TABLE,
} from '../config/campaign-balance.js';
import {
  clampScalar,
  lerpScalar,
  distanceBetweenPoints,
  normalizeVector2D,
  isPointInsideSectorCone,
  checkCircleOverlap,
} from '../core/seeded-random-and-math.js';

export class ThanksgivingHazardDirector {
  constructor(rng) {
    this.rng = rng;
    this.spinningKnives = [];
    this.aerialFallingKnives = [];
    this.ovenEmberProjectiles = [];
    this.periodicKnifeTimer = 2.0;
    this.periodicAerialKnifeTimer = 2.6;
    this.dodgedHazardCount = 0;
  }

  resetForStage(stageConfig) {
    this.spinningKnives = [];
    this.aerialFallingKnives = [];
    this.ovenEmberProjectiles = [];
    this.stageConfig = stageConfig;
    this.periodicKnifeTimer = stageConfig.knifeLauncherIntervalSec * 0.72;
    this.periodicAerialKnifeTimer = (stageConfig.aerialKnifeIntervalSec || 3.5) * 0.65;
  }

  spawnSpinningCarvingKnife(originX, originY, targetX, targetY, speedScale = 1.0) {
    const dir = normalizeVector2D(targetX - originX, targetY - originY);
    const speed = HAZARD_BALANCE_TABLE.spinningCarvingKnife.speedPxPerSec * speedScale;
    const vx = (dir.length > 0 ? dir.x : -1) * speed;
    const vy = (dir.length > 0 ? dir.y : 0) * speed;

    const knife = {
      x: originX,
      y: originY,
      targetX,
      targetY,
      vx,
      vy,
      flightAngle: Math.atan2(vy, vx),
      rotation: Math.atan2(vy, vx),
      telegraphTimer: HAZARD_BALANCE_TABLE.spinningCarvingKnife.telegraphLeadSec,
      age: 0,
      maxAge: HAZARD_BALANCE_TABLE.spinningCarvingKnife.maxFlightSec,
      radius: HAZARD_BALANCE_TABLE.spinningCarvingKnife.bladeRadiusPx,
      slashTrailPoints: [],
      grazedByHero: false,
      countedDodge: false,
    };
    this.spinningKnives.push(knife);
    return knife;
  }

  spawnAerialFallingCarvingKnife(targetX, targetY, shadowLeadScale = 1.0) {
    const cfg = HAZARD_BALANCE_TABLE.aerialFallingKnife;
    const warningSec = cfg.shadowWarningSec * shadowLeadScale;
    const dropKnife = {
      x: targetX,
      y: clampScalar(
        targetY,
        STORYBOOK_CANVAS_DIMENSIONS.laneTopY + 34,
        STORYBOOK_CANVAS_DIMENSIONS.laneBottomY - 34,
      ),
      phase: 'shadow_warning', // 'shadow_warning' | 'plunging' | 'embedded'
      timer: warningSec,
      maxWarningSec: warningSec,
      altitudeZ: 270,
      quiverPhase: 0,
      tiltAngle: this.rng.nextRange(-0.14, 0.14),
      radius: cfg.strikeRadiusPx,
      grazedByHero: false,
      countedDodge: false,
    };
    this.aerialFallingKnives.push(dropKnife);
    return dropKnife;
  }

  spawnOvenEmberBurst(oven) {
    const count = HAZARD_BALANCE_TABLE.roastingOven.emberCountOnBlast;
    for (let i = 0; i < count; i++) {
      const spread = (i - (count - 1) * 0.5) * 0.28 + this.rng.nextRange(-0.08, 0.08);
      const angle = oven.aimAngle + spread;
      const speed = 198 + this.rng.nextRange(0, 65);
      this.ovenEmberProjectiles.push({
        x: oven.mouthX,
        y: oven.mouthY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: 9,
        age: 0,
        maxAge: 1.55,
        grazedByHero: false,
      });
    }
  }

  updateCastIronRoastingOvens(dtSeconds, stageWorld, turkeyHero, callbacks = {}) {
    const cfg = HAZARD_BALANCE_TABLE.roastingOven;
    for (let i = 0; i < stageWorld.roastingOvens.length; i++) {
      const oven = stageWorld.roastingOvens[i];
      oven.phaseTimer -= dtSeconds;

      if (oven.phase === 'cooldown' && oven.phaseTimer <= 0) {
        oven.phase = 'telegraph';
        oven.phaseTimer = cfg.telegraphDurationSec;
        oven.countedDodgeThisCycle = false;
        const dist = Math.abs(oven.x - turkeyHero.x);
        if (dist < 620 && typeof callbacks.onOvenTelegraphCreak === 'function') {
          callbacks.onOvenTelegraphCreak(oven.x, oven.y);
        }
      } else if (oven.phase === 'telegraph' && oven.phaseTimer <= 0) {
        oven.phase = 'blasting';
        oven.phaseTimer = cfg.activeBlastDurationSec;
        this.spawnOvenEmberBurst(oven);
        const dist = Math.abs(oven.x - turkeyHero.x);
        if (dist < 680 && typeof callbacks.onOvenBlastRoar === 'function') {
          callbacks.onOvenBlastRoar(oven.mouthX, oven.mouthY, oven.aimAngle);
        }
      } else if (oven.phase === 'blasting' && oven.phaseTimer <= 0) {
        oven.phase = 'cooldown';
        oven.phaseTimer = cfg.cooldownDurationSec;
        if (!oven.countedDodgeThisCycle && Math.abs(oven.x - turkeyHero.x) < 390) {
          oven.countedDodgeThisCycle = true;
          this.dodgedHazardCount += 1;
        }
      }

      if (oven.phase === 'telegraph') {
        const progress = clampScalar(1 - oven.phaseTimer / cfg.telegraphDurationSec, 0, 1);
        oven.doorOpenProgress = progress;
        oven.rackSlideProgress = progress * 0.85;
        oven.thermometerTempF = lerpScalar(320, 425, progress);
      } else if (oven.phase === 'blasting') {
        oven.doorOpenProgress = 1;
        oven.rackSlideProgress = 1;
        oven.thermometerTempF = 455;

        const inFlame = isPointInsideSectorCone(
          turkeyHero.x,
          turkeyHero.y,
          oven.mouthX,
          oven.mouthY,
          oven.aimAngle,
          cfg.flameConeLengthPx,
          cfg.flameConeHalfAngleRad,
          turkeyHero.hurtboxRadius,
        );

        if (inFlame && !turkeyHero.isDashInvulnerable() && !turkeyHero.isHiddenInCover) {
          const push = normalizeVector2D(turkeyHero.x - oven.mouthX, turkeyHero.y - oven.mouthY);
          if (typeof callbacks.onHeroHitByHazard === 'function') {
            callbacks.onHeroHitByHazard('425°F Roasting Oven', push.x || 0, push.y || 1);
          }
        } else if (!oven.grazedThisCycle && turkeyHero.grazeCooldownTimer <= 0 && !turkeyHero.isHiddenInCover) {
          const nearFlame = isPointInsideSectorCone(
            turkeyHero.x,
            turkeyHero.y,
            oven.mouthX,
            oven.mouthY,
            oven.aimAngle,
            cfg.flameConeLengthPx + 42 + turkeyHero.modifiers.grazeBonusRadiusPx,
            cfg.flameConeHalfAngleRad + 0.16,
            turkeyHero.radius,
          );
          if (nearFlame) {
            oven.grazedThisCycle = true;
            turkeyHero.grazeCooldownTimer = 0.42;
            if (typeof callbacks.onHeroCloseCallGraze === 'function') {
              callbacks.onHeroCloseCallGraze(turkeyHero.x, turkeyHero.y, 'CLOSE SHAVE!', 'oven');
            }
          }
        }
      } else {
        oven.doorOpenProgress = Math.max(0, (oven.doorOpenProgress || 0) - dtSeconds * 2.4);
        oven.rackSlideProgress = Math.max(0, (oven.rackSlideProgress || 0) - dtSeconds * 2.6);
        oven.thermometerTempF = Math.max(300, (oven.thermometerTempF || 320) - dtSeconds * 95);
        oven.grazedThisCycle = false;
      }
    }
  }

  updateRhythmicButcherCleaverBlocks(dtSeconds, stageWorld, turkeyHero, callbacks = {}) {
    const cfg = HAZARD_BALANCE_TABLE.butcherCleaverChop;
    for (let i = 0; i < stageWorld.cleaverBlocks.length; i++) {
      const block = stageWorld.cleaverBlocks[i];
      block.timer -= dtSeconds;

      if (block.state === 'rest' && block.timer <= 0) {
        block.state = 'telegraph';
        block.timer = cfg.telegraphSec;
        block.grazed = false;
      } else if (block.state === 'telegraph' && block.timer <= 0) {
        block.state = 'slam';
        block.timer = cfg.activeSlamSec;
        if (Math.abs(block.x - turkeyHero.x) < 620 && typeof callbacks.onCleaverSlamChop === 'function') {
          callbacks.onCleaverSlamChop(block.x, block.y);
        }
      } else if (block.state === 'slam' && block.timer <= 0) {
        block.state = 'rest';
        block.timer = cfg.restSec;
        if (Math.abs(block.x - turkeyHero.x) < 340) {
          this.dodgedHazardCount += 1;
        }
      }

      if (block.state === 'slam') {
        const dist = distanceBetweenPoints(turkeyHero.x, turkeyHero.y, block.x, block.y);
        if (
          dist <= cfg.chopStrikeRadiusPx + turkeyHero.hurtboxRadius &&
          !turkeyHero.isDashInvulnerable() &&
          !turkeyHero.isHiddenInCover
        ) {
          const push = normalizeVector2D(turkeyHero.x - block.x, turkeyHero.y - block.y);
          if (typeof callbacks.onHeroHitByHazard === 'function') {
            callbacks.onHeroHitByHazard('Butcher Cleaver Chop', push.x || -1, push.y || 0);
          }
        } else if (
          !block.grazed &&
          !turkeyHero.isHiddenInCover &&
          turkeyHero.grazeCooldownTimer <= 0 &&
          dist <= cfg.chopStrikeRadiusPx + 44 + turkeyHero.modifiers.grazeBonusRadiusPx
        ) {
          block.grazed = true;
          turkeyHero.grazeCooldownTimer = 0.38;
          if (typeof callbacks.onHeroCloseCallGraze === 'function') {
            callbacks.onHeroCloseCallGraze(turkeyHero.x, turkeyHero.y, 'CLOSE SHAVE!', 'cleaver');
          }
        }
      }
    }
  }

  updateAerialFallingCarvingKnives(dtSeconds, stageWorld, turkeyHero, cameraScrollX, callbacks = {}) {
    const cfg = HAZARD_BALANCE_TABLE.aerialFallingKnife;

    // Periodically rain down gleaming Carving Knives with red floor danger shadows ahead!
    this.periodicAerialKnifeTimer -= dtSeconds;
    if (this.periodicAerialKnifeTimer <= 0) {
      const baseInterval = this.stageConfig.aerialKnifeIntervalSec || 3.6;
      this.periodicAerialKnifeTimer = baseInterval * this.rng.nextRange(0.85, 1.18);

      const dropX = clampScalar(
        Math.max(cameraScrollX + 240, turkeyHero.x + Math.max(85, turkeyHero.vx * 0.58) + this.rng.nextRange(-20, 95)),
        180,
        stageWorld.worldWidthPx - 120,
      );
      const dropY = clampScalar(
        turkeyHero.y + turkeyHero.vy * 0.35 + this.rng.nextRange(-48, 48),
        STORYBOOK_CANVAS_DIMENSIONS.laneTopY + 38,
        STORYBOOK_CANVAS_DIMENSIONS.laneBottomY - 38,
      );
      this.spawnAerialFallingCarvingKnife(dropX, dropY, 1.0);
    }

    for (let i = this.aerialFallingKnives.length - 1; i >= 0; i--) {
      const dk = this.aerialFallingKnives[i];
      dk.timer -= dtSeconds;

      if (dk.phase === 'shadow_warning') {
        const progress = clampScalar(1 - dk.timer / Math.max(0.01, dk.maxWarningSec), 0, 1);
        dk.altitudeZ = lerpScalar(285, 95, progress * progress);
        if (dk.timer <= 0) {
          dk.phase = 'plunging';
          dk.timer = cfg.plungeDurationSec;
        }
      } else if (dk.phase === 'plunging') {
        const progress = clampScalar(1 - dk.timer / cfg.plungeDurationSec, 0, 1);
        dk.altitudeZ = lerpScalar(95, 0, progress);

        if (dk.timer <= 0) {
          dk.phase = 'embedded';
          dk.timer = cfg.embeddedDurationSec;
          dk.altitudeZ = 0;
          dk.quiverPhase = 1.0;

          if (Math.abs(dk.x - turkeyHero.x) < 620 && typeof callbacks.onCleaverSlamChop === 'function') {
            callbacks.onCleaverSlamChop(dk.x, dk.y);
          }

          // Impact strike & Close Shave! check right when blade slams into the floor/table!
          const dist = distanceBetweenPoints(dk.x, dk.y, turkeyHero.x, turkeyHero.y);
          if (
            dist <= dk.radius + turkeyHero.hurtboxRadius &&
            !turkeyHero.isDashInvulnerable() &&
            !turkeyHero.isHiddenInCover
          ) {
            const push = normalizeVector2D(turkeyHero.x - dk.x, turkeyHero.y - dk.y);
            if (typeof callbacks.onHeroHitByHazard === 'function') {
              callbacks.onHeroHitByHazard('Falling Carving Knife', push.x || -1, push.y || 0);
            }
          } else if (
            !dk.grazedByHero &&
            !turkeyHero.isHiddenInCover &&
            turkeyHero.grazeCooldownTimer <= 0 &&
            dist <= dk.radius + 48 + turkeyHero.modifiers.grazeBonusRadiusPx
          ) {
            dk.grazedByHero = true;
            dk.countedDodge = true;
            this.dodgedHazardCount += 1;
            turkeyHero.grazeCooldownTimer = 0.34;
            if (typeof callbacks.onHeroCloseCallGraze === 'function') {
              callbacks.onHeroCloseCallGraze(turkeyHero.x, turkeyHero.y, 'CLOSE SHAVE!', 'knife');
            }
          }
        }
      } else if (dk.phase === 'embedded') {
        dk.quiverPhase = Math.max(0, dk.quiverPhase - dtSeconds * 3.2);
        const dist = distanceBetweenPoints(dk.x, dk.y, turkeyHero.x, turkeyHero.y);
        // Embedded floor blade acts as a jumpable/dashable low hazard while stuck in floor!
        if (dist <= 15 + turkeyHero.hurtboxRadius && !turkeyHero.isHiddenInCover) {
          if (turkeyHero.canAvoidLowHazard()) {
            if (!dk.grazedByHero && turkeyHero.grazeCooldownTimer <= 0) {
              dk.grazedByHero = true;
              dk.countedDodge = true;
              this.dodgedHazardCount += 1;
              turkeyHero.grazeCooldownTimer = 0.34;
              if (typeof callbacks.onHeroCloseCallGraze === 'function') {
                callbacks.onHeroCloseCallGraze(turkeyHero.x, turkeyHero.y, 'CLOSE SHAVE!', 'knife');
              }
            }
          } else {
            const push = normalizeVector2D(turkeyHero.x - dk.x, turkeyHero.y - dk.y);
            if (typeof callbacks.onHeroHitByHazard === 'function') {
              callbacks.onHeroHitByHazard('Embedded Carving Knife', push.x || -1, push.y || 0);
            }
            this.aerialFallingKnives.splice(i, 1);
            continue;
          }
        }

        if (dk.timer <= 0) {
          if (!dk.countedDodge && Math.abs(dk.x - turkeyHero.x) < 380) {
            this.dodgedHazardCount += 1;
          }
          this.aerialFallingKnives.splice(i, 1);
        }
      }
    }
  }

  updateSnapFootTraps(dtSeconds, stageWorld, turkeyHero, callbacks = {}) {
    const cfg = HAZARD_BALANCE_TABLE.snapFootTrap;
    for (let i = 0; i < stageWorld.snapTraps.length; i++) {
      const trap = stageWorld.snapTraps[i];
      if (trap.rearmTimer > 0) {
        trap.rearmTimer = Math.max(0, trap.rearmTimer - dtSeconds);
        continue;
      }
      const dist = distanceBetweenPoints(turkeyHero.x, turkeyHero.y, trap.x, trap.y);
      if (dist <= cfg.triggerRadiusPx + turkeyHero.hurtboxRadius && !turkeyHero.isHiddenInCover) {
        if (turkeyHero.canAvoidLowHazard()) {
          if (!trap.jumpedOverBonusGiven) {
            trap.jumpedOverBonusGiven = true;
            this.dodgedHazardCount += 1;
            if (typeof callbacks.onHeroCloseCallGraze === 'function') {
              callbacks.onHeroCloseCallGraze(turkeyHero.x, turkeyHero.y, 'CLOSE SHAVE!', 'trap');
            }
          }
        } else {
          trap.rearmTimer = cfg.rearmDelaySec;
          const push = normalizeVector2D(turkeyHero.x - trap.x, turkeyHero.y - trap.y);
          if (typeof callbacks.onHeroHitByHazard === 'function') {
            callbacks.onHeroHitByHazard('Iron Snap Trap', push.x || -1, push.y || 0);
          }
        }
      } else if (dist > cfg.triggerRadiusPx + 38) {
        trap.jumpedOverBonusGiven = false;
      }
    }
  }

  updateSpinningKnivesAndEmbers(dtSeconds, stageWorld, turkeyHero, cameraScrollX, callbacks = {}) {
    this.periodicKnifeTimer -= dtSeconds;
    if (this.periodicKnifeTimer <= 0) {
      this.periodicKnifeTimer = this.stageConfig.knifeLauncherIntervalSec * this.rng.nextRange(0.84, 1.18);
      const fromTop = this.rng.nextFloat() < 0.5;
      const launchX = Math.min(
        stageWorld.worldWidthPx - 80,
        Math.max(cameraScrollX + 260, turkeyHero.x + this.rng.nextRange(180, 420)),
      );
      const launchY = fromTop
        ? STORYBOOK_CANVAS_DIMENSIONS.laneTopY - 10
        : STORYBOOK_CANVAS_DIMENSIONS.laneBottomY + 10;
      const aimX = turkeyHero.x + turkeyHero.vx * 0.35 + this.rng.nextRange(-35, 55);
      const aimY = turkeyHero.y + turkeyHero.vy * 0.25;
      this.spawnSpinningCarvingKnife(launchX, launchY, aimX, aimY, 0.98);
      if (typeof callbacks.onKnifeWhooshSpawned === 'function') {
        callbacks.onKnifeWhooshSpawned(launchX, launchY);
      }
    }

    for (let i = this.spinningKnives.length - 1; i >= 0; i--) {
      const knife = this.spinningKnives[i];
      if (knife.telegraphTimer > 0) {
        knife.telegraphTimer -= dtSeconds;
        knife.rotation += dtSeconds * 8;
        continue;
      }

      knife.age += dtSeconds;
      knife.x += knife.vx * dtSeconds;
      knife.y += knife.vy * dtSeconds;
      knife.rotation += HAZARD_BALANCE_TABLE.spinningCarvingKnife.spinRadPerSec * dtSeconds;

      // Record bright white slash trail points behind spinning steel blade
      knife.slashTrailPoints.push({
        x: knife.x,
        y: knife.y,
        rot: knife.rotation,
        alpha: 0.9,
      });
      if (knife.slashTrailPoints.length > 8) {
        knife.slashTrailPoints.shift();
      }
      for (let t = 0; t < knife.slashTrailPoints.length; t++) {
        knife.slashTrailPoints[t].alpha = Math.max(0, knife.slashTrailPoints[t].alpha - dtSeconds * 4.5);
      }

      const dist = distanceBetweenPoints(knife.x, knife.y, turkeyHero.x, turkeyHero.y);
      if (
        dist <= knife.radius + turkeyHero.hurtboxRadius &&
        !turkeyHero.canAvoidLowHazard() &&
        !turkeyHero.isHiddenInCover
      ) {
        const push = normalizeVector2D(knife.vx, knife.vy);
        if (typeof callbacks.onHeroHitByHazard === 'function') {
          callbacks.onHeroHitByHazard('Spinning Carving Knife', push.x, push.y);
        }
        this.spinningKnives.splice(i, 1);
        continue;
      }

      if (
        !knife.grazedByHero &&
        !turkeyHero.isHiddenInCover &&
        turkeyHero.grazeCooldownTimer <= 0 &&
        dist <= knife.radius + 44 + turkeyHero.modifiers.grazeBonusRadiusPx
      ) {
        knife.grazedByHero = true;
        knife.countedDodge = true;
        this.dodgedHazardCount += 1;
        turkeyHero.grazeCooldownTimer = 0.34;
        if (typeof callbacks.onHeroCloseCallGraze === 'function') {
          callbacks.onHeroCloseCallGraze(turkeyHero.x, turkeyHero.y, 'CLOSE SHAVE!', 'knife');
        }
      }

      if (
        knife.age >= knife.maxAge ||
        knife.x < -120 ||
        knife.x > stageWorld.worldWidthPx + 120 ||
        knife.y < 50 ||
        knife.y > STORYBOOK_CANVAS_DIMENSIONS.height + 80
      ) {
        if (!knife.countedDodge && Math.abs(knife.x - turkeyHero.x) < 420) {
          this.dodgedHazardCount += 1;
        }
        this.spinningKnives.splice(i, 1);
      }
    }

    // Update flying Oven Ember sparks
    for (let i = this.ovenEmberProjectiles.length - 1; i >= 0; i--) {
      const ember = this.ovenEmberProjectiles[i];
      ember.age += dtSeconds;
      ember.x += ember.vx * dtSeconds;
      ember.y += ember.vy * dtSeconds;

      if (
        checkCircleOverlap(ember.x, ember.y, ember.radius, turkeyHero.x, turkeyHero.y, turkeyHero.hurtboxRadius) &&
        !turkeyHero.canAvoidLowHazard() &&
        !turkeyHero.isHiddenInCover
      ) {
        const push = normalizeVector2D(ember.vx, ember.vy);
        if (typeof callbacks.onHeroHitByHazard === 'function') {
          callbacks.onHeroHitByHazard('Oven Fireball Ember', push.x, push.y);
        }
        this.ovenEmberProjectiles.splice(i, 1);
        continue;
      }

      if (ember.age >= ember.maxAge) {
        this.ovenEmberProjectiles.splice(i, 1);
      }
    }
  }

  updateAllStageHazards(dtSeconds, stageWorld, turkeyHero, cameraScrollX, callbacks = {}) {
    this.updateCastIronRoastingOvens(dtSeconds, stageWorld, turkeyHero, callbacks);
    this.updateRhythmicButcherCleaverBlocks(dtSeconds, stageWorld, turkeyHero, callbacks);
    this.updateAerialFallingCarvingKnives(dtSeconds, stageWorld, turkeyHero, cameraScrollX, callbacks);
    this.updateSnapFootTraps(dtSeconds, stageWorld, turkeyHero, callbacks);
    this.updateSpinningKnivesAndEmbers(dtSeconds, stageWorld, turkeyHero, cameraScrollX, callbacks);
  }
}
