// ============================================================================
// Gobble Break: The Great Thanksgiving Escape
// Module 09 — 4-Act World Builder: Farmyard -> Barn -> Kitchen -> Freedom Woods
// Builds De-Conflicted Ovens, Cleaver Stations, Wall-Anchored Cornering Gates,
// Soup Pots, Hollow Haystacks, Cornrows, Sweet Corn & Golden Acorns
// ============================================================================

import {
  STORYBOOK_CANVAS_DIMENSIONS,
  HAZARD_BALANCE_TABLE,
  getStageConfigByActNumber,
} from '../config/campaign-balance.js';
import {
  DeterministicMulberryRng,
  clampScalar,
  distanceBetweenPoints,
} from '../core/seeded-random-and-math.js';

export function buildActStageWorld(actNumber, baseSeed = 20261128) {
  const stageConfig = getStageConfigByActNumber(actNumber);
  const stageSeed = ((baseSeed >>> 0) + actNumber * 7919) >>> 0;
  const rng = new DeterministicMulberryRng(stageSeed);

  if (stageConfig.actNumber === 1) {
    return createGoldenPumpkinFarmyardAct(stageConfig, rng);
  }
  if (stageConfig.actNumber === 2) {
    return createHarvestBarnHayMazeAct(stageConfig, rng);
  }
  if (stageConfig.actNumber === 3) {
    return createBlazingThanksgivingKitchenAct(stageConfig, rng);
  }
  return createBanquetHallFreedomWoodsAct(stageConfig, rng);
}

function createBaseStageWorldContainer(stageConfig) {
  const worldWidthPx = stageConfig.lengthMeters * STORYBOOK_CANVAS_DIMENSIONS.pixelsPerMeter + 420;
  return {
    actNumber: stageConfig.actNumber,
    stageConfig,
    worldWidthPx,
    heroSpawn: { x: 345, y: 440 },
    farmerSpawn: { x: 58, y: 448 },
    exitGateX: worldWidthPx - 165,
    obstacles: [],
    roastingOvens: [],
    cleaverBlocks: [],
    snapTraps: [],
    surfaceZones: [],
    coverSpots: [],
    pickups: [],
    noiseDecoys: [],
    scenicProps: [],
  };
}

function isPointClearOfStageObstacles(world, px, py, paddingPx = 28, ignoreLowHurdles = false) {
  for (let i = 0; i < world.obstacles.length; i++) {
    const obs = world.obstacles[i];
    if (ignoreLowHurdles && obs.lowHurdle) continue;
    const dx = Math.max(obs.x - px, 0, px - (obs.x + obs.w));
    const dy = Math.max(obs.y - py, 0, py - (obs.y + obs.h));
    if (dx * dx + dy * dy < paddingPx * paddingPx) {
      return false;
    }
  }

  for (let i = 0; i < world.cleaverBlocks.length; i++) {
    const blk = world.cleaverBlocks[i];
    if (distanceBetweenPoints(px, py, blk.x, blk.y) < paddingPx + 36) {
      return false;
    }
  }

  for (let i = 0; i < world.coverSpots.length; i++) {
    const cov = world.coverSpots[i];
    if (distanceBetweenPoints(px, py, cov.x, cov.y) < paddingPx + cov.radius + 10) {
      return false;
    }
  }

  return true;
}

