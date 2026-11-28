// ============================================================================
// Gobble Break: The Great Thanksgiving Escape
// Module 15 — Fixed-Timestep 60Hz Campaign Engine, Close-Shave Slow-Mo & Loop
// Orchestrates Title -> 4-Act Escape / Daily Seed -> Pause -> Escaped / Caught
// ============================================================================

import { PluckyTurkeyHero } from './entities/turkey-hero.js';
import { FarmerBarnabyPursuerAI } from './entities/farmer-pursuer-ai.js';
import { BiscuitFarmHoundAI } from './entities/biscuit-farm-hound.js';
import { ThanksgivingHazardDirector } from './hazards/roasting-oven-and-knives.js';
import { buildActStageWorld } from './world/stages-farmyard-to-kitchen.js';
import { HarvestPickupsAndCoverManager } from './world/pickups-and-cover-spots.js';
import {
  STORYBOOK_CANVAS_DIMENSIONS,
  SCORING_REWARDS_TABLE,
  TURKEY_HERO_BASE_TUNING,
} from './config/campaign-balance.js';
import {
  DeterministicMulberryRng,
  computeUtcDailySeedPack,
  clampScalar,
  distanceBetweenPoints,
} from './core/seeded-random-and-math.js';
import { FeatherUpgradesAndFeatsManager } from './progression/feather-upgrades-and-feats.js';
import { KeyboardAndPointerControls } from './input/keyboard-and-pointer-controls.js';
import { StorybookHudAndScreensController } from './ui/hud-menus-and-screens.js';
import { OfflineThanksgivingSoundSynth } from './audio/thanksgiving-sound-synth.js';
import {
  resolveRequestedSceneTokenFromUrl,
  applyLiveEngineScenePreset,
} from './scenes/debug-and-shot-presets.js';
import { FeatherParticlesAndLightingSystem } from './rendering/feather-particles-and-lighting.js';
import { AutumnStorybookCanvasRenderer } from './rendering/storybook-canvas-renderer.js';

export class GobbleBreakCampaignGame {
  constructor(canvasElement) {
    this.canvas = canvasElement;
    this.baseSeed = 20261128;
    this.rng = new DeterministicMulberryRng(this.baseSeed);

    this.progression = new FeatherUpgradesAndFeatsManager();
    this.soundSynth = new OfflineThanksgivingSoundSynth();
    this.controls = new KeyboardAndPointerControls(canvasElement);
    this.renderer = new AutumnStorybookCanvasRenderer(canvasElement);
    this.vfxSystem = new FeatherParticlesAndLightingSystem(this.rng);
    this.pickupsManager = new HarvestPickupsAndCoverManager();

    this.turkeyHero = new PluckyTurkeyHero(this.progression.computeHeroUpgradeModifiers());
    this.farmerPursuer = new FarmerBarnabyPursuerAI(this.rng);
    this.farmHound = new BiscuitFarmHoundAI(this.rng);
    this.hazardDirector = new ThanksgivingHazardDirector(this.rng);

    this.controls.onFirstUserGesture = () => {
      this.soundSynth.ensureAudioUnlocked();
    };

    this.ui = new StorybookHudAndScreensController(this.progression, {
      onStartCampaignFromAct: (actNumber) => this.startNewEscapeCampaign(actNumber, false),
      onStartDailySeedRun: () => this.startDailySeedEscapeRun(),
      onToggleSoundMute: () => {
        const muted = this.soundSynth.toggleMuteState();
        this.ui.syncSoundMuteIndicators(muted);
      },
      onTogglePause: () => this.togglePauseState(),
      onResumeGame: () => this.resumeFromPause(),
      onRestartCurrentAct: () => this.restartCurrentActFromPause(),
      onRestartCurrentRun: () => {
        if (this.isDailySeedRun) {
          this.startDailySeedEscapeRun();
        } else {
          this.startNewEscapeCampaign(this.startingActNumber || 1, false);
        }
      },
      onReturnToTitle: () => this.enterTitleScreenMode(),
      onUpgradePurchased: () => {
        this.soundSynth.playHarvestPickupChime(true);
        const mods = this.progression.computeHeroUpgradeModifiers();
        this.turkeyHero.applyUpgradeModifiers(mods);
        this.turkeyHero.hasCastIronTailShield = Boolean(mods.grantsCastIronTailShield);
      },
    });

    this.mode = 'title';
    this.isDailySeedRun = false;
    this.dailyDateKey = null;
    this.dailySeedCode = null;
    this.startingActNumber = 1;
    this.currentActNumber = 1;
    this.stageWorld = buildActStageWorld(1, this.baseSeed);
    this.cameraZoom = STORYBOOK_CANVAS_DIMENSIONS.defaultCameraZoom || 1.72;
    this.cameraFocusX = 420;
    this.cameraFocusY = 432;
    this.cameraScrollX = 0;
    this.elapsedSeconds = 0;
    this.accumulatorSeconds = 0;
    this.closeShaveSlowMoRealTimer = 0;
    this.lastRafTimestampMs = 0;

    this.resetRunTelemetry();

    window.addEventListener('hashchange', () => {
      const parsed = resolveRequestedSceneTokenFromUrl();
      if (parsed.token) {
        applyLiveEngineScenePreset(this, parsed.token, parsed);
      }
    });

    const initialScene = resolveRequestedSceneTokenFromUrl();
    applyLiveEngineScenePreset(this, initialScene.token || 'title', initialScene);
  }

  resetRunTelemetry() {
    this.score = 0;
    this.farthestStagePixels = 0;
    this.completedActsDistanceMeters = 0;
    this.clearedActsSet = new Set();
    this.actEntrySnapshot = null;
    this.comboMultiplier = 1.0;
    this.comboDecayTimer = 0;
    this.cornCollectedThisRun = 0;
    this.acornsCollectedThisRun = 0;
    this.closeCallGrazes = 0;
    this.closeShaveStreak = 0;
    this.farmerTrips = 0;
    this.decoysUsedCount = 0;
    this.decoysLuredCount = 0;
    this.gatesOutsmartedCount = 0;
    this.smokeBlindsCount = 0;
    this.shieldBlocksCount = 0;
    this.coverSpotsUsedCount = 0;
    this.hitsTaken = 0;
    this.actsCleared = 0;
    this.lastHitCause = 'Farmer Catcher Net';
    this.closeShaveSlowMoRealTimer = 0;
    this.hazardDirector.dodgedHazardCount = 0;
  }

