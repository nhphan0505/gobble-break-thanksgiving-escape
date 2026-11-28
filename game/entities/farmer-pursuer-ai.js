// ============================================================================
// Gobble Break: The Great Thanksgiving Escape
// Module 06B — Farmer Barnaby Pursuer AI: Vision Cone, Cornering Gates & Decoys
// States: 'patrol' -> 'suspicious' -> 'sighted' -> 'cornering'
// ============================================================================

import {
  STORYBOOK_CANVAS_DIMENSIONS,
  FARMER_PURSUER_TUNING,
  FARMER_COMIC_BARKS,
  HAZARD_BALANCE_TABLE,
} from '../config/campaign-balance.js';
import {
  clampScalar,
  distanceBetweenPoints,
  normalizeVector2D,
  rotateAngleToward,
  resolveCircleAgainstSolidRect,
  isPointInsideSectorCone,
  hasClearLineOfSight,
} from '../core/seeded-random-and-math.js';

export class FarmerBarnabyPursuerAI {
  constructor(rng) {
    this.rng = rng;
    this.resetForStage(60, 448, 1.0);
  }

  resetForStage(spawnX, spawnY, aggressionScale = 1.0) {
    this.x = spawnX;
    this.y = spawnY;
    this.vx = 0;
    this.vy = 0;
    this.facingAngle = 0;
    this.radius = FARMER_PURSUER_TUNING.bodyRadius;
    this.aggressionScale = aggressionScale;

    this.state = 'patrol';
    this.alertMeter = 0;
    this.stateTimer = 0;
    this.memoryTimer = 0;
    this.spawnGraceTimer = 1.45;

    // Visual tool switching: 'basting_ladle' | 'catcher_net' | 'carving_knife'
    this.equippedTool = 'basting_ladle';
    this.knifeWindupVisualTimer = 0;

    this.investigateTargetX = spawnX + 220;
    this.investigateTargetY = spawnY;
    this.patrolWavePhase = 0;

    this.lungeTimer = 0;
    this.lungeWindupTimer = 0;
    this.lungeCooldownTimer = 1.4;
    this.lungeDirX = 1;
    this.lungeDirY = 0;
    this.lungesEvadedCount = 0;
    this.sightConeLocked = false;

    this.knifeThrowCooldown = 2.6;
    this.houndWhistleCooldown = 3.2;
    this.slipStunTimer = 0;
    this.smokeBlindTimer = 0;
    this.luredByDecoyTimer = 0;
    this.decoyTargetX = 0;
    this.decoyTargetY = 0;

    this.stridePhase = 0;
    this.netSwingAngle = 0;
    this.ladleDripPhase = 0;

    this.speechBubbleText = 'PREHEAT TO 425°F! WHERE IS THAT BIRD?!';
    this.speechBubbleTimer = 2.8;
    this.barkCooldown = 2.0;
  }

  emitComicSpeechBark(category, forceImmediate = false) {
    if (!forceImmediate && this.barkCooldown > 0 && category !== 'sighted' && category !== 'slipped') {
      return;
    }
    const pool = FARMER_COMIC_BARKS[category] || FARMER_COMIC_BARKS.patrol;
    this.speechBubbleText = this.rng.pickRandomElement(pool);
    this.speechBubbleTimer = 2.75;
    this.barkCooldown = 3.2;
  }

  applyHerbButterSmokeBlind(durationSeconds = 1.5) {
    if (durationSeconds <= 0) return false;
    const wasAlreadyBlinded = this.smokeBlindTimer > 0.3;
    this.smokeBlindTimer = Math.max(this.smokeBlindTimer, durationSeconds);
    this.lungeTimer = 0;
    this.lungeWindupTimer = 0;
    this.state = 'suspicious';
    this.alertMeter = 45;
    this.stateTimer = 2.6;
    this.emitComicSpeechBark('smokeBlinded', true);
    return !wasAlreadyBlinded;
  }