function findClearArenaSpot(world, preferredX, preferredY, clearancePx, rng, ignoreLowHurdles = false) {
  const minY = STORYBOOK_CANVAS_DIMENSIONS.laneTopY + Math.max(46, clearancePx + 10);
  const maxY = STORYBOOK_CANVAS_DIMENSIONS.laneBottomY - Math.max(46, clearancePx + 10);
  const minX = 330;
  const maxX = world.exitGateX - 110;

  const baseX = clampScalar(preferredX, minX, maxX);
  const baseY = clampScalar(preferredY, minY, maxY);

  if (isPointClearOfStageObstacles(world, baseX, baseY, clearancePx, ignoreLowHurdles)) {
    return { x: baseX, y: baseY };
  }

  const candidateOffsets = [
    [0, -78],
    [0, 78],
    [56, -54],
    [-56, 54],
    [0, -142],
    [0, 142],
    [88, 0],
    [-88, 0],
    [96, -110],
    [-96, 110],
    [118, 95],
    [-118, -95],
  ];

  for (let i = 0; i < candidateOffsets.length; i++) {
    const cx = clampScalar(baseX + candidateOffsets[i][0], minX, maxX);
    const cy = clampScalar(baseY + candidateOffsets[i][1], minY, maxY);
    if (isPointClearOfStageObstacles(world, cx, cy, clearancePx, ignoreLowHurdles)) {
      return { x: cx, y: cy };
    }
  }

  for (let attempt = 0; attempt < 18; attempt++) {
    const rx = clampScalar(baseX + rng.nextRange(-145, 145), minX, maxX);
    const ry = rng.nextRange(minY, maxY);
    if (isPointClearOfStageObstacles(world, rx, ry, clearancePx, ignoreLowHurdles)) {
      return { x: rx, y: ry };
    }
  }

  return { x: baseX, y: clampScalar(435, minY, maxY) };
}

function populatePerimeterAndIslandOvens(world, stageConfig, rng) {
  const usableStart = 520;
  const usableSpan = world.exitGateX - usableStart - 240;

  // 1. Perimeter Cast-Iron Roasting Ovens along upper & lower walls
  for (let i = 0; i < stageConfig.ovenCount; i++) {
    const ratio = (i + 0.42) / stageConfig.ovenCount;
    const ovenX = usableStart + ratio * usableSpan + rng.nextRange(-46, 46);
    const onTopWall = i % 2 === 0;
    const ovenY = onTopWall
      ? STORYBOOK_CANVAS_DIMENSIONS.laneTopY - 2
      : STORYBOOK_CANVAS_DIMENSIONS.laneBottomY + 8;
    const aimAngle = onTopWall ? Math.PI * 0.5 : -Math.PI * 0.5;

    world.roastingOvens.push({
      id: `oven_${stageConfig.actNumber}_${i}`,
      x: ovenX,
      y: ovenY,
      onTopWall,
      isFreestandingIsland: false,
      mouthX: ovenX,
      mouthY: onTopWall ? ovenY + 28 : ovenY - 28,
      aimAngle: aimAngle + rng.nextRange(-0.11, 0.11),
      phase: i % 3 === 0 ? 'telegraph' : 'cooldown',
      phaseTimer: 0.42 + (i % 3) * 0.62,
      doorOpenProgress: i % 3 === 0 ? 0.55 : 0,
      rackSlideProgress: i % 3 === 0 ? 0.45 : 0,
      thermometerTempF: i % 3 === 0 ? 395 : 315,
      grazedThisCycle: false,
      countedDodgeThisCycle: false,
    });
  }

  // 2. Freestanding Heavy Cast-Iron Island Roasting Stoves
  const islandCount = stageConfig.islandOvenCount || 1;
  for (let k = 0; k < islandCount; k++) {
    const frac = (k + 0.55) / islandCount;
    const rawX = usableStart + 220 + frac * (usableSpan - 320);
    const rawY = k % 2 === 0 ? 305 : 555;
    const placed = findClearArenaSpot(world, rawX, rawY, 64, rng, false);
    const shootDownward = placed.y < 430;
    const aimAngle = shootDownward ? Math.PI * 0.44 : -Math.PI * 0.44;

    world.roastingOvens.push({
      id: `island_oven_${stageConfig.actNumber}_${k}`,
      x: placed.x,
      y: placed.y,
      onTopWall: shootDownward,
      isFreestandingIsland: true,
      mouthX: placed.x + 14,
      mouthY: shootDownward ? placed.y + 30 : placed.y - 30,
      aimAngle,
      phase: k % 2 === 0 ? 'blasting' : 'telegraph',
      phaseTimer: 0.85,
      doorOpenProgress: k % 2 === 0 ? 1 : 0.6,
      rackSlideProgress: k % 2 === 0 ? 1 : 0.5,
      thermometerTempF: k % 2 === 0 ? 450 : 405,
      grazedThisCycle: false,
      countedDodgeThisCycle: false,
    });

    world.obstacles.push({
      kind: 'cast_iron_stove_footprint',
      x: placed.x - 42,
      y: placed.y - 30,
      w: 84,
      h: 60,
      lowHurdle: false,
      blocksVision: true,
      hiddenUnderOvenArt: true,
    });
  }
}