  captureCurrentActEntrySnapshot() {
    this.actEntrySnapshot = {
      actNumber: this.currentActNumber,
      score: this.score,
      completedActsDistanceMeters: this.completedActsDistanceMeters,
      clearedActs: Array.from(this.clearedActsSet),
      cornCollectedThisRun: this.cornCollectedThisRun,
      acornsCollectedThisRun: this.acornsCollectedThisRun,
      closeCallGrazes: this.closeCallGrazes,
      farmerTrips: this.farmerTrips,
      decoysUsedCount: this.decoysUsedCount,
      decoysLuredCount: this.decoysLuredCount,
      gatesOutsmartedCount: this.gatesOutsmartedCount,
      smokeBlindsCount: this.smokeBlindsCount,
      shieldBlocksCount: this.shieldBlocksCount,
      coverSpotsUsedCount: this.coverSpotsUsedCount,
      hitsTaken: this.hitsTaken,
      actsCleared: this.actsCleared,
      dodgedHazardCount: this.hazardDirector.dodgedHazardCount,
      lives: this.turkeyHero.lives,
      hasCranberryShield: this.turkeyHero.hasCranberryShield,
      pardonRevivesRemaining: this.turkeyHero.pardonRevivesRemaining,
    };
  }

  restartCurrentActFromPause() {
    this.controls.clearTransientActionBuffers();
    this.closeShaveSlowMoRealTimer = 0;
    this.turkeyHero.applyUpgradeModifiers(this.progression.computeHeroUpgradeModifiers());

    if (this.actEntrySnapshot && this.actEntrySnapshot.actNumber === this.currentActNumber) {
      const snap = this.actEntrySnapshot;
      this.score = snap.score;
      this.completedActsDistanceMeters = snap.completedActsDistanceMeters;
      this.clearedActsSet = new Set(snap.clearedActs);
      this.cornCollectedThisRun = snap.cornCollectedThisRun;
      this.acornsCollectedThisRun = snap.acornsCollectedThisRun;
      this.closeCallGrazes = snap.closeCallGrazes;
      this.closeShaveStreak = 0;
      this.comboMultiplier = 1.0;
      this.comboDecayTimer = 0;
      this.farmerTrips = snap.farmerTrips;
      this.decoysUsedCount = snap.decoysUsedCount;
      this.decoysLuredCount = snap.decoysLuredCount;
      this.gatesOutsmartedCount = snap.gatesOutsmartedCount;
      this.smokeBlindsCount = snap.smokeBlindsCount;
      this.shieldBlocksCount = snap.shieldBlocksCount;
      this.coverSpotsUsedCount = snap.coverSpotsUsedCount;
      this.hitsTaken = snap.hitsTaken;
      this.actsCleared = snap.actsCleared;
      this.hazardDirector.dodgedHazardCount = snap.dodgedHazardCount;
      this.turkeyHero.lives = Math.max(1, snap.lives);
      this.turkeyHero.hasCranberryShield = snap.hasCranberryShield;
      this.turkeyHero.pardonRevivesRemaining = snap.pardonRevivesRemaining;
      this.loadActStage(this.currentActNumber, false);
    } else {
      this.startNewEscapeCampaign(this.currentActNumber || 1, this.isDailySeedRun, this.activeCampaignSeed);
      return;
    }

    this.mode = 'playing';
    this.ui.setScreenVisibilityByMode('playing', this.stageWorld.stageConfig);
    this.turkeyHero.emitHeroComicBark('startRun', this.rng, true);
  }

  enterTitleScreenMode() {
    this.mode = 'title';
    this.closeShaveSlowMoRealTimer = 0;
    const mods = this.progression.computeHeroUpgradeModifiers();
    this.turkeyHero.applyUpgradeModifiers(mods);
    this.turkeyHero.hasCastIronTailShield = Boolean(mods.grantsCastIronTailShield);
    this.ui.setScreenVisibilityByMode('title');
  }

  startDailySeedEscapeRun() {
    const dailyPack = computeUtcDailySeedPack();
    this.isDailySeedRun = true;
    this.dailyDateKey = dailyPack.dateKey;
    this.dailySeedCode = dailyPack.code;
    this.startNewEscapeCampaign(1, true, dailyPack.seed);
  }

  startNewEscapeCampaign(startActNumber = 1, isDaily = false, explicitSeed = null) {
    this.controls.clearTransientActionBuffers();
    this.startingActNumber = clampScalar(startActNumber | 0, 1, 4);
    this.isDailySeedRun = Boolean(isDaily);
    if (!this.isDailySeedRun) {
      this.dailyDateKey = null;
      this.dailySeedCode = null;
    }

    const activeRunSeed =
      explicitSeed !== null && explicitSeed !== undefined
        ? explicitSeed >>> 0
        : (this.baseSeed + ((Date.now() & 0xffff) >>> 0)) >>> 0;

    this.activeCampaignSeed = activeRunSeed;
    this.rng.reseed(activeRunSeed);
    this.turkeyHero.applyUpgradeModifiers(this.progression.computeHeroUpgradeModifiers());
    this.resetRunTelemetry();
    this.loadActStage(this.startingActNumber, true);
    this.mode = 'playing';
    this.ui.setScreenVisibilityByMode('playing', this.stageWorld.stageConfig);
    this.turkeyHero.emitHeroComicBark('startRun', this.rng, true);
    this.soundSynth.playExpressiveTurkeyGobbleCall('startled');
  }