  registerPlayerGobbleDecoyLure(decoyX, decoyY, lureRadiusPx, stageWorld, callbacks = {}) {
    const dist = distanceBetweenPoints(this.x, this.y, decoyX, decoyY);
    if (dist > lureRadiusPx + 140) return false;

    this.luredByDecoyTimer = 2.65;
    this.decoyTargetX = decoyX;
    this.decoyTargetY = clampScalar(
      decoyY,
      STORYBOOK_CANVAS_DIMENSIONS.laneTopY + 26,
      STORYBOOK_CANVAS_DIMENSIONS.laneBottomY - 26,
    );
    this.investigateTargetX = this.decoyTargetX;
    this.investigateTargetY = this.decoyTargetY;
    this.lungeTimer = 0;
    this.lungeWindupTimer = 0;
    this.state = 'suspicious';
    this.alertMeter = 68;
    this.stateTimer = FARMER_PURSUER_TUNING.suspiciousDecaySec;
    this.emitComicSpeechBark('decoyFooled', true);

    // Luring Barnaby with a Gobble Decoy releases any slammed Cornering Gates!
    if (stageWorld && Array.isArray(stageWorld.obstacles)) {
      for (let i = 0; i < stageWorld.obstacles.length; i++) {
        const obs = stageWorld.obstacles[i];
        if (obs.isCorneringGate && !obs.isOpenGate) {
          obs.isOpenGate = true;
          obs.gateClosedTimer = 0;
          obs.gateCooldownTimer = HAZARD_BALANCE_TABLE.corneringGate.retriggerCooldownSec;
          if (typeof callbacks.onGateOutsmarted === 'function') {
            callbacks.onGateOutsmarted(obs);
          }
        }
      }
    }

    return true;
  }

  registerAcousticNoisePing(noiseX, noiseY, noiseRadius, priorityBoost = 28) {
    if (this.slipStunTimer > 0 || this.smokeBlindTimer > 0) return;
    const dist = distanceBetweenPoints(this.x, this.y, noiseX, noiseY);
    if (dist > noiseRadius + 150) return;

    this.investigateTargetX = noiseX;
    this.investigateTargetY = clampScalar(
      noiseY,
      STORYBOOK_CANVAS_DIMENSIONS.laneTopY + 24,
      STORYBOOK_CANVAS_DIMENSIONS.laneBottomY - 24,
    );

    if (this.state === 'patrol') {
      this.transitionFarmerPursuitState('suspicious');
      this.alertMeter = Math.min(100, Math.max(44, this.alertMeter + priorityBoost));
      this.stateTimer = FARMER_PURSUER_TUNING.suspiciousDecaySec;
    } else if (this.state === 'suspicious') {
      this.alertMeter = Math.min(95, this.alertMeter + priorityBoost * 0.65);
      this.stateTimer = FARMER_PURSUER_TUNING.suspiciousDecaySec;
    }
  }

  transitionFarmerPursuitState(nextState) {
    if (this.state === nextState) return;
    const prevState = this.state;
    this.state = nextState;

    if (nextState === 'patrol') {
      this.equippedTool = 'basting_ladle';
      if (prevState === 'sighted' || prevState === 'cornering') {
        this.emitComicSpeechBark('lostSight');
      } else {
        this.emitComicSpeechBark('patrol');
      }
    } else if (nextState === 'suspicious') {
      this.equippedTool = 'basting_ladle';
      this.emitComicSpeechBark('suspicious');
    } else if (nextState === 'sighted') {
      this.equippedTool = 'catcher_net';
      this.emitComicSpeechBark('sighted');
    } else if (nextState === 'cornering') {
      this.equippedTool = 'catcher_net';
      this.emitComicSpeechBark('cornering', true);
    }
  }

  evaluateVisionConeDetection(turkeyHero, stageWorld) {
    if (this.spawnGraceTimer > 0 || this.smokeBlindTimer > 0 || this.luredByDecoyTimer > 0.6) {
      return false;
    }
    if (turkeyHero.isHiddenInCover) {
      const distHidden = distanceBetweenPoints(this.x, this.y, turkeyHero.x, turkeyHero.y);
      if (distHidden < 32 && (this.state === 'sighted' || this.state === 'cornering')) {
        return true;
      }
      return false;
    }

    const dist = distanceBetweenPoints(this.x, this.y, turkeyHero.x, turkeyHero.y);
    const closeSense = FARMER_PURSUER_TUNING.closeSenseRadiusPx * (turkeyHero.isCrouching ? 0.68 : 1.0);
    if (dist <= closeSense && hasClearLineOfSight(this.x, this.y, turkeyHero.x, turkeyHero.y, stageWorld.obstacles)) {
      return true;
    }

    const effectiveRange =
      FARMER_PURSUER_TUNING.visionRangePx *
      this.aggressionScale *
      (turkeyHero.isCrouching ? 0.78 : 1.0);

    const inCone = isPointInsideSectorCone(
      turkeyHero.x,
      turkeyHero.y,
      this.x,
      this.y,
      this.facingAngle,
      effectiveRange,
      FARMER_PURSUER_TUNING.visionHalfAngleRad,
      turkeyHero.radius,
    );

    if (!inCone) return false;
    return hasClearLineOfSight(this.x, this.y, turkeyHero.x, turkeyHero.y, stageWorld.obstacles);
  }

