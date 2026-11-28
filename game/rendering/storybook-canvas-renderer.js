// ============================================================================
// Gobble Break: The Great Thanksgiving Escape
// Module 10 — 2.5D Oblique Autumn Storybook Canvas Scene Compositor
// Orchestrates Title Poster Diorama, 4 Biomes, Depth-Sorted Actors & Hazards
// ============================================================================

import {
  STORYBOOK_CANVAS_DIMENSIONS,
} from '../config/campaign-balance.js';
import { clampScalar } from '../core/seeded-random-and-math.js';
import {
  renderFarmerVisionConeBeam,
  renderExpressiveTurkeyHero,
  renderCoverSpotWithPeekingTurkey,
  renderFarmerBarnabySprite,
  renderBiscuitFarmHoundSprite,
  renderPlayerGobbleDecoyProp,
} from './turkey-and-farmer-sprites.js';
import {
  renderRoastingOvenFloorTelegraphs,
  renderBlazingCastIronRoastingOven,
  renderOvenVolumetricFlameCone,
  drawMirrorSteelCarvingKnife,
  renderSpinningCarvingKnives,
  renderAerialFallingCarvingKnives,
  renderButcherCleaverChopStation,
  renderSolidObstacleOrCorneringGate,
  renderHarvestPickupItem,
  renderHerbButterSmokeClouds,
} from './ovens-knives-and-props-art.js';

export class AutumnStorybookCanvasRenderer {
  constructor(canvasElement) {
    this.canvas = canvasElement;
    this.ctx = canvasElement.getContext('2d', { alpha: false });
    this.width = STORYBOOK_CANVAS_DIMENSIONS.width;
    this.height = STORYBOOK_CANVAS_DIMENSIONS.height;
    this.drawStorybookPumpkin = this.drawStorybookPumpkin.bind(this);
  }

