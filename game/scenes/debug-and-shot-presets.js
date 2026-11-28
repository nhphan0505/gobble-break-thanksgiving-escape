// ============================================================================
// Gobble Break: The Great Thanksgiving Escape
// Module 14 — URL Query / Hash & Debug Hotkey Scene Director (100% Live Engine)
// Jumps cleanly into Title, Stage 1 Farmyard Stealth, Stage 3 Kitchen Chase,
// Stage 2/4, Roost Upgrade Shop, Journey Journal, or Victory/Caught Screens!
// ============================================================================

import {
  STORYBOOK_CANVAS_DIMENSIONS,
  computeTotalCampaignLengthMeters,
} from '../config/campaign-balance.js';
import { clampScalar } from '../core/seeded-random-and-math.js';

export function resolveRequestedSceneTokenFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const rawHash = (window.location.hash || '').replace(/^#\/?/, '').trim().toLowerCase();
  const shotParam = (params.get('shot') || params.get('scene') || '').trim().toLowerCase();
  const stageParam = params.get('stage') || params.get('act');
  const seedParam = params.get('seed');
  const dailyParam = params.get('daily');

  let token = rawHash || shotParam || '';
  if (!token && dailyParam === '1') {
    token = 'daily';
  } else if (!token && stageParam) {
    token = `stage${clampScalar(Number(stageParam) || 1, 1, 4)}`;
  }

  return {
    token,
    actOverride: stageParam ? clampScalar(Number(stageParam) || 1, 1, 4) : null,
    seedOverride: seedParam !== null ? (Number(seedParam) || 20261128) >>> 0 : null,
    outcomeOverride: (params.get('outcome') || '').trim().toLowerCase(),
  };
}

