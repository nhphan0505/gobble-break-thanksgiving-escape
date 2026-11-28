// ============================================================================
// Gobble Break: The Great Thanksgiving Escape
// Module 05 — Plucky Turkey Hero: Breeds, Double Flutter, Shield, Headband & Peek
// ============================================================================

import {
  STORYBOOK_CANVAS_DIMENSIONS,
  TURKEY_HERO_BASE_TUNING,
  TURKEY_COMIC_BARKS,
  TURKEY_BREEDS_CATALOG,
} from '../config/campaign-balance.js';
import {
  clampScalar,
  dampScalar,
  normalizeVector2D,
  rotateAngleToward,
  resolveCircleAgainstSolidRect,
  parabolicJumpArc,
  distanceBetweenPoints,
  stepSpringDamper1D,
} from '../core/seeded-random-and-math.js';

export class PluckyTurkeyHero {
  constructor(upgradeModifiers = {}) {
    this.applyUpgradeModifiers(upgradeModifiers);
    this.resetForStage(345, 440, true);
  }

  applyUpgradeModifiers(modifiers = {}) {
    const defaultColors = TURKEY_BREEDS_CATALOG[0].colors;
    this.modifiers = {
      breedId: modifiers.breedId || 'heritage_bronze',
      breedName: modifiers.breedName || 'Cluck Norris',
      breedColors: modifiers.breedColors || defaultColors,
      runSpeedMultiplier: modifiers.runSpeedMultiplier || 1,
      staminaRegenMultiplier: modifiers.staminaRegenMultiplier || 1,
      jumpDurationMultiplier: modifiers.jumpDurationMultiplier || 1,
      jumpStaminaDiscount: modifiers.jumpStaminaDiscount || 1,
      allowsDoubleWingFlutter: Boolean(modifiers.allowsDoubleWingFlutter),
      dashCooldownMultiplier: modifiers.dashCooldownMultiplier || 1,
      smokeBasterBlindSeconds: modifiers.smokeBasterBlindSeconds || 0,
      smokeBasterRadiusPx: modifiers.smokeBasterRadiusPx || 0,
      decoyCooldownMultiplier: modifiers.decoyCooldownMultiplier || 1,
      decoyRangeMultiplier: modifiers.decoyRangeMultiplier || 1,
      decoyLureRadiusMultiplier: modifiers.decoyLureRadiusMultiplier || 1,
      grantsCastIronTailShield: Boolean(modifiers.grantsCastIronTailShield),
      tailShieldRechargeSeconds: modifiers.tailShieldRechargeSeconds || 0,
      tailShieldKnockbackScale: modifiers.tailShieldKnockbackScale || 1,
      stealthSpeedMultiplier: modifiers.stealthSpeedMultiplier || 1,
      suspicionDecayMultiplier: modifiers.suspicionDecayMultiplier || 1,
      footprintFadeMultiplier: modifiers.footprintFadeMultiplier || 1,
      grazeBonusRadiusPx: modifiers.grazeBonusRadiusPx || 0,
      closeShaveBonusCorn: modifiers.closeShaveBonusCorn || 0,
      butterSkateSpeedBoost: modifiers.butterSkateSpeedBoost || 1,
      butterControlGrip: modifiers.butterControlGrip || 0,
      gravySlowdownImmunity: Boolean(modifiers.gravySlowdownImmunity),
      farmerGravyStunBonusSec: modifiers.farmerGravyStunBonusSec || 0,
      pickupMagnetRadiusPx: modifiers.pickupMagnetRadiusPx || 38,
      extraStartingLives: modifiers.extraStartingLives || 0,
      pardonReviveLives: modifiers.pardonReviveLives || 0,
    };
  }