  renderCampaignFrame(renderState) {
    const ctx = this.ctx;
    const {
      mode,
      timeSeconds,
      cameraScrollX,
      cameraFocusX,
      cameraFocusY,
      cameraZoom,
      cameraShakeOffset,
      stageWorld,
      turkeyHero,
      farmerPursuer,
      farmHound,
      hazardDirector,
      pickupsManager,
      vfxSystem,
      worldPointer,
    } = renderState;

    ctx.save();
    if (cameraShakeOffset) {
      ctx.translate(cameraShakeOffset.x, cameraShakeOffset.y);
    }

    if (mode === 'title') {
      this.renderTitlePosterShowcaseScene(ctx, timeSeconds, turkeyHero, vfxSystem);
      ctx.restore();
      return;
    }

    const zoom = cameraZoom || STORYBOOK_CANVAS_DIMENSIONS.defaultCameraZoom || 1.72;
    const anchorX = STORYBOOK_CANVAS_DIMENSIONS.anchorScreenX || 640;
    const anchorY = STORYBOOK_CANVAS_DIMENSIONS.anchorScreenY || 398;
    const focusX =
      cameraFocusX !== undefined && cameraFocusX !== null
        ? cameraFocusX
        : (cameraScrollX || 0) + anchorX / zoom;
    const focusY =
      cameraFocusY !== undefined && cameraFocusY !== null
        ? cameraFocusY
        : 432;

    const viewLeftX = focusX - anchorX / zoom;
    const viewRightX = focusX + (this.width - anchorX) / zoom;

    // Base dark oak backdrop before zoomed world layer
    ctx.fillStyle = '#1b0c04';
    ctx.fillRect(-20, -20, this.width + 40, this.height + 40);

    ctx.save();
    ctx.translate(anchorX, anchorY);
    ctx.scale(zoom, zoom);
    ctx.translate(-focusX, -focusY);

    this.renderStageFloorAndArchitecture(ctx, stageWorld, viewLeftX, viewRightX, timeSeconds);
    this.renderSurfaceSpillZones(ctx, stageWorld.surfaceZones, viewLeftX, viewRightX, timeSeconds);
    this.renderTurkeyFootprintBreadcrumbTrail(ctx, turkeyHero.footprintTrail);
    renderFarmerVisionConeBeam(ctx, farmerPursuer, timeSeconds);
    this.renderSnapFootTraps(ctx, stageWorld.snapTraps, viewLeftX, viewRightX);
    renderRoastingOvenFloorTelegraphs(ctx, stageWorld.roastingOvens, timeSeconds);

    // Build depth-sorted (Y-sorted) 2.5D draw list so characters & props overlap naturally
    const drawables = [];

    for (let i = 0; i < stageWorld.roastingOvens.length; i++) {
      const oven = stageWorld.roastingOvens[i];
      if (oven.x < viewLeftX - 260 || oven.x > viewRightX + 260) continue;
      drawables.push({
        sortY: oven.y,
        render: () => renderBlazingCastIronRoastingOven(ctx, oven, timeSeconds),
      });
    }

    for (let i = 0; i < stageWorld.obstacles.length; i++) {
      const obs = stageWorld.obstacles[i];
      if (obs.hiddenUnderOvenArt) continue;
      if (obs.x + obs.w < viewLeftX - 140 || obs.x > viewRightX + 140) continue;
      drawables.push({
        sortY: obs.y + obs.h,
        render: () => renderSolidObstacleOrCorneringGate(ctx, obs, this.drawStorybookPumpkin),
      });
    }

    for (let i = 0; i < stageWorld.cleaverBlocks.length; i++) {
      const block = stageWorld.cleaverBlocks[i];
      if (block.x < viewLeftX - 140 || block.x > viewRightX + 140) continue;
      drawables.push({
        sortY: block.y + 18,
        render: () => renderButcherCleaverChopStation(ctx, block, timeSeconds),
      });
    }

    for (let i = 0; i < stageWorld.coverSpots.length; i++) {
      const spot = stageWorld.coverSpots[i];
      if (spot.x < viewLeftX - 130 || spot.x > viewRightX + 130) continue;
      const heroInside = turkeyHero.isHiddenInCover && turkeyHero.activeCoverSpot === spot;
      drawables.push({
        sortY: spot.y + 20,
        render: () => renderCoverSpotWithPeekingTurkey(ctx, spot, heroInside, turkeyHero, timeSeconds),
      });
    }

    for (let i = 0; i < stageWorld.pickups.length; i++) {
      const item = stageWorld.pickups[i];
      if (item.x < viewLeftX - 80 || item.x > viewRightX + 80) continue;
      drawables.push({
        sortY: item.y,
        render: () => renderHarvestPickupItem(ctx, item, pickupsManager.bobPhase + i * 0.7),
      });
    }

    for (let i = 0; i < stageWorld.noiseDecoys.length; i++) {
      const decoy = stageWorld.noiseDecoys[i];
      if (decoy.x < viewLeftX - 90 || decoy.x > viewRightX + 90) continue;
      drawables.push({
        sortY: decoy.y + 12,
        render: () => this.renderEnvironmentNoiseBellProp(ctx, decoy, timeSeconds),
      });
    }

    if (pickupsManager.activeGobbleDecoys && pickupsManager.activeGobbleDecoys.length > 0) {
      for (let i = 0; i < pickupsManager.activeGobbleDecoys.length; i++) {
        const gd = pickupsManager.activeGobbleDecoys[i];
        drawables.push({
          sortY: gd.y + 10,
          render: () => renderPlayerGobbleDecoyProp(ctx, gd, timeSeconds),
        });
      }
    }

    if (!turkeyHero.isHiddenInCover) {
      drawables.push({
        sortY: turkeyHero.y + 12,
        render: () => renderExpressiveTurkeyHero(ctx, turkeyHero, stageWorld.coverSpots, timeSeconds),
      });
    }

    drawables.push({
      sortY: farmerPursuer.y + 14,
      render: () => renderFarmerBarnabySprite(ctx, farmerPursuer, timeSeconds),
    });

    if (farmHound && farmHound.active) {
      drawables.push({
        sortY: farmHound.y + 11,
        render: () => renderBiscuitFarmHoundSprite(ctx, farmHound),
      });
    }

    drawables.sort((a, b) => a.sortY - b.sortY);
    for (let i = 0; i < drawables.length; i++) {
      drawables[i].render();
    }

    // Herb-Butter Smoke Baster Clouds, Volumetric Oven Flame Cones & Carving Knives on top
    renderHerbButterSmokeClouds(ctx, pickupsManager.smokeBasterClouds);

    for (let i = 0; i < stageWorld.roastingOvens.length; i++) {
      const oven = stageWorld.roastingOvens[i];
      if (oven.phase === 'blasting') {
        renderOvenVolumetricFlameCone(ctx, oven, timeSeconds);
      }
    }

    this.renderOvenEmberProjectiles(ctx, hazardDirector.ovenEmberProjectiles);
    renderAerialFallingCarvingKnives(ctx, hazardDirector.aerialFallingKnives, timeSeconds);
    renderSpinningCarvingKnives(ctx, hazardDirector.spinningKnives);
    this.renderStageExitSanctuaryArch(ctx, stageWorld, timeSeconds);

    if (vfxSystem) {
      vfxSystem.renderWorldSpaceParticlesAndPopups(ctx);
    }

    // De-conflicted Comic Speech Bubbles kept cleanly inside the 4-edge HUD safe window!
    const safeLeftWorld = focusX + ((STORYBOOK_CANVAS_DIMENSIONS.hudSafeLeftPx || 222) - anchorX) / zoom;
    const safeRightWorld = focusX + ((STORYBOOK_CANVAS_DIMENSIONS.hudSafeRightPx || 1058) - anchorX) / zoom;
    const safeTopWorld = focusY + ((STORYBOOK_CANVAS_DIMENSIONS.hudSafeTopPx || 72) + 18 - anchorY) / zoom;
    const safeBotWorld = focusY + ((STORYBOOK_CANVAS_DIMENSIONS.hudSafeBottomPx || 724) - 18 - anchorY) / zoom;

    this.renderDeconflictedStageSpeechBubbles(
      ctx,
      safeLeftWorld,
      safeRightWorld,
      safeTopWorld,
      safeBotWorld,
      farmerPursuer,
      turkeyHero,
      farmHound,
      vfxSystem ? vfxSystem.floatingPopups : [],
    );

    if (mode === 'playing' && worldPointer && worldPointer.active) {
      this.renderPointerAimReticle(ctx, turkeyHero, worldPointer);
    }

    ctx.restore();

    if (vfxSystem) {
      vfxSystem.renderScreenSpaceLeavesAndDangerVignette(ctx, farmerPursuer, turkeyHero, timeSeconds);
    }

    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // Dramatic Animated Title Screen Poster Diorama (Right-Side Showcase)
  // ---------------------------------------------------------------------------

  renderTitlePosterShowcaseScene(ctx, timeSeconds, liveHeroRef, vfxSystem) {
    // 1. Rich Autumn Sunset Sky Gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, 495);
    skyGrad.addColorStop(0, '#2b0d04');
    skyGrad.addColorStop(0.32, '#7c2d12');
    skyGrad.addColorStop(0.68, '#d97706');
    skyGrad.addColorStop(1, '#fbbf24');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, this.width, this.height);

    // Warm golden harvest sun & volumetric crepuscular rays centered in showcase window
    const sunX = 668;
    const sunY = 252;
    const sunGrad = ctx.createRadialGradient(sunX, sunY, 18, sunX, sunY, 440);
    sunGrad.addColorStop(0, 'rgba(254, 249, 195, 0.92)');
    sunGrad.addColorStop(0.35, 'rgba(251, 191, 36, 0.44)');
    sunGrad.addColorStop(0.75, 'rgba(234, 88, 12, 0.14)');
    sunGrad.addColorStop(1, 'rgba(45, 21, 9, 0)');
    ctx.fillStyle = sunGrad;
    ctx.fillRect(0, 0, this.width, this.height);

    ctx.save();
    ctx.translate(sunX, sunY);
    for (let ray = 0; ray < 7; ray++) {
      const ang = -Math.PI * 0.92 + ray * 0.28 + Math.sin(timeSeconds * 0.6 + ray) * 0.02;
      ctx.save();
      ctx.rotate(ang);
      ctx.fillStyle = 'rgba(254, 240, 138, 0.08)';
      ctx.beginPath();
      ctx.moveTo(0, -8);
      ctx.lineTo(540, -56);
      ctx.lineTo(540, 56);
      ctx.lineTo(0, 8);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    // 2. Distant Autumn Orchard Ridges & Maple Tree Canopies
    ctx.fillStyle = '#5c240d';
    ctx.beginPath();
    ctx.moveTo(0, 448);
    ctx.quadraticCurveTo(330, 382, 690, 428);
    ctx.quadraticCurveTo(995, 462, 1280, 398);
    ctx.lineTo(1280, 800);
    ctx.lineTo(0, 800);
    ctx.closePath();
    ctx.fill();

    this.drawPosterAutumnMapleTree(ctx, 472, 438, 0.88, timeSeconds);
    this.drawPosterAutumnMapleTree(ctx, 892, 432, 0.96, timeSeconds + 1.4);

    // 3. Detailed Timber-Framed Red Harvest Barn with Cupola & Hayloft
    ctx.save();
    ctx.translate(724, 248);
    // Barn shadow
    ctx.fillStyle = 'rgba(20, 8, 3, 0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 178, 118, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cupola vent on roof peak
    ctx.fillStyle = '#7f1d1d';
    ctx.strokeStyle = '#241006';
    ctx.lineWidth = 2.5;
    ctx.fillRect(-20, -78, 40, 28);
    ctx.strokeRect(-20, -78, 40, 28);
    ctx.fillStyle = '#3b2114';
    ctx.beginPath();
    ctx.moveTo(-26, -76);
    ctx.lineTo(0, -96);
    ctx.lineTo(26, -76);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Gambrel barn body
    ctx.fillStyle = '#991b1b';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-102, 58);
    ctx.lineTo(-78, -12);
    ctx.lineTo(0, -54);
    ctx.lineTo(78, -12);
    ctx.lineTo(102, 58);
    ctx.lineTo(102, 176);
    ctx.lineTo(-102, 176);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Vertical barn board siding lines
    ctx.strokeStyle = 'rgba(45, 12, 8, 0.35)';
    ctx.lineWidth = 1.6;
    for (let bx = -84; bx <= 84; bx += 21) {
      ctx.beginPath();
      ctx.moveTo(bx, 10);
      ctx.lineTo(bx, 174);
      ctx.stroke();
    }

    // Crisp cream gambrel roof eaves trim
    ctx.strokeStyle = '#fef3c7';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(-106, 60);
    ctx.lineTo(-80, -14);
    ctx.lineTo(0, -56);
    ctx.lineTo(80, -14);
    ctx.lineTo(106, 60);
    ctx.stroke();

    // Hayloft window with golden straw peeking out
    ctx.fillStyle = '#241006';
    ctx.fillRect(-24, 4, 48, 42);
    ctx.strokeStyle = '#fef3c7';
    ctx.lineWidth = 3;
    ctx.strokeRect(-24, 4, 48, 42);
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.ellipse(0, 42, 18, 7, 0, Math.PI, Math.PI * 2);
    ctx.fill();

    // Double X-braced barn doors
    ctx.fillStyle = '#7f1d1d';
    ctx.fillRect(-38, 78, 76, 96);
    ctx.strokeStyle = '#fef3c7';
    ctx.lineWidth = 3.8;
    ctx.strokeRect(-38, 78, 76, 96);
    ctx.beginPath();
    ctx.moveTo(0, 78);
    ctx.lineTo(0, 174);
    ctx.moveTo(-38, 78);
    ctx.lineTo(0, 174);
    ctx.moveTo(0, 78);
    ctx.lineTo(-38, 174);
    ctx.moveTo(0, 78);
    ctx.lineTo(38, 174);
    ctx.moveTo(38, 78);
    ctx.lineTo(0, 174);
    ctx.stroke();
    ctx.restore();

    // Split-rail wooden pasture fence along horizon
    ctx.save();
    ctx.strokeStyle = '#241006';
    ctx.lineWidth = 2;
    for (let fx = 420; fx <= 875; fx += 76) {
      ctx.fillStyle = '#78350f';
      ctx.fillRect(fx, 422, 82, 7);
      ctx.strokeRect(fx, 422, 82, 7);
      ctx.fillRect(fx, 437, 82, 7);
      ctx.strokeRect(fx, 437, 82, 7);
      ctx.fillStyle = '#5c331c';
      ctx.fillRect(fx - 3, 412, 10, 42);
      ctx.strokeRect(fx - 3, 412, 10, 42);
    }
    ctx.restore();

    // 4. Foreground Farmyard-to-Kitchen Cobblestone & Earth Path
    const groundGrad = ctx.createLinearGradient(0, 445, 0, this.height);
    groundGrad.addColorStop(0, '#783f1d');
    groundGrad.addColorStop(0.5, '#4e2610');
    groundGrad.addColorStop(1, '#230f05');
    ctx.fillStyle = groundGrad;
    ctx.fillRect(0, 450, this.width, this.height - 450);

    // Warm flagstone stepping stones across the chase lane
    const stones = [
      [485, 628, 44, 16],
      [565, 608, 50, 18],
      [648, 594, 48, 18],
      [732, 616, 52, 19],
      [818, 596, 48, 17],
    ];
    for (let s = 0; s < stones.length; s++) {
      const st = stones[s];
      ctx.fillStyle = 'rgba(180, 130, 92, 0.28)';
      ctx.strokeStyle = 'rgba(30, 13, 5, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(st[0], st[1], st[2], st[3], -0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // 5. Poster Cast-Iron 425°F Roasting Oven with Open Door, Sliding Rack & Roaring Fire!
    ctx.save();
    ctx.translate(822, 535);
    ctx.scale(0.84, 0.84);
    ctx.translate(-822, -535);
    this.renderPosterRoastingStove(ctx, 822, 535, timeSeconds);
    ctx.restore();

    // 6. Flying Spinning Carving Knife slicing through the air with bright white crescent slash!
    ctx.save();
    ctx.translate(612, 352 + Math.sin(timeSeconds * 8) * 5);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.94)';
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.arc(0, 0, 30, -Math.PI * 0.85, Math.PI * 0.25);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.68)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 36, -Math.PI * 0.65, Math.PI * 0.15);
    ctx.stroke();
    ctx.rotate(-2.75 + Math.sin(timeSeconds * 6) * 0.25);
    drawMirrorSteelCarvingKnife(ctx, 1.72);
    ctx.restore();

    // 7. Poster Farmer Barnaby lunging with Catcher Net in Left Hand & Carving Knife in Right Hand!
    const farmerBob = Math.sin(timeSeconds * 6.5) * 5;
    const mockFarmer = {
      x: 696,
      y: 492 + farmerBob,
      facingAngle: Math.PI - 0.14,
      state: 'cornering',
      equippedTool: 'catcher_net',
      offhandCarvingKnife: true,
      stridePhase: timeSeconds * 9.5,
      lungeTimer: 0.2,
      slipStunTimer: 0,
      smokeBlindTimer: 0,
    };
    ctx.save();
    ctx.translate(mockFarmer.x, mockFarmer.y);
    ctx.scale(1.98, 1.98);
    ctx.translate(-mockFarmer.x, -mockFarmer.y);
    renderFarmerBarnabySprite(ctx, mockFarmer, timeSeconds);
    ctx.restore();

    // 8. Poster Oak Butcher Block with Gleaming Mirror-Steel Carving Knives!
    ctx.save();
    ctx.translate(772, 662);
    ctx.scale(0.86, 0.86);
    ctx.translate(-772, -662);
    this.renderPosterButcherBlockWithKnives(ctx, 772, 662, timeSeconds);
    ctx.restore();

    // 9. Poster Plucky Turkey Hero (reflects currently selected Turkey Breed!)
    const turkeyBounce = Math.abs(Math.sin(timeSeconds * 8.5)) * 11;
    const mockTurkey = {
      x: 534,
      y: 576,
      jumpHeightZ: turkeyBounce,
      facingAngle: -0.2,
      stridePhase: timeSeconds * 12,
      wingFlapPhase: timeSeconds * 16,
      tailFanOpenness: 0.98,
      bodyLeanAngle: 0.16,
      wattleSwingAngle: Math.sin(timeSeconds * 14) * 0.38,
      beakOpenTimer: Math.sin(timeSeconds * 3) > 0.2 ? 0.2 : 0,
      eyeExpression: 'headband_dash',
      headbandActiveTimer: 1.0,
      hasCastIronTailShield: liveHeroRef ? liveHeroRef.hasCastIronTailShield : true,
      modifiers: liveHeroRef ? liveHeroRef.modifiers : undefined,
      afterimages: [],
    };
    ctx.save();
    ctx.translate(mockTurkey.x, mockTurkey.y);
    ctx.scale(2.36, 2.36);
    ctx.translate(-mockTurkey.x, -mockTurkey.y);
    renderExpressiveTurkeyHero(ctx, mockTurkey, [], timeSeconds);
    ctx.restore();

    // Foreground Harvest Pumpkins, Sweet Corn & Golden Acorns
    this.drawStorybookPumpkin(ctx, 856, 678, 32);
    this.drawStorybookPumpkin(ctx, 678, 690, 26);
    renderHarvestPickupItem(ctx, { kind: 'golden_acorn', x: 632, y: 676 }, timeSeconds * 4);
    renderHarvestPickupItem(ctx, { kind: 'corn', x: 592, y: 690 }, timeSeconds * 4 + 1);

    if (vfxSystem) {
      vfxSystem.renderScreenSpaceLeavesAndDangerVignette(ctx, null, null, timeSeconds);
    }

    // Crisp High-Contrast Comic Speech Callout above Turkey
    this.renderComicSpeechBubble(
      ctx,
      548,
      416,
      'NOT TODAY, GRAVY BOAT!',
      false,
      'turkey',
    );
  }

  drawPosterAutumnMapleTree(ctx, x, y, scale, timeSeconds) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    const sway = Math.sin(timeSeconds * 1.4) * 4;

    // Gnarled oak/maple trunk & branches
    ctx.fillStyle = '#3b1d0c';
    ctx.strokeStyle = '#1e0d05';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-20, 20);
    ctx.quadraticCurveTo(-12, -65, -8 + sway * 0.3, -155);
    ctx.lineTo(12 + sway * 0.3, -155);
    ctx.quadraticCurveTo(14, -65, 22, 20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Multi-hued autumn foliage clusters (crimson, burnt orange, harvest gold)
    const clusters = [
      [-52 + sway, -148, 48, '#991b1b'],
      [42 + sway, -142, 46, '#c2410c'],
      [-8 + sway, -186, 56, '#ea580c'],
      [-34 + sway, -172, 38, '#d97706'],
      [26 + sway, -170, 40, '#f59e0b'],
      [0 + sway, -145, 42, '#fbbf24'],
    ];
    for (let i = 0; i < clusters.length; i++) {
      const c = clusters[i];
      ctx.fillStyle = c[3];
      ctx.beginPath();
      ctx.arc(c[0], c[1], c[2], 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  renderPosterRoastingStove(ctx, x, y, timeSeconds) {
    ctx.save();
    ctx.translate(x, y);

    // Ground hearth shadow
    ctx.fillStyle = 'rgba(12, 5, 2, 0.55)';
    ctx.beginPath();
    ctx.ellipse(-6, 86, 108, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    // Chimney flue pipe + rising smoke puffs
    ctx.fillStyle = '#292524';
    ctx.strokeStyle = '#0c0a09';
    ctx.lineWidth = 3.2;
    ctx.fillRect(10, -225, 36, 142);
    ctx.strokeRect(10, -225, 36, 142);
    ctx.fillStyle = '#44403c';
    ctx.fillRect(6, -162, 44, 9);
    ctx.strokeRect(6, -162, 44, 9);

    for (let sm = 0; sm < 3; sm++) {
      const puffT = ((timeSeconds * 0.7 + sm * 0.33) % 1);
      ctx.fillStyle = `rgba(254, 243, 199, ${(1 - puffT) * 0.25})`;
      ctx.beginPath();
      ctx.arc(28 - puffT * 26, -238 - puffT * 48, 12 + puffT * 16, 0, Math.PI * 2);
      ctx.fill();
    }

    // Cast-iron curved stove legs
    ctx.fillStyle = '#1c1917';
    ctx.fillRect(-74, 58, 22, 26);
    ctx.strokeRect(-74, 58, 22, 26);
    ctx.fillRect(52, 58, 22, 26);
    ctx.strokeRect(52, 58, 22, 26);

    // Heavy riveted cast-iron body + top lip
    ctx.fillStyle = '#1c1917';
    ctx.beginPath();
    ctx.roundRect(-88, -88, 176, 154, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#292524';
    ctx.beginPath();
    ctx.roundRect(-95, -96, 190, 16, 6);
    ctx.fill();
    ctx.stroke();

    // Hinged cast-iron oven door swung open to the right with tempered glass insert!
    ctx.save();
    ctx.translate(46, -42);
    ctx.fillStyle = '#292524';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(48, 12);
    ctx.lineTo(48, 76);
    ctx.lineTo(0, 66);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(251, 146, 60, 0.45)';
    ctx.beginPath();
    ctx.moveTo(8, 12);
    ctx.lineTo(38, 20);
    ctx.lineTo(38, 62);
    ctx.lineTo(8, 54);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Simmering copper basting stockpot on stovetop with steam curls
    ctx.fillStyle = '#b45309';
    ctx.strokeStyle = '#1e0d05';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.roundRect(-62, -136, 68, 40, [5, 5, 14, 14]);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.ellipse(-28, -136, 34, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Brass 425°F thermometer dial gauge on upper right stove face
    ctx.fillStyle = '#fffbeb';
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(54, -60, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(54, -60, 12.5, -Math.PI * 0.3, Math.PI * 0.35);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(54, -60);
    ctx.lineTo(65, -67);
    ctx.stroke();

    // Roaring ambient firebox glow
    const flicker = 0.94 + Math.sin(timeSeconds * 19) * 0.06;
    const fireGrad = ctx.createRadialGradient(-16, -8, 8, -16, -8, 108 * flicker);
    fireGrad.addColorStop(0, 'rgba(254, 249, 195, 0.95)');
    fireGrad.addColorStop(0.4, 'rgba(249, 115, 22, 0.65)');
    fireGrad.addColorStop(0.75, 'rgba(220, 38, 38, 0.28)');
    fireGrad.addColorStop(1, 'rgba(185, 28, 28, 0)');
    ctx.fillStyle = fireGrad;
    ctx.beginPath();
    ctx.arc(-18, -8, 108 * flicker, 0, Math.PI * 2);
    ctx.fill();

    // Dark crimson firebox interior + glowing logs & dancing fire tongues!
    ctx.fillStyle = '#450a0a';
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.roundRect(-64, -48, 104, 74, 8);
    ctx.fill();
    ctx.stroke();

    const innerFireGrad = ctx.createLinearGradient(-12, 24, -12, -46);
    innerFireGrad.addColorStop(0, '#ffffff');
    innerFireGrad.addColorStop(0.28, '#fef08a');
    innerFireGrad.addColorStop(0.65, '#f97316');
    innerFireGrad.addColorStop(1, '#dc2626');
    ctx.fillStyle = innerFireGrad;
    ctx.beginPath();
    ctx.moveTo(-58, 22);
    ctx.lineTo(-46, -28 + Math.sin(timeSeconds * 21) * 6);
    ctx.lineTo(-30, -4);
    ctx.lineTo(-14, -42 - Math.cos(timeSeconds * 19) * 5);
    ctx.lineTo(4, -8);
    ctx.lineTo(20, -32 + Math.sin(timeSeconds * 17) * 6);
    ctx.lineTo(34, 22);
    ctx.closePath();
    ctx.fill();

    // Gleaming Steel Roasting Rack & Pan Sliding Out of the Open Firebox!
    ctx.fillStyle = '#cbd5e1';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(-118, 12, 92, 14, 4);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 1.8;
    for (let rx = -108; rx <= -36; rx += 12) {
      ctx.beginPath();
      ctx.moveTo(rx, 13);
      ctx.lineTo(rx, 25);
      ctx.stroke();
    }

    // Vivid Multi-Tongue Orange Flame Jet Blasting Outward!
    const coneGrad = ctx.createLinearGradient(-56, -8, -212, -8);
    coneGrad.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
    coneGrad.addColorStop(0.28, 'rgba(254, 240, 138, 0.94)');
    coneGrad.addColorStop(0.66, 'rgba(249, 115, 22, 0.85)');
    coneGrad.addColorStop(1, 'rgba(220, 38, 38, 0)');
    ctx.fillStyle = coneGrad;
    ctx.beginPath();
    ctx.moveTo(-56, -28);
    ctx.quadraticCurveTo(-135, -44 + Math.sin(timeSeconds * 17) * 8, -206, -12);
    ctx.lineTo(-175, -2);
    ctx.lineTo(-212, 8);
    ctx.quadraticCurveTo(-138, 26 + Math.cos(timeSeconds * 15) * 8, -56, 16);
    ctx.closePath();
    ctx.fill();

    // Crisp cast-iron brass plaque on lower stove apron
    ctx.fillStyle = '#292524';
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-58, 34, 108, 22, 6);
    ctx.fill();
    ctx.stroke();
    ctx.font = '900 12.5px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fde047';
    ctx.fillText('🔥 425°F ROAST!', -4, 45);

    ctx.restore();
  }

  renderPosterButcherBlockWithKnives(ctx, x, y) {
    ctx.save();
    ctx.translate(x, y);

    ctx.fillStyle = 'rgba(15, 6, 2, 0.45)';
    ctx.beginPath();
    ctx.ellipse(0, 44, 62, 20, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#451a03';
    ctx.strokeStyle = '#1e0d05';
    ctx.lineWidth = 2.5;
    ctx.fillRect(-44, 6, 18, 42);
    ctx.strokeRect(-44, 6, 18, 42);
    ctx.fillRect(26, 6, 18, 42);
    ctx.strokeRect(26, 6, 18, 42);

    ctx.fillStyle = '#92400e';
    ctx.beginPath();
    ctx.roundRect(-56, -34, 112, 48, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#b45309';
    ctx.beginPath();
    ctx.roundRect(-56, -38, 112, 22, 6);
    ctx.fill();
    ctx.stroke();

    for (let k = -1; k <= 1; k += 2) {
      ctx.save();
      ctx.translate(k * 20, -48);
      ctx.rotate(Math.PI * 0.5 + k * 0.22);
      drawMirrorSteelCarvingKnife(ctx, 1.5);
      ctx.restore();
    }

    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // Stage Ground, Walls & Biome Architecture
  // ---------------------------------------------------------------------------

  renderStageFloorAndArchitecture(ctx, stageWorld, viewLeftX, viewRightX, timeSeconds) {
    const cfg = stageWorld.stageConfig;
    const topY = STORYBOOK_CANVAS_DIMENSIONS.laneTopY;
    const botY = STORYBOOK_CANVAS_DIMENSIONS.laneBottomY;
    const drawStartX = viewLeftX - 110;
    const drawSpanW = viewRightX - viewLeftX + 220;

    const floorGrad = ctx.createLinearGradient(0, topY, 0, botY);
    floorGrad.addColorStop(0, cfg.groundSecondary);
    floorGrad.addColorStop(0.5, cfg.groundPrimary);
    floorGrad.addColorStop(1, cfg.groundSecondary);
    ctx.fillStyle = floorGrad;
    ctx.fillRect(drawStartX, topY - 10, drawSpanW, botY - topY + 20);

    const tileStep = 72;
    const startTile = Math.floor(drawStartX / tileStep);
    const endTile = Math.ceil((drawStartX + drawSpanW) / tileStep) + 1;

    for (let tx = startTile; tx <= endTile; tx++) {
      const worldX = tx * tileStep;

      if (cfg.themeKey === 'farmyard') {
        // Warm harvest furrow bands, cobble stepping stones, straw wisps & clover
        ctx.fillStyle = tx % 2 === 0 ? 'rgba(251, 191, 36, 0.08)' : 'rgba(45, 21, 9, 0.11)';
        ctx.fillRect(worldX, topY, tileStep - 3, botY - topY);

        // Center cobblestone garden stepping stones
        const stoneY = 432 + Math.sin(tx * 0.9) * 26;
        ctx.fillStyle = 'rgba(180, 142, 104, 0.34)';
        ctx.strokeStyle = 'rgba(45, 21, 9, 0.36)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(worldX + 34, stoneY, 24, 13, (tx % 3 - 1) * 0.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Scattered golden straw wisps & clover tufts
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.42)';
        ctx.lineWidth = 1.8;
        const strawY = topY + 42 + ((Math.abs(tx) * 89) % (botY - topY - 84));
        ctx.beginPath();
        ctx.moveTo(worldX + 14, strawY);
        ctx.lineTo(worldX + 28, strawY + 5);
        ctx.moveTo(worldX + 18, strawY + 7);
        ctx.lineTo(worldX + 32, strawY + 2);
        ctx.stroke();

        ctx.fillStyle = '#65a30d';
        const grassY = topY + 26 + ((Math.abs(tx) * 73) % (botY - topY - 52));
        ctx.fillRect(worldX + 46, grassY, 9, 3.5);
        ctx.fillRect(worldX + 49, grassY - 3, 3.5, 8);
      } else if (cfg.themeKey === 'barn') {
        // Hand-planed rustic oak floorboards, nailheads & golden hay drifts
        ctx.strokeStyle = 'rgba(30, 13, 5, 0.38)';
        ctx.lineWidth = 1.8;
        ctx.strokeRect(worldX, topY, tileStep, botY - topY);
        for (let py = topY + 54; py < botY; py += 54) {
          ctx.beginPath();
          ctx.moveTo(worldX, py);
          ctx.lineTo(worldX + tileStep, py);
          ctx.stroke();
          ctx.fillStyle = 'rgba(28, 25, 23, 0.45)';
          ctx.beginPath();
          ctx.arc(worldX + 8, py - 9, 1.8, 0, Math.PI * 2);
          ctx.arc(worldX + tileStep - 8, py - 9, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
        if (tx % 2 === 0) {
          ctx.fillStyle = 'rgba(250, 204, 21, 0.14)';
          ctx.beginPath();
          ctx.ellipse(worldX + 36, topY + 24, 28, 9, 0.08, 0, Math.PI * 2);
          ctx.ellipse(worldX + 28, botY - 24, 26, 8, -0.08, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (cfg.themeKey === 'kitchen') {
        // Glazed terracotta & slate hearth tiles with beveled warm sheen
        const rows = 8;
        const rowH = (botY - topY) / rows;
        for (let r = 0; r < rows; r++) {
          const isTerracotta = (tx + r) % 2 === 0;
          const tileY = topY + r * rowH;
          ctx.fillStyle = isTerracotta ? 'rgba(194, 65, 12, 0.30)' : 'rgba(28, 25, 23, 0.30)';
          ctx.fillRect(worldX + 1.5, tileY + 1.5, tileStep - 3, rowH - 3);
          ctx.strokeStyle = isTerracotta ? 'rgba(253, 186, 116, 0.14)' : 'rgba(148, 163, 184, 0.09)';
          ctx.lineWidth = 1;
          ctx.strokeRect(worldX + 3, tileY + 3, tileStep - 6, rowH - 6);
        }
      } else if (cfg.themeKey === 'banquet') {
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.18)';
        ctx.lineWidth = 1.4;
        ctx.strokeRect(worldX, topY, tileStep, botY - topY);
      }

      // Scattered fallen autumn maple leaves along floor margins in every Act
      if (tx % 2 === 0) {
        const leafX = worldX + ((Math.abs(tx) * 37) % 52) + 8;
        const leafY = tx % 4 === 0 ? topY + 22 + ((Math.abs(tx) * 19) % 44) : botY - 24 - ((Math.abs(tx) * 23) % 42);
        ctx.save();
        ctx.translate(leafX, leafY);
        ctx.rotate((tx % 5) * 0.6);
        ctx.fillStyle = tx % 4 === 0 ? 'rgba(234, 88, 12, 0.62)' : 'rgba(220, 38, 38, 0.56)';
        ctx.beginPath();
        ctx.moveTo(0, -5.5);
        ctx.lineTo(4.5, 0);
        ctx.lineTo(0, 5.5);
        ctx.lineTo(-4.5, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }

    // Woven Crimson & Harvest-Gold Kitchen Runner Rugs (Act 3)
    if (cfg.themeKey === 'kitchen') {
      const rugSegSpan = 360;
      const startRug = Math.floor(drawStartX / rugSegSpan);
      const endRug = Math.ceil((drawStartX + drawSpanW) / rugSegSpan);
      for (let rg = startRug; rg <= endRug; rg++) {
        const rx = rg * rugSegSpan + 24;
        const rw = 292;
        const ry = 388;
        const rh = 114;
        if (rx + rw >= stageWorld.exitGateX - 30) continue;

        ctx.save();
        ctx.fillStyle = 'rgba(153, 27, 27, 0.56)';
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.roundRect(rx, ry, rw, rh, 6);
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = 'rgba(254, 243, 199, 0.38)';
        ctx.lineWidth = 1.3;
        ctx.strokeRect(rx + 7, ry + 7, rw - 14, rh - 14);

        // Woven folk diamonds along kitchen rug
        ctx.fillStyle = 'rgba(251, 191, 36, 0.26)';
        for (let dx = rx + 42; dx < rx + rw - 30; dx += 52) {
          ctx.beginPath();
          ctx.moveTo(dx, ry + rh * 0.5 - 14);
          ctx.lineTo(dx + 16, ry + rh * 0.5);
          ctx.lineTo(dx, ry + rh * 0.5 + 14);
          ctx.lineTo(dx - 16, ry + rh * 0.5);
          ctx.closePath();
          ctx.fill();
        }

        // Cream fringe tassels at rug ends
        ctx.strokeStyle = 'rgba(254, 243, 199, 0.62)';
        ctx.lineWidth = 1.6;
        for (let fy = ry + 8; fy <= ry + rh - 8; fy += 9) {
          ctx.beginPath();
          ctx.moveTo(rx - 7, fy);
          ctx.lineTo(rx, fy);
          ctx.moveTo(rx + rw, fy);
          ctx.lineTo(rx + rw + 7, fy);
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    if (cfg.themeKey === 'banquet') {
      const carpetEnd = Math.min(drawStartX + drawSpanW, stageWorld.exitGateX);
      if (carpetEnd > drawStartX) {
        ctx.fillStyle = 'rgba(153, 27, 27, 0.58)';
        ctx.fillRect(drawStartX, 344, carpetEnd - drawStartX, 188);
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(drawStartX, 344, carpetEnd - drawStartX, 4.5);
        ctx.fillRect(drawStartX, 528, carpetEnd - drawStartX, 4.5);
      }
    }

    // Warm Orange Floor Radiance Cast by Every 425°F Roasting Oven!
    if (Array.isArray(stageWorld.roastingOvens)) {
      for (let i = 0; i < stageWorld.roastingOvens.length; i++) {
        const ov = stageWorld.roastingOvens[i];
        if (ov.x < drawStartX - 180 || ov.x > drawStartX + drawSpanW + 180) continue;
        const glowRadius = ov.phase === 'blasting' ? 175 : ov.phase === 'telegraph' ? 130 : 85;
        const alpha = ov.phase === 'blasting' ? 0.34 : ov.phase === 'telegraph' ? 0.22 : 0.11;
        const hearthGrad = ctx.createRadialGradient(ov.mouthX, ov.mouthY, 6, ov.mouthX, ov.mouthY, glowRadius);
        hearthGrad.addColorStop(0, `rgba(254, 215, 170, ${alpha * 1.25})`);
        hearthGrad.addColorStop(0.45, `rgba(249, 115, 22, ${alpha})`);
        hearthGrad.addColorStop(1, 'rgba(185, 28, 28, 0)');
        ctx.fillStyle = hearthGrad;
        ctx.beginPath();
        ctx.arc(ov.mouthX, ov.mouthY, glowRadius, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Freedom Woods emerald meadow past exitGateX!
    if (stageWorld.exitGateX < drawStartX + drawSpanW) {
      const woodsStart = Math.max(drawStartX, stageWorld.exitGateX);
      const woodsW = drawStartX + drawSpanW - woodsStart;
      const woodsGrad = ctx.createLinearGradient(stageWorld.exitGateX, 0, stageWorld.exitGateX + 260, 0);
      woodsGrad.addColorStop(0, '#3f6212');
      woodsGrad.addColorStop(1, '#15803d');
      ctx.fillStyle = woodsGrad;
      ctx.fillRect(woodsStart, topY, woodsW, botY - topY);
    }

    // Top & Bottom Storybook Perimeter Timber Walls & Baseboard Trim
    ctx.fillStyle = '#241006';
    ctx.fillRect(drawStartX, -180, drawSpanW, topY - 14 + 180);
    ctx.fillRect(drawStartX, botY + 14, drawSpanW, 320);

    ctx.fillStyle = '#78350f';
    ctx.fillRect(drawStartX, topY - 16, drawSpanW, 16);
    ctx.fillRect(drawStartX, botY, drawSpanW, 16);
    ctx.fillStyle = '#d97706';
    ctx.fillRect(drawStartX, topY - 3, drawSpanW, 3);
    ctx.fillRect(drawStartX, botY, drawSpanW, 3);

    // Scenic Baseboard Harvest Baskets, Roasting Pans, Pumpkins & Wall Sconces
    for (let tx = startTile; tx <= endTile; tx += 2) {
      const sx = tx * tileStep + 36;
      const glow = 0.72 + Math.sin(timeSeconds * 6 + tx) * 0.14;
      const wallGlow = ctx.createRadialGradient(sx, topY - 6, 4, sx, topY - 6, 66);
      wallGlow.addColorStop(0, `rgba(251, 191, 36, ${0.34 * glow})`);
      wallGlow.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = wallGlow;
      ctx.beginPath();
      ctx.arc(sx, topY - 6, 66, 0, Math.PI * 2);
      ctx.fill();

      // Decorative non-blocking wall-shelf props along upper/lower wainscoting
      if (sx < stageWorld.exitGateX - 60 && tx % 4 === 0) {
        if (cfg.themeKey === 'kitchen' || cfg.themeKey === 'banquet') {
          // Copper roasting pan & herb bundle tucked on upper counter molding
          ctx.save();
          ctx.translate(sx + 26, topY - 10);
          ctx.fillStyle = '#b45309';
          ctx.strokeStyle = '#1e0d05';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.roundRect(-14, -6, 28, 11, 4);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#fde047';
          ctx.fillRect(-6, -3, 12, 4);
          ctx.restore();
        }
        // Woven corn & mini-pumpkin basket along lower baseboard
        ctx.save();
        ctx.translate(sx - 18, botY + 8);
        ctx.fillStyle = '#92400e';
        ctx.strokeStyle = '#1e0d05';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(0, 0, 14, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(-4, -2, 3.5, 0, Math.PI * 2);
        ctx.arc(3, -3, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ea580c';
        ctx.beginPath();
        ctx.arc(6, 1, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  renderSurfaceSpillZones(ctx, surfaceZones, viewLeftX, viewRightX, timeSeconds) {
    for (let i = 0; i < surfaceZones.length; i++) {
      const zone = surfaceZones[i];
      if (zone.x + zone.radiusX < viewLeftX - 50 || zone.x - zone.radiusX > viewRightX + 50) {
        continue;
      }
      ctx.save();
      ctx.translate(zone.x, zone.y);

      if (zone.kind === 'butter') {
        ctx.fillStyle = 'rgba(253, 224, 71, 0.74)';
        ctx.strokeStyle = '#ca8a04';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(0, 0, zone.radiusX, zone.radiusY, 0.08, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#fef9c3';
        ctx.fillRect(-14, -9, 24, 16);
        const bubbleR = 3 + (Math.sin(timeSeconds * 9 + i) + 1) * 1.5;
        ctx.beginPath();
        ctx.arc(18, 6, bubbleR, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = 'rgba(92, 40, 14, 0.85)';
        ctx.strokeStyle = '#451a03';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(0, 0, zone.radiusX, zone.radiusY, -0.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = 'rgba(217, 119, 6, 0.34)';
        ctx.beginPath();
        ctx.ellipse(-12, -8, zone.radiusX * 0.45, zone.radiusY * 0.32, -0.1, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  }

  renderTurkeyFootprintBreadcrumbTrail(ctx, footprints) {
    for (let i = 0; i < footprints.length; i++) {
      const fp = footprints[i];
      const alpha = clampScalar(1 - fp.age / fp.maxAge, 0, 1) * 0.44;
      ctx.save();
      ctx.translate(fp.x, fp.y);
      ctx.rotate(fp.angle);
      ctx.strokeStyle = `rgba(45, 21, 9, ${alpha})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-4, 0);
      ctx.lineTo(5, -4);
      ctx.moveTo(-4, 0);
      ctx.lineTo(6, 0);
      ctx.moveTo(-4, 0);
      ctx.lineTo(5, 4);
      ctx.stroke();
      ctx.restore();
    }
  }

  renderSnapFootTraps(ctx, snapTraps, viewLeftX, viewRightX) {
    for (let i = 0; i < snapTraps.length; i++) {
      const trap = snapTraps[i];
      if (trap.x < viewLeftX - 60 || trap.x > viewRightX + 60) continue;
      ctx.save();
      ctx.translate(trap.x, trap.y);
      const sprung = trap.rearmTimer > 0;
      ctx.fillStyle = sprung ? '#57534e' : '#334155';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (!sprung) {
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 2;
        for (let a = 0; a < 6; a++) {
          const ang = (a / 6) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(ang) * 11, Math.sin(ang) * 11);
          ctx.lineTo(Math.cos(ang) * 17, Math.sin(ang) * 17);
          ctx.stroke();
        }
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(0, 0, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  renderEnvironmentNoiseBellProp(ctx, decoy, timeSeconds) {
    ctx.save();
    ctx.translate(decoy.x, decoy.y);
    const shake = decoy.wobbleTimer > 0 ? Math.sin(timeSeconds * 42) * 0.25 : 0;
    ctx.rotate(shake);

    ctx.fillStyle = decoy.kind === 'scarecrow_bell' ? '#d97706' : '#b45309';
    ctx.strokeStyle = '#2d1509';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🔔', 0, 1);
    ctx.restore();
  }

  renderOvenEmberProjectiles(ctx, embers) {
    for (let i = 0; i < embers.length; i++) {
      const ember = embers[i];
      ctx.save();
      ctx.translate(ember.x, ember.y);
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.arc(0, 0, ember.radius + 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(0, 0, ember.radius * 0.65, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  renderDeconflictedStageSpeechBubbles(
    ctx,
    safeLeftWorld,
    safeRightWorld,
    safeTopWorld,
    safeBotWorld,
    farmerPursuer,
    turkeyHero,
    farmHound,
    floatingPopups = [],
  ) {
    const bubbles = [];
    ctx.save();
    ctx.font = '900 10.5px "Segoe UI", sans-serif';

    const enqueueBubble = (rawX, rawY, text, isUrgent, speakerKind) => {
      const w = Math.min(235, ctx.measureText(text).width + 20);
      const clampedX = clampScalar(
        rawX,
        safeLeftWorld + w * 0.5 + 8,
        safeRightWorld - w * 0.5 - 8,
      );
      const clampedY = clampScalar(rawY, safeTopWorld + 14, safeBotWorld - 14);
      bubbles.push({
        x: clampedX,
        y: clampedY,
        anchorX: rawX,
        w,
        h: 23,
        text,
        isUrgent,
        speakerKind,
      });
    };

    if (turkeyHero.speechBubbleTimer > 0 && turkeyHero.speechBubbleText) {
      enqueueBubble(
        turkeyHero.x,
        turkeyHero.y - (turkeyHero.jumpHeightZ || 0) - 56,
        turkeyHero.speechBubbleText,
        false,
        'turkey',
      );
    }

    if (farmerPursuer.speechBubbleTimer > 0 && farmerPursuer.speechBubbleText) {
      enqueueBubble(
        farmerPursuer.x,
        farmerPursuer.y - 78,
        farmerPursuer.speechBubbleText,
        farmerPursuer.state === 'sighted' || farmerPursuer.state === 'cornering',
        'farmer',
      );
    }

    if (farmHound && farmHound.active && farmHound.speechBubbleTimer > 0 && farmHound.speechBubbleText) {
      enqueueBubble(
        farmHound.x,
        farmHound.y - 46,
        farmHound.speechBubbleText,
        false,
        'hound',
      );
    }

    ctx.restore();

    // Push speech bubbles clear of active floating score popups & each other!
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < bubbles.length; i++) {
        const b = bubbles[i];
        for (let p = 0; p < floatingPopups.length; p++) {
          const pop = floatingPopups[p];
          if (Math.abs(b.x - pop.x) < b.w * 0.5 + 95 && Math.abs(b.y - pop.y) < 30) {
            b.y = clampScalar(
              b.y < pop.y ? pop.y - 30 : pop.y + 30,
              safeTopWorld + 14,
              safeBotWorld - 14,
            );
          }
        }
        for (let j = 0; j < i; j++) {
          const prev = bubbles[j];
          const overlapX = Math.abs(b.x - prev.x) < (b.w + prev.w) * 0.5 + 8;
          const overlapY = Math.abs(b.y - prev.y) < 28;
          if (overlapX && overlapY) {
            b.y = clampScalar(
              prev.y > safeTopWorld + 44 ? prev.y - 30 : prev.y + 30,
              safeTopWorld + 14,
              safeBotWorld - 14,
            );
          }
        }
      }
    }

    for (let i = 0; i < bubbles.length; i++) {
      const b = bubbles[i];
      this.renderComicSpeechBubble(ctx, b.x, b.y, b.text, b.isUrgent, b.speakerKind, b.anchorX - b.x);
    }
  }

  renderComicSpeechBubble(ctx, x, y, message, isUrgent, speakerKind = 'farmer', tailOffsetX = 0) {
    ctx.save();
    const isTitleBubble = tailOffsetX === 0 && y > 400 && x > 500 && x < 600;
    ctx.font = isTitleBubble ? '900 12.5px "Segoe UI", sans-serif' : '900 10.5px "Segoe UI", sans-serif';
    const textWidth = Math.min(isTitleBubble ? 260 : 235, ctx.measureText(message).width + 20);
    const boxH = isTitleBubble ? 28 : 23;

    ctx.translate(x, y);
    ctx.shadowColor = 'rgba(12, 5, 2, 0.45)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 3;

    if (speakerKind === 'turkey') {
      ctx.fillStyle = '#fef9c3';
      ctx.strokeStyle = '#b45309';
    } else if (speakerKind === 'hound') {
      ctx.fillStyle = '#ffedd5';
      ctx.strokeStyle = '#7c2d12';
    } else {
      ctx.fillStyle = isUrgent ? '#fef2f2' : '#fffbeb';
      ctx.strokeStyle = isUrgent ? '#b91c1c' : '#3b2114';
    }
    ctx.lineWidth = 2.6;

    ctx.beginPath();
    ctx.roundRect(-textWidth * 0.5, -boxH * 0.5, textWidth, boxH, 9);
    ctx.fill();
    ctx.stroke();

    ctx.shadowColor = 'transparent';
    const pointerX = clampScalar(tailOffsetX || 0, -textWidth * 0.35, textWidth * 0.35);
    ctx.beginPath();
    ctx.moveTo(pointerX - 6, boxH * 0.5 - 1);
    ctx.lineTo(pointerX, boxH * 0.5 + 8);
    ctx.lineTo(pointerX + 6, boxH * 0.5 - 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isUrgent ? '#991b1b' : '#2d1509';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(message, 0, 0, textWidth - 14);
    ctx.restore();
  }

  renderStageExitSanctuaryArch(ctx, stageWorld, timeSeconds) {
    const gx = stageWorld.exitGateX;
    const topY = STORYBOOK_CANVAS_DIMENSIONS.laneTopY;
    const botY = STORYBOOK_CANVAS_DIMENSIONS.laneBottomY;
    const isFinalSanctuary = stageWorld.actNumber === 4;

    ctx.save();
    const glow = 0.45 + Math.sin(timeSeconds * 5) * 0.18;
    ctx.fillStyle = isFinalSanctuary ? `rgba(74, 222, 128, ${glow})` : `rgba(251, 191, 36, ${glow})`;
    ctx.fillRect(gx - 12, topY, 24, botY - topY);

    ctx.fillStyle = '#3b2114';
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 3;
    ctx.fillRect(gx - 16, topY - 12, 32, 34);
    ctx.strokeRect(gx - 16, topY - 12, 32, 34);
    ctx.fillRect(gx - 16, botY - 22, 32, 34);
    ctx.strokeRect(gx - 16, botY - 22, 32, 34);

    ctx.fillStyle = '#fffaf0';
    ctx.font = '900 13px "Georgia", serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      isFinalSanctuary ? '🌲 FREEDOM WOODS! →' : `NEXT: ${stageWorld.actNumber + 1}/4 →`,
      gx - 38,
      topY + 42,
    );

    ctx.restore();
  }

  renderPointerAimReticle(ctx, hero, worldPointer) {
    ctx.save();
    ctx.translate(worldPointer.worldX, worldPointer.worldY);
    const decoyReady = (hero.decoyCooldownTimer || 0) <= 0;
    ctx.strokeStyle = decoyReady ? 'rgba(125, 211, 252, 0.82)' : 'rgba(253, 224, 71, 0.72)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-15, 0);
    ctx.lineTo(-7, 0);
    ctx.moveTo(7, 0);
    ctx.lineTo(15, 0);
    ctx.moveTo(0, -15);
    ctx.lineTo(0, -7);
    ctx.moveTo(0, 7);
    ctx.lineTo(0, 15);
    ctx.stroke();
    ctx.restore();
  }

  drawStorybookPumpkin(ctx, x, y, radius) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#ea580c';
    ctx.strokeStyle = '#2d1509';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(-radius * 0.35, 0, radius * 0.65, radius * 0.78, 0, 0, Math.PI * 2);
    ctx.ellipse(radius * 0.35, 0, radius * 0.65, radius * 0.78, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.ellipse(0, 0, radius * 0.58, radius * 0.82, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#3f6212';
    ctx.fillRect(-3, -radius - 4, 6, 9);
    ctx.restore();
  }
}