function populateWallAnchoredCorneringGates(world, stageConfig, rng) {
  const gateCfg = HAZARD_BALANCE_TABLE.corneringGate;
  const gateIntervals = stageConfig.actNumber === 1 ? 2 : 3;
  const span = world.exitGateX - 980;
  const laneTop = STORYBOOK_CANVAS_DIMENSIONS.laneTopY;
  const laneBot = STORYBOOK_CANVAS_DIMENSIONS.laneBottomY;

  for (let g = 0; g < gateIntervals; g++) {
    const gateX = 900 + ((g + 0.45) / gateIntervals) * span + rng.nextRange(-35, 35);
    const anchoredTop = g % 2 === 0;
    const wingHeight = 112;

    if (anchoredTop) {
      // Wall-anchored post wing from top wall down to swinging gate hinge!
      world.obstacles.push({
        id: `gate_wing_${stageConfig.actNumber}_${g}`,
        kind: 'gate_post_wing',
        x: gateX + 2,
        y: laneTop - 4,
        w: 28,
        h: wingHeight,
        lowHurdle: false,
        blocksVision: true,
      });

      world.obstacles.push({
        id: `corner_gate_${stageConfig.actNumber}_${g}`,
        kind: 'swinging_cornering_gate',
        isCorneringGate: true,
        isOpenGate: true,
        gateClosedTimer: 0,
        gateCooldownTimer: 0,
        vaultedCounted: false,
        x: gateX,
        y: laneTop - 4 + wingHeight,
        w: gateCfg.widthPx,
        h: gateCfg.heightPx,
        lowHurdle: false,
        blocksVision: false,
      });
    } else {
      const wingY = laneBot + 4 - wingHeight;
      world.obstacles.push({
        id: `gate_wing_${stageConfig.actNumber}_${g}`,
        kind: 'gate_post_wing',
        x: gateX + 2,
        y: wingY,
        w: 28,
        h: wingHeight,
        lowHurdle: false,
        blocksVision: true,
      });

      world.obstacles.push({
        id: `corner_gate_${stageConfig.actNumber}_${g}`,
        kind: 'swinging_cornering_gate',
        isCorneringGate: true,
        isOpenGate: true,
        gateClosedTimer: 0,
        gateCooldownTimer: 0,
        vaultedCounted: false,
        x: gateX,
        y: wingY - gateCfg.heightPx,
        w: gateCfg.widthPx,
        h: gateCfg.heightPx,
        lowHurdle: false,
        blocksVision: false,
      });
    }
  }
}

function populateCleaverStationsAndTraps(world, stageConfig, rng, trapCount = 0) {
  const usableStart = 580;
  const usableSpan = world.exitGateX - usableStart - 240;

  for (let i = 0; i < stageConfig.cleaverBlockCount; i++) {
    const ratio = (i + 0.58) / stageConfig.cleaverBlockCount;
    const rawX = usableStart + 80 + ratio * (usableSpan - 100) + rng.nextRange(-34, 34);
    const rawY = rng.nextRange(245, 625);
    const placed = findClearArenaSpot(world, rawX, rawY, 54, rng, false);

    world.cleaverBlocks.push({
      id: `cleaver_${stageConfig.actNumber}_${i}`,
      x: placed.x,
      y: placed.y,
      state: i % 2 === 0 ? 'telegraph' : 'rest',
      timer: 0.35 + (i % 3) * 0.4,
      grazed: false,
    });
  }

  for (let t = 0; t < trapCount; t++) {
    const ratio = (t + 0.45) / Math.max(1, trapCount);
    const rawX = 560 + ratio * (world.exitGateX - 820) + rng.nextRange(-30, 30);
    const rawY = clampScalar(435 + rng.nextRange(-185, 185), 210, 665);
    const placed = findClearArenaSpot(world, rawX, rawY, 34, rng, false);
    world.snapTraps.push({
      x: placed.x,
      y: placed.y,
      rearmTimer: 0,
      jumpedOverBonusGiven: false,
    });
  }
}