  resetForStage(spawnX, spawnY, resetCampaignLivesAndBuffs = false) {
    this.x = spawnX;
    this.y = spawnY;
    this.vx = 0;
    this.vy = 0;
    this.prevVx = 0;
    this.facingAngle = 0;
    this.aimAngle = 0;

    this.radius = TURKEY_HERO_BASE_TUNING.bodyRadius;
    this.hurtboxRadius = TURKEY_HERO_BASE_TUNING.hurtboxRadius;

    if (resetCampaignLivesAndBuffs || typeof this.lives !== 'number') {
      this.maxLives = Math.min(
        TURKEY_HERO_BASE_TUNING.maxLivesCap,
        TURKEY_HERO_BASE_TUNING.maxLivesBase + this.modifiers.extraStartingLives,
      );
      this.lives = this.maxLives;
      this.hasCranberryShield = false;
      this.pepperTurboTimer = 0;
      this.pardonRevivesRemaining = this.modifiers.pardonReviveLives > 0 ? 1 : 0;
    }

    // Cast-Iron Tail Shield refreshes at the start of every Act when unlocked!
    this.hasCastIronTailShield = Boolean(this.modifiers.grantsCastIronTailShield);
    this.tailShieldRechargeTimer = 0;

    this.stamina = TURKEY_HERO_BASE_TUNING.maxStamina;
    this.maxStamina = TURKEY_HERO_BASE_TUNING.maxStamina;

    this.jumpTimer = 0;
    this.jumpDuration = TURKEY_HERO_BASE_TUNING.flutterJumpDurationSec * this.modifiers.jumpDurationMultiplier;
    this.jumpPeakHeight = TURKEY_HERO_BASE_TUNING.flutterJumpPeakHeightPx;
    this.jumpHeightZ = 0;
    this.airFluttersUsed = 0;

    this.dashTimer = 0;
    this.dashCooldownTimer = 0;
    this.dashDirX = 1;
    this.dashDirY = 0;
    this.headbandActiveTimer = 0;
    this.afterimages = [];

    this.decoyMaxCooldown =
      TURKEY_HERO_BASE_TUNING.gobbleDecoyCooldownSec * this.modifiers.decoyCooldownMultiplier;
    this.decoyCooldownTimer = 0;

    this.isCrouching = false;
    this.isHiddenInCover = false;
    this.activeCoverSpot = null;

    this.onButterSurface = false;
    this.onGravySurface = false;

    this.invulnerableTimer = 0;
    this.hurtFlashTimer = 0;
    this.grazeCooldownTimer = 0;
    this.closeShaveGlowTimer = 0;

    // Expressive procedural character animation state
    this.stridePhase = 0;
    this.wingFlapPhase = 0;
    this.tailFanOpenness = 0.78;
    this.bodyLeanAngle = 0;
    this.squashScaleX = 1.0;
    this.squashScaleY = 1.0;
    this.wattleSwingAngle = 0;
    this.wattleSwingVelocity = 0;
    this.startledEyeTimer = 0;
    this.beakOpenTimer = 0;
    this.eyeExpression = 'focused';
    this.peekTargetAngle = 0;

    this.speechBubbleText = '';
    this.speechBubbleTimer = 0;
    this.barkCooldownTimer = 0;

    this.footstepEmitAccumulator = 0;
    this.footprintTrail = [];
  }

  emitHeroComicBark(category, rng, forceImmediate = false) {
    if (!forceImmediate && this.barkCooldownTimer > 0) return;
    const pool = TURKEY_COMIC_BARKS[category] || TURKEY_COMIC_BARKS.startRun;
    const chosen = rng ? rng.pickRandomElement(pool) : pool[0];
    if (!chosen) return;
    this.speechBubbleText = chosen;
    this.speechBubbleTimer = 2.35;
    this.barkCooldownTimer = 3.2;
    this.beakOpenTimer = 0.42;
  }

  triggerStartledExpression(durationSec = 1.1) {
    this.startledEyeTimer = Math.max(this.startledEyeTimer, durationSec);
  }

  refillFullFlutterStaminaFromCloseShave() {
    this.stamina = this.maxStamina;
    this.closeShaveGlowTimer = 0.65;
    this.headbandActiveTimer = Math.max(this.headbandActiveTimer, 1.2);
    this.squashScaleX = 1.16;
    this.squashScaleY = 0.88;
  }

  isAirborneJumping() {
    return this.jumpTimer > 0 && this.jumpHeightZ > 15;
  }

  isDashInvulnerable() {
    return this.dashTimer > 0;
  }

  canAvoidLowHazard() {
    return this.isAirborneJumping() || this.isDashInvulnerable();
  }