  inspectFreshTurkeyFootprints(turkeyHero) {
    if (this.state !== 'patrol' && this.state !== 'suspicious') return;
    for (let i = turkeyHero.footprintTrail.length - 1; i >= 0; i--) {
      const print = turkeyHero.footprintTrail[i];
      if (print.age > 2.2) continue;
      const dist = distanceBetweenPoints(this.x, this.y, print.x, print.y);
      if (dist < 88) {
        this.investigateTargetX = print.x + Math.cos(print.angle) * 95;
        this.investigateTargetY = clampScalar(
          print.y + Math.sin(print.angle) * 95,
          STORYBOOK_CANVAS_DIMENSIONS.laneTopY + 24,
          STORYBOOK_CANVAS_DIMENSIONS.laneBottomY - 24,
        );
        if (this.state === 'patrol') {
          this.transitionFarmerPursuitState('suspicious');
          this.stateTimer = FARMER_PURSUER_TUNING.suspiciousDecaySec;
          this.alertMeter = 48;
        }
        break;
      }
    }
  }

  trySlamAheadCorneringGate(turkeyHero, stageWorld, callbacks = {}) {
    if (!stageWorld.obstacles) return;
    for (let i = 0; i < stageWorld.obstacles.length; i++) {
      const obs = stageWorld.obstacles[i];
      if (!obs.isCorneringGate || !obs.isOpenGate || obs.gateCooldownTimer > 0) continue;

      const distAheadOfTurkey = obs.x - turkeyHero.x;
      const verticalOverlap = Math.abs(obs.y + obs.h * 0.5 - turkeyHero.y) < 205;
      if (distAheadOfTurkey > 75 && distAheadOfTurkey < 295 && verticalOverlap) {
        obs.isOpenGate = false;
        obs.gateClosedTimer = HAZARD_BALANCE_TABLE.corneringGate.closedDurationSec;
        obs.vaultedCounted = false;
        this.emitComicSpeechBark('cornering', true);
        if (typeof callbacks.onCorneringGateSlammed === 'function') {
          callbacks.onCorneringGateSlammed(obs.x, obs.y + obs.h * 0.5);
        }
        break;
      }
    }
  }

  stepCorneringGatesTimers(dtSeconds, turkeyHero, stageWorld, callbacks = {}) {
    if (!stageWorld.obstacles) return;
    for (let i = 0; i < stageWorld.obstacles.length; i++) {
      const obs = stageWorld.obstacles[i];
      if (!obs.isCorneringGate) continue;

      if (obs.gateCooldownTimer > 0) {
        obs.gateCooldownTimer = Math.max(0, obs.gateCooldownTimer - dtSeconds);
      }
      if (!obs.isOpenGate) {
        obs.gateClosedTimer -= dtSeconds;
        // If Turkey slipped past the closed gate lane via detour or hideout, reward tactical bypass!
        if (!obs.vaultedCounted && turkeyHero.x > obs.x + obs.w + 36) {
          obs.vaultedCounted = true;
          if (typeof callbacks.onGateOutsmarted === 'function') {
            callbacks.onGateOutsmarted(obs);
          }
        }
        if (obs.gateClosedTimer <= 0) {
          obs.isOpenGate = true;
          obs.gateCooldownTimer = HAZARD_BALANCE_TABLE.corneringGate.retriggerCooldownSec;
        }
      }
    }
  }