  loadActStage(actNumber, isFreshCampaignStart = false, clearBonusLabel = '') {
    this.currentActNumber = actNumber;
    const stageSeed = ((this.activeCampaignSeed || this.baseSeed) + actNumber * 131) >>> 0;
    this.stageWorld = buildActStageWorld(actNumber, stageSeed);
    const cfg = this.stageWorld.stageConfig;

    this.turkeyHero.resetForStage(
      this.stageWorld.heroSpawn.x,
      this.stageWorld.heroSpawn.y,
      isFreshCampaignStart,
    );
    this.farmerPursuer.resetForStage(
      this.stageWorld.farmerSpawn.x,
      this.stageWorld.farmerSpawn.y,
      cfg.farmerAggressionScale,
    );
    this.farmHound.resetForStage();
    this.pickupsManager.resetForStage();
    this.hazardDirector.resetForStage(cfg);
    this.vfxSystem.clearStageTransientEffects();

    this.farthestStagePixels = 0;
    this.cameraZoom = STORYBOOK_CANVAS_DIMENSIONS.defaultCameraZoom || 1.72;
    this.cameraFocusX = clampScalar(
      this.turkeyHero.x + 18,
      360,
      Math.max(360, this.stageWorld.worldWidthPx - 360),
    );
    this.cameraFocusY = clampScalar(
      this.turkeyHero.y,
      STORYBOOK_CANVAS_DIMENSIONS.laneTopY + 132,
      STORYBOOK_CANVAS_DIMENSIONS.laneBottomY - 132,
    );
    this.cameraScrollX = Math.max(
      0,
      this.cameraFocusX - (STORYBOOK_CANVAS_DIMENSIONS.anchorScreenX || 640) / this.cameraZoom,
    );
    this.captureCurrentActEntrySnapshot();
    this.ui.triggerStageIntroBanner(cfg, clearBonusLabel);
  }

  togglePauseState() {
    if (this.mode === 'playing') {
      this.mode = 'paused';
      this.ui.setScreenVisibilityByMode('paused', this.stageWorld.stageConfig);
    } else if (this.mode === 'paused') {
      this.resumeFromPause();
    }
  }

  resumeFromPause() {
    if (this.mode === 'paused') {
      this.mode = 'playing';
      this.ui.setScreenVisibilityByMode('playing', this.stageWorld.stageConfig);
    }
  }

  awardPointsWithCombo(basePoints, bumpCombo = false) {
    if (bumpCombo) {
      this.comboMultiplier = Math.min(
        SCORING_REWARDS_TABLE.comboMaxMultiplier,
        this.comboMultiplier + SCORING_REWARDS_TABLE.comboIncrementPerEvent,
      );
      this.comboDecayTimer = SCORING_REWARDS_TABLE.comboDecaySeconds;
    }
    this.score += basePoints * this.comboMultiplier;
  }

  concludeRunWithOutcome(escaped) {
    this.closeShaveSlowMoRealTimer = 0;
    const stageCfg = this.stageWorld.stageConfig;

    if (escaped) {
      if (!this.clearedActsSet.has(this.currentActNumber)) {
        this.clearedActsSet.add(this.currentActNumber);
        this.completedActsDistanceMeters += stageCfg.lengthMeters;
      }
      this.actsCleared = Math.max(this.actsCleared, this.clearedActsSet.size);
      this.score += this.turkeyHero.lives * SCORING_REWARDS_TABLE.remainingLifeBonus;
      this.soundSynth.playExpressiveTurkeyGobbleCall('triumphant');
      this.vfxSystem.emitBurstingPlumageFeathers(this.turkeyHero.x, this.turkeyHero.y, 28, 1.35);
    } else {
      this.soundSynth.playExpressiveTurkeyGobbleCall('hurt');
    }

    this.mode = escaped ? 'escaped' : 'caught';
    const currentStageMeters = Math.min(
      stageCfg.lengthMeters,
      Math.max(0, (this.turkeyHero.x - this.stageWorld.heroSpawn.x) / STORYBOOK_CANVAS_DIMENSIONS.pixelsPerMeter),
    );
    const totalDistanceMeters = escaped
      ? this.completedActsDistanceMeters
      : this.completedActsDistanceMeters + currentStageMeters;

    const clearedActsArray = Array.from(this.clearedActsSet).sort((a, b) => a - b);

    // Ensure all 4 tactical HUD edges reflect final escaped/caught telemetry cleanly!
    this.ui.syncTopHarvestHudTelemetry(
      this.buildLiveHudTelemetryPayload(escaped ? stageCfg.lengthMeters : currentStageMeters, escaped),
    );

    const summary = {
      escaped,
      isDailySeedRun: this.isDailySeedRun,
      dailyDateKey: this.dailyDateKey,
      dailySeedCode: this.dailySeedCode,
      breedName: this.progression.getActiveTurkeyBreed().name,
      finalScore: this.score,
      distanceMeters: totalDistanceMeters,
      startingActNumber: this.startingActNumber || 1,
      actReached: this.currentActNumber,
      actsCleared: clearedActsArray.length,
      clearedActs: clearedActsArray,
      stageTitle: stageCfg.title,
      stageShortTitle: stageCfg.shortTitle,
      hazardsDodged: this.hazardDirector.dodgedHazardCount,
      closeCallGrazes: this.closeCallGrazes,
      farmerTrips: this.farmerTrips,
      cornCollected: this.cornCollectedThisRun,
      acornsCollected: this.acornsCollectedThisRun,
      decoysUsed: this.decoysUsedCount,
      decoysLuredCount: this.decoysLuredCount,
      gatesOutsmarted: this.gatesOutsmartedCount,
      smokeBlindsCount: this.smokeBlindsCount,
      shieldBlocksCount: this.shieldBlocksCount,
      coverSpotsUsedCount: this.coverSpotsUsedCount,
      hitsTaken: this.hitsTaken,
      lastHitCause: this.lastHitCause,
    };

    const evaluation = this.progression.recordCompletedRunAndEvaluateFeats(summary);
    this.ui.presentEscapedOrCaughtEndModal(summary, evaluation);
    this.ui.setScreenVisibilityByMode(this.mode, stageCfg);
  }