  triggerFlutterJumpOverHazard() {
    // Primary grounded Flutter Jump
    if (this.jumpTimer <= 0) {
      const staminaCost = TURKEY_HERO_BASE_TUNING.flutterJumpStaminaCost * this.modifiers.jumpStaminaDiscount;
      if (this.stamina < staminaCost) {
        return { jumped: false, isDoubleFlutter: false };
      }
      this.exitCoverSpot();
      this.stamina = Math.max(0, this.stamina - staminaCost);
      this.jumpDuration = TURKEY_HERO_BASE_TUNING.flutterJumpDurationSec * this.modifiers.jumpDurationMultiplier;
      this.jumpPeakHeight = TURKEY_HERO_BASE_TUNING.flutterJumpPeakHeightPx;
      this.jumpTimer = this.jumpDuration;
      this.airFluttersUsed = 0;
      this.wingFlapPhase = 0;
      this.squashScaleX = 0.84;
      this.squashScaleY = 1.22;
      this.wattleSwingVelocity -= 9.5;
      return { jumped: true, isDoubleFlutter: false };
    }

    // Mid-air Double Wing Flutter (unlocked via Roost Upgrade Shop!)
    if (this.modifiers.allowsDoubleWingFlutter && this.airFluttersUsed < 1) {
      const doubleCost = TURKEY_HERO_BASE_TUNING.doubleFlutterStaminaCost * this.modifiers.jumpStaminaDiscount;
      if (this.stamina < doubleCost) {
        return { jumped: false, isDoubleFlutter: false };
      }
      this.stamina = Math.max(0, this.stamina - doubleCost);
      this.airFluttersUsed = 1;
      this.jumpDuration = TURKEY_HERO_BASE_TUNING.doubleFlutterDurationSec * this.modifiers.jumpDurationMultiplier;
      this.jumpPeakHeight = TURKEY_HERO_BASE_TUNING.doubleFlutterPeakHeightPx;
      this.jumpTimer = this.jumpDuration;
      this.wingFlapPhase = 0;
      this.squashScaleX = 0.82;
      this.squashScaleY = 1.26;
      this.wattleSwingVelocity -= 12;
      return { jumped: true, isDoubleFlutter: true };
    }

    return { jumped: false, isDoubleFlutter: false };
  }

  triggerInvulnerableFeatherDash(moveInput, worldPointer, preferPointerAim = false) {
    const cost = TURKEY_HERO_BASE_TUNING.featherDashStaminaCost;
    if (this.dashTimer > 0 || this.dashCooldownTimer > 0 || this.stamina < cost) {
      return { dashed: false, smokeBasterActive: false };
    }

    const originX = this.x;
    const originY = this.y;

    this.exitCoverSpot();
    this.stamina = Math.max(0, this.stamina - cost);
    this.dashTimer = TURKEY_HERO_BASE_TUNING.featherDashDurationSec;
    this.dashCooldownTimer = TURKEY_HERO_BASE_TUNING.featherDashCooldownSec * this.modifiers.dashCooldownMultiplier;
    this.headbandActiveTimer = 1.65;

    let dirX = moveInput.x;
    let dirY = moveInput.y;

    if ((preferPointerAim || (dirX === 0 && dirY === 0)) && worldPointer && worldPointer.active) {
      const aimed = normalizeVector2D(worldPointer.worldX - this.x, worldPointer.worldY - this.y);
      if (aimed.length > 0.01) {
        dirX = aimed.x;
        dirY = aimed.y;
      }
    }

    if (dirX === 0 && dirY === 0) {
      dirX = Math.cos(this.facingAngle);
      dirY = Math.sin(this.facingAngle);
    }

    const normalized = normalizeVector2D(dirX, dirY);
    this.dashDirX = normalized.x;
    this.dashDirY = normalized.y;
    this.facingAngle = Math.atan2(this.dashDirY, this.dashDirX);
    this.vx = this.dashDirX * TURKEY_HERO_BASE_TUNING.featherDashSpeedPxPerSec;
    this.vy = this.dashDirY * TURKEY_HERO_BASE_TUNING.featherDashSpeedPxPerSec;
    this.squashScaleX = 1.28;
    this.squashScaleY = 0.78;
    this.wattleSwingVelocity += 14;

    return {
      dashed: true,
      originX,
      originY,
      smokeBasterActive: this.modifiers.smokeBasterBlindSeconds > 0,
      smokeRadiusPx: this.modifiers.smokeBasterRadiusPx,
      smokeBlindSeconds: this.modifiers.smokeBasterBlindSeconds,
    };
  }