function populateCollectiblesAndCoverTrail(world, stageConfig, rng) {
  const startX = 365;
  const endX = world.exitGateX - 145;
  let cursorX = startX;
  let index = 0;

  while (cursorX < endX) {
    const rawCoverY = clampScalar(
      235 + ((index * 173) % 415) + rng.nextRange(-30, 30),
      198,
      672,
    );

    const useSoupPot = index % 3 === 1 || (stageConfig.coverKind === 'soup_pot' && index % 2 === 0);
    const chosenCoverKind = useSoupPot
      ? 'soup_pot'
      : index % 2 === 0
        ? stageConfig.coverKind
        : stageConfig.secondaryCoverKind || stageConfig.coverKind;
    const coverRadius = chosenCoverKind === 'soup_pot' ? 40 : 45;
    const placedCover = findClearArenaSpot(world, cursorX, rawCoverY, coverRadius + 16, rng, false);

    world.coverSpots.push({
      id: `cover_${stageConfig.actNumber}_${index}`,
      kind: chosenCoverKind,
      label: chosenCoverKind === 'soup_pot' ? 'Simmering Soup Pot' : stageConfig.coverLabel,
      x: placedCover.x,
      y: placedCover.y,
      radius: coverRadius,
      rustleTimer: 0,
      visitedByHero: false,
    });

    // De-conflicted risk-reward arc of Sweet Corn Cobs & Golden Acorns
    const arcY = clampScalar(435 + Math.sin(index * 1.35) * 190, 190, 680);
    for (let c = 0; c < 4; c++) {
      const cornSpot = findClearArenaSpot(
        world,
        cursorX + 62 + c * 42,
        clampScalar(arcY + (c - 1.5) * 22, 182, 688),
        22,
        rng,
        true,
      );
      world.pickups.push({
        kind: 'corn',
        x: cornSpot.x,
        y: cornSpot.y,
        radius: 15,
        collected: false,
      });
    }

    if (index % 2 === 0) {
      const acornSpot = findClearArenaSpot(
        world,
        cursorX + 150,
        clampScalar(790 - arcY, 200, 670),
        25,
        rng,
        true,
      );
      world.pickups.push({
        kind: 'golden_acorn',
        x: acornSpot.x,
        y: acornSpot.y,
        radius: 18,
        collected: false,
      });
    }

    if (index === 2 || index === 6) {
      const shieldSpot = findClearArenaSpot(
        world,
        cursorX + 208,
        clampScalar(430 + rng.nextRange(-135, 135), 205, 660),
        24,
        rng,
        true,
      );
      world.pickups.push({
        kind: 'cranberry_shield',
        x: shieldSpot.x,
        y: shieldSpot.y,
        radius: 17,
        collected: false,
      });
    } else if (index === 4 || index === 8) {
      const pepperSpot = findClearArenaSpot(
        world,
        cursorX + 208,
        clampScalar(430 + rng.nextRange(-135, 135), 205, 660),
        24,
        rng,
        true,
      );
      world.pickups.push({
        kind: 'pepper_turbo',
        x: pepperSpot.x,
        y: pepperSpot.y,
        radius: 17,
        collected: false,
      });
    }

    if (index % 3 === 1) {
      const bellSpot = findClearArenaSpot(
        world,
        cursorX + 108,
        clampScalar(430 + rng.nextSign() * 170, 210, 660),
        34,
        rng,
        false,
      );
      world.noiseDecoys.push({
        id: `decoy_${stageConfig.actNumber}_${index}`,
        kind: stageConfig.actNumber <= 2 ? 'scarecrow_bell' : 'copper_pot_rack',
        x: bellSpot.x,
        y: bellSpot.y,
        radius: 24,
        cooldownTimer: 0,
        wobbleTimer: 0,
      });
    }

    cursorX += 385;
    index += 1;
  }
}

