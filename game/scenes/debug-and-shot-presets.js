// ============================================================================
// Gobble Break: The Great Thanksgiving Escape
// Module 14 — URL Query / Hash & Debug Hotkey Scene Director (100% Live Engine)
// Close-Up 1.72x Camera Framing + 4-Edge Tactical HUD Showcases!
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

  // 1. Title Screen & Integrated Stage/Refit Loadout Dock
  if (!normalized || normalized === 'start' || normalized === 'title' || normalized === 'loadout') {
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

  // 5. Stage 1: Close-Up 1.72x Farmyard Haystack Stealth & Corn Decoy Lure (?shot=farm / #farm / F2)
  if (normalized === 'farm' || normalized === 'farmyard' || normalized === 'stage1') {
    game.startNewEscapeCampaign(1, false, game.baseSeed);
    game.ui.stageBannerToast.classList.add('is-hidden');

    // Clear random clutter inside the 1.72x center arena [1010..1490] so every silhouette pops!
    game.stageWorld.surfaceZones = game.stageWorld.surfaceZones.filter(
      (z) => z.x < 980 || z.x > 1520,
    );
    game.stageWorld.cleaverBlocks = game.stageWorld.cleaverBlocks.filter(
      (b) => b.x < 980 || b.x > 1520,
    );
    game.stageWorld.obstacles = game.stageWorld.obstacles.filter(
      (o) => o.isCorneringGate || o.kind === 'gate_post_wing' || o.x < 980 || o.x > 1520,
    );
    game.stageWorld.coverSpots = game.stageWorld.coverSpots.filter(
      (c) => c.x < 980 || c.x > 1520,
    );
    game.stageWorld.roastingOvens = game.stageWorld.roastingOvens.filter(
      (ov) => ov.x < 980 || ov.x > 1520,
    );
    game.hazardDirector.aerialFallingKnives = [];
    game.hazardDirector.spinningKnives = [];

    // Add rich Autumn Farmyard Pumpkin Clusters & Split-Rail Hurdle inside the 1.72x view
    game.stageWorld.obstacles.push(
      {
        id: 'farm_v2_pumpkins_top',
        kind: 'pumpkin_cluster',
        x: 1105,
        y: 268,
        w: 72,
        h: 50,
        lowHurdle: true,
        blocksVision: false,
      },
      {
        id: 'farm_v2_pumpkins_bot',
        kind: 'pumpkin_cluster',
        x: 1368,
        y: 492,
        w: 76,
        h: 52,
        lowHurdle: true,
        blocksVision: false,
      },
    );

    // Golden Hollow Haystack Cover Spot right where Turkey Hero sneaks & peeks!
    const heroHaystack = {
      id: 'cover_farm_v2_haystack',
      kind: 'hollow_haystack',
      label: 'Hollow Haystack',
      x: 1258,
      y: 326,
      radius: 48,
      rustleTimer: 0.45,
      visitedByHero: true,
    };
    game.stageWorld.coverSpots.push(heroHaystack, {
      id: 'cover_farm_v2_corn_patch',
      kind: 'corn_patch',
      label: 'Tall Cornrow',
      x: 1412,
      y: 288,
      radius: 40,
      rustleTimer: 0,
      visitedByHero: false,
    });

    // Gleaming Sweet Corn & Golden Acorn trail beckoning ahead!
    game.stageWorld.pickups = game.stageWorld.pickups.filter(
      (p) => p.x < 1000 || p.x > 1500,
    );
    game.stageWorld.pickups.push(
      { id: 'farm_v2_corn_1', kind: 'corn', x: 1332, y: 382, radius: 16 },
      { id: 'farm_v2_corn_2', kind: 'corn', x: 1372, y: 368, radius: 16 },
      { id: 'farm_v2_acorn_1', kind: 'golden_acorn', x: 1412, y: 374, radius: 18 },
      { id: 'farm_v2_corn_3', kind: 'corn', x: 1445, y: 396, radius: 16 },
    );

    // Turkey Hero crouching/sneaking right out from behind the Golden Hollow Haystack!
    const heroX = 1272;
    game.turkeyHero.x = heroX;
    game.turkeyHero.y = 364;
    game.turkeyHero.vx = 135;
    game.turkeyHero.vy = 12;
    game.turkeyHero.facingAngle = 0.08;
    game.turkeyHero.isCrouching = true;
    game.turkeyHero.stamina = 98;
    game.turkeyHero.hasCastIronTailShield = true;
    game.turkeyHero.speechBubbleText = 'SHHH! CORN DECOY FOOLED HIM!';
    game.turkeyHero.speechBubbleTimer = 4.5;

    game.farthestStagePixels = heroX - game.stageWorld.heroSpawn.x;
    game.score = 6420;
    game.comboMultiplier = 2.5;
    game.comboDecayTimer = 4.5;
    game.closeShaveStreak = 2;
    game.closeCallGrazes = 2;
    game.coverSpotsUsedCount = 1;
    game.decoysUsedCount = 1;
    game.decoysLuredCount = 1;
    game.cornCollectedThisRun = 28;
    game.acornsCollectedThisRun = 1;

    // Active Thrown Corn/Gobble Decoy luring Farmer Barnaby's yellow search cone downward!
    game.pickupsManager.activeGobbleDecoys = [
      {
        x: 1178,
        y: 474,
        inFlight: false,
        activeTimer: 3.6,
        lureRadiusPx: 460,
        squawkPulseTimer: 0.55,
        wobblePhase: 1.2,
        luredFarmerOnce: true,
      },
    ];

    game.farmerPursuer.x = 1058;
    game.farmerPursuer.y = 426;
    game.farmerPursuer.spawnGraceTimer = 0;
    game.farmerPursuer.luredByDecoyTimer = 2.6;
    game.farmerPursuer.decoyTargetX = 1178;
    game.farmerPursuer.decoyTargetY = 474;
    game.farmerPursuer.state = 'suspicious';
    game.farmerPursuer.alertMeter = 68;
    game.farmerPursuer.equippedTool = 'basting_ladle';
    game.farmerPursuer.facingAngle = 0.38;
    game.farmerPursuer.speechBubbleText = 'HUH?! DID THAT CORN DECOY GOBBLE?!';
    game.farmerPursuer.speechBubbleTimer = 4.5;

    game.vfxSystem.emitAcousticRippleRing(1178, 474, 95, '#38bdf8');
    game.cameraZoom = 1.72;
    game.cameraFocusX = 1236;
    game.cameraFocusY = 392;
    game.stepFixedSimulationTick(STORYBOOK_CANVAS_DIMENSIONS.fixedStepSeconds);
    game.cameraFocusX = 1236;
    game.cameraFocusY = 392;
    game.ui.syncTopHarvestHudTelemetry(
      game.buildLiveHudTelemetryPayload(
        (game.turkeyHero.x - game.stageWorld.heroSpawn.x) / STORYBOOK_CANVAS_DIMENSIONS.pixelsPerMeter,
        false,
      ),
    );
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

  // 7. Stage 3: 1.72x Close-Up Blazing Kitchen Chase Showcase (?shot=kitchen / #kitchen / F4)
  if (normalized === 'play' || normalized === 'kitchen' || normalized === 'stage3') {
    const actNum = options.actOverride || 3;
    game.startNewEscapeCampaign(actNum, false, game.baseSeed);
    game.ui.stageBannerToast.classList.add('is-hidden');
    game.stepFixedSimulationTick(STORYBOOK_CANVAS_DIMENSIONS.fixedStepSeconds);
    game.vfxSystem.clearStageTransientEffects();

    // Center hero at 184m / 275m (heroX = 5129) inside 1.72x safe window [4880..5365]!
    const heroX = game.stageWorld.heroSpawn.x + 184 * STORYBOOK_CANVAS_DIMENSIONS.pixelsPerMeter;

    // Clear random clutter inside [4830..5410] so every hero, hazard & prop has museum-grade clarity!
    game.stageWorld.obstacles = game.stageWorld.obstacles.filter(
      (o) => o.hiddenUnderOvenArt || o.x < 4830 || o.x > 5410,
    );
    game.stageWorld.cleaverBlocks = game.stageWorld.cleaverBlocks.filter(
      (b) => b.x < 4830 || b.x > 5410,
    );
    game.stageWorld.roastingOvens = game.stageWorld.roastingOvens.slice(0, 1);
    game.stageWorld.coverSpots = game.stageWorld.coverSpots.filter(
      (c) => c.x < 4830 || c.x > 5410,
    );
    game.stageWorld.surfaceZones = game.stageWorld.surfaceZones.filter(
      (z) => z.x < 4830 || z.x > 5410,
    );
    game.stageWorld.snapTraps = game.stageWorld.snapTraps.filter(
      (t) => t.x < 4830 || t.x > 5410,
    );
    game.stageWorld.pickups = game.stageWorld.pickups.filter(
      (p) => p.x < 4850 || p.x > 5390,
    );

    // Rich Kitchen Props: Sizzling Butter Puddle, Simmering Soup Kettle & Slammed Cornering Gate!
    game.stageWorld.surfaceZones.push({
      id: 'kitchen_v2_butter',
      kind: 'butter',
      x: heroX + 42,
      y: 540,
      radiusX: 48,
      radiusY: 28,
    });
    game.stageWorld.obstacles.push({
      id: 'kitchen_v2_gate',
      kind: 'swinging_cornering_gate',
      isCorneringGate: true,
      isOpenGate: false,
      gateClosedTimer: 3.8,
      gateCooldownTimer: 0,
      vaultedCounted: false,
      x: heroX + 218,
      y: 286,
      w: 30,
      h: 206,
      lowHurdle: false,
      blocksVision: false,
    });
    game.stageWorld.pickups.push(
      { id: 'kit_v2_corn_1', kind: 'corn', x: heroX + 38, y: 522, radius: 16 },
      { id: 'kit_v2_acorn_1', kind: 'golden_acorn', x: heroX + 122, y: 512, radius: 18 },
    );

    // 1. Center: Expressive Wing-Flapping Turkey Hero in 100% Unobstructed View!
    game.turkeyHero.x = heroX - 4;
    game.turkeyHero.y = 452;
    game.turkeyHero.vx = 255;
    game.turkeyHero.vy = -8;
    game.turkeyHero.jumpTimer = 0.36;
    game.turkeyHero.jumpDuration = 0.56;
    game.turkeyHero.jumpHeightZ = 52;
    game.turkeyHero.stamina = 100;
    game.turkeyHero.invulnerableTimer = 0.8;
    game.turkeyHero.grazeCooldownTimer = 0.55;
    game.turkeyHero.headbandActiveTimer = 2.8;
    game.turkeyHero.closeShaveGlowTimer = 0.68;
    game.turkeyHero.hasCastIronTailShield = true;
    game.turkeyHero.tailFanOpenness = 0.98;
    game.turkeyHero.barkCooldownTimer = 2.8;
    game.turkeyHero.speechBubbleText = 'NOT TODAY, GRAVY BOAT!';
    game.turkeyHero.speechBubbleTimer = 4.6;

    game.farthestStagePixels = heroX - game.stageWorld.heroSpawn.x;
    game.score = 18450;
    game.comboMultiplier = 3.5;
    game.comboDecayTimer = 4.5;
    game.closeShaveStreak = 4;
    game.closeCallGrazes = 6;
    game.hazardDirector.dodgedHazardCount = 6;
    game.cornCollectedThisRun = 61;
    game.acornsCollectedThisRun = 3;

    // 2. Left: Farmer Barnaby ~2.8m Behind in 100% Clear View + Blazing Crimson Sight Cone!
    game.farmerPursuer.x = heroX - 248;
    game.farmerPursuer.y = 460;
    game.farmerPursuer.vx = 180;
    game.farmerPursuer.vy = 0;
    game.farmerPursuer.spawnGraceTimer = 0;
    game.farmerPursuer.state = 'cornering';
    game.farmerPursuer.sightedMemoryTimer = 3.8;
    game.farmerPursuer.alertMeter = 98;
    game.farmerPursuer.sightConeLocked = true;
    game.farmerPursuer.lungesEvadedCount = 1;
    game.farmerPursuer.equippedTool = 'catcher_net';
    game.farmerPursuer.offhandCarvingKnife = true;
    game.farmerPursuer.lungeTimer = 0;
    game.farmerPursuer.lungeCooldownTimer = 2.2;
    game.farmerPursuer.knifeThrowCooldown = 3.5;
    game.farmerPursuer.facingAngle = -0.04;
    game.farmerPursuer.barkCooldown = 2.8;
    game.farmerPursuer.speechBubbleText = 'PREHEAT TO 425°F! CORNER HIM!';
    game.farmerPursuer.speechBubbleTimer = 5.0;

    game.farmHound.summonHoundNearFarmer(heroX - 242, 530);
    game.farmHound.x = heroX - 238;
    game.farmHound.y = 532;
    game.farmHound.vx = 90;
    game.farmHound.speechBubbleText = '';
    game.farmHound.speechBubbleTimer = 0;

    game.hazardDirector.periodicKnifeTimer = 3.5;
    game.hazardDirector.periodicAerialKnifeTimer = 3.5;
    game.hazardDirector.spinningKnives = [];
    game.hazardDirector.aerialFallingKnives = [];

    // 3. Center-Right: Blazing 425°F Cast-Iron Roasting Oven Open-Door Roaring Ahead of Turkey!
    if (game.stageWorld.roastingOvens.length > 0) {
      const mainOven = game.stageWorld.roastingOvens[0];
      mainOven.x = heroX + 94;
      mainOven.y = 298;
      mainOven.onTopWall = true;
      mainOven.isFreestandingIsland = true;
      mainOven.mouthX = heroX + 96;
      mainOven.mouthY = 326;
      mainOven.aimAngle = Math.PI * 0.5;
      mainOven.phase = 'blasting';
      mainOven.phaseTimer = 1.25;
      mainOven.doorOpenProgress = 1;
      mainOven.rackSlideProgress = 1;
      mainOven.thermometerTempF = 455;
      mainOven.grazedThisCycle = true;
    }

    // 4. Right: Gleaming Spinning Horizontal Carving Knife + White Slash Trail Hurtling Toward Turkey!
    const thrownKnife = game.hazardDirector.spawnSpinningCarvingKnife(
      heroX + 245,
      416,
      heroX + 10,
      438,
      0.55,
    );
    thrownKnife.telegraphTimer = 0;
    thrownKnife.grazedByHero = true;
    thrownKnife.x = heroX + 174;
    thrownKnife.y = 424;
    thrownKnife.slashTrailPoints = [
      { x: heroX + 222, y: 416, rot: 2.1, alpha: 0.48 },
      { x: heroX + 206, y: 419, rot: 2.45, alpha: 0.7 },
      { x: heroX + 190, y: 421, rot: 2.8, alpha: 0.88 },
      { x: heroX + 174, y: 424, rot: 3.12, alpha: 0.99 },
    ];

    // Second Aerial Plunging Carving Knife with Crimson Target Shadow!
    const dropKnife = game.hazardDirector.spawnAerialFallingCarvingKnife(heroX + 162, 542, 1.0);
    dropKnife.timer = 0.64;
    dropKnife.altitudeZ = 116;

    game.cameraZoom = 1.72;
    game.cameraFocusX = heroX + 4;
    game.cameraFocusY = 412;
    game.cameraScrollX = Math.max(
      0,
      game.cameraFocusX - (STORYBOOK_CANVAS_DIMENSIONS.anchorScreenX || 640) / game.cameraZoom,
    );

    // Emit crisp Close Shave! x4 slow-mo burst & floating banner cleanly above the leaping Turkey!
    game.vfxSystem.emitBurstingPlumageFeathers(heroX - 28, 444, 14, 1.0);
    game.vfxSystem.emitCloseShaveSlowMoBurst(heroX - 6, 428);
    game.vfxSystem.spawnFloatingScorePopup(heroX - 18, 326, 'CLOSE SHAVE! x4 +250', '#fde047', true);

    game.ui.syncTopHarvestHudTelemetry(
      game.buildLiveHudTelemetryPayload(184, false),
    );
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

    game.score = escaped ? 21480 : 9420;
    game.actsCleared = escaped ? 4 : 2;
    game.closeShaveStreak = escaped ? 5 : 2;
    game.closeCallGrazes = escaped ? 12 : 6;
    game.farmerTrips = escaped ? 2 : 1;
    game.cornCollectedThisRun = escaped ? 86 : 38;
    game.acornsCollectedThisRun = escaped ? 4 : 2;
    game.decoysUsedCount = 4;
    game.decoysLuredCount = 3;
    game.coverSpotsUsedCount = 3;
    game.farmerPursuer.lungesEvadedCount = 2;
    game.hazardDirector.dodgedHazardCount = escaped ? 26 : 14;

    game.turkeyHero.x = escaped ? game.stageWorld.exitGateX + 24 : 860;
    game.turkeyHero.y = 420;
    game.turkeyHero.lives = escaped ? 3 : 0;
    game.turkeyHero.hasCastIronTailShield = escaped;
    game.farmerPursuer.x = escaped ? game.stageWorld.exitGateX - 180 : 740;
    game.farmerPursuer.y = 430;
    game.farmerPursuer.state = 'sighted';

    game.cameraZoom = 1.72;
    game.cameraFocusX = game.turkeyHero.x - 40;
    game.cameraFocusY = 400;

    game.concludeRunWithOutcome(escaped);
  }
}