  tryConsumeGobbleDecoyCharge(worldPointer, stageWorldWidthPx) {
    if (this.decoyCooldownTimer > 0) {
      return { thrown: false };
    }

    this.decoyMaxCooldown =
      TURKEY_HERO_BASE_TUNING.gobbleDecoyCooldownSec * this.modifiers.decoyCooldownMultiplier;
    this.decoyCooldownTimer = this.decoyMaxCooldown;
    this.beakOpenTimer = 0.35;

    const maxRange =
      TURKEY_HERO_BASE_TUNING.gobbleDecoyMaxThrowRangePx * this.modifiers.decoyRangeMultiplier;

    let targetX = this.x + Math.cos(this.facingAngle) * (maxRange * 0.82);
    let targetY = this.y + Math.sin(this.facingAngle) * (maxRange * 0.5);

    if (worldPointer && worldPointer.active) {
      const dx = worldPointer.worldX - this.x;
      const dy = worldPointer.worldY - this.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 18) {
        const clampedDist = Math.min(maxRange, Math.max(90, dist));
        targetX = this.x + (dx / dist) * clampedDist;
        targetY = this.y + (dy / dist) * clampedDist;
      }
    }

    targetX = clampScalar(targetX, 60, stageWorldWidthPx - 60);
    targetY = clampScalar(
      targetY,
      STORYBOOK_CANVAS_DIMENSIONS.laneTopY + 26,
      STORYBOOK_CANVAS_DIMENSIONS.laneBottomY - 26,
    );