  stepFixedSimulationTick(dtSeconds) {
    this.elapsedSeconds += dtSeconds;
    this.controls.stepInputBuffers(dtSeconds);

    // Handle internal testing / debug scene hotkeys (F1..F9 / Alt+1..4)
    const debugPreset = this.controls.consumeDebugScenePreset();
    if (debugPreset) {
      applyLiveEngineScenePreset(this, debugPreset, {});
      return;
    }

    if (this.controls.consumeMuteToggle()) {
      const muted = this.soundSynth.toggleMuteState();
      this.ui.syncSoundMuteIndicators(muted);
    }

    if (this.mode === 'title') {
      const modalOpen = this.ui.isAnySubModalOpen();

      if (modalOpen) {
        this.controls.consumeBufferedFlutterJump();
        this.controls.consumeQuickRestart();
        if (this.controls.consumePauseToggle()) {
          this.ui.closeAllSubModals();
        }
        this.vfxSystem.updateParticlesAndCameraShake(dtSeconds);
        return;
      }

      if (this.controls.consumeBufferedFlutterJump()) {
        this.startNewEscapeCampaign(1, false);
        return;
      }
      this.vfxSystem.updateParticlesAndCameraShake(dtSeconds);
      return;
    }

    if (this.mode === 'caught' || this.mode === 'escaped') {
      if (this.ui.isAnySubModalOpen()) {
        this.controls.consumeBufferedFlutterJump();
        this.controls.consumeQuickRestart();
        if (this.controls.consumePauseToggle()) {
          this.ui.closeAllSubModals();
        }
        this.vfxSystem.updateParticlesAndCameraShake(dtSeconds);
        return;
      }

      if (this.controls.consumeBufferedFlutterJump() || this.controls.consumeQuickRestart()) {
        if (this.isDailySeedRun) {
          this.startDailySeedEscapeRun();
        } else {
          this.startNewEscapeCampaign(this.startingActNumber, false);
        }
        return;
      }
      if (this.controls.consumePauseToggle()) {
        this.enterTitleScreenMode();
        return;
      }
      this.vfxSystem.updateParticlesAndCameraShake(dtSeconds);
      return;
    }

    if (this.controls.consumePauseToggle()) {
      this.togglePauseState();
      return;
    }

    if (this.mode === 'paused') {
      if (this.controls.consumeQuickRestart()) {
        this.startNewEscapeCampaign(this.startingActNumber, this.isDailySeedRun, this.activeCampaignSeed);
      }
      return;
    }

    if (this.controls.consumeQuickRestart()) {
      if (this.isDailySeedRun) {
        this.startDailySeedEscapeRun();
      } else {
        this.startNewEscapeCampaign(this.startingActNumber, false);
      }
      return;
    }

    // --- ACTIVE GAMEPLAY SIMULATION ---
    if (this.comboDecayTimer > 0) {
      this.comboDecayTimer -= dtSeconds;
      if (this.comboDecayTimer <= 0) {
        this.comboMultiplier = 1.0;
        this.closeShaveStreak = 0;
      }
    }

    const moveInput = this.controls.sampleEightWayMovementVector();
    const worldPointer = this.controls.computeWorldPointerPosition(
      this.cameraFocusX,
      this.cameraFocusY,
      this.cameraZoom,
    );

    // 1. Flutter Jump / Double Wing Flutter (Space / K)
    if (this.controls.consumeBufferedFlutterJump()) {
      const jumpRes = this.turkeyHero.triggerFlutterJumpOverHazard();
      if (jumpRes.jumped) {
        this.soundSynth.playFlutterJumpWingWhoosh(jumpRes.isDoubleFlutter);
        this.vfxSystem.emitBurstingPlumageFeathers(
          this.turkeyHero.x,
          this.turkeyHero.y,
          jumpRes.isDoubleFlutter ? 10 : 6,
          jumpRes.isDoubleFlutter ? 0.95 : 0.7,
        );
        if (jumpRes.isDoubleFlutter) {
          this.vfxSystem.spawnFloatingScorePopup(this.turkeyHero.x, this.turkeyHero.y, 'DOUBLE FLUTTER!', '#fef08a');
        }
      }
    }

    // 2. Feather Dash / Smoke Baster Dash (Shift / Left-Click)
    const dashRequest = this.controls.consumeBufferedFeatherDash();
    if (dashRequest.triggered) {
      const dashRes = this.turkeyHero.triggerInvulnerableFeatherDash(
        moveInput,
        worldPointer,
        dashRequest.preferPointer,
      );
      if (dashRes.dashed) {
        this.soundSynth.playFeatherDashBurst();
        this.vfxSystem.emitBurstingPlumageFeathers(this.turkeyHero.x, this.turkeyHero.y, 12, 1.05);
        if (dashRes.smokeBasterActive) {
          this.soundSynth.playSmokeBasterHiss();
          this.pickupsManager.spawnHerbButterSmokeCloud(
            dashRes.originX,
            dashRes.originY,
            dashRes.smokeRadiusPx,
            dashRes.smokeBlindSeconds,
          );
        }
      }
    }

    // 3. Tactical Gobble Decoy Toss (Right-Click / Key E / Key Q)
    const decoyRequest = this.controls.consumeBufferedGobbleDecoy();
    if (decoyRequest.triggered) {
      const decoySpec = this.turkeyHero.tryConsumeGobbleDecoyCharge(
        decoyRequest.preferPointer ? worldPointer : null,
        this.stageWorld.worldWidthPx,
      );
      if (decoySpec.thrown) {
        this.decoysUsedCount += 1;
        this.pickupsManager.spawnThrownGobbleDecoy(decoySpec);
        this.soundSynth.playGobbleDecoySqueak();
        this.turkeyHero.emitHeroComicBark('decoyToss', this.rng);
      }
    }

    // 4. Cover Hide Toggle in Soup Pots, Haystacks, Cornrows & Tablecloths (Key C / F)
    if (this.controls.consumeHideInteraction()) {
      const hideRes = this.turkeyHero.tryToggleCoverHiding(this.stageWorld.coverSpots);
      if (hideRes.toggled) {
        this.vfxSystem.emitBurstingPlumageFeathers(this.turkeyHero.x, this.turkeyHero.y, 5, 0.55);
        if (hideRes.hidden) {
          this.turkeyHero.emitHeroComicBark('hiddenPeek', this.rng);
        }
      }
    }

    // 5. Optional Daring Gobble Call Taunt (Key G)
    if (this.controls.consumeGobbleCall()) {
      this.soundSynth.playExpressiveTurkeyGobbleCall('startled');
      this.turkeyHero.beakOpenTimer = 0.4;
      this.vfxSystem.emitAcousticRippleRing(
        this.turkeyHero.x,
        this.turkeyHero.y,
        TURKEY_HERO_BASE_TUNING.gobbleCallNoiseRadiusPx,
        '#fbbf24',
      );
      this.farmerPursuer.registerAcousticNoisePing(
        this.turkeyHero.x,
        this.turkeyHero.y,
        TURKEY_HERO_BASE_TUNING.gobbleCallNoiseRadiusPx,
        35,
      );
    }

    this.turkeyHero.updateEightWayTurkeyMovement(
      dtSeconds,
      moveInput,
      this.controls.isCrouchKeyHeld(),
      worldPointer,
      this.stageWorld,
      this.farmerPursuer,
      {
        onFootstep: (fx, fy, noiseRadius) => {
          this.soundSynth.playSoftFootstepTap();
          this.farmerPursuer.registerAcousticNoisePing(fx, fy, noiseRadius, 12);
        },
        onButterSplash: (bx, by) => {
          this.vfxSystem.emitButterSplashDroplets(bx, by);
        },
        onEnteredCoverSpot: () => {
          this.turkeyHero.emitHeroComicBark('hiddenPeek', this.rng);
        },
        onGateOutsmarted: (gateObs) => {
          this.gatesOutsmartedCount += 1;
          this.awardPointsWithCombo(260, true);
          this.vfxSystem.spawnFloatingScorePopup(gateObs.x, gateObs.y, 'GATE VAULTED! +260', '#fde047');
        },
      },
    );

    // Distance progression points
    const progressPx = Math.max(0, this.turkeyHero.x - this.stageWorld.heroSpawn.x);
    if (progressPx > this.farthestStagePixels) {
      const gainedMeters = (progressPx - this.farthestStagePixels) / STORYBOOK_CANVAS_DIMENSIONS.pixelsPerMeter;
      this.farthestStagePixels = progressPx;
      this.score += gainedMeters * SCORING_REWARDS_TABLE.pointsPerMeter;
    }

    // Smooth 1.72x close-up camera tracking framing Farmer behind, Turkey center & Ovens/Knives ahead!
    const zoom = this.cameraZoom || STORYBOOK_CANVAS_DIMENSIONS.defaultCameraZoom || 1.72;
    const halfWorldViewW = (STORYBOOK_CANVAS_DIMENSIONS.width * 0.5) / zoom;
    const leadOffsetX = clampScalar(this.turkeyHero.vx * 0.08 + 18, -16, 42);
    const targetFocusX = clampScalar(
      this.turkeyHero.x + leadOffsetX,
      halfWorldViewW,
      Math.max(halfWorldViewW, this.stageWorld.worldWidthPx - halfWorldViewW),
    );
    const targetFocusY = clampScalar(
      this.turkeyHero.y - 8,
      STORYBOOK_CANVAS_DIMENSIONS.laneTopY + 128,
      STORYBOOK_CANVAS_DIMENSIONS.laneBottomY - 128,
    );
    this.cameraFocusX += (targetFocusX - this.cameraFocusX) * Math.min(1, dtSeconds * 8.4);
    this.cameraFocusY += (targetFocusY - this.cameraFocusY) * Math.min(1, dtSeconds * 7.2);
    this.cameraScrollX = Math.max(
      0,
      this.cameraFocusX - (STORYBOOK_CANVAS_DIMENSIONS.anchorScreenX || 640) / zoom,
    );

    const handleHeroDamaged = (causeLabel, pushX, pushY) => {
      const outcome = this.turkeyHero.applyDamageHit(causeLabel, pushX, pushY);
      if (outcome.castIronBlocked) {
        this.shieldBlocksCount += 1;
        this.awardPointsWithCombo(SCORING_REWARDS_TABLE.shieldDeflectScore, true);
        this.soundSynth.playCastIronSkilletClang();
        this.turkeyHero.emitHeroComicBark('shieldClang', this.rng, true);
        this.vfxSystem.emitCloseShaveSlowMoBurst(this.turkeyHero.x, this.turkeyHero.y);
        this.vfxSystem.spawnFloatingScorePopup(
          this.turkeyHero.x,
          this.turkeyHero.y,
          'CAST-IRON SHIELD CLANG! +300',
          '#fde047',
          true,
        );
        this.vfxSystem.triggerDirectionalCameraMicroShake(8, pushX, pushY);
      } else if (outcome.shieldBroken) {
        this.vfxSystem.emitBurstingPlumageFeathers(this.turkeyHero.x, this.turkeyHero.y, 14, 1.1);
        this.vfxSystem.spawnFloatingScorePopup(this.turkeyHero.x, this.turkeyHero.y, 'CRANBERRY SHIELD SAVED YOU!', '#fda4af');
        this.vfxSystem.triggerDirectionalCameraMicroShake(7, pushX, pushY);
        this.soundSynth.playExpressiveTurkeyGobbleCall('startled');
      } else if (outcome.pardonRevived) {
        this.hitsTaken += 1;
        this.vfxSystem.emitBurstingPlumageFeathers(this.turkeyHero.x, this.turkeyHero.y, 26, 1.35);
        this.vfxSystem.emitCloseShaveSlowMoBurst(this.turkeyHero.x, this.turkeyHero.y);
        this.vfxSystem.spawnFloatingScorePopup(
          this.turkeyHero.x,
          this.turkeyHero.y,
          'PRESIDENTIAL PARDON REVIVE!',
          '#fde047',
          true,
        );
        this.soundSynth.playExpressiveTurkeyGobbleCall('triumphant');
        // Knock Farmer back slightly on Pardon shockwave!
        this.farmerPursuer.x = Math.max(40, this.farmerPursuer.x - 120);
      } else if (outcome.damaged) {
        this.hitsTaken += 1;
        this.lastHitCause = causeLabel;
        this.comboMultiplier = 1.0;
        this.closeShaveStreak = 0;
        this.vfxSystem.emitBurstingPlumageFeathers(this.turkeyHero.x, this.turkeyHero.y, 18, 1.25);
        this.vfxSystem.spawnFloatingScorePopup(this.turkeyHero.x, this.turkeyHero.y, `OUCH! ${causeLabel.toUpperCase()}`, '#fca5a5');
        this.vfxSystem.triggerDirectionalCameraMicroShake(11, pushX, pushY);
        this.soundSynth.playExpressiveTurkeyGobbleCall('hurt');
        if (outcome.fatal) {
          this.concludeRunWithOutcome(false);
        }
      }
    };

    // Step Farmer Barnaby 4-state AI + Cornering Gates + Hound Whistle
    const suspicionDecayMult = this.turkeyHero.modifiers.suspicionDecayMultiplier;
    this.farmerPursuer.updateFarmerPursuitStep(
      dtSeconds,
      this.turkeyHero,
      this.stageWorld,
      suspicionDecayMult,
      {
        onFarmerSightedTurkey: () => {
          this.soundSynth.playFarmerSightedAlarmHorn();
          this.turkeyHero.triggerStartledExpression(1.3);
          this.turkeyHero.emitHeroComicBark('spotted', this.rng);
        },
        onSummonFarmHound: (fx, fy) => {
          const ok = this.farmHound.summonHoundNearFarmer(fx, fy);
          if (ok) {
            this.soundSynth.playHoundWhistleAndBark();
          }
          return ok;
        },
        onCorneringGateSlammed: (gx, gy) => {
          this.soundSynth.playCarvingKnifeWhooshAndChop(true);
          this.vfxSystem.triggerDirectionalCameraMicroShake(5, 0, 1);
          this.vfxSystem.spawnFloatingScorePopup(gx, gy - 40, 'GATE SLAMMED! USE DECOY [E]!', '#fca5a5');
        },
        onGateOutsmarted: (gateObs) => {
          this.gatesOutsmartedCount += 1;
          this.awardPointsWithCombo(260, true);
          this.vfxSystem.spawnFloatingScorePopup(gateObs.x, gateObs.y, 'CORNERING FOILED! +260', '#bbf7d0');
        },
        onFarmerNetLunge: (lx, ly, dx, dy) => {
          this.soundSynth.playCarvingKnifeWhooshAndChop(false);
          this.vfxSystem.triggerDirectionalCameraMicroShake(4, dx, dy);
        },
        onFarmerThrowCarvingKnife: (fx, fy, tx, ty) => {
          this.hazardDirector.spawnSpinningCarvingKnife(fx, fy, tx, ty, 1.04);
          this.soundSynth.playCarvingKnifeWhooshAndChop(false);
        },
        onFarmerSlippedInGravy: (gx, gy) => {
          this.farmerTrips += 1;
          this.awardPointsWithCombo(SCORING_REWARDS_TABLE.farmerGravyTripScore, true);
          this.soundSynth.playFarmerGravySlipSlide();
          this.vfxSystem.spawnFloatingScorePopup(gx, gy, 'FARMER SLIPPED IN GRAVY! +420', '#fde047', true);
        },
        onFarmerGrabbedTurkey: (kx, ky) => {
          handleHeroDamaged('Farmer Catcher Net', kx, ky);
        },
      },
    );

    if (this.mode !== 'playing') return;

    // Step Biscuit the Coonhound
    this.farmHound.updateFarmHoundStep(
      dtSeconds,
      this.turkeyHero,
      this.stageWorld,
      this.pickupsManager.activeGobbleDecoys,
      {
        onHoundDistractedByDecoy: (hx, hy) => {
          this.decoysLuredCount += 1;
          this.awardPointsWithCombo(SCORING_REWARDS_TABLE.houndDistractScore, true);
          this.vfxSystem.spawnFloatingScorePopup(hx, hy, 'HOUND BAITED! +310', '#7dd3fc');
        },
        onHoundBarkedTurkeyLocation: (tx, ty) => {
          this.soundSynth.playHoundWhistleAndBark();
          this.farmerPursuer.registerAcousticNoisePing(tx, ty, 380, 40);
        },
        onHoundNippedTurkey: (px, py) => {
          handleHeroDamaged('Biscuit Farm Hound', px, py);
        },
      },
    );

    if (this.mode !== 'playing') return;

    // Step 425°F Roasting Ovens, Spinning & Aerial Carving Knives, Cleavers & Traps
    this.hazardDirector.updateAllStageHazards(
      dtSeconds,
      this.stageWorld,
      this.turkeyHero,
      this.cameraScrollX,
      {
        onOvenBlastRoar: (mx, my, ang) => {
          this.soundSynth.playRoastingOvenFlameRoar();
          this.vfxSystem.emitRoastingOvenEmbersAndSmoke(mx, my, ang, 10);
        },
        onCleaverSlamChop: () => {
          this.soundSynth.playCarvingKnifeWhooshAndChop(true);
          this.vfxSystem.triggerDirectionalCameraMicroShake(3.5, 0, 1);
        },
        onKnifeWhooshSpawned: () => {
          this.soundSynth.playCarvingKnifeWhooshAndChop(false);
        },
        onHeroHitByHazard: (label, px, py) => {
          handleHeroDamaged(label, px, py);
        },
        onHeroCloseCallGraze: (gx, gy) => {
          // CLOSE SHAVE! 80ms Slow-Motion + +250 Score + 100% Flutter Stamina Refill!
          this.closeCallGrazes += 1;
          this.closeShaveStreak += 1;
          this.closeShaveSlowMoRealTimer = TURKEY_HERO_BASE_TUNING.closeShaveSlowMoDurationSec;
          this.turkeyHero.refillFullFlutterStaminaFromCloseShave();

          const bonusShaveCorn = this.turkeyHero.modifiers.closeShaveBonusCorn || 0;
          if (bonusShaveCorn > 0) {
            this.cornCollectedThisRun += bonusShaveCorn;
          }

          this.awardPointsWithCombo(SCORING_REWARDS_TABLE.closeShaveScore, true);
          this.soundSynth.playCloseShaveSlowMoShimmer();
          this.turkeyHero.emitHeroComicBark('closeShave', this.rng);
          this.vfxSystem.emitBurstingPlumageFeathers(gx, gy, 7, 0.85);
          this.vfxSystem.emitCloseShaveSlowMoBurst(gx, gy);

          const streakSuffix = this.closeShaveStreak > 1 ? ` x${this.closeShaveStreak}` : '';
          this.vfxSystem.spawnFloatingScorePopup(
            gx,
            gy - (this.turkeyHero.jumpHeightZ || 0) - 34,
            `CLOSE SHAVE!${streakSuffix} +250`,
            '#fde047',
            true,
          );
        },
      },
    );

    if (this.mode !== 'playing') return;

    // Step Corn, Golden Acorns, Thrown Gobble Decoys, Smoke Clouds & Cover Spots
    this.pickupsManager.updatePickupsDecoysAndCoverSpots(
      dtSeconds,
      this.stageWorld,
      this.turkeyHero,
      this.farmerPursuer,
      {
        onUniqueCoverVisited: () => {
          this.coverSpotsUsedCount += 1;
        },
        onPickupCollected: (item, pts, label) => {
          if (item.kind === 'corn') {
            this.cornCollectedThisRun += 3;
            this.soundSynth.playHarvestPickupChime(false);
          } else if (item.kind === 'golden_acorn' || item.kind === 'golden_plume') {
            this.acornsCollectedThisRun += 1;
            this.cornCollectedThisRun += 12;
            this.soundSynth.playHarvestPickupChime(true);
          } else {
            this.soundSynth.playHarvestPickupChime(false);
          }
          this.awardPointsWithCombo(pts, item.kind === 'golden_acorn' || item.kind === 'golden_plume');
          this.vfxSystem.spawnFloatingScorePopup(item.x, item.y, label, '#fef08a');
        },
        onNoiseDecoyTriggered: (decoy) => {
          this.awardPointsWithCombo(SCORING_REWARDS_TABLE.decoyLureScore, true);
          this.soundSynth.playHarvestPickupChime(false);
          this.vfxSystem.emitAcousticRippleRing(decoy.x, decoy.y, 280, '#38bdf8');
          this.vfxSystem.spawnFloatingScorePopup(decoy.x, decoy.y, 'BELL DECOY! +280', '#bae6fd');
          this.farmerPursuer.registerAcousticNoisePing(decoy.x, decoy.y, 420, 45);
        },
        onPlayerDecoyLanded: (gd) => {
          this.soundSynth.playGobbleDecoySqueak();
          this.vfxSystem.emitAcousticRippleRing(gd.x, gd.y, 260, '#38bdf8');
          const fooled = this.farmerPursuer.registerPlayerGobbleDecoyLure(
            gd.x,
            gd.y,
            gd.lureRadiusPx,
            this.stageWorld,
            {
              onGateOutsmarted: (gateObs) => {
                this.gatesOutsmartedCount += 1;
                this.vfxSystem.spawnFloatingScorePopup(gateObs.x, gateObs.y, 'GATE UNLOCKED BY DECOY!', '#bbf7d0');
              },
            },
          );
          if (fooled && !gd.luredFarmerOnce) {
            gd.luredFarmerOnce = true;
            this.decoysLuredCount += 1;
            this.awardPointsWithCombo(SCORING_REWARDS_TABLE.decoyLureScore, true);
            this.vfxSystem.spawnFloatingScorePopup(gd.x, gd.y - 16, 'BARNABY BAMBOOZLED! +280', '#7dd3fc', true);
          }
          this.farmHound.lureHoundToGobbleDecoy(gd);
        },
        onPlayerDecoySquawkPulse: (gd) => {
          this.vfxSystem.emitAcousticRippleRing(gd.x, gd.y, 195, '#38bdf8');
          this.farmerPursuer.registerAcousticNoisePing(gd.x, gd.y, gd.lureRadiusPx, 38);
        },
        onFarmerSmokeBlinded: (fx, fy) => {
          this.smokeBlindsCount += 1;
          this.awardPointsWithCombo(260, true);
          this.vfxSystem.spawnFloatingScorePopup(fx, fy - 20, 'SMOKE BLINDED! +260', '#fef08a', true);
        },
      },
    );

    this.vfxSystem.updateParticlesAndCameraShake(dtSeconds);

    // Adaptive Harvest Banjo Soundtrack
    const distToFarmer = distanceBetweenPoints(
      this.farmerPursuer.x,
      this.farmerPursuer.y,
      this.turkeyHero.x,
      this.turkeyHero.y,
    );
    const proximity = clampScalar(1 - distToFarmer / 420, 0, 1);
    const isChased = this.farmerPursuer.state === 'sighted' || this.farmerPursuer.state === 'cornering';
    this.soundSynth.updateAdaptiveHarvestBanjoLoop(dtSeconds, proximity, isChased);

    // Check Stage Exit Gate Transition -> Next Act Route Map or Freedom Woods Victory!
    if (this.turkeyHero.x >= this.stageWorld.exitGateX) {
      const stageCfg = this.stageWorld.stageConfig;
      if (!this.clearedActsSet.has(this.currentActNumber)) {
        this.clearedActsSet.add(this.currentActNumber);
        this.completedActsDistanceMeters += stageCfg.lengthMeters;
      }
      this.actsCleared = this.clearedActsSet.size;
      this.score += stageCfg.clearBonusScore;
      this.cornCollectedThisRun += stageCfg.clearCornReward;
      this.acornsCollectedThisRun += stageCfg.clearAcornReward;

      if (this.currentActNumber < 4) {
        this.soundSynth.playHarvestPickupChime(true);
        const bonusBanner = `CLEARED ${stageCfg.routeStopName.toUpperCase()}! +${stageCfg.clearBonusScore} PTS • +${stageCfg.clearCornReward} 🌽`;
        this.loadActStage(this.currentActNumber + 1, false, bonusBanner);
        this.turkeyHero.emitHeroComicBark('stageClear', this.rng, true);
      } else {
        this.concludeRunWithOutcome(true);
        return;
      }
    }

    // Sync all 4 edges of the Tactical Harvest HUD
    const stageMetersRun = Math.max(
      0,
      (this.turkeyHero.x - this.stageWorld.heroSpawn.x) / STORYBOOK_CANVAS_DIMENSIONS.pixelsPerMeter,
    );
    this.ui.syncTopHarvestHudTelemetry(this.buildLiveHudTelemetryPayload(stageMetersRun, false));
  }