export function createGoldenPumpkinFarmyardAct(stageConfig, rng) {
  const world = createBaseStageWorldContainer(stageConfig);
  populateWallAnchoredCorneringGates(world, stageConfig, rng);

  for (let x = 490; x < world.exitGateX - 250; x += 345) {
    const laneY = rng.nextRange(225, 565);
    const isLowFence = rng.nextFloat() < 0.64;
    if (isPointClearOfStageObstacles(world, x + 28, laneY + 45, 56, false)) {
      world.obstacles.push({
        kind: isLowFence ? 'split_rail_fence' : 'wagon_crate',
        x,
        y: laneY,
        w: isLowFence ? 38 : 78,
        h: isLowFence ? 114 : 68,
        lowHurdle: isLowFence,
        blocksVision: !isLowFence,
      });
    }

    world.scenicProps.push({
      kind: 'giant_pumpkin_patch',
      x: x - 45,
      y: rng.nextFloat() < 0.5 ? 112 : 756,
      scale: rng.nextRange(0.92, 1.28),
    });
  }

  populatePerimeterAndIslandOvens(world, stageConfig, rng);
  populateCleaverStationsAndTraps(world, stageConfig, rng, 0);
  populateCollectiblesAndCoverTrail(world, stageConfig, rng);

  for (let x = 620; x < world.exitGateX - 260; x += 345) {
    const surfSpot = findClearArenaSpot(
      world,
      x,
      clampScalar(430 + rng.nextRange(-155, 155), 215, 665),
      46,
      rng,
      true,
    );
    world.surfaceZones.push({
      kind: rng.nextFloat() < 0.38 ? 'butter' : 'gravy',
      x: surfSpot.x,
      y: surfSpot.y,
      radiusX: 58,
      radiusY: 36,
      farmerSlipCooldown: 0,
    });
  }

  return world;
}

export function createHarvestBarnHayMazeAct(stageConfig, rng) {
  const world = createBaseStageWorldContainer(stageConfig);
  populateWallAnchoredCorneringGates(world, stageConfig, rng);

  for (let x = 460; x < world.exitGateX - 230; x += 315) {
    const upperWall = ((x / 315) | 0) % 2 === 0;
    const baleY = upperWall ? 198 : 492;
    if (isPointClearOfStageObstacles(world, x + 44, baleY + 68, 62, false)) {
      world.obstacles.push({
        kind: 'hay_bale_wall',
        x,
        y: baleY,
        w: 88,
        h: 136,
        lowHurdle: false,
        blocksVision: true,
      });
    }

    const hurdleY = upperWall ? 548 : 258;
    if (isPointClearOfStageObstacles(world, x + 170, hurdleY + 21, 44, false)) {
      world.obstacles.push({
        kind: 'grain_trough_hurdle',
        x: x + 135,
        y: hurdleY,
        w: 76,
        h: 42,
        lowHurdle: true,
        blocksVision: false,
      });
    }
  }

  populatePerimeterAndIslandOvens(world, stageConfig, rng);
  populateCleaverStationsAndTraps(world, stageConfig, rng, 14);
  populateCollectiblesAndCoverTrail(world, stageConfig, rng);

  for (let x = 545; x < world.exitGateX - 240; x += 315) {
    const upperWall = ((x / 315) | 0) % 2 === 0;
    const gravySpot = findClearArenaSpot(world, x, upperWall ? 430 : 350, 48, rng, true);
    world.surfaceZones.push({
      kind: 'gravy',
      x: gravySpot.x,
      y: gravySpot.y,
      radiusX: 60,
      radiusY: 38,
      farmerSlipCooldown: 0,
    });
  }

  return world;
}