export function applyLiveEngineScenePreset(game, presetName, options = {}) {
  const normalized = String(presetName || 'title').toLowerCase();

  if (options.seedOverride !== null && options.seedOverride !== undefined) {
    game.baseSeed = options.seedOverride >>> 0;
    game.rng.reseed(game.baseSeed);
  }

  // 1. Title Poster Screen
  if (!normalized || normalized === 'start' || normalized === 'title') {
    game.enterTitleScreenMode();
    return;
  }

  // 2. Daily Seed Run
  if (normalized === 'daily') {
    game.startDailySeedEscapeRun();
    return;
  }

  // 3. Roost Upgrade Shop Modal over Title Diorama
  if (normalized === 'shop' || normalized === 'upgrades') {
    game.enterTitleScreenMode();
    game.ui.openFeatherUpgradesWorkshop();
    return;
  }

  // 4. Journey Journal & 16 Escape Feats Modal
  if (normalized === 'journal' || normalized === 'feats') {
    game.enterTitleScreenMode();
    game.ui.openJourneyJournalModal();
    return;
  }

  // 5. Stage 1: Golden Pumpkin Farmyard Stealth & Decoy Showcase
  if (normalized === 'farm' || normalized === 'farmyard' || normalized === 'stage1') {
    game.startNewEscapeCampaign(1, false, game.baseSeed);
    game.ui.showCompactStageRouteStrip(1);

    // Keep sightline around Farmer Barnaby's golden search cone, Hollow Haystack & corn trail crisp
    game.stageWorld.surfaceZones = game.stageWorld.surfaceZones.filter(
      (z) => Math.abs(z.x - 965) > 125 && Math.abs(z.x - 1420) > 220,
    );
    game.stageWorld.cleaverBlocks = game.stageWorld.cleaverBlocks.filter(
      (b) => b.x < 1150 || b.x > 1680,
    );
    game.stageWorld.obstacles = game.stageWorld.obstacles.filter(
      (o) =>
        o.isCorneringGate ||
        o.kind === 'gate_post_wing' ||
        (Math.abs(o.x - 1140) > 220 && Math.abs(o.x - 1440) > 190),
    );
    game.stageWorld.coverSpots = game.stageWorld.coverSpots.filter(
      (c) => c.x < 1120 || c.x > 1660,
    );

    // Add iconic Farmyard Pumpkin Clusters & Split-Rail Fence Hurdles around the lane!
    game.stageWorld.obstacles.push(
      {
        id: 'farm_showcase_pumpkins_top',
        kind: 'pumpkin_cluster',
        x: 1055,
        y: 255,
        w: 76,
        h: 54,
        lowHurdle: true,
        blocksVision: false,
      },
      {
        id: 'farm_showcase_pumpkins_bot',
        kind: 'pumpkin_cluster',
        x: 1455,
        y: 598,
        w: 82,
        h: 56,
        lowHurdle: true,
        blocksVision: false,
      },
      {
        id: 'farm_showcase_fence_hurdle',
        kind: 'hay_bale_hurdle',
        x: 1645,
        y: 448,
        w: 44,
        h: 92,
        lowHurdle: true,
        blocksVision: false,
      },
    );

    // Prominent Golden Hollow Haystacks cleanly framed without speech-bubble overlap!
    game.stageWorld.coverSpots.push(
      {
        id: 'cover_farm_hero_haystack',
        kind: 'hollow_haystack',
        label: 'Hollow Haystack',
        x: 1192,
        y: 298,
        radius: 48,
        rustleTimer: 0.35,
        visitedByHero: true,
      },
      {
        id: 'cover_farm_ahead_haystack',
        kind: 'hollow_haystack',
        label: 'Hollow Haystack',
        x: 1565,
        y: 268,
        radius: 46,
        rustleTimer: 0,
        visitedByHero: false,
      },
    );

    // Bright arc of Golden Corn Cobs & Golden Acorns beckoning ahead through the pumpkin farmyard!
    game.stageWorld.pickups = game.stageWorld.pickups.filter(
      (p) => p.x < 1260 || p.x > 1660,
    );
    const showcaseCornArc = [
      { id: 'farm_corn_1', kind: 'corn', x: 1372, y: 446, radius: 16 },
      { id: 'farm_corn_2', kind: 'corn', x: 1422, y: 422, radius: 16 },
      { id: 'farm_corn_3', kind: 'corn', x: 1474, y: 408, radius: 16 },
      { id: 'farm_acorn_1', kind: 'golden_acorn', x: 1528, y: 414, radius: 18 },
      { id: 'farm_corn_4', kind: 'corn', x: 1580, y: 434, radius: 16 },
      { id: 'farm_corn_5', kind: 'corn', x: 1405, y: 525, radius: 16 },
      { id: 'farm_corn_6', kind: 'corn', x: 1462, y: 538, radius: 16 },
    ];
    game.stageWorld.pickups.push(...showcaseCornArc);

    const targetX = 1288;
    game.turkeyHero.x = targetX;
    game.turkeyHero.y = 434;
    game.turkeyHero.vx = 188;
    game.turkeyHero.vy = -16;
    game.turkeyHero.facingAngle = -0.08;
    game.turkeyHero.stamina = 96;
    game.turkeyHero.grazeCooldownTimer = 0.45;
    game.turkeyHero.hasCastIronTailShield = true;
    game.turkeyHero.speechBubbleText = 'PAST THE HAYSTACK—GRAB THE CORN!';
    game.turkeyHero.speechBubbleTimer = 4.5;

    game.farthestStagePixels = targetX - game.stageWorld.heroSpawn.x;
    game.score = 4860;
    game.comboMultiplier = 2.25;
    game.comboDecayTimer = 4.5;
    game.cornCollectedThisRun = 27;
    game.acornsCollectedThisRun = 1;

    // Active thrown Gobble Decoy luring Farmer Barnaby's golden-yellow search cone!
    game.pickupsManager.activeGobbleDecoys = [
      {
        x: 1118,
        y: 542,
        inFlight: false,
        activeTimer: 3.6,
        lureRadiusPx: 460,
        squawkPulseTimer: 0.55,
        wobblePhase: 1.2,
      },
    ];

    game.farmerPursuer.x = 948;
    game.farmerPursuer.y = 482;
    game.farmerPursuer.spawnGraceTimer = 0;
    game.farmerPursuer.luredByDecoyTimer = 2.4;
    game.farmerPursuer.decoyTargetX = 1118;
    game.farmerPursuer.decoyTargetY = 542;
    game.farmerPursuer.state = 'suspicious';
    game.farmerPursuer.equippedTool = 'basting_ladle';
    game.farmerPursuer.facingAngle = 0.34;
    game.farmerPursuer.speechBubbleText = 'HUH?! SOMETHING RUSTLED THAT HAY!';
    game.farmerPursuer.speechBubbleTimer = 4.5;

    // Keep Farmyard shot focused cleanly on pumpkin stealth, haystack, search cone & corn
    game.stageWorld.roastingOvens = game.stageWorld.roastingOvens.filter(
      (ov) => ov.x < 900 || ov.x > 1680,
    );
    game.hazardDirector.aerialFallingKnives = [];
    game.hazardDirector.spinningKnives = [];

    game.vfxSystem.emitAcousticRippleRing(1118, 542, 165, '#38bdf8');
    game.cameraScrollX = clampScalar(
      game.turkeyHero.x - STORYBOOK_CANVAS_DIMENSIONS.width * 0.37,
      0,
      game.stageWorld.worldWidthPx - STORYBOOK_CANVAS_DIMENSIONS.width,
    );
    game.stepFixedSimulationTick(STORYBOOK_CANVAS_DIMENSIONS.fixedStepSeconds);
    return;
  }

  // 6. Stage 2 (Barn) or Stage 4 (Freedom Woods) Direct Playable Jump
  if (normalized === 'barn' || normalized === 'stage2') {
    game.startNewEscapeCampaign(2, false, game.baseSeed);
    return;
  }
  if (normalized === 'woods' || normalized === 'stage4') {
    game.startNewEscapeCampaign(4, false, game.baseSeed);
    return;
  }

  // 7. Stage 3: The Blazing Kitchen High-Octane Chase Showcase (?shot=kitchen / #kitchen / F4)
  if (normalized === 'play' || normalized === 'kitchen' || normalized === 'stage3') {
    const actNum = options.actOverride || 3;
    game.startNewEscapeCampaign(actNum, false, game.baseSeed);
    game.ui.stageBannerToast.classList.add('is-hidden');

    // Keep sightline around Farmer Barnaby, Biscuit, Main Oven & Turkey Hero unobstructed!
    game.stageWorld.obstacles = game.stageWorld.obstacles.filter(
      (o) => o.hiddenUnderOvenArt || o.x < 3700 || o.x > 4360,
    );
    game.stageWorld.cleaverBlocks = game.stageWorld.cleaverBlocks.filter(
      (b) => Math.hypot(b.x - 3955, b.y - 220) > 135,
    );
    game.stageWorld.roastingOvens = game.stageWorld.roastingOvens.slice(0, 2);
    game.stageWorld.coverSpots = game.stageWorld.coverSpots.filter(
      (c) => c.x < 3740 || c.x > 4320,
    );
    game.stageWorld.surfaceZones = game.stageWorld.surfaceZones.filter(
      (z) => z.x < 3680 || z.x > 4420,
    );

    // Showcase a slammed Cornering Gate ahead on the right corridor!
    game.stageWorld.obstacles.push(
      {
        id: 'kitchen_showcase_wing',
        kind: 'gate_post_wing',
        x: 4462,
        y: STORYBOOK_CANVAS_DIMENSIONS.laneTopY - 4,
        w: 28,
        h: 112,
        lowHurdle: false,
        blocksVision: true,
      },
      {
        id: 'kitchen_showcase_gate',
        kind: 'swinging_cornering_gate',
        isCorneringGate: true,
        isOpenGate: false,
        gateClosedTimer: 3.8,
        gateCooldownTimer: 0,
        vaultedCounted: false,
        x: 4460,
        y: STORYBOOK_CANVAS_DIMENSIONS.laneTopY + 108,
        w: 32,
        h: 210,
        lowHurdle: false,
        blocksVision: false,
      },
    );

    const heroX = 4115;
    game.turkeyHero.x = heroX;
    game.turkeyHero.y = 480;
    game.turkeyHero.vx = 235;
    game.turkeyHero.jumpTimer = 0.42;
    game.turkeyHero.jumpDuration = 0.56;
    game.turkeyHero.jumpHeightZ = 54;
    game.turkeyHero.stamina = 100;
    game.turkeyHero.grazeCooldownTimer = 0.42;
    game.turkeyHero.headbandActiveTimer = 2.8;
    game.turkeyHero.closeShaveGlowTimer = 0.65;
    game.turkeyHero.hasCastIronTailShield = true;
    game.turkeyHero.barkCooldownTimer = 2.8;
    game.turkeyHero.speechBubbleText = 'NOT TODAY, GRAVY BOAT!';
    game.turkeyHero.speechBubbleTimer = 4.6;

    game.farthestStagePixels = heroX - game.stageWorld.heroSpawn.x;
    game.score = 15450;
    game.comboMultiplier = 3.5;
    game.comboDecayTimer = 4.5;
    game.cornCollectedThisRun = 61;
    game.acornsCollectedThisRun = 3;
    game.closeCallGrazes = 8;

    // Relentless Farmer Barnaby right on the Turkey's tail with blazing Crimson Alert Cone!
    game.farmerPursuer.x = 3815;
    game.farmerPursuer.y = 472;
    game.farmerPursuer.spawnGraceTimer = 0;
    game.farmerPursuer.state = 'cornering';
    game.farmerPursuer.equippedTool = 'catcher_net';
    game.farmerPursuer.lungeTimer = 0.22;
    game.farmerPursuer.knifeThrowCooldown = 3.5;
    game.farmerPursuer.facingAngle = 0.02;
    game.farmerPursuer.barkCooldown = 2.8;
    game.farmerPursuer.speechBubbleText = 'PREHEAT TO 425°F! SHUT THE GATE!';
    game.farmerPursuer.speechBubbleTimer = 5.0;

    game.farmHound.summonHoundNearFarmer(3685, 562);
    game.farmHound.x = 3695;
    game.farmHound.y = 568;
    game.farmHound.speechBubbleText = 'ARF! WARM FEATHERS AHEAD!';
    game.farmHound.speechBubbleTimer = 4.0;

    game.hazardDirector.periodicKnifeTimer = 3.5;
    game.hazardDirector.periodicAerialKnifeTimer = 3.5;
    game.hazardDirector.spinningKnives = [];
    game.hazardDirector.aerialFallingKnives = [];

    // Prominent Blazing 425°F Cast-Iron Roasting Oven with swung-open door roaring right behind!
    if (game.stageWorld.roastingOvens.length > 0) {
      const mainOven = game.stageWorld.roastingOvens[0];
      mainOven.x = 3972;
      mainOven.y = 216;
      mainOven.onTopWall = true;
      mainOven.isFreestandingIsland = true;
      mainOven.mouthX = 3982;
      mainOven.mouthY = 244;
      mainOven.aimAngle = Math.PI * 0.48;
      mainOven.phase = 'blasting';
      mainOven.phaseTimer = 1.25;
      mainOven.doorOpenProgress = 1;
      mainOven.rackSlideProgress = 1;
      mainOven.thermometerTempF = 455;
      mainOven.grazedThisCycle = true;
    }
    if (game.stageWorld.roastingOvens.length > 1) {
      const wallOven = game.stageWorld.roastingOvens[1];
      wallOven.x = 4345;
      wallOven.y = STORYBOOK_CANVAS_DIMENSIONS.laneTopY + 2;
      wallOven.onTopWall = true;
      wallOven.isFreestandingIsland = false;
      wallOven.mouthX = 4345;
      wallOven.mouthY = wallOven.y + 28;
      wallOven.aimAngle = Math.PI * 0.5;
      wallOven.phase = 'blasting';
      wallOven.phaseTimer = 1.1;
      wallOven.doorOpenProgress = 1;
      wallOven.rackSlideProgress = 1;
      wallOven.thermometerTempF = 445;
      wallOven.grazedThisCycle = true;
    }

    // Gleaming Spinning Horizontal Carving Knife (cleanly beside flapping wings!) + Aerial Plunging Knife!
    const thrownKnife = game.hazardDirector.spawnSpinningCarvingKnife(4420, 392, 4125, 468, 0.92);
    thrownKnife.telegraphTimer = 0;
    thrownKnife.grazedByHero = true;
    thrownKnife.x = 4282;
    thrownKnife.y = 432;
    thrownKnife.slashTrailPoints = [
      { x: 4362, y: 408, rot: 2.1, alpha: 0.48 },
      { x: 4336, y: 416, rot: 2.45, alpha: 0.7 },
      { x: 4309, y: 424, rot: 2.8, alpha: 0.88 },
      { x: 4282, y: 432, rot: 3.12, alpha: 0.99 },
    ];

    const dropKnife = game.hazardDirector.spawnAerialFallingCarvingKnife(4255, 588, 1.0);
    dropKnife.timer = 0.76;
    dropKnife.altitudeZ = 115;

    game.cameraScrollX = clampScalar(
      game.turkeyHero.x - STORYBOOK_CANVAS_DIMENSIONS.width * 0.40,
      0,
      game.stageWorld.worldWidthPx - STORYBOOK_CANVAS_DIMENSIONS.width,
    );
    game.stepFixedSimulationTick(STORYBOOK_CANVAS_DIMENSIONS.fixedStepSeconds);

    // Emit single crisp Close Shave! slow-mo burst & floating banner cleanly ABOVE the Turkey!
    game.vfxSystem.emitBurstingPlumageFeathers(4075, 474, 16, 1.05);
    game.vfxSystem.emitCloseShaveSlowMoBurst(4095, 450);
    game.vfxSystem.spawnFloatingScorePopup(4135, 324, 'CLOSE SHAVE! +250', '#fde047', true);
    return;
  }

  // 8. End Screen Summary (ESCAPED! Victory vs CAUGHT! Defeat)
  if (
    normalized === 'end' ||
    normalized === 'escaped' ||
    normalized === 'victory' ||
    normalized === 'caught'
  ) {
    const escaped = normalized !== 'caught' && options.outcomeOverride !== 'caught';
    game.startNewEscapeCampaign(escaped ? 4 : 3, false, game.baseSeed);
    game.startingActNumber = 1;
    game.ui.stageBannerToast.classList.add('is-hidden');

    if (escaped) {
      game.clearedActsSet = new Set([1, 2, 3, 4]);
      game.completedActsDistanceMeters = computeTotalCampaignLengthMeters();
    } else {
      game.clearedActsSet = new Set([1, 2]);
      game.completedActsDistanceMeters = 455;
    }

    game.score = escaped ? 16450 : 8420;
    game.actsCleared = escaped ? 4 : 2;
    game.closeCallGrazes = escaped ? 12 : 6;
    game.farmerTrips = escaped ? 2 : 1;
    game.cornCollectedThisRun = escaped ? 86 : 38;
    game.acornsCollectedThisRun = escaped ? 4 : 2;
    game.decoysUsedCount = 4;
    game.decoysLuredCount = 3;
    game.hazardDirector.dodgedHazardCount = escaped ? 26 : 14;

    game.turkeyHero.x = escaped ? game.stageWorld.exitGateX : 860;
    game.turkeyHero.lives = escaped ? 3 : 0;
    game.turkeyHero.hasCastIronTailShield = escaped;
    game.farmerPursuer.x = 740;
    game.farmerPursuer.state = 'sighted';

    game.cameraScrollX = clampScalar(
      game.turkeyHero.x - STORYBOOK_CANVAS_DIMENSIONS.width * 0.36,
      0,
      game.stageWorld.worldWidthPx - STORYBOOK_CANVAS_DIMENSIONS.width,
    );

    game.concludeRunWithOutcome(escaped);
  }
}