    return {
      thrown: true,
      originX: this.x,
      originY: this.y - 10,
      targetX,
      targetY,
      lureRadiusPx:
        TURKEY_HERO_BASE_TUNING.gobbleDecoyNoiseRadiusPx * this.modifiers.decoyLureRadiusMultiplier,
      activeDurationSec: TURKEY_HERO_BASE_TUNING.gobbleDecoyActiveSec,
    };
  }

  tryToggleCoverHiding(coverSpots) {
    if (this.isHiddenInCover) {
      this.exitCoverSpot();
      return { toggled: true, hidden: false, cover: null };
    }

    let nearestSpot = null;
    let bestDistance = Infinity;
    for (let i = 0; i < coverSpots.length; i++) {
      const spot = coverSpots[i];
      const dist = distanceBetweenPoints(this.x, this.y, spot.x, spot.y);
      if (dist <= spot.radius + 32 && dist < bestDistance) {
        bestDistance = dist;
        nearestSpot = spot;
      }
    }

    if (nearestSpot) {
      this.isHiddenInCover = true;
      this.activeCoverSpot = nearestSpot;
      nearestSpot.rustleTimer = 0.45;
      this.x = nearestSpot.x;
      this.y = nearestSpot.y;
      this.vx *= 0.18;
      this.vy *= 0.18;
      return { toggled: true, hidden: true, cover: nearestSpot };
    }

    return { toggled: false, hidden: false, cover: null };
  }

  exitCoverSpot() {
    if (this.activeCoverSpot) {
      this.activeCoverSpot.rustleTimer = 0.35;
    }
    this.isHiddenInCover = false;
    this.activeCoverSpot = null;
  }

  applyDamageHit(sourceLabel = 'hazard', knockbackDirX = -1, knockbackDirY = 0) {
    if (this.invulnerableTimer > 0 || this.isDashInvulnerable()) {
      return {
        damaged: false,
        castIronBlocked: false,
        shieldBroken: false,
        pardonRevived: false,
        fatal: false,
        sourceLabel,
      };
    }

    this.exitCoverSpot();
    this.triggerStartledExpression(1.35);

    // 1. Cast-Iron Tail Shield deflects 1 knife / oven / trap hit with a metallic CLANG!
    if (this.hasCastIronTailShield) {
      this.hasCastIronTailShield = false;
      if (this.modifiers.tailShieldRechargeSeconds > 0) {
        this.tailShieldRechargeTimer = this.modifiers.tailShieldRechargeSeconds;
      }
      this.invulnerableTimer = 1.15;
      this.hurtFlashTimer = 0.25;
      const kb = 215 * this.modifiers.tailShieldKnockbackScale;
      this.vx = knockbackDirX * kb;
      this.vy = knockbackDirY * (kb * 0.75);
      return {
        damaged: false,
        castIronBlocked: true,
        shieldBroken: false,
        pardonRevived: false,
        fatal: false,
        sourceLabel,
      };
    }

    // 2. Pickup Cranberry Shield absorbs a hit
    if (this.hasCranberryShield) {
      this.hasCranberryShield = false;
      this.invulnerableTimer = 1.05;
      this.hurtFlashTimer = 0.3;
      this.vx = knockbackDirX * 220;
      this.vy = knockbackDirY * 180;
      return {
        damaged: false,
        castIronBlocked: false,
        shieldBroken: true,
        pardonRevived: false,
        fatal: false,
        sourceLabel,
      };
    }

    // 3. Lose a Turkey Life (check Presidential Second-Chance Pardon if hitting 0!)
    this.lives = Math.max(0, this.lives - 1);
    this.invulnerableTimer = TURKEY_HERO_BASE_TUNING.hitInvulnerabilitySec;
    this.hurtFlashTimer = 0.48;
    this.vx = knockbackDirX * 265;
    this.vy = knockbackDirY * 195;
    this.squashScaleX = 0.76;
    this.squashScaleY = 1.26;

    if (this.lives <= 0 && this.pardonRevivesRemaining > 0) {
      this.pardonRevivesRemaining -= 1;
      this.lives = Math.min(this.maxLives, Math.max(1, this.modifiers.pardonReviveLives));
      this.stamina = this.maxStamina;
      this.invulnerableTimer = 2.2;
      return {
        damaged: true,
        castIronBlocked: false,
        shieldBroken: false,
        pardonRevived: true,
        fatal: false,
        sourceLabel,
      };
    }

    return {
      damaged: true,
      castIronBlocked: false,
      shieldBroken: false,
      pardonRevived: false,
      fatal: this.lives <= 0,
      sourceLabel,
    };
  }

  updateEightWayTurkeyMovement(dtSeconds, moveInput, crouchHeld, worldPointer, stageWorld, farmerPursuer, eventHooks = {}) {
    if (this.invulnerableTimer > 0) this.invulnerableTimer = Math.max(0, this.invulnerableTimer - dtSeconds);
    if (this.hurtFlashTimer > 0) this.hurtFlashTimer = Math.max(0, this.hurtFlashTimer - dtSeconds);
    if (this.dashCooldownTimer > 0) this.dashCooldownTimer = Math.max(0, this.dashCooldownTimer - dtSeconds);
    if (this.decoyCooldownTimer > 0) this.decoyCooldownTimer = Math.max(0, this.decoyCooldownTimer - dtSeconds);
    if (this.grazeCooldownTimer > 0) this.grazeCooldownTimer = Math.max(0, this.grazeCooldownTimer - dtSeconds);
    if (this.closeShaveGlowTimer > 0) this.closeShaveGlowTimer = Math.max(0, this.closeShaveGlowTimer - dtSeconds);
    if (this.pepperTurboTimer > 0) this.pepperTurboTimer = Math.max(0, this.pepperTurboTimer - dtSeconds);
    if (this.headbandActiveTimer > 0) this.headbandActiveTimer = Math.max(0, this.headbandActiveTimer - dtSeconds);
    if (this.startledEyeTimer > 0) this.startledEyeTimer = Math.max(0, this.startledEyeTimer - dtSeconds);
    if (this.beakOpenTimer > 0) this.beakOpenTimer = Math.max(0, this.beakOpenTimer - dtSeconds);
    if (this.speechBubbleTimer > 0) this.speechBubbleTimer = Math.max(0, this.speechBubbleTimer - dtSeconds);
    if (this.barkCooldownTimer > 0) this.barkCooldownTimer = Math.max(0, this.barkCooldownTimer - dtSeconds);

    // Optional Tier 2/3 Cast-Iron Tail Shield auto-recharge when playing cleanly
    if (!this.hasCastIronTailShield && this.tailShieldRechargeTimer > 0) {
      this.tailShieldRechargeTimer -= dtSeconds;
      if (this.tailShieldRechargeTimer <= 0) {
        this.hasCastIronTailShield = true;
      }
    }

    if (worldPointer && worldPointer.active) {
      this.aimAngle = Math.atan2(worldPointer.worldY - this.y, worldPointer.worldX - this.x);
    } else {
      this.aimAngle = this.facingAngle;
    }

    if (farmerPursuer) {
      this.peekTargetAngle = Math.atan2(farmerPursuer.y - this.y, farmerPursuer.x - this.x);
      if (
        (farmerPursuer.state === 'sighted' || farmerPursuer.state === 'cornering') &&
        !this.isHiddenInCover
      ) {
        this.startledEyeTimer = Math.max(this.startledEyeTimer, 0.25);
      }
    }

    // Regenerate wing stamina when grounded and not dashing
    if (this.dashTimer <= 0 && this.jumpTimer <= 0) {
      const coverBonus = this.isHiddenInCover ? 1.5 : 1.0;
      this.stamina = Math.min(
        this.maxStamina,
        this.stamina +
          TURKEY_HERO_BASE_TUNING.staminaRegenPerSec *
            this.modifiers.staminaRegenMultiplier *
            coverBonus *
            dtSeconds,
      );
    }

    // Update Flutter Jump / Double Wing Flutter arc height
    const wasAirborne = this.jumpTimer > 0;
    if (this.jumpTimer > 0) {
      this.jumpTimer = Math.max(0, this.jumpTimer - dtSeconds);
      const progress = 1 - this.jumpTimer / Math.max(0.01, this.jumpDuration);
      this.jumpHeightZ = parabolicJumpArc(progress) * this.jumpPeakHeight;
      this.wingFlapPhase += dtSeconds * (this.airFluttersUsed > 0 ? 36 : 28);
      if (this.jumpTimer <= 0 && wasAirborne) {
        this.airFluttersUsed = 0;
        this.jumpHeightZ = 0;
        this.squashScaleX = 1.18;
        this.squashScaleY = 0.84;
        this.wattleSwingVelocity += 8;
      }
    } else {
      this.jumpHeightZ = 0;
    }

    // Auto-enter cover if holding Crouch inside a Cornrow / Haystack / Soup Pot / Tablecloth
    this.isCrouching = Boolean(crouchHeld);
    if (this.isCrouching && !this.isHiddenInCover && this.dashTimer <= 0 && this.jumpTimer <= 0) {
      for (let i = 0; i < stageWorld.coverSpots.length; i++) {
        const spot = stageWorld.coverSpots[i];
        if (distanceBetweenPoints(this.x, this.y, spot.x, spot.y) <= spot.radius * 0.88) {
          this.isHiddenInCover = true;
          this.activeCoverSpot = spot;
          spot.rustleTimer = 0.32;
          if (typeof eventHooks.onEnteredCoverSpot === 'function') {
            eventHooks.onEnteredCoverSpot(spot);
          }
          break;
        }
      }
    }

    // Surface check (Butter Skillet drift/skate vs Gravy Spill drag)
    const wasOnButter = this.onButterSurface;
    this.onButterSurface = false;
    this.onGravySurface = false;
    if (!this.isAirborneJumping()) {
      for (let i = 0; i < stageWorld.surfaceZones.length; i++) {
        const zone = stageWorld.surfaceZones[i];
        const normDx = (this.x - zone.x) / zone.radiusX;
        const normDy = (this.y - zone.y) / zone.radiusY;
        if (normDx * normDx + normDy * normDy <= 1) {
          if (zone.kind === 'butter') this.onButterSurface = true;
          if (zone.kind === 'gravy') this.onGravySurface = true;
        }
      }
    }

    if (this.onButterSurface && !wasOnButter && typeof eventHooks.onButterSplash === 'function') {
      eventHooks.onButterSplash(this.x, this.y);
    }

    // Velocity integration
    this.prevVx = this.vx;
    if (this.dashTimer > 0) {
      this.dashTimer = Math.max(0, this.dashTimer - dtSeconds);
      this.vx = this.dashDirX * TURKEY_HERO_BASE_TUNING.featherDashSpeedPxPerSec;
      this.vy = this.dashDirY * TURKEY_HERO_BASE_TUNING.featherDashSpeedPxPerSec;

      this.afterimages.push({
        x: this.x,
        y: this.y,
        z: this.jumpHeightZ,
        angle: this.facingAngle,
        alpha: 0.62,
      });
    } else {
      let topSpeed = TURKEY_HERO_BASE_TUNING.runSpeedPxPerSec * this.modifiers.runSpeedMultiplier;
      if (this.pepperTurboTimer > 0) topSpeed *= 1.28;
      if (this.jumpTimer > 0) topSpeed *= TURKEY_HERO_BASE_TUNING.flutterJumpSpeedBoost;
      if (this.onButterSurface) {
        topSpeed *= this.modifiers.butterSkateSpeedBoost;
      }
      if (this.onGravySurface && !this.modifiers.gravySlowdownImmunity) {
        topSpeed *= TURKEY_HERO_BASE_TUNING.gravySpeedScale;
      }
      if (this.isCrouching || this.isHiddenInCover) {
        topSpeed *= TURKEY_HERO_BASE_TUNING.crouchSpeedScale * this.modifiers.stealthSpeedMultiplier;
      }

      const butterGrip = this.modifiers.butterControlGrip;
      const frictionScale = this.onButterSurface
        ? TURKEY_HERO_BASE_TUNING.butterFrictionScale + butterGrip * 0.55
        : 1.0;
      const accelScale = this.onButterSurface ? 0.44 + butterGrip * 0.56 : 1.0;
      const accel = TURKEY_HERO_BASE_TUNING.accelerationPxPerSec2 * accelScale;
      const friction = TURKEY_HERO_BASE_TUNING.groundFrictionPxPerSec2 * frictionScale;

      if (moveInput.length > 0.01) {
        const targetVx = moveInput.x * topSpeed;
        const targetVy = moveInput.y * topSpeed;
        const deltaVx = targetVx - this.vx;
        const deltaVy = targetVy - this.vy;
        const maxStep = accel * dtSeconds;
        const deltaLen = Math.hypot(deltaVx, deltaVy);
        if (deltaLen <= maxStep) {
          this.vx = targetVx;
          this.vy = targetVy;
        } else {
          this.vx += (deltaVx / deltaLen) * maxStep;
          this.vy += (deltaVy / deltaLen) * maxStep;
        }

        const desiredAngle = Math.atan2(moveInput.y, moveInput.x);
        this.facingAngle = rotateAngleToward(this.facingAngle, desiredAngle, 14.5 * dtSeconds);
      } else {
        const speed = Math.hypot(this.vx, this.vy);
        const drop = friction * dtSeconds;
        if (speed <= drop) {
          this.vx = 0;
          this.vy = 0;
        } else {
          const scale = (speed - drop) / speed;
          this.vx *= scale;
          this.vy *= scale;
        }
      }
    }

    this.x += this.vx * dtSeconds;
    this.y += this.vy * dtSeconds;

    // Leave cover if walking outside its canopy radius
    if (this.isHiddenInCover && this.activeCoverSpot) {
      const distFromCover = distanceBetweenPoints(this.x, this.y, this.activeCoverSpot.x, this.activeCoverSpot.y);
      if (distFromCover > this.activeCoverSpot.radius + 12) {
        this.exitCoverSpot();
      }
    }

    // Clamp to playable stage corridor and resolve solid obstacles & slammed cornering gates
    this.x = clampScalar(this.x, 38, stageWorld.worldWidthPx - 28);
    this.y = clampScalar(
      this.y,
      STORYBOOK_CANVAS_DIMENSIONS.laneTopY,
      STORYBOOK_CANVAS_DIMENSIONS.laneBottomY,
    );

    for (let i = 0; i < stageWorld.obstacles.length; i++) {
      const obs = stageWorld.obstacles[i];
      if (obs.isOpenGate) continue;
      if (obs.lowHurdle && this.isAirborneJumping()) {
        continue;
      }
      if (obs.isCorneringGate && this.airFluttersUsed > 0 && this.jumpHeightZ > 54) {
        // Double Wing Flutter vaults right over a slammed cornering gate!
        if (!obs.vaultedCounted && typeof eventHooks.onGateOutsmarted === 'function') {
          obs.vaultedCounted = true;
          eventHooks.onGateOutsmarted(obs);
        }
        continue;
      }
      const resolved = resolveCircleAgainstSolidRect(this.x, this.y, this.radius, obs);
      if (resolved.collided) {
        this.x = resolved.x;
        this.y = resolved.y;
      }
    }

    // Expressive body lean, squash-and-stretch recovery & pendulum wattle swing
    const groundSpeed = Math.hypot(this.vx, this.vy);
    const desiredLean = clampScalar((groundSpeed / 360) * 0.22 + (this.vy / 420) * 0.08, -0.2, 0.28);
    this.bodyLeanAngle = dampScalar(this.bodyLeanAngle, desiredLean, 14, dtSeconds);
    this.squashScaleX = dampScalar(this.squashScaleX, 1.0, 13, dtSeconds);
    this.squashScaleY = dampScalar(this.squashScaleY, 1.0, 13, dtSeconds);

    const accelImpulse = (this.vx - this.prevVx) * 0.025;
    const targetWattle = clampScalar(-accelImpulse + Math.sin(this.stridePhase * 1.1) * 0.28, -0.75, 0.75);
    const wattleSpring = stepSpringDamper1D(
      this.wattleSwingAngle,
      this.wattleSwingVelocity,
      targetWattle,
      145,
      8.5,
      dtSeconds,
    );
    this.wattleSwingAngle = clampScalar(wattleSpring.position, -0.95, 0.95);
    this.wattleSwingVelocity = wattleSpring.velocity;

    // Resolve eye expression priority
    if (this.isHiddenInCover) {
      this.eyeExpression = 'peeking';
    } else if (this.dashTimer > 0 || this.headbandActiveTimer > 0.4) {
      this.eyeExpression = 'headband_dash';
    } else if (this.startledEyeTimer > 0) {
      this.eyeExpression = 'startled';
    } else {
      this.eyeExpression = 'focused';
    }

    // Step stride animation, footprints, and acoustic footsteps
    if (groundSpeed > 24 && !this.isAirborneJumping()) {
      this.stridePhase += (groundSpeed / 118) * dtSeconds * 9.8;
      this.wingFlapPhase += dtSeconds * (this.isCrouching ? 4 : 10.5);
      this.tailFanOpenness = dampScalar(this.tailFanOpenness, this.dashTimer > 0 ? 1.0 : 0.85, 8, dtSeconds);
      this.footstepEmitAccumulator += groundSpeed * dtSeconds;

      if (this.footstepEmitAccumulator >= 66) {
        this.footstepEmitAccumulator = 0;
        this.footprintTrail.push({
          x: this.x,
          y: this.y + 8,
          angle: this.facingAngle,
          age: 0,
          maxAge: 4.5 / this.modifiers.footprintFadeMultiplier,
        });
        if (this.footprintTrail.length > 28) {
          this.footprintTrail.shift();
        }
        if (!this.isCrouching && !this.isHiddenInCover && typeof eventHooks.onFootstep === 'function') {
          eventHooks.onFootstep(this.x, this.y, TURKEY_HERO_BASE_TUNING.sprintFootstepNoiseRadiusPx);
        }
      }
    } else if (!this.isAirborneJumping()) {
      this.wingFlapPhase += dtSeconds * 2.5;
      this.tailFanOpenness = dampScalar(this.tailFanOpenness, 0.72, 6, dtSeconds);
    }

    // Decay dash afterimages and footprints
    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      this.afterimages[i].alpha -= dtSeconds * 2.7;
      if (this.afterimages[i].alpha <= 0) this.afterimages.splice(i, 1);
    }
    for (let i = this.footprintTrail.length - 1; i >= 0; i--) {
      this.footprintTrail[i].age += dtSeconds;
      if (this.footprintTrail[i].age >= this.footprintTrail[i].maxAge) {
        this.footprintTrail.splice(i, 1);
      }
    }
  }
}