  computePredictiveCorneringIntercept(turkeyHero, stageWorld) {
    const dist = distanceBetweenPoints(this.x, this.y, turkeyHero.x, turkeyHero.y);
    const lookAheadSeconds = clampScalar(dist / 355, 0.18, 0.72);
    const predictedX = clampScalar(
      turkeyHero.x + turkeyHero.vx * lookAheadSeconds + 36,
      60,
      stageWorld.worldWidthPx - 50,
    );
    const predictedY = clampScalar(
      turkeyHero.y + turkeyHero.vy * lookAheadSeconds,
      STORYBOOK_CANVAS_DIMENSIONS.laneTopY + 24,
      STORYBOOK_CANVAS_DIMENSIONS.laneBottomY - 24,
    );
    return { targetX: predictedX, targetY: predictedY };
  }

  updateFarmerPursuitStep(dtSeconds, turkeyHero, stageWorld, suspicionDecayMultiplier = 1, callbacks = {}) {
    if (this.speechBubbleTimer > 0) this.speechBubbleTimer = Math.max(0, this.speechBubbleTimer - dtSeconds);
    if (this.barkCooldown > 0) this.barkCooldown = Math.max(0, this.barkCooldown - dtSeconds);
    if (this.lungeCooldownTimer > 0) this.lungeCooldownTimer = Math.max(0, this.lungeCooldownTimer - dtSeconds);
    if (this.knifeThrowCooldown > 0) this.knifeThrowCooldown = Math.max(0, this.knifeThrowCooldown - dtSeconds);
    if (this.houndWhistleCooldown > 0) this.houndWhistleCooldown = Math.max(0, this.houndWhistleCooldown - dtSeconds);
    if (this.spawnGraceTimer > 0) this.spawnGraceTimer = Math.max(0, this.spawnGraceTimer - dtSeconds);
    if (this.knifeWindupVisualTimer > 0) {
      this.knifeWindupVisualTimer = Math.max(0, this.knifeWindupVisualTimer - dtSeconds);
    }
    this.ladleDripPhase += dtSeconds * 5.2;

    this.stepCorneringGatesTimers(dtSeconds, turkeyHero, stageWorld, callbacks);

    // Keep chase pressure exciting: rubberband gently if Farmer falls far off-screen behind
    const horizontalGap = turkeyHero.x - this.x;
    if (horizontalGap > FARMER_PURSUER_TUNING.minRubberbandBehindPx) {
      this.x = turkeyHero.x - FARMER_PURSUER_TUNING.minRubberbandBehindPx;
    } else if (this.x - turkeyHero.x > FARMER_PURSUER_TUNING.maxLeadAheadPx) {
      this.x = turkeyHero.x + FARMER_PURSUER_TUNING.maxLeadAheadPx;
    }

    // Handle Herb-Butter Smoke Baster blindness!
    if (this.smokeBlindTimer > 0) {
      this.smokeBlindTimer = Math.max(0, this.smokeBlindTimer - dtSeconds);
      this.facingAngle += Math.sin(this.ladleDripPhase * 3) * 3.5 * dtSeconds;
      this.vx *= 0.86;
      this.vy *= 0.86;
      this.x += this.vx * dtSeconds;
      this.y += this.vy * dtSeconds;
      return;
    }

    // Handle gravy/butter slip stun!
    if (this.slipStunTimer > 0) {
      this.slipStunTimer = Math.max(0, this.slipStunTimer - dtSeconds);
      this.vx *= 0.88;
      this.vy *= 0.88;
      this.x += this.vx * dtSeconds;
      this.y += this.vy * dtSeconds;
      return;
    }

    // Check if Farmer steps into a fresh gravy puddle while sprinting!
    if (this.state === 'sighted' || this.state === 'cornering' || this.lungeTimer > 0) {
      for (let i = 0; i < stageWorld.surfaceZones.length; i++) {
        const zone = stageWorld.surfaceZones[i];
        if (zone.kind === 'gravy' && (!zone.farmerSlipCooldown || zone.farmerSlipCooldown <= 0)) {
          const nx = (this.x - zone.x) / (zone.radiusX * 0.84);
          const ny = (this.y - zone.y) / (zone.radiusY * 0.84);
          if (nx * nx + ny * ny <= 1) {
            zone.farmerSlipCooldown = 6.5;
            const bonusStun = turkeyHero.modifiers ? turkeyHero.modifiers.farmerGravyStunBonusSec || 0 : 0;
            this.slipStunTimer = FARMER_PURSUER_TUNING.gravySlipStunSec + bonusStun;
            this.lungeTimer = 0;
            this.lungeWindupTimer = 0;
            this.emitComicSpeechBark('slipped', true);
            if (typeof callbacks.onFarmerSlippedInGravy === 'function') {
              callbacks.onFarmerSlippedInGravy(this.x, this.y);
            }
            return;
          }
        }
      }
    }

    for (let i = 0; i < stageWorld.surfaceZones.length; i++) {
      if (stageWorld.surfaceZones[i].farmerSlipCooldown > 0) {
        stageWorld.surfaceZones[i].farmerSlipCooldown -= dtSeconds;
      }
    }

    // Handle Gobble Decoy lure override!
    if (this.luredByDecoyTimer > 0) {
      this.luredByDecoyTimer = Math.max(0, this.luredByDecoyTimer - dtSeconds);
      this.equippedTool = 'catcher_net';
      const toDecoy = normalizeVector2D(this.decoyTargetX - this.x, this.decoyTargetY - this.y);
      const distDecoy = distanceBetweenPoints(this.x, this.y, this.decoyTargetX, this.decoyTargetY);
      if (distDecoy > 26) {
        const lureSpeed = FARMER_PURSUER_TUNING.suspiciousSpeedPxPerSec * 1.05;
        this.vx = toDecoy.x * lureSpeed;
        this.vy = toDecoy.y * lureSpeed;
        this.facingAngle = rotateAngleToward(this.facingAngle, Math.atan2(toDecoy.y, toDecoy.x), 11 * dtSeconds);
      } else {
        this.vx *= 0.72;
        this.vy *= 0.72;
        this.netSwingAngle += dtSeconds * 12;
      }
      this.x += this.vx * dtSeconds;
      this.y += this.vy * dtSeconds;
      this.stridePhase += (Math.hypot(this.vx, this.vy) / 135) * dtSeconds * 8.5;
      return;
    }

    // Vision & Footprint perception
    const seesTurkey = this.evaluateVisionConeDetection(turkeyHero, stageWorld);
    this.sightConeLocked = Boolean(seesTurkey);
    if (seesTurkey) {
      const wasCalm = this.state === 'patrol' || this.state === 'suspicious';
      this.alertMeter = 100;
      this.memoryTimer = FARMER_PURSUER_TUNING.sightedMemorySec;
      this.investigateTargetX = turkeyHero.x;
      this.investigateTargetY = turkeyHero.y;

      const distToHero = distanceBetweenPoints(this.x, this.y, turkeyHero.x, turkeyHero.y);
      if (distToHero < 225) {
        this.transitionFarmerPursuitState('cornering');
        this.trySlamAheadCorneringGate(turkeyHero, stageWorld, callbacks);
      } else {
        this.transitionFarmerPursuitState('sighted');
      }

      if (wasCalm && typeof callbacks.onFarmerSightedTurkey === 'function') {
        callbacks.onFarmerSightedTurkey(this.x, this.y);
      }

      // Blow brass dog whistle to summon Biscuit the Coonhound in Acts II-IV!
      if (
        stageWorld.stageConfig.allowsHound &&
        this.houndWhistleCooldown <= 0 &&
        typeof callbacks.onSummonFarmHound === 'function'
      ) {
        const summoned = callbacks.onSummonFarmHound(this.x, this.y);
        if (summoned) {
          this.houndWhistleCooldown = FARMER_PURSUER_TUNING.houndWhistleCooldownSec;
          this.emitComicSpeechBark('houndSummon', true);
        }
      }
    } else {
      this.inspectFreshTurkeyFootprints(turkeyHero);

      if (this.state === 'sighted' || this.state === 'cornering') {
        this.memoryTimer -= dtSeconds * (turkeyHero.isHiddenInCover ? 1.9 : 1.0) * suspicionDecayMultiplier;
        if (this.memoryTimer <= 0) {
          this.transitionFarmerPursuitState('suspicious');
          this.stateTimer = FARMER_PURSUER_TUNING.suspiciousDecaySec;
          this.alertMeter = 62;
        }
      } else if (this.state === 'suspicious') {
        this.stateTimer -= dtSeconds * suspicionDecayMultiplier;
        this.alertMeter = Math.max(15, this.alertMeter - 18 * dtSeconds * suspicionDecayMultiplier);
        if (this.stateTimer <= 0) {
          this.transitionFarmerPursuitState('patrol');
          this.alertMeter = 0;
        }
      } else {
        this.alertMeter = Math.max(0, this.alertMeter - 20 * dtSeconds);
      }
    }

    // Handle active Catcher-Net Lunge Windup & Burst
    if (this.lungeWindupTimer > 0) {
      this.lungeWindupTimer -= dtSeconds;
      this.vx *= 0.75;
      this.vy *= 0.75;
      if (this.lungeWindupTimer <= 0) {
        this.lungeTimer = FARMER_PURSUER_TUNING.lungeDurationSec;
        if (typeof callbacks.onFarmerNetLunge === 'function') {
          callbacks.onFarmerNetLunge(this.x, this.y, this.lungeDirX, this.lungeDirY);
        }
      }
      return;
    }

    if (this.lungeTimer > 0) {
      const prevLunge = this.lungeTimer;
      this.lungeTimer = Math.max(0, this.lungeTimer - dtSeconds);
      this.equippedTool = 'catcher_net';
      this.vx = this.lungeDirX * FARMER_PURSUER_TUNING.lungeBurstSpeedPxPerSec * this.aggressionScale;
      this.vy = this.lungeDirY * FARMER_PURSUER_TUNING.lungeBurstSpeedPxPerSec * this.aggressionScale;
      this.netSwingAngle += dtSeconds * 16;
      if (prevLunge > 0 && this.lungeTimer <= 0) {
        this.lungesEvadedCount += 1;
        if (typeof callbacks.onFarmerLungeEvaded === 'function') {
          callbacks.onFarmerLungeEvaded(this.x, this.y);
        }
      }
    } else {
      let desiredX = this.x;
      let desiredY = this.y;
      let moveSpeed = FARMER_PURSUER_TUNING.patrolSpeedPxPerSec * this.aggressionScale;

      if (this.state === 'patrol') {
        this.equippedTool = 'basting_ladle';
        this.patrolWavePhase += dtSeconds * 1.45;
        desiredX = Math.max(this.x + 90, turkeyHero.x - 195);
        desiredY = clampScalar(
          430 + Math.sin(this.patrolWavePhase) * 210,
          STORYBOOK_CANVAS_DIMENSIONS.laneTopY + 40,
          STORYBOOK_CANVAS_DIMENSIONS.laneBottomY - 40,
        );
      } else if (this.state === 'suspicious') {
        this.equippedTool = 'basting_ladle';
        moveSpeed = FARMER_PURSUER_TUNING.suspiciousSpeedPxPerSec * this.aggressionScale;
        desiredX = this.investigateTargetX;
        desiredY = this.investigateTargetY;
        if (distanceBetweenPoints(this.x, this.y, desiredX, desiredY) < 28) {
          this.facingAngle += dtSeconds * 2.8;
        }
      } else if (this.state === 'sighted') {
        this.equippedTool = this.knifeWindupVisualTimer > 0 ? 'carving_knife' : 'catcher_net';
        moveSpeed = FARMER_PURSUER_TUNING.sightedSpeedPxPerSec * this.aggressionScale;
        desiredX = seesTurkey ? turkeyHero.x : this.investigateTargetX;
        desiredY = seesTurkey ? turkeyHero.y : this.investigateTargetY;

        const dist = distanceBetweenPoints(this.x, this.y, turkeyHero.x, turkeyHero.y);
        if (seesTurkey && dist > 185 && dist < 435 && this.knifeThrowCooldown <= 0) {
          this.knifeThrowCooldown = 3.1 / this.aggressionScale;
          this.knifeWindupVisualTimer = 0.55;
          this.equippedTool = 'carving_knife';
          if (typeof callbacks.onFarmerThrowCarvingKnife === 'function') {
            callbacks.onFarmerThrowCarvingKnife(this.x, this.y, turkeyHero.x, turkeyHero.y);
          }
        }
      } else if (this.state === 'cornering') {
        this.equippedTool = 'catcher_net';
        moveSpeed = FARMER_PURSUER_TUNING.corneringSpeedPxPerSec * this.aggressionScale;
        const intercept = this.computePredictiveCorneringIntercept(turkeyHero, stageWorld);
        desiredX = seesTurkey ? intercept.targetX : this.investigateTargetX;
        desiredY = seesTurkey ? intercept.targetY : this.investigateTargetY;

        const dist = distanceBetweenPoints(this.x, this.y, turkeyHero.x, turkeyHero.y);
        if (seesTurkey && dist < 138 && this.lungeCooldownTimer <= 0) {
          const aim = normalizeVector2D(
            turkeyHero.x + turkeyHero.vx * 0.16 - this.x,
            turkeyHero.y + turkeyHero.vy * 0.16 - this.y,
          );
          this.lungeDirX = aim.length > 0 ? aim.x : 1;
          this.lungeDirY = aim.length > 0 ? aim.y : 0;
          this.facingAngle = Math.atan2(this.lungeDirY, this.lungeDirX);
          this.lungeWindupTimer = 0.27;
          this.lungeCooldownTimer = FARMER_PURSUER_TUNING.lungeCooldownSec;
        }
      }

      const dir = normalizeVector2D(desiredX - this.x, desiredY - this.y);
      if (dir.length > 0.05) {
        let steerX = dir.x;
        let steerY = dir.y;
        const probeX = this.x + dir.x * 44;
        const probeY = this.y + dir.y * 44;
        for (let i = 0; i < stageWorld.obstacles.length; i++) {
          const obs = stageWorld.obstacles[i];
          if (obs.isOpenGate) continue;
          const check = resolveCircleAgainstSolidRect(probeX, probeY, this.radius + 6, obs);
          if (check.collided) {
            steerX += check.normalX * 1.35 - dir.y * 0.55;
            steerY += check.normalY * 1.35 + dir.x * 0.55;
          }
        }
        const steered = normalizeVector2D(steerX, steerY);
        this.vx = steered.x * moveSpeed;
        this.vy = steered.y * moveSpeed;
        this.facingAngle = rotateAngleToward(
          this.facingAngle,
          Math.atan2(steered.y, steered.x),
          9.5 * dtSeconds,
        );
      } else {
        this.vx *= 0.82;
        this.vy *= 0.82;
      }
    }

    this.x += this.vx * dtSeconds;
    this.y += this.vy * dtSeconds;

    this.x = clampScalar(this.x, 24, stageWorld.worldWidthPx - 36);
    this.y = clampScalar(
      this.y,
      STORYBOOK_CANVAS_DIMENSIONS.laneTopY + 10,
      STORYBOOK_CANVAS_DIMENSIONS.laneBottomY - 10,
    );

    for (let i = 0; i < stageWorld.obstacles.length; i++) {
      const obs = stageWorld.obstacles[i];
      if (obs.isOpenGate) continue;
      const resolved = resolveCircleAgainstSolidRect(this.x, this.y, this.radius, obs);
      if (resolved.collided) {
        this.x = resolved.x;
        this.y = resolved.y;
      }
    }

    const speed = Math.hypot(this.vx, this.vy);
    if (speed > 18) {
      this.stridePhase += (speed / 135) * dtSeconds * 8.5;
    }

    // Check direct capture / swipe hit on Turkey Hero
    if (!turkeyHero.isHiddenInCover && !turkeyHero.canAvoidLowHazard()) {
      const catchDistance =
        FARMER_PURSUER_TUNING.catchReachPx + (this.lungeTimer > 0 ? 14 : 0);
      const distToTurkey = distanceBetweenPoints(this.x, this.y, turkeyHero.x, turkeyHero.y);
      if (distToTurkey <= catchDistance) {
        const knockDir = normalizeVector2D(turkeyHero.x - this.x, turkeyHero.y - this.y);
        if (typeof callbacks.onFarmerGrabbedTurkey === 'function') {
          callbacks.onFarmerGrabbedTurkey(
            knockDir.length > 0 ? knockDir.x : 1,
            knockDir.length > 0 ? knockDir.y : 0,
          );
        }
        this.lungeTimer = 0;
        this.lungeCooldownTimer = 1.65;
      }
    }
  }
}