  buildLiveHudTelemetryPayload(stageMetersRun, escapedOverride = false) {
    const dashMaxCd =
      TURKEY_HERO_BASE_TUNING.featherDashCooldownSec *
      (this.turkeyHero.modifiers.dashCooldownMultiplier || 1);
    return {
      stageConfig: this.stageWorld.stageConfig,
      score: this.score,
      comboMultiplier: this.comboMultiplier,
      closeShaveStreak: this.closeShaveStreak,
      closeCallGrazes: this.closeCallGrazes,
      dodgedHazardCount: this.hazardDirector.dodgedHazardCount,
      decoysLuredCount: this.decoysLuredCount,
      coverSpotsUsedCount: this.coverSpotsUsedCount,
      farmerLungesEvaded: this.farmerPursuer.lungesEvadedCount || 0,
      farmerTrips: this.farmerTrips,
      stageMetersRun,
      stageLengthMeters: this.stageWorld.stageConfig.lengthMeters,
      escaped: Boolean(escapedOverride),
      lives: escapedOverride ? Math.max(1, this.turkeyHero.lives) : this.turkeyHero.lives,
      maxLives: this.turkeyHero.maxLives,
      hasCastIronShield: this.turkeyHero.hasCastIronTailShield,
      tailShieldRechargeSec: this.turkeyHero.tailShieldRechargeTimer || 0,
      staminaPercent: (this.turkeyHero.stamina / this.turkeyHero.maxStamina) * 100,
      isDashing: (this.turkeyHero.dashTimer || 0) > 0,
      dashCooldownSec: this.turkeyHero.dashCooldownTimer || 0,
      dashMaxCooldownSec: dashMaxCd,
      isAirborne: (this.turkeyHero.jumpTimer || 0) > 0,
      cornRunTotal: this.cornCollectedThisRun,
      acornRunTotal: this.acornsCollectedThisRun,
      decoyCooldownSec: this.turkeyHero.decoyCooldownTimer || 0,
      decoyMaxCooldownSec: this.turkeyHero.decoyMaxCooldown || 4.1,
      farmerState: escapedOverride ? 'escaped' : this.farmerPursuer.state,
      farmerX: this.farmerPursuer.x,
      farmerY: this.farmerPursuer.y,
      heroX: this.turkeyHero.x,
      heroY: this.turkeyHero.y,
      farmerAlertMeter: this.farmerPursuer.alertMeter || 0,
      farmerLuredTimer: this.farmerPursuer.luredByDecoyTimer || 0,
      farmerSmokeBlindTimer: this.farmerPursuer.smokeBlindTimer || 0,
      farmerSlipTimer: this.farmerPursuer.slipStunTimer || 0,
      farmerSightConeLocked: Boolean(this.farmerPursuer.sightConeLocked),
      farmerTool: this.farmerPursuer.equippedTool,
      houndActive: Boolean(this.farmHound && this.farmHound.active),
      houndDistracted: Boolean(
        this.farmHound &&
          ((this.farmHound.munchTimer || 0) > 0 || (this.farmHound.distractedTimer || 0) > 0),
      ),
      isHiddenInCover: escapedOverride ? false : this.turkeyHero.isHiddenInCover,
      dailySeedCode: this.isDailySeedRun ? this.dailySeedCode : null,
      stageWorld: this.stageWorld,
      turkeyHero: this.turkeyHero,
      farmerPursuer: this.farmerPursuer,
      farmHound: this.farmHound,
      activeDecoys: this.pickupsManager.activeGobbleDecoys,
      cameraFocusX: this.cameraFocusX,
      cameraZoom: this.cameraZoom,
    };
  }