export function createBlazingThanksgivingKitchenAct(stageConfig, rng) {
  const world = createBaseStageWorldContainer(stageConfig);
  populateWallAnchoredCorneringGates(world, stageConfig, rng);

  for (let x = 450; x < world.exitGateX - 230; x += 305) {
    const islandY = clampScalar(255 + (((x / 305) | 0) % 3) * 145, 220, 558);
    if (isPointClearOfStageObstacles(world, x + 54, islandY + 38, 64, false)) {
      world.obstacles.push({
        kind: 'kitchen_butcher_island',
        x,
        y: islandY,
        w: 110,
        h: 76,
        lowHurdle: false,
        blocksVision: true,
      });
    }

    const hurdleY = clampScalar(islandY + (islandY > 420 ? -108 : 114), 212, 638);
    if (isPointClearOfStageObstacles(world, x + 170, hurdleY + 20, 44, false)) {
      world.obstacles.push({
        kind: 'cutting_board_hurdle',
        x: x + 140,
        y: hurdleY,
        w: 66,
        h: 40,
        lowHurdle: true,
        blocksVision: false,
      });
    }
  }

  populatePerimeterAndIslandOvens(world, stageConfig, rng);
  populateCleaverStationsAndTraps(world, stageConfig, rng, 18);
  populateCollectiblesAndCoverTrail(world, stageConfig, rng);

  for (let x = 590; x < world.exitGateX - 230; x += 305) {
    const butterSpot = findClearArenaSpot(
      world,
      x,
      clampScalar(430 + rng.nextRange(-165, 165), 215, 660),
      50,
      rng,
      true,
    );
    world.surfaceZones.push({
      kind: 'butter',
      x: butterSpot.x,
      y: butterSpot.y,
      radiusX: 64,
      radiusY: 40,
      farmerSlipCooldown: 0,
    });

    if (rng.nextFloat() < 0.65) {
      const gravySpot = findClearArenaSpot(
        world,
        x - 95,
        clampScalar(790 - butterSpot.y, 215, 660),
        46,
        rng,
        true,
      );
      world.surfaceZones.push({
        kind: 'gravy',
        x: gravySpot.x,
        y: gravySpot.y,
        radiusX: 56,
        radiusY: 36,
        farmerSlipCooldown: 0,
      });
    }
  }

  return world;
}

export function createBanquetHallFreedomWoodsAct(stageConfig, rng) {
  const world = createBaseStageWorldContainer(stageConfig);
  populateWallAnchoredCorneringGates(world, stageConfig, rng);

  for (let x = 460; x < world.exitGateX - 240; x += 320) {
    const rowY = ((x / 320) | 0) % 2 === 0 ? 245 : 495;
    if (isPointClearOfStageObstacles(world, x + 67, rowY + 42, 68, false)) {
      world.obstacles.push({
        kind: 'mahogany_banquet_table',
        x,
        y: rowY,
        w: 134,
        h: 84,
        lowHurdle: false,
        blocksVision: true,
      });
    }

    const stoolY = rowY > 400 ? 280 : 555;
    if (isPointClearOfStageObstacles(world, x + 195, stoolY + 23, 44, false)) {
      world.obstacles.push({
        kind: 'silver_platter_footstool',
        x: x + 165,
        y: stoolY,
        w: 64,
        h: 46,
        lowHurdle: true,
        blocksVision: false,
      });
    }
  }

  populatePerimeterAndIslandOvens(world, stageConfig, rng);
  populateCleaverStationsAndTraps(world, stageConfig, rng, 18);
  populateCollectiblesAndCoverTrail(world, stageConfig, rng);

  for (let x = 610; x < world.exitGateX - 240; x += 320) {
    const surfSpot = findClearArenaSpot(
      world,
      x,
      420 + rng.nextRange(-90, 90),
      50,
      rng,
      true,
    );
    world.surfaceZones.push({
      kind: ((x / 320) | 0) % 2 === 0 ? 'gravy' : 'butter',
      x: surfSpot.x,
      y: surfSpot.y,
      radiusX: 64,
      radiusY: 40,
      farmerSlipCooldown: 0,
    });
  }

  return world;
}
