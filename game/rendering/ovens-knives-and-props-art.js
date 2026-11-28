// ============================================================================
// Gobble Break: The Great Thanksgiving Escape
// Module 10B — Hazards & Props Art: 425°F Ovens, Carving Knives, Gates & Acorns
// High-contrast silhouettes engineered to read clearly even at thumbnail scale!
// ============================================================================

import {
  AUTUMN_STORYBOOK_PALETTE,
  HAZARD_BALANCE_TABLE,
} from '../config/campaign-balance.js';
import { clampScalar } from '../core/seeded-random-and-math.js';

export function renderRoastingOvenFloorTelegraphs(ctx, roastingOvens, timeSeconds) {
  const cfg = HAZARD_BALANCE_TABLE.roastingOven;
  for (let i = 0; i < roastingOvens.length; i++) {
    const oven = roastingOvens[i];
    if (oven.phase !== 'telegraph' && oven.phase !== 'blasting') continue;

    ctx.save();
    ctx.translate(oven.mouthX, oven.mouthY);
    const pulse = 0.24 + Math.abs(Math.sin(timeSeconds * 16)) * 0.22;

    // Warm radiant floor heat pool
    const floorGrad = ctx.createRadialGradient(0, 0, 8, 0, 0, cfg.flameConeLengthPx);
    if (oven.phase === 'blasting') {
      floorGrad.addColorStop(0, 'rgba(251, 146, 60, 0.50)');
      floorGrad.addColorStop(0.65, 'rgba(239, 68, 68, 0.28)');
      floorGrad.addColorStop(1, 'rgba(185, 28, 28, 0)');
    } else {
      floorGrad.addColorStop(0, `rgba(251, 191, 36, ${pulse + 0.12})`);
      floorGrad.addColorStop(1, 'rgba(234, 88, 12, 0.04)');
    }

    ctx.fillStyle = floorGrad;
    ctx.strokeStyle = oven.phase === 'blasting' ? 'rgba(254, 240, 138, 0.9)' : 'rgba(251, 146, 60, 0.85)';
    ctx.lineWidth = 2.4;
    ctx.setLineDash([9, 6]);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(
      0,
      0,
      cfg.flameConeLengthPx,
      oven.aimAngle - cfg.flameConeHalfAngleRad,
      oven.aimAngle + cfg.flameConeHalfAngleRad,
    );
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

export function renderBlazingCastIronRoastingOven(ctx, oven, timeSeconds) {
  ctx.save();
  ctx.translate(oven.x, oven.y);
  const baseScale = oven.isFreestandingIsland ? 1.32 : 1.26;
  ctx.scale(baseScale, baseScale);

  // Drop shadow under oven
  ctx.fillStyle = 'rgba(12, 5, 2, 0.52)';
  ctx.beginPath();
  ctx.ellipse(2, 32, 48, 15, 0, 0, Math.PI * 2);
  ctx.fill();

  // Chimney flue pipe on freestanding kitchen/smokehouse island ovens
  if (oven.isFreestandingIsland) {
    ctx.fillStyle = '#292524';
    ctx.strokeStyle = '#0c0a09';
    ctx.lineWidth = 2.5;
    ctx.fillRect(-34, -58, 16, 28);
    ctx.strokeRect(-34, -58, 16, 28);
  }

  // 1. Sliding Steel Roasting Rack & Drip Pan (extends outward on telegraph/blasting!)
  const slideAmt = (oven.rackSlideProgress || 0) * 24;
  if (slideAmt > 1) {
    const rackDirY = oven.onTopWall ? 1 : -1;
    const rackBaseY = oven.onTopWall ? 22 : -22;
    ctx.save();
    ctx.translate(0, rackBaseY + rackDirY * slideAmt);
    ctx.fillStyle = '#64748b';
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-26, -8, 52, 16, 3);
    ctx.fill();
    ctx.stroke();

    // Grill cross-bars on the sliding roasting rack
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 1.5;
    for (let gx = -20; gx <= 20; gx += 8) {
      ctx.beginPath();
      ctx.moveTo(gx, -7);
      ctx.lineTo(gx, 7);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 2. Heavy Riveted Cast-Iron Oven Chassis
  ctx.fillStyle = AUTUMN_STORYBOOK_PALETTE.castIronDark;
  ctx.strokeStyle = '#090706';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(-45, -34, 90, 68, 10);
  ctx.fill();
  ctx.stroke();

  // Raised cast-iron molding trim
  ctx.strokeStyle = '#57534e';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(-40, -29, 80, 58);

  // Brass corner rivets
  ctx.fillStyle = '#fbbf24';
  const rivetCoords = [
    [-36, -25],
    [36, -25],
    [-36, 25],
    [36, 25],
  ];
  for (let r = 0; r < rivetCoords.length; r++) {
    ctx.beginPath();
    ctx.arc(rivetCoords[r][0], rivetCoords[r][1], 2.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. Tempered Glass Firebox Window Showing Roaring Flames Inside!
  const windowY = oven.onTopWall ? -6 : -18;
  ctx.fillStyle = '#450a0a';
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.roundRect(-31, windowY, 44, 24, 5);
  ctx.fill();
  ctx.stroke();

  const flicker = Math.sin(timeSeconds * 22 + oven.x) * 3;
  const fireGrad = ctx.createLinearGradient(-9, windowY + 24, -9, windowY);
  fireGrad.addColorStop(0, '#fef08a');
  fireGrad.addColorStop(0.55, '#f97316');
  fireGrad.addColorStop(1, oven.phase === 'cooldown' ? '#991b1b' : '#ef4444');
  ctx.fillStyle = fireGrad;
  ctx.beginPath();
  ctx.moveTo(-29, windowY + 22);
  ctx.lineTo(-23, windowY + 6 + flicker * 0.4);
  ctx.lineTo(-15, windowY + 15);
  ctx.lineTo(-8, windowY + 3 - flicker * 0.5);
  ctx.lineTo(0, windowY + 14);
  ctx.lineTo(6, windowY + 5 + flicker * 0.3);
  ctx.lineTo(11, windowY + 22);
  ctx.closePath();
  ctx.fill();

  // 4. Round Brass Temperature Dial Gauge (300°F -> 425°F+ Red Zone!)
  const dialX = 25;
  const dialY = windowY + 12;
  ctx.fillStyle = '#fffbeb';
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(dialX, dialY, 10.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Red danger zone arc on thermometer face
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(dialX, dialY, 7.5, -Math.PI * 0.25, Math.PI * 0.35);
  ctx.stroke();

  // Rotating red thermometer needle
  const tempNorm = clampScalar(((oven.thermometerTempF || 320) - 300) / 160, 0, 1);
  const needleAng = -Math.PI * 0.85 + tempNorm * Math.PI * 1.15;
  ctx.strokeStyle = '#b91c1c';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(dialX, dialY);
  ctx.lineTo(dialX + Math.cos(needleAng) * 7.5, dialY + Math.sin(needleAng) * 7.5);
  ctx.stroke();

  // 5. Glowing Firebox Mouth Slot + Swung-Open Hinged Oven Door Leaf
  const mouthOffsetY = oven.onTopWall ? 20 : -32;
  const isHot = oven.phase === 'blasting' || oven.phase === 'telegraph';
  ctx.fillStyle = oven.phase === 'blasting' ? '#fef08a' : isHot ? '#f97316' : '#7c2d12';
  ctx.fillRect(-30, mouthOffsetY, 60, 11);

  if (isHot || (oven.doorOpenProgress || 0) > 0.15) {
    // Swung-open heavy cast-iron oven door leaf on left brass hinges with glowing inner glass
    const doorOpenSign = oven.onTopWall ? 1 : -1;
    const hingeX = -32;
    const hingeY = oven.onTopWall ? 25 : -25;
    ctx.save();
    ctx.translate(hingeX, hingeY);
    ctx.rotate(doorOpenSign * 0.68);
    ctx.fillStyle = '#292524';
    ctx.strokeStyle = '#090706';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(-6, -4, 48, 14, 4);
    ctx.fill();
    ctx.stroke();

    // Glowing orange-gold inner glass reflection on open oven door
    ctx.fillStyle = oven.phase === 'blasting' ? '#fde047' : '#fb923c';
    ctx.fillRect(3, -1, 30, 7);

    // Brass handle bar on swung-open door
    ctx.strokeStyle = '#fcd34d';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(6, doorOpenSign > 0 ? 12 : -6);
    ctx.lineTo(34, doorOpenSign > 0 ? 12 : -6);
    ctx.stroke();
    ctx.restore();
  } else {
    // Closed brass door grab bar
    ctx.strokeStyle = '#fcd34d';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-22, oven.onTopWall ? 17 : -19);
    ctx.lineTo(22, oven.onTopWall ? 17 : -19);
    ctx.stroke();
  }

  if (isHot) {
    const labelY = oven.onTopWall ? -28 : 44;
    const text = oven.phase === 'blasting' ? '🔥 425°F ROAST!' : '⚠ 425°F RACK!';
    ctx.fillStyle = 'rgba(20, 8, 3, 0.88)';
    ctx.strokeStyle = oven.phase === 'blasting' ? '#f59e0b' : '#fb923c';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-44, labelY - 9, 88, 15, 5);
    ctx.fill();
    ctx.stroke();

    ctx.font = '900 9.5px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = oven.phase === 'blasting' ? '#fde047' : '#fed7aa';
    ctx.fillText(text, 0, labelY - 1);
  }

  ctx.restore();
}

export function renderOvenVolumetricFlameCone(ctx, oven, timeSeconds) {
  const cfg = HAZARD_BALANCE_TABLE.roastingOven;
  ctx.save();
  ctx.translate(oven.mouthX, oven.mouthY);
  ctx.rotate(oven.aimAngle);

  const wobble = Math.sin(timeSeconds * 30 + oven.x) * 0.055;
  const len = cfg.flameConeLengthPx * (0.95 + Math.sin(timeSeconds * 24) * 0.06);

  // Outer crimson-orange roaring fire plume
  const outerGrad = ctx.createLinearGradient(0, 0, len, 0);
  outerGrad.addColorStop(0, 'rgba(254, 249, 195, 0.98)');
  outerGrad.addColorStop(0.28, 'rgba(251, 146, 60, 0.95)');
  outerGrad.addColorStop(0.68, 'rgba(234, 88, 12, 0.85)');
  outerGrad.addColorStop(0.92, 'rgba(220, 38, 38, 0.45)');
  outerGrad.addColorStop(1, 'rgba(185, 28, 28, 0)');

  ctx.fillStyle = outerGrad;
  ctx.beginPath();
  ctx.moveTo(0, -16);
  ctx.lineTo(len * 0.55, -Math.tan(cfg.flameConeHalfAngleRad + wobble) * len * 0.62);
  ctx.lineTo(len, -Math.tan(cfg.flameConeHalfAngleRad - wobble) * len * 0.88);
  ctx.quadraticCurveTo(len * 1.1, 0, len, Math.tan(cfg.flameConeHalfAngleRad + wobble) * len * 0.88);
  ctx.lineTo(len * 0.55, Math.tan(cfg.flameConeHalfAngleRad - wobble) * len * 0.62);
  ctx.lineTo(0, 16);
  ctx.closePath();
  ctx.fill();

  // Mid bright amber tongue
  ctx.fillStyle = 'rgba(253, 224, 71, 0.82)';
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.lineTo(len * 0.7, -24 + wobble * 90);
  ctx.quadraticCurveTo(len * 0.82, 0, len * 0.7, 24 + wobble * 90);
  ctx.lineTo(0, 10);
  ctx.closePath();
  ctx.fill();

  // White-hot inner core jet
  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.beginPath();
  ctx.moveTo(0, -6);
  ctx.lineTo(len * 0.42, -12);
  ctx.quadraticCurveTo(len * 0.5, 0, len * 0.42, 12);
  ctx.lineTo(0, 6);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

export function drawMirrorSteelCarvingKnife(ctx, scale = 1.0) {
  ctx.save();
  ctx.scale(scale, scale);

  // Dark Walnut Riveted Handle
  ctx.fillStyle = '#3b2114';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.roundRect(-24, -4.8, 16, 9.6, 2.5);
  ctx.fill();
  ctx.stroke();

  // Brass handle rivets + steel bolster guard
  ctx.fillStyle = '#fbbf24';
  ctx.beginPath();
  ctx.arc(-19, 0, 1.5, 0, Math.PI * 2);
  ctx.arc(-13, 0, 1.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(-9, -6.5, 3.5, 13);

  // Mirror-Polished Chef / Carving Blade with Metallic Gradient!
  const bladeGrad = ctx.createLinearGradient(0, -8, 0, 8);
  bladeGrad.addColorStop(0, '#ffffff');
  bladeGrad.addColorStop(0.48, '#e2e8f0');
  bladeGrad.addColorStop(1, '#64748b');

  ctx.fillStyle = bladeGrad;
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-6, -7.5);
  ctx.lineTo(27, -1);
  ctx.quadraticCurveTo(16, 8.5, -6, 7.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Bright white specular edge glint + razor tip star gleam
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-4, -5.4);
  ctx.lineTo(24, -1.1);
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(21, -1.5, 2.1, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function renderSpinningCarvingKnives(ctx, knives) {
  for (let i = 0; i < knives.length; i++) {
    const knife = knives[i];
    ctx.save();

    if (knife.telegraphTimer > 0) {
      // High-visibility dashed crimson trajectory line + warning target before throw
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.85)';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([7, 6]);
      ctx.beginPath();
      ctx.moveTo(knife.x, knife.y);
      ctx.lineTo(knife.targetX, knife.targetY);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Luminous white crescent slash trail behind flying Carving Knife!
    if (knife.slashTrailPoints && knife.slashTrailPoints.length > 1) {
      for (let t = 1; t < knife.slashTrailPoints.length; t++) {
        const prev = knife.slashTrailPoints[t - 1];
        const curr = knife.slashTrailPoints[t];
        ctx.strokeStyle = `rgba(255, 255, 255, ${curr.alpha * 0.72})`;
        ctx.lineWidth = 2 + (t / knife.slashTrailPoints.length) * 6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(prev.x, prev.y);
        ctx.lineTo(curr.x, curr.y);
        ctx.stroke();
      }
    }

    ctx.translate(knife.x, knife.y);

    // Ground drop shadow under flying blade
    ctx.fillStyle = 'rgba(15, 6, 2, 0.34)';
    ctx.beginPath();
    ctx.ellipse(0, 20, 18, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Bright white-cyan spinning steel slash arc halo!
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.85)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, knife.radius + 7, knife.rotation - 0.3, knife.rotation + Math.PI * 1.18);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(186, 230, 253, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, knife.radius + 11, knife.rotation + 0.2, knife.rotation + Math.PI * 0.9);
    ctx.stroke();

    ctx.rotate(knife.rotation);
    drawMirrorSteelCarvingKnife(ctx, 1.42);

    ctx.restore();
  }
}

export function renderAerialFallingCarvingKnives(ctx, aerialKnives, timeSeconds) {
  for (let i = 0; i < aerialKnives.length; i++) {
    const dk = aerialKnives[i];
    ctx.save();
    ctx.translate(dk.x, dk.y);

    if (dk.phase === 'shadow_warning') {
      const progress = clampScalar(1 - dk.timer / Math.max(0.01, dk.maxWarningSec), 0, 1);
      const pulse = 0.45 + Math.abs(Math.sin(timeSeconds * 20)) * 0.35;

      // Vivid Crimson Floor Warning Shadow + Crosshair Target!
      ctx.fillStyle = `rgba(220, 38, 38, ${0.24 + progress * 0.34})`;
      ctx.strokeStyle = `rgba(254, 202, 202, ${pulse})`;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(0, 0, dk.radius * (1.35 - progress * 0.35), dk.radius * 0.78 * (1.35 - progress * 0.35), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Crosshair ticks inside red warning shadow
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-dk.radius - 6, 0);
      ctx.lineTo(dk.radius + 6, 0);
      ctx.moveTo(0, -dk.radius * 0.75 - 4);
      ctx.lineTo(0, dk.radius * 0.75 + 4);
      ctx.stroke();

      // Descending gleaming Carving Knife high above pointing straight down!
      ctx.save();
      ctx.translate(0, -dk.altitudeZ);
      ctx.rotate(Math.PI * 0.5 + dk.tiltAngle);
      drawMirrorSteelCarvingKnife(ctx, 1.48);
      ctx.restore();
    } else if (dk.phase === 'plunging') {
      // Bright White Vertical Slash Streak slamming into the floor!
      const slashGrad = ctx.createLinearGradient(0, -145, 0, 6);
      slashGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
      slashGrad.addColorStop(0.55, 'rgba(224, 242, 254, 0.88)');
      slashGrad.addColorStop(1, 'rgba(255, 255, 255, 1)');
      ctx.fillStyle = slashGrad;
      ctx.beginPath();
      ctx.moveTo(-12, -140);
      ctx.lineTo(12, -140);
      ctx.lineTo(4, 6);
      ctx.lineTo(-4, 6);
      ctx.closePath();
      ctx.fill();

      ctx.save();
      ctx.translate(0, -dk.altitudeZ);
      ctx.rotate(Math.PI * 0.5 + dk.tiltAngle);
      drawMirrorSteelCarvingKnife(ctx, 1.52);
      ctx.restore();
    } else if (dk.phase === 'embedded') {
      // Floor impact crack shadow + Quivering upright Carving Knife stuck in floor!
      ctx.fillStyle = 'rgba(15, 6, 2, 0.5)';
      ctx.beginPath();
      ctx.ellipse(0, 3, 16, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      const quiver = Math.sin(timeSeconds * 48) * 0.14 * (dk.quiverPhase || 0);
      ctx.save();
      ctx.translate(0, -16);
      ctx.rotate(Math.PI * 0.5 + dk.tiltAngle + quiver);
      drawMirrorSteelCarvingKnife(ctx, 1.42);
      ctx.restore();
    }

    ctx.restore();
  }
}

export function renderButcherCleaverChopStation(ctx, block, timeSeconds) {
  ctx.save();
  ctx.translate(block.x, block.y);

  // Drop shadow
  ctx.fillStyle = 'rgba(15, 6, 2, 0.38)';
  ctx.beginPath();
  ctx.ellipse(3, 9, 37, 24, 0, 0, Math.PI * 2);
  ctx.fill();

  // Thick round oak butcher block
  ctx.fillStyle = '#92400e';
  ctx.strokeStyle = '#2d1509';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(0, 3, 35, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  ctx.ellipse(0, -4, 33, 19, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (block.state === 'telegraph') {
    const progress = 1 - block.timer / HAZARD_BALANCE_TABLE.butcherCleaverChop.telegraphSec;
    // Red warning shadow on top of chopping block!
    ctx.fillStyle = `rgba(220, 38, 38, ${0.18 + progress * 0.28})`;
    ctx.strokeStyle = 'rgba(220, 38, 38, 0.92)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -4, 30 * (1 - progress * 0.3), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    drawHeavyButcherCleaverBlade(ctx, 10, -50 - Math.sin(timeSeconds * 24) * 4, -0.35, 1.12);
  } else if (block.state === 'slam') {
    // White-silver chop arc + crimson slam burst!
    ctx.fillStyle = 'rgba(239, 68, 68, 0.40)';
    ctx.beginPath();
    ctx.arc(0, -2, 37, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, -14, 34, -Math.PI * 0.78, -Math.PI * 0.08);
    ctx.stroke();

    drawHeavyButcherCleaverBlade(ctx, 4, -8, 0.12, 1.2);
  } else {
    drawHeavyButcherCleaverBlade(ctx, 14, -36, -0.55, 0.96);
  }

  ctx.restore();
}

export function drawHeavyButcherCleaverBlade(ctx, x, y, angle, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);

  // Walnut handle
  ctx.fillStyle = '#3b2114';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2.2;
  ctx.fillRect(10, -5, 19, 9.5);
  ctx.strokeRect(10, -5, 19, 9.5);

  // Mirror-steel rectangular butcher cleaver head
  const grad = ctx.createLinearGradient(0, -15, 0, 12);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.6, '#e2e8f0');
  grad.addColorStop(1, '#94a3b8');

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(-25, -15, 36, 26, 3);
  ctx.fill();
  ctx.stroke();

  // Hanging hole on cleaver corner + honed edge glint
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.arc(-19, -9, 2.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-23, 6, 32, 3.5);

  ctx.restore();
}

export function renderSolidObstacleOrCorneringGate(ctx, obs, drawPumpkinHelper) {
  if (obs.hiddenUnderOvenArt) return;

  ctx.save();
  ctx.translate(obs.x, obs.y);

  // Swinging Cornering Gate (open vs slammed shut by Farmer Barnaby!)
  if (obs.isCorneringGate) {
    // Sturdy oak gateposts at top & bottom of the gate span
    ctx.fillStyle = '#451a03';
    ctx.strokeStyle = '#1e0d05';
    ctx.lineWidth = 2.5;
    ctx.fillRect(-4, -8, 16, 16);
    ctx.strokeRect(-4, -8, 16, 16);
    ctx.fillRect(-4, obs.h - 8, 16, 16);
    ctx.strokeRect(-4, obs.h - 8, 16, 16);

    if (obs.isOpenGate) {
      // Swung open neatly to the side
      ctx.save();
      ctx.rotate(-1.22);
      ctx.fillStyle = 'rgba(146, 64, 14, 0.72)';
      ctx.strokeStyle = '#2d1509';
      ctx.lineWidth = 2;
      ctx.fillRect(0, 0, 14, 62);
      ctx.strokeRect(0, 0, 14, 62);
      ctx.restore();
    } else {
      // Slammed shut blockade across corridor!
      ctx.fillStyle = 'rgba(15, 6, 2, 0.42)';
      ctx.fillRect(6, 6, obs.w, obs.h);

      ctx.fillStyle = '#991b1b';
      ctx.strokeStyle = '#1e0d05';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(0, 0, obs.w, obs.h, 6);
      ctx.fill();
      ctx.stroke();

      // Diagonal amber warning stripes
      ctx.fillStyle = '#fbbf24';
      for (let sy = 14; sy < obs.h - 14; sy += 28) {
        ctx.fillRect(4, sy, obs.w - 8, 10);
      }

      ctx.font = '900 10px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#1e0d05';
      ctx.lineWidth = 3;
      ctx.strokeText('GATE LOCKED! [E] DECOY!', obs.w * 0.5, -14);
      ctx.fillStyle = '#fde047';
      ctx.fillText('GATE LOCKED! [E] DECOY!', obs.w * 0.5, -14);
    }

    ctx.restore();
    return;
  }

  // Wall-anchored timber & iron wing connecting Cornering Gate to perimeter wall
  if (obs.kind === 'gate_post_wing') {
    ctx.fillStyle = 'rgba(15, 6, 2, 0.36)';
    ctx.fillRect(5, 6, obs.w, obs.h);

    ctx.fillStyle = '#5c331c';
    ctx.strokeStyle = '#1e0d05';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(0, 0, obs.w, obs.h, 5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#92400e';
    for (let ry = 10; ry < obs.h - 10; ry += 24) {
      ctx.fillRect(4, ry, obs.w - 8, 12);
    }
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(obs.w * 0.5, 10, 2.5, 0, Math.PI * 2);
    ctx.arc(obs.w * 0.5, obs.h - 10, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  // Standard 2.5D Obstacle Drop Shadow
  ctx.fillStyle = 'rgba(15, 6, 2, 0.36)';
  ctx.beginPath();
  ctx.roundRect(6, 8, obs.w, obs.h, 8);
  ctx.fill();

  if (obs.kind === 'split_rail_fence') {
    // Classic rustic timber split-rail hurdle with end posts & cross-grain rails
    ctx.fillStyle = '#78350f';
    ctx.strokeStyle = '#241006';
    ctx.lineWidth = 2.4;
    // Vertical rails running between top & bottom posts
    ctx.fillRect(7, 6, 9, obs.h - 12);
    ctx.strokeRect(7, 6, 9, obs.h - 12);
    ctx.fillStyle = '#92400e';
    ctx.fillRect(20, 6, 9, obs.h - 12);
    ctx.strokeRect(20, 6, 9, obs.h - 12);
    // Sturdy top & bottom timber fence posts
    ctx.fillStyle = '#5c331c';
    ctx.beginPath();
    ctx.roundRect(1, 0, obs.w - 2, 16, 4);
    ctx.roundRect(1, obs.h - 16, obs.w - 2, 16, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(5, 3, obs.w - 10, 3);
    ctx.fillRect(5, obs.h - 13, obs.w - 10, 3);
  } else if (
    obs.kind === 'grain_trough_hurdle' ||
    obs.kind === 'silver_platter_footstool' ||
    obs.kind === 'cutting_board_hurdle'
  ) {
    ctx.fillStyle =
      obs.kind === 'silver_platter_footstool'
        ? '#94a3b8'
        : obs.kind === 'cutting_board_hurdle'
          ? '#b45309'
          : '#92400e';
    ctx.strokeStyle = '#2d1509';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(0, 0, obs.w, obs.h, 7);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = obs.kind === 'silver_platter_footstool' ? '#f8fafc' : '#fde68a';
    ctx.fillRect(5, 5, obs.w - 10, 5);
    if (obs.kind === 'cutting_board_hurdle') {
      // Handle cutout on butcher cutting board
      ctx.fillStyle = '#451a03';
      ctx.beginPath();
      ctx.roundRect(obs.w - 14, obs.h * 0.32, 6, obs.h * 0.36, 3);
      ctx.fill();
    }
  } else if (obs.kind === 'hay_bale_wall') {
    ctx.fillStyle = '#d97706';
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(0, 0, obs.w, obs.h, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.roundRect(4, 4, obs.w - 8, obs.h - 20, 8);
    ctx.fill();

    // Twine bindings + straw texture
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(obs.w * 0.3, 2);
    ctx.lineTo(obs.w * 0.3, obs.h - 2);
    ctx.moveTo(obs.w * 0.7, 2);
    ctx.lineTo(obs.w * 0.7, obs.h - 2);
    ctx.stroke();
  } else if (obs.kind === 'kitchen_butcher_island') {
    // Rich Walnut Cabinet Base + Warm Grained Oak Butcher-Block Countertop!
    ctx.fillStyle = '#432312';
    ctx.strokeStyle = '#1e0d05';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(0, 0, obs.w, obs.h, 9);
    ctx.fill();
    ctx.stroke();

    // Warm honey-oak butcher-block top slab
    ctx.fillStyle = '#d97706';
    ctx.beginPath();
    ctx.roundRect(3, 3, obs.w - 6, obs.h - 18, 6);
    ctx.fill();
    ctx.stroke();

    // Wood-grain plank lines across the butcher-block counter
    ctx.strokeStyle = 'rgba(120, 53, 15, 0.55)';
    ctx.lineWidth = 1.5;
    for (let py = 15; py < obs.h - 20; py += 12) {
      ctx.beginPath();
      ctx.moveTo(6, py);
      ctx.lineTo(obs.w - 6, py);
      ctx.stroke();
    }

    // Brass drawer pulls on front apron
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(18, obs.h - 10, 18, 4);
    ctx.fillRect(obs.w - 36, obs.h - 10, 18, 4);

    if (typeof drawPumpkinHelper === 'function') {
      drawPumpkinHelper(ctx, obs.w * 0.25, obs.h * 0.36, 13);
    }

    // Cast-iron basting skillet with herb butter on right side of kitchen island!
    ctx.fillStyle = '#292524';
    ctx.strokeStyle = '#0c0a09';
    ctx.lineWidth = 2;
    ctx.fillRect(obs.w * 0.78, obs.h * 0.34, 15, 4.5);
    ctx.beginPath();
    ctx.arc(obs.w * 0.68, obs.h * 0.37, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.fillRect(obs.w * 0.64, obs.h * 0.33, 8, 7);
  } else if (obs.kind === 'mahogany_banquet_table') {
    ctx.fillStyle = '#450a0a';
    ctx.strokeStyle = '#1e0d05';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(0, 0, obs.w, obs.h, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fffaf0';
    ctx.fillRect(10, 8, obs.w - 20, obs.h - 22);
    // Silver platter & candlelit centerpiece
    ctx.fillStyle = '#cbd5e1';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(obs.w * 0.5, obs.h * 0.4, 22, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ea580c';
    ctx.beginPath();
    ctx.arc(obs.w * 0.5, obs.h * 0.4, 9, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Slatted wooden farm harvest crate
    ctx.fillStyle = '#854d0e';
    ctx.strokeStyle = '#2d1509';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(0, 0, obs.w, obs.h, 7);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(4, obs.h * 0.34);
    ctx.lineTo(obs.w - 4, obs.h * 0.34);
    ctx.moveTo(4, obs.h * 0.67);
    ctx.lineTo(obs.w - 4, obs.h * 0.67);
    ctx.stroke();

    if (typeof drawPumpkinHelper === 'function') {
      drawPumpkinHelper(ctx, obs.w * 0.5, obs.h * 0.42, 14);
    }
  }

  ctx.restore();
}

export function renderHarvestPickupItem(ctx, item, bobPhase) {
  const bobY = Math.sin(bobPhase) * 5;
  ctx.save();
  ctx.translate(item.x, item.y + bobY);

  ctx.fillStyle = 'rgba(15, 6, 2, 0.30)';
  ctx.beginPath();
  ctx.ellipse(0, 15 - bobY, 12, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  if (item.kind === 'corn') {
    ctx.rotate(-0.42);
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#713f12';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 8.5, 15.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Kernel rows & green husk leaves
    ctx.fillStyle = '#fef9c3';
    ctx.beginPath();
    ctx.arc(-2, -4, 2, 0, Math.PI * 2);
    ctx.arc(2, 1, 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#4d7c0f';
    ctx.beginPath();
    ctx.arc(0, 10, 8.5, 0, Math.PI);
    ctx.fill();
  } else if (item.kind === 'golden_acorn' || item.kind === 'golden_plume') {
    // Gleaming Golden Acorn with Oak Cap & Shimmer Aura!
    ctx.rotate(Math.sin(bobPhase) * 0.16);
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 24);
    glow.addColorStop(0, 'rgba(253, 224, 71, 0.85)');
    glow.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, Math.PI * 2);
    ctx.fill();

    // Metallic gold nut body
    ctx.fillStyle = '#fbbf24';
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, 3, 10, 12.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Specular highlight
    ctx.fillStyle = '#fef9c3';
    ctx.beginPath();
    ctx.ellipse(-3.5, 2, 3, 6, -0.2, 0, Math.PI * 2);
    ctx.fill();

    // Textured dark bronze oak cap & stem
    ctx.fillStyle = '#92400e';
    ctx.beginPath();
    ctx.ellipse(0, -6, 12, 6.5, 0, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.lineTo(3, -17);
    ctx.stroke();
  } else if (item.kind === 'cranberry_shield') {
    ctx.fillStyle = '#e11d48';
    ctx.strokeStyle = '#fff1f2';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-5, 2, 8, 0, Math.PI * 2);
    ctx.arc(6, 2, 8, 0, Math.PI * 2);
    ctx.arc(0, -6, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (item.kind === 'pepper_turbo') {
    ctx.rotate(0.4);
    ctx.fillStyle = '#ef4444';
    ctx.strokeStyle = '#7f1d1d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 2, 8, 15, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#16a34a';
    ctx.fillRect(-3, -15, 6, 6);
  }

  ctx.restore();
}

export function renderHerbButterSmokeClouds(ctx, clouds) {
  if (!clouds || clouds.length === 0) return;
  for (let i = 0; i < clouds.length; i++) {
    const cloud = clouds[i];
    const lifeAlpha = clampScalar(1 - cloud.age / cloud.maxAge, 0, 1);
    ctx.save();
    ctx.translate(cloud.x, cloud.y);
    ctx.globalAlpha = lifeAlpha * 0.72;

    const grad = ctx.createRadialGradient(0, 0, 8, 0, 0, cloud.radiusPx);
    grad.addColorStop(0, 'rgba(254, 249, 195, 0.92)');
    grad.addColorStop(0.55, 'rgba(253, 224, 71, 0.58)');
    grad.addColorStop(1, 'rgba(217, 119, 6, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, cloud.radiusPx, 0, Math.PI * 2);
    ctx.fill();

    // Swirling puff lobes
    ctx.fillStyle = 'rgba(255, 251, 235, 0.55)';
    for (let p = 0; p < 4; p++) {
      const ang = cloud.swirlPhase + (p / 4) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(Math.cos(ang) * 24, Math.sin(ang) * 16, 20, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}