  renderCurrentFrame() {
    this.renderer.renderCampaignFrame({
      mode: this.mode,
      timeSeconds: this.elapsedSeconds,
      cameraScrollX: this.cameraScrollX,
      cameraFocusX: this.cameraFocusX,
      cameraFocusY: this.cameraFocusY,
      cameraZoom: this.cameraZoom,
      cameraShakeOffset: this.vfxSystem.computeCameraShakeOffset(),
      stageWorld: this.stageWorld,
      turkeyHero: this.turkeyHero,
      farmerPursuer: this.farmerPursuer,
      farmHound: this.farmHound,
      hazardDirector: this.hazardDirector,
      pickupsManager: this.pickupsManager,
      vfxSystem: this.vfxSystem,
      worldPointer: this.controls.computeWorldPointerPosition(
        this.cameraFocusX,
        this.cameraFocusY,
        this.cameraZoom,
      ),
    });
  }

  runFixedTimestepEscapeLoop(timestampMs) {
    if (!this.lastRafTimestampMs) {
      this.lastRafTimestampMs = timestampMs;
    }
    const rawDeltaSeconds = (timestampMs - this.lastRafTimestampMs) / 1000;
    this.lastRafTimestampMs = timestampMs;

    const clampedRealDelta = Math.min(
      STORYBOOK_CANVAS_DIMENSIONS.maxFrameDeltaSeconds,
      Math.max(0, rawDeltaSeconds),
    );

    // Apply 80ms Close-Shave! Slow-Motion time dilation cleanly on real clock!
    let simTimeScale = 1.0;
    if (this.closeShaveSlowMoRealTimer > 0 && this.mode === 'playing') {
      this.closeShaveSlowMoRealTimer = Math.max(0, this.closeShaveSlowMoRealTimer - clampedRealDelta);
      simTimeScale = TURKEY_HERO_BASE_TUNING.closeShaveSlowMoTimeScale;
    }

    this.accumulatorSeconds += clampedRealDelta * simTimeScale;

    const fixedStep = STORYBOOK_CANVAS_DIMENSIONS.fixedStepSeconds;
    while (this.accumulatorSeconds >= fixedStep) {
      this.stepFixedSimulationTick(fixedStep);
      this.accumulatorSeconds -= fixedStep;
    }

    this.renderCurrentFrame();
    window.requestAnimationFrame((nextTs) => this.runFixedTimestepEscapeLoop(nextTs));
  }

  boot() {
    this.renderCurrentFrame();
    window.requestAnimationFrame((ts) => this.runFixedTimestepEscapeLoop(ts));
  }
}

const canvasEl = document.getElementById('thanksgiving-escape-canvas');
if (canvasEl) {
  const gobbleBreakGame = new GobbleBreakCampaignGame(canvasEl);
  window.__gobbleBreakGame = gobbleBreakGame;
  gobbleBreakGame.boot();
}
