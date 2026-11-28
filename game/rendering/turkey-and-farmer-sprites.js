// ============================================================================
// Gobble Break: The Great Thanksgiving Escape
// Module 10A — Character & Creature Canvas Art: Turkey Hero, Farmer & Hound
// Detailed multi-feather tail fan, swinging wattle, headband, soup-pot peek,
// Farmer Barnaby overalls/hat/baster/net, vision beam, Biscuit & Gobble Decoy
// ============================================================================

import {
  FARMER_PURSUER_TUNING,
  TURKEY_BREEDS_CATALOG,
} from '../config/campaign-balance.js';
import { clampScalar } from '../core/seeded-random-and-math.js';

export function renderFarmerVisionConeBeam(ctx, farmer, timeSeconds) {
  if (farmer.slipStunTimer > 0 || farmer.smokeBlindTimer > 0) return;

  const range = FARMER_PURSUER_TUNING.visionRangePx * (farmer.aggressionScale || 1);
  const halfAng = FARMER_PURSUER_TUNING.visionHalfAngleRad;

  ctx.save();
  ctx.translate(farmer.x, farmer.y - 6);

  let innerStop = 'rgba(254, 240, 138, 0.16)';
  let midStop = 'rgba(251, 191, 36, 0.07)';
  let rimStroke = 'rgba(254, 240, 138, 0.38)';

  if (farmer.state === 'suspicious' || farmer.luredByDecoyTimer > 0) {
    const pulse = 0.32 + Math.abs(Math.sin(timeSeconds * 7)) * 0.12;
    innerStop = `rgba(250, 204, 21, ${pulse})`;
    midStop = 'rgba(234, 179, 8, 0.18)';
    rimStroke = 'rgba(254, 240, 138, 0.92)';
  } else if (farmer.state === 'sighted' || farmer.state === 'cornering') {
    const pulse = 0.38 + Math.abs(Math.sin(timeSeconds * 12)) * 0.14;
    innerStop = `rgba(239, 68, 68, ${pulse})`;
    midStop = 'rgba(185, 28, 28, 0.22)';
    rimStroke = 'rgba(254, 202, 202, 0.96)';
  }

  const grad = ctx.createRadialGradient(0, 0, 10, 0, 0, range);
  grad.addColorStop(0, innerStop);
  grad.addColorStop(0.58, midStop);
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

  ctx.fillStyle = grad;
  ctx.strokeStyle = rimStroke;
  ctx.lineWidth = farmer.state === 'sighted' || farmer.state === 'cornering' ? 2.6 : 1.8;

  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, range, farmer.facingAngle - halfAng, farmer.facingAngle + halfAng);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Outer range arc dashes for crisp tactical readability at a glance
  ctx.save();
  ctx.setLineDash([10, 7]);
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, range * 0.98, farmer.facingAngle - halfAng, farmer.facingAngle + halfAng);
  ctx.stroke();
  ctx.restore();

  // Subtle internal flashlight beam rays
  ctx.strokeStyle = rimStroke;
  ctx.globalAlpha = 0.26;
  ctx.lineWidth = 1.4;
  for (let r = -1; r <= 1; r++) {
    const rayAng = farmer.facingAngle + r * halfAng * 0.52;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(rayAng) * range * 0.86, Math.sin(rayAng) * range * 0.86);
    ctx.stroke();
  }

  ctx.restore();
}

export function renderExpressiveTurkeyHero(ctx, hero, coverSpots, timeSeconds) {
  const palette =
    (hero.modifiers && hero.modifiers.breedColors) || TURKEY_BREEDS_CATALOG[0].colors;

  // 1. Feather Dash luminous afterimage silhouettes
  if (hero.afterimages && hero.afterimages.length > 0) {
    for (let i = 0; i < hero.afterimages.length; i++) {
      const ghost = hero.afterimages[i];
      ctx.save();
      ctx.translate(ghost.x, ghost.y - ghost.z);
      ctx.fillStyle = `rgba(251, 191, 36, ${ghost.alpha * 0.45})`;
      ctx.strokeStyle = `rgba(234, 88, 12, ${ghost.alpha * 0.65})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 22, 17, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  ctx.save();
  ctx.translate(hero.x, hero.y);

  // 2. Ground contact shadow + airborne jump target ring
  const z = hero.jumpHeightZ || 0;
  const shadowScale = clampScalar(1 - z / 125, 0.48, 1);
  ctx.fillStyle = 'rgba(15, 6, 2, 0.46)';
  ctx.beginPath();
  ctx.ellipse(0, 15, 22 * shadowScale, 10.5 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();

  if (z > 8) {
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.45)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, 15, 25 * shadowScale, 12 * shadowScale, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Butter skate golden wake sparkles when gliding across butter!
  if (hero.onButterSurface && z < 8) {
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(-8, 13, 12 + Math.sin(timeSeconds * 18) * 3, Math.PI * 0.65, Math.PI * 1.35);
    ctx.stroke();
  }

  // 3. Protective Shields (Cranberry Aura + Close Shave Golden Halo)
  if (hero.hasCranberryShield) {
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.88)';
    ctx.fillStyle = 'rgba(244, 63, 94, 0.12)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -z, 31 + Math.sin(timeSeconds * 8) * 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  if (hero.closeShaveGlowTimer > 0) {
    ctx.strokeStyle = `rgba(253, 224, 71, ${clampScalar(hero.closeShaveGlowTimer * 1.5, 0, 0.95)})`;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, -z, 34, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.translate(0, -z);

  if (hero.invulnerableTimer > 0 && Math.floor(hero.invulnerableTimer * 18) % 2 === 0) {
    ctx.globalAlpha = 0.55;
  }

  const facingRight = Math.cos(hero.facingAngle || 0) >= -0.05;
  const squashX = hero.squashScaleX || 1;
  const squashY = hero.squashScaleY || 1;
  const crouchScaleY = hero.isCrouching ? 0.82 : 1;

  ctx.scale((facingRight ? 1 : -1) * 1.34 * squashX, 1.34 * squashY * crouchScaleY);
  ctx.rotate((hero.bodyLeanAngle || 0) * (facingRight ? 1 : -1));

  // 4. Three-toed golden turkey legs with lively sprinting stride
  const legSwing = Math.sin(hero.stridePhase || 0) * 8.5;
  const footLiftA = Math.max(0, -Math.cos(hero.stridePhase || 0)) * 4;
  const footLiftB = Math.max(0, Math.cos(hero.stridePhase || 0)) * 4;
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 3.4;
  ctx.lineCap = 'round';

  // Back leg
  ctx.beginPath();
  ctx.moveTo(-4, 9);
  ctx.lineTo(-6 + legSwing, 19 - footLiftA);
  ctx.lineTo(-2 + legSwing, 20 - footLiftA);
  ctx.stroke();

  // Front leg
  ctx.strokeStyle = '#fbbf24';
  ctx.beginPath();
  ctx.moveTo(4, 9);
  ctx.lineTo(5 - legSwing, 19 - footLiftB);
  ctx.lineTo(10 - legSwing, 20 - footLiftB);
  ctx.stroke();

  // 5. Lush 11-Feather Scalloped Autumn Fan Tail!
  const fanCount = 11;
  const fanSpread = 1.38 + (hero.tailFanOpenness || 0.78) * 0.34;
  for (let f = 0; f < fanCount; f++) {
    const frac = f / (fanCount - 1) - 0.5;
    const featherAngle = -Math.PI * 0.72 + frac * fanSpread;
    ctx.save();
    ctx.translate(-11, -2);
    ctx.rotate(featherAngle);

    // Outer base vane
    ctx.fillStyle = f % 2 === 0 ? palette.tailOuter : palette.tailMid;
    ctx.strokeStyle = '#241006';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(0, -17, 6.4, 16.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Rich crimson/amber sub-band + iridescent bronze eye-spot
    ctx.fillStyle = palette.tailInner;
    ctx.beginPath();
    ctx.ellipse(0, -22, 5.1, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.ellipse(0, -23.5, 2.8, 2.0, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cream-gold scalloped tip band
    ctx.fillStyle = palette.tailTip;
    ctx.beginPath();
    ctx.arc(0, -28, 4.5, Math.PI * 0.95, Math.PI * 2.05);
    ctx.fill();

    // Central quill shaft line
    ctx.strokeStyle = 'rgba(255, 250, 240, 0.38)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.lineTo(0, -27);
    ctx.stroke();

    ctx.restore();
  }

  // 6. Cast-Iron Tail Shield (gleaming mini skillet strapped to back/tail!)
  if (hero.hasCastIronTailShield) {
    ctx.save();
    ctx.translate(-12, 1);
    ctx.rotate(-0.35);
    // Skillet handle
    ctx.fillStyle = '#292524';
    ctx.strokeStyle = '#0c0a09';
    ctx.lineWidth = 1.8;
    ctx.fillRect(-16, -2.5, 10, 5);
    ctx.strokeRect(-16, -2.5, 10, 5);
    // Skillet pan disc
    ctx.fillStyle = '#44403c';
    ctx.beginPath();
    ctx.arc(0, 0, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Specular metallic rim & brass rivet
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(-1, -1, 6.5, -Math.PI * 0.8, -Math.PI * 0.15);
    ctx.stroke();
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 7. Plump layered bronze/chestnut body & warm breast feathers
  ctx.fillStyle = hero.hurtFlashTimer > 0 ? '#fca5a5' : palette.bodyPrimary;
  ctx.strokeStyle = '#241006';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(0, 0, 18.5, 15, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Warm breast plumage highlight scallops
  ctx.fillStyle = hero.hurtFlashTimer > 0 ? '#fecaca' : palette.bodyBreast;
  ctx.beginPath();
  ctx.ellipse(7, 1, 10.5, 10.5, 0.12, -Math.PI * 0.48, Math.PI * 0.52);
  ctx.fill();

  // Optional Woodland Scarf for Shadow Plume breed
  if (palette.accessoryKind === 'stealth_scarf') {
    ctx.fillStyle = '#14b8a6';
    ctx.strokeStyle = '#134e4a';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(4, -7, 13, 5.5, 2.5);
    ctx.fill();
    ctx.stroke();
  }

  // 8. Layered Flapping Wing (spreads flight primaries wide during Flutter Jump!)
  const isJumping = z > 4;
  const wingAngle =
    Math.sin(hero.wingFlapPhase || 0) * (isJumping ? 0.82 : 0.26) - (isJumping ? 0.34 : 0);
  ctx.save();
  ctx.translate(-2, -1);
  ctx.rotate(wingAngle);

  if (isJumping) {
    // Fanned primary flight feathers during airborne wing-beat!
    for (let pf = 0; pf < 4; pf++) {
      ctx.save();
      ctx.rotate(-0.32 + pf * 0.19);
      ctx.fillStyle = pf % 2 === 0 ? palette.wingTrim : palette.wingPrimary;
      ctx.strokeStyle = '#241006';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(-11, 2, 7.5, 2.8, 0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  ctx.fillStyle = palette.wingPrimary;
  ctx.strokeStyle = '#241006';
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.ellipse(-2, 3, 12.5, 8.2, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Primary wingtip feather trim
  ctx.fillStyle = palette.wingTrim;
  ctx.beginPath();
  ctx.ellipse(-8, 5, 5.5, 3.4, 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 9. Sculpted Neck & Expressive Head
  ctx.fillStyle = palette.headSkin;
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 2.2;
  // Neck column
  ctx.beginPath();
  ctx.moveTo(7, -5);
  ctx.quadraticCurveTo(12, -8, 12, -13);
  ctx.lineTo(17, -11);
  ctx.quadraticCurveTo(16, -3, 12, 1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Head cranium
  ctx.beginPath();
  ctx.arc(13.5, -13, 8.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Optional Chef Toque Hat for Ironclad Tom!
  if (palette.accessoryKind === 'chef_toque') {
    ctx.save();
    ctx.translate(12, -21);
    ctx.rotate(-0.12);
    ctx.fillStyle = '#fffaf0';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.6;
    ctx.fillRect(-5, -2, 10, 4);
    ctx.beginPath();
    ctx.arc(-3, -5, 4, 0, Math.PI * 2);
    ctx.arc(3, -5, 4, 0, Math.PI * 2);
    ctx.arc(0, -7, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // 10. Golden Hooked Beak (opens wide when gobbling / barking!)
  const beakOpen = (hero.beakOpenTimer || 0) > 0 ? 0.28 : 0;
  ctx.fillStyle = palette.beakGold;
  ctx.strokeStyle = '#451a03';
  ctx.lineWidth = 1.9;
  // Upper mandible
  ctx.beginPath();
  ctx.moveTo(19.5, -15.5);
  ctx.lineTo(29.5, -11.5 - beakOpen * 4);
  ctx.lineTo(19.5, -10.2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Lower mandible when open
  if (beakOpen > 0) {
    ctx.beginPath();
    ctx.moveTo(19.5, -10.5);
    ctx.lineTo(27.5, -7.2);
    ctx.lineTo(19.5, -7.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // 11. Physics-Driven Swinging Red Wattle & Snood!
  ctx.save();
  ctx.translate(19.5, -9.5);
  ctx.rotate(hero.wattleSwingAngle || 0);
  ctx.fillStyle = palette.wattleRed;
  ctx.strokeStyle = '#7f1d1d';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(0, 5.2, 3.8, 7.2, 0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Over-beak red snood droplet
  ctx.beginPath();
  ctx.ellipse(2.5, -3.2, 2.3, 4.2, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 12. Action Dash Headband (worn during Feather Dash / Close Shave or permanently on Maple Flash!)
  const showHeadband =
    hero.eyeExpression === 'headband_dash' ||
    (hero.dashTimer || 0) > 0 ||
    (hero.headbandActiveTimer || 0) > 0 ||
    palette.accessoryKind === 'permanent_headband';

  if (showHeadband) {
    const flutterA = Math.sin(timeSeconds * 26) * 4.5;
    const flutterB = Math.cos(timeSeconds * 23) * 4.5;
    ctx.save();
    // Trailing headband ribbons fluttering behind head
    ctx.strokeStyle = palette.headbandColor;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(5.5, -16.5);
    ctx.quadraticCurveTo(-5, -20 + flutterA, -15, -15 + flutterB);
    ctx.moveTo(5.5, -15.5);
    ctx.quadraticCurveTo(-4, -13 + flutterB, -13, -9 + flutterA);
    ctx.stroke();

    // Forehead band
    ctx.fillStyle = palette.headbandColor;
    ctx.strokeStyle = '#1e0d05';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(5.2, -18.8, 16.5, 4.4, 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = palette.headbandTrim;
    ctx.beginPath();
    ctx.arc(17.5, -16.6, 1.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 13. Expressive Eyes (Startled Wide-Eyed Shock vs Fierce Dash Brow vs Focused)
  const isStartled = hero.eyeExpression === 'startled';
  const eyeRadius = isStartled ? 4.8 : 3.7;
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(15.5, -13.8, eyeRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(16.6, -13.8, isStartled ? 1.4 : 1.9, 0, Math.PI * 2);
  ctx.fill();

  // Crisp white eye catchlight
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(15.9, -14.7, 0.8, 0, Math.PI * 2);
  ctx.fill();

  if (showHeadband) {
    // Determined angled action eyebrow
    ctx.strokeStyle = '#1e0d05';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(12, -16.5);
    ctx.lineTo(19, -14.8);
    ctx.stroke();
  } else if (isStartled) {
    // High-arched startled brow + comic panic sweat droplets when spotted!
    ctx.strokeStyle = '#1e0d05';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.arc(15.5, -16.8, 4.6, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();

    const dropBob = (timeSeconds * 14) % 1;
    ctx.fillStyle = '#7dd3fc';
    ctx.strokeStyle = '#0369a1';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.ellipse(8.5 - dropBob * 4, -21 - dropBob * 3, 2.3, 3.8, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();

  // Contextual "[C] HIDE" prompt when standing right beside a cover spot
  if (coverSpots && coverSpots.length > 0 && !hero.isHiddenInCover) {
    for (let i = 0; i < coverSpots.length; i++) {
      const spot = coverSpots[i];
      if (Math.hypot(spot.x - hero.x, spot.y - hero.y) < spot.radius + 24) {
        ctx.save();
        ctx.font = '900 11px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.strokeStyle = '#1e0d05';
        ctx.lineWidth = 3.5;
        ctx.strokeText('[C] HIDE', spot.x, spot.y - 48);
        ctx.fillStyle = '#fef08a';
        ctx.fillText('[C] HIDE', spot.x, spot.y - 48);
        ctx.restore();
        break;
      }
    }
  }
}

export function renderCoverSpotWithPeekingTurkey(ctx, spot, heroInside, turkeyHero, timeSeconds) {
  ctx.save();
  ctx.translate(spot.x, spot.y);
  const sway = spot.rustleTimer > 0 ? Math.sin(timeSeconds * 38) * 5 : Math.sin(timeSeconds * 2.4 + spot.x) * 1.4;
  ctx.rotate(sway * 0.018);

  // Ground shadow
  ctx.fillStyle = 'rgba(15, 6, 2, 0.34)';
  ctx.beginPath();
  ctx.ellipse(0, 16, spot.radius, spot.radius * 0.58, 0, 0, Math.PI * 2);
  ctx.fill();

  const eyeShiftX = heroInside && turkeyHero ? Math.cos(turkeyHero.peekTargetAngle || 0) * 2.2 : 0;

  if (spot.kind === 'soup_pot') {
    // Heavy Cast-Iron Simmering Soup Kettle with lifting lid when Turkey hides inside!
    ctx.fillStyle = '#292524';
    ctx.strokeStyle = '#0c0a09';
    ctx.lineWidth = 2.8;

    // Side loop handles
    ctx.beginPath();
    ctx.arc(-31, -4, 7, 0, Math.PI * 2);
    ctx.arc(31, -4, 7, 0, Math.PI * 2);
    ctx.stroke();

    // Cauldron belly
    ctx.beginPath();
    ctx.roundRect(-30, -20, 60, 38, [6, 6, 20, 20]);
    ctx.fill();
    ctx.stroke();

    // Brass soup pot band & warm golden herb broth rim
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(-28, -4, 56, 3.5);
    ctx.fillStyle = '#eab308';
    ctx.beginPath();
    ctx.ellipse(0, -19, 28, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (heroInside) {
      // Sneaky Turkey peeking out from inside the soup pot under the tilted iron lid!
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(0, -21, 10, Math.PI, 0);
      ctx.fill();

      // Wide peeking eyes tracking Farmer Barnaby
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-5, -23, 4.2, 0, Math.PI * 2);
      ctx.arc(5, -23, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(-5 + eyeShiftX, -23, 2, 0, Math.PI * 2);
      ctx.arc(5 + eyeShiftX, -23, 2, 0, Math.PI * 2);
      ctx.fill();

      // Tiny yellow beak tip & red snood peeking over rim
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.moveTo(-3, -19);
      ctx.lineTo(0, -15);
      ctx.lineTo(3, -19);
      ctx.closePath();
      ctx.fill();

      // Tilted iron pot lid lifted above the peeking eyes!
      ctx.save();
      ctx.translate(2, -32 - Math.abs(Math.sin(timeSeconds * 4)) * 2.5);
      ctx.rotate(-0.22);
      ctx.fillStyle = '#44403c';
      ctx.strokeStyle = '#0c0a09';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(0, 0, 29, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(0, -6, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else {
      // Closed simmering lid with rising steam curls
      ctx.fillStyle = '#44403c';
      ctx.beginPath();
      ctx.ellipse(0, -21, 28, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(0, -26, 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 250, 240, 0.45)';
      ctx.lineWidth = 2;
      const steamOffset = (timeSeconds * 18) % 14;
      ctx.beginPath();
      ctx.arc(-8, -32 - steamOffset, 5, Math.PI * 0.5, Math.PI * 1.5);
      ctx.arc(9, -36 - steamOffset * 0.8, 4, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.stroke();
    }
  } else if (spot.kind === 'corn_patch') {
    ctx.fillStyle = '#4d7c0f';
    ctx.strokeStyle = '#1a2e05';
    ctx.lineWidth = 2.4;
    for (let c = -2; c <= 2; c++) {
      // Part center stalk slightly when Turkey peeks through!
      const partOffset = heroInside ? (c === 0 ? 9 : Math.sign(c) * 4) : 0;
      const sx = c * 13 + partOffset;
      ctx.beginPath();
      ctx.ellipse(sx, -6 + Math.abs(c) * 3, 11.5, 29, c * 0.12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (!heroInside || c !== 0) {
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.ellipse(sx, -15, 4.8, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#4d7c0f';
      }
    }
    if (heroInside) {
      ctx.fillStyle = 'rgba(20, 12, 5, 0.72)';
      ctx.beginPath();
      ctx.ellipse(0, 1, 14, 10, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (spot.kind === 'hollow_haystack') {
    ctx.fillStyle = '#eab308';
    ctx.strokeStyle = '#713f12';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-45, 18);
    ctx.quadraticCurveTo(-39, -36, 0, -42);
    ctx.quadraticCurveTo(39, -36, 45, 18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Layered golden straw wisps & highlight thatch
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-24, -8);
    ctx.lineTo(-12, -26);
    ctx.moveTo(-6, -24);
    ctx.lineTo(4, -34);
    ctx.moveTo(14, -24);
    ctx.lineTo(25, -10);
    ctx.moveTo(-32, 8);
    ctx.lineTo(-18, -4);
    ctx.moveTo(20, 6);
    ctx.lineTo(32, -4);
    ctx.stroke();

    // Dark burrow hollow (centered around peeking eyes!)
    ctx.fillStyle = '#1e0d05';
    ctx.beginPath();
    ctx.ellipse(0, 2, 16.5, 11.5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Skirted Kitchen Butcher Counter / Banquet Tablecloth Hideout
    ctx.fillStyle = '#fef3c7';
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-42, -26, 84, 46, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(-40, -24, 80, 10);

    // Lifted tablecloth curtain gap when Turkey peeks out!
    if (heroInside) {
      ctx.fillStyle = '#1e0d05';
      ctx.beginPath();
      ctx.arc(0, 12, 16, Math.PI, 0);
      ctx.fill();
    }
  }

  // Peeking eyes & red wattle inside non-pot cover spots (Haystack, Cornrow, Tablecloth)
  if (heroInside && spot.kind !== 'soup_pot') {
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(-6, -1, 4.4, 0, Math.PI * 2);
    ctx.arc(6, -1, 4.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(-6 + eyeShiftX, -1, 2.1, 0, Math.PI * 2);
    ctx.arc(6 + eyeShiftX, -1, 2.1, 0, Math.PI * 2);
    ctx.fill();

    // Tiny peeking yellow beak & red wattle
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.moveTo(-3, 3);
    ctx.lineTo(0, 8);
    ctx.lineTo(3, 3);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(3.2, 6.5, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  if (heroInside) {
    ctx.font = '900 11px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = '#14532d';
    ctx.lineWidth = 3.5;
    ctx.strokeText('PEEKING • HIDDEN!', 0, -47);
    ctx.fillStyle = '#bbf7d0';
    ctx.fillText('PEEKING • HIDDEN!', 0, -47);
  }

  ctx.restore();
}

export function renderFarmerBarnabySprite(ctx, farmer, timeSeconds) {
  ctx.save();
  ctx.translate(farmer.x, farmer.y);

  // Ground shadow
  ctx.fillStyle = 'rgba(15, 6, 2, 0.46)';
  ctx.beginPath();
  ctx.ellipse(0, 19, 25, 11.5, 0, 0, Math.PI * 2);
  ctx.fill();

  const facingRight = Math.cos(farmer.facingAngle || 0) >= -0.05;
  ctx.scale((facingRight ? 1 : -1) * 1.35, 1.35);

  if (farmer.slipStunTimer > 0) {
    ctx.rotate(-0.62);
  }

  const isEnraged = farmer.state === 'sighted' || farmer.state === 'cornering';
  const isSuspicious = farmer.state === 'suspicious';
  const strideSin = Math.sin(farmer.stridePhase || 0);

  // 1. Back Arm (swings with stride, or raises gleaming off-hand Carving Knife on Poster!)
  ctx.save();
  if (farmer.offhandCarvingKnife) {
    ctx.translate(-12, -13);
    ctx.rotate(-0.68 + Math.sin(timeSeconds * 6) * 0.08);
    // Flannel sleeve
    ctx.fillStyle = '#c2410c';
    ctx.strokeStyle = '#1e0d05';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(-14, -5, 16, 9, 4);
    ctx.fill();
    ctx.stroke();
    // Gripping fist
    ctx.fillStyle = '#fdba74';
    ctx.beginPath();
    ctx.arc(-15, -0.5, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Raised gleaming Carving Knife held firmly in hand!
    ctx.save();
    ctx.translate(-17, -1);
    ctx.rotate(-1.95);
    ctx.fillStyle = '#3b2114';
    ctx.fillRect(-3, -3.5, 11, 7);
    ctx.strokeRect(-3, -3.5, 11, 7);
    const bladeG = ctx.createLinearGradient(8, -6, 8, 6);
    bladeG.addColorStop(0, '#ffffff');
    bladeG.addColorStop(0.55, '#e2e8f0');
    bladeG.addColorStop(1, '#64748b');
    ctx.fillStyle = bladeG;
    ctx.beginPath();
    ctx.moveTo(8, -6.5);
    ctx.lineTo(35, -0.5);
    ctx.quadraticCurveTo(22, 7.5, 8, 5.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else {
    ctx.translate(-14, -12);
    ctx.rotate(-0.35 - strideSin * 0.35);
    ctx.fillStyle = '#c2410c';
    ctx.strokeStyle = '#1e0d05';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(-11, -4, 13, 8.5, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fdba74';
    ctx.beginPath();
    ctx.arc(-11, 0, 4.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  // 2. Muddy Leather Farm Boots
  const bootSwing = strideSin * 9.5;
  ctx.fillStyle = '#451a03';
  ctx.strokeStyle = '#1e0d05';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(-13 + bootSwing, 10, 12, 13, 4);
  ctx.roundRect(2 - bootSwing, 10, 12, 13, 4);
  ctx.fill();
  ctx.stroke();

  // 3. Autumn Plaid Flannel Shirt Torso & Shoulders
  ctx.fillStyle = '#ea580c';
  ctx.strokeStyle = '#1e0d05';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(-19, -18, 38, 26, 9);
  ctx.fill();
  ctx.stroke();

  // Plaid cross-stripes on flannel shirt
  ctx.strokeStyle = '#7c2d12';
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.moveTo(-16, -11);
  ctx.lineTo(16, -11);
  ctx.moveTo(-11, -17);
  ctx.lineTo(-11, 4);
  ctx.moveTo(11, -17);
  ctx.lineTo(11, 4);
  ctx.stroke();

  // 4. Patched Indigo Denim Overalls with Brass Suspender Buckles!
  ctx.fillStyle = '#1d4ed8';
  ctx.strokeStyle = '#1e0d05';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(-15, -11, 30, 23, 7);
  ctx.fill();
  ctx.stroke();

  // Suspender straps & brass buttons
  ctx.fillRect(-13, -18, 5, 8.5);
  ctx.fillRect(8, -18, 5, 8.5);
  ctx.fillStyle = '#fbbf24';
  ctx.beginPath();
  ctx.arc(-10.5, -10.5, 2.2, 0, Math.PI * 2);
  ctx.arc(10.5, -10.5, 2.2, 0, Math.PI * 2);
  ctx.fill();

  // Warm stitched pocket patch on bib
  ctx.fillStyle = '#d97706';
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 1.4;
  ctx.fillRect(-6.5, -3, 13, 8.5);
  ctx.strokeRect(-6.5, -3, 13, 8.5);

  // 5. Back Rim Shadow of Wide-Brimmed Straw Hat (drawn BEHIND head so face is 100% clear!)
  ctx.fillStyle = '#a16207';
  ctx.strokeStyle = '#1e0d05';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.ellipse(1, -35.5, 24, 6.2, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 6. Sculpted Expressive Face (Eyes, Brows, Rosy Nose, Handlebar Mustache & Shouting Mouth!)
  ctx.fillStyle = '#fdba74';
  ctx.strokeStyle = '#1e0d05';
  ctx.lineWidth = 2.3;
  ctx.beginPath();
  ctx.arc(2.5, -24.5, 12.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Ear on side of head
  ctx.beginPath();
  ctx.arc(-8.5, -24, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Rosy flushed cheeks
  ctx.fillStyle = isEnraged ? 'rgba(220, 38, 38, 0.55)' : 'rgba(239, 68, 68, 0.36)';
  ctx.beginPath();
  ctx.arc(-0.5, -21, 3.2, 0, Math.PI * 2);
  ctx.arc(10.5, -21.5, 2.8, 0, Math.PI * 2);
  ctx.fill();

  // Two distinct expressive eyes with white sclera & dark tracking pupils!
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#1e0d05';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(2.2, -26.2, 3.1, 3.3, 0, 0, Math.PI * 2);
  ctx.ellipse(9.4, -26.2, 2.9, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(3.0, -26.0, 1.55, 0, Math.PI * 2);
  ctx.arc(10.1, -26.0, 1.5, 0, Math.PI * 2);
  ctx.fill();

  // Crisp eye catchlights
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(2.4, -26.9, 0.65, 0, Math.PI * 2);
  ctx.arc(9.5, -26.9, 0.65, 0, Math.PI * 2);
  ctx.fill();

  // Dynamic bushy eyebrows (fierce V-scowl in chase vs arched curiosity in suspicious!)
  ctx.strokeStyle = '#451a03';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (isEnraged) {
    ctx.moveTo(-1.8, -30.8);
    ctx.lineTo(5.0, -28.4);
    ctx.moveTo(12.6, -30.8);
    ctx.lineTo(7.2, -28.4);
  } else if (isSuspicious) {
    ctx.moveTo(-1.5, -31.2);
    ctx.lineTo(4.8, -30.2);
    ctx.moveTo(7.2, -29.2);
    ctx.lineTo(12.5, -30.5);
  } else {
    ctx.moveTo(-1.2, -30.0);
    ctx.lineTo(4.8, -29.8);
    ctx.moveTo(7.4, -29.8);
    ctx.lineTo(12.4, -30.0);
  }
  ctx.stroke();

  // Bulbous rosy harvest nose
  ctx.fillStyle = '#f97316';
  ctx.strokeStyle = '#7c2d12';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(6.6, -22.5, 3.2, 2.5, 0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Open shouting mouth when chasing!
  if (isEnraged) {
    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath();
    ctx.ellipse(6.2, -16.8, 3.8, 2.6, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sculpted bushy handlebar mustache
  ctx.fillStyle = '#573016';
  ctx.strokeStyle = '#1e0d05';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(6.2, -19.8);
  ctx.quadraticCurveTo(1.2, -21.5, -1.5, -17.8);
  ctx.quadraticCurveTo(2.5, -16.8, 6.2, -18.2);
  ctx.quadraticCurveTo(9.8, -16.8, 13.5, -18.0);
  ctx.quadraticCurveTo(11.2, -21.5, 6.2, -19.8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 7.Straw / Felt Harvest Hat Crown, Crimson Ribbon & Golden Wheat Stalk (above brow!)
  ctx.fillStyle = '#eab308';
  ctx.strokeStyle = '#1e0d05';
  ctx.lineWidth = 2.3;
  ctx.beginPath();
  ctx.roundRect(-9.5, -48.5, 23.5, 13.5, 5);
  ctx.fill();
  ctx.stroke();

  // Front hat brim lip curved neatly above the eyebrows (y = -35.5)
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.ellipse(2.5, -35.8, 22.5, 3.8, -0.07, Math.PI * 0.96, Math.PI * 2.04);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#b91c1c';
  ctx.fillRect(-9.2, -39.5, 22.9, 3.8);

  // Wheat sprig tucked in hatband
  ctx.strokeStyle = '#fef08a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-6, -39);
  ctx.lineTo(-19, -47);
  ctx.stroke();

  // 8. Articulated Front Arm + Hand Gripping Held Tool (Ladle / Catcher Net / Carving Knife)!
  const tool = farmer.equippedTool || 'catcher_net';
  if (tool === 'basting_ladle') {
    const bob = Math.sin(timeSeconds * 7) * 0.12;
    ctx.save();
    ctx.translate(8, -7);
    ctx.rotate(-0.18 + bob);

    // Front flannel sleeve & gripping hand
    ctx.fillStyle = '#ea580c';
    ctx.strokeStyle = '#1e0d05';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.roundRect(-4, -3, 13, 8, 4);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(4, 2);
    ctx.lineTo(27, -10);
    ctx.stroke();

    ctx.fillStyle = '#fdba74';
    ctx.strokeStyle = '#1e0d05';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.arc(8, 0.5, 4.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Brass ladle cup filled with glowing melted butter
    ctx.fillStyle = '#f59e0b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(30, -10, 7.8, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.ellipse(30, -10, 6.8, 2.6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Falling butter drop
    const dripY = (timeSeconds * 24) % 12;
    ctx.beginPath();
    ctx.arc(31, -4 + dripY, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (tool === 'carving_knife') {
    ctx.save();
    ctx.translate(9, -11);
    ctx.rotate(-0.58);

    ctx.fillStyle = '#ea580c';
    ctx.strokeStyle = '#1e0d05';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.roundRect(-4, -4, 13, 8, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#3b2114';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.fillRect(3, -4, 12, 7.5);
    ctx.strokeRect(3, -4, 12, 7.5);

    ctx.fillStyle = '#fdba74';
    ctx.beginPath();
    ctx.arc(7.5, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const kGrad = ctx.createLinearGradient(15, -6, 15, 6);
    kGrad.addColorStop(0, '#ffffff');
    kGrad.addColorStop(0.55, '#e2e8f0');
    kGrad.addColorStop(1, '#64748b');
    ctx.fillStyle = kGrad;
    ctx.beginPath();
    ctx.moveTo(15, -6.5);
    ctx.lineTo(40, -0.5);
    ctx.quadraticCurveTo(28, 7, 15, 5.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else {
    // Sweeping Long-Handled Woven Turkey Catcher Net gripped in hand!
    const netSweep = farmer.lungeTimer > 0 ? 0.36 : Math.sin((farmer.stridePhase || 0) * 0.5) * 0.16;
    ctx.save();
    ctx.translate(8, -7);
    ctx.rotate(netSweep);

    // Front flannel sleeve
    ctx.fillStyle = '#ea580c';
    ctx.strokeStyle = '#1e0d05';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.roundRect(-4, -3, 13, 8, 4);
    ctx.fill();
    ctx.stroke();

    // Wooden pole handle
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 4.4;
    ctx.beginPath();
    ctx.moveTo(-4, 4);
    ctx.lineTo(33, -15);
    ctx.stroke();

    // Gripping hand around net pole
    ctx.fillStyle = '#fdba74';
    ctx.strokeStyle = '#1e0d05';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.arc(8, -1.5, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Woven mesh net bag & bent willow hoop rim
    ctx.fillStyle = 'rgba(241, 245, 249, 0.34)';
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(27, -18);
    ctx.quadraticCurveTo(44, -4, 57, -14);
    ctx.quadraticCurveTo(54, -27, 42, -28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#fef3c7';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(41, -20, 16.5, 11.5, -0.28, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(226, 232, 240, 0.68)';
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(29, -20);
    ctx.lineTo(53, -20);
    ctx.moveTo(35, -28);
    ctx.lineTo(46, -11);
    ctx.moveTo(47, -28);
    ctx.lineTo(36, -11);
    ctx.stroke();
    ctx.restore();
  }

  // 7. Overhead Status Badge (Smoke Blinded / Dizzy / Alert '!' / '?')
  ctx.scale(facingRight ? 1 : -1, 1);
  if ((farmer.smokeBlindTimer || 0) > 0) {
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('💨😵', Math.sin(timeSeconds * 9) * 5, -53);
  } else if (farmer.slipStunTimer > 0) {
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('💫', Math.sin(timeSeconds * 8) * 6, -53);
  } else if (farmer.state === 'sighted' || farmer.state === 'cornering') {
    ctx.fillStyle = '#dc2626';
    ctx.strokeStyle = '#fffaf0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -56, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.font = '900 14px "Georgia", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('!', 0, -55);
  } else if (farmer.state === 'suspicious') {
    ctx.fillStyle = '#f59e0b';
    ctx.strokeStyle = '#1e0d05';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -56, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.font = '900 14px "Georgia", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#1e0d05';
    ctx.fillText('?', 0, -55);
  }

  ctx.restore();
}

export function renderBiscuitFarmHoundSprite(ctx, hound) {
  if (!hound || !hound.active) return;

  ctx.save();
  ctx.translate(hound.x, hound.y);

  // Shadow
  ctx.fillStyle = 'rgba(15, 6, 2, 0.38)';
  ctx.beginPath();
  ctx.ellipse(0, 12, 19, 7.5, 0, 0, Math.PI * 2);
  ctx.fill();

  const facingRight = Math.cos(hound.facingAngle || 0) >= -0.05;
  ctx.scale((facingRight ? 1 : -1) * 1.18, 1.18);

  // Wagging tail
  const wag = Math.sin(hound.tailWagPhase || 0) * 0.45;
  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-14, -2);
  ctx.lineTo(-22, -10 + wag * 8);
  ctx.stroke();

  // Trotting paws
  const paw = Math.sin(hound.stridePhase || 0) * 7;
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(-8, 5);
  ctx.lineTo(-10 + paw, 13);
  ctx.moveTo(8, 5);
  ctx.lineTo(10 - paw, 13);
  ctx.stroke();

  // Warm tan & saddle-brown Coonhound body + red collar
  ctx.fillStyle = '#d97706';
  ctx.strokeStyle = '#2d1509';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.ellipse(0, 0, 16, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#78350f';
  ctx.beginPath();
  ctx.ellipse(-2, -3, 9, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Red collar & brass tag
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(9, -6);
  ctx.lineTo(12, 4);
  ctx.stroke();

  // Sniffing snout & floppy hound ear
  ctx.fillStyle = '#f59e0b';
  ctx.strokeStyle = '#2d1509';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(15, -5, 9.5, 7.5, 0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Black nose
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(24, -4, 3, 0, Math.PI * 2);
  ctx.fill();

  // Long floppy hound ear
  const earFlop = Math.sin(hound.earFlopPhase || 0) * 0.2;
  ctx.save();
  ctx.translate(11, -6);
  ctx.rotate(earFlop);
  ctx.fillStyle = '#78350f';
  ctx.beginPath();
  ctx.ellipse(0, 6, 4.5, 8.5, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Eye
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(16, -7.5, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(16.8, -7.5, 1.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function renderPlayerGobbleDecoyProp(ctx, decoy, timeSeconds) {
  ctx.save();
  ctx.translate(decoy.x, decoy.y);

  // Scattered decoy corn kernels when landed
  if (!decoy.inFlight) {
    ctx.fillStyle = '#facc15';
    for (let k = 0; k < 5; k++) {
      const ang = (k / 5) * Math.PI * 2 + 0.3;
      ctx.beginPath();
      ctx.arc(Math.cos(ang) * 20, 8 + Math.sin(ang) * 9, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Pulsing cyan/gold acoustic lure ring on floor
    const ringR = 16 + ((timeSeconds * 48) % 34);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 6, ringR, ringR * 0.58, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  const wobble = decoy.inFlight ? timeSeconds * 14 : Math.sin(decoy.wobblePhase || 0) * 0.24;
  ctx.rotate(wobble);

  // Spring base
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-5, 10);
  ctx.lineTo(5, 6);
  ctx.lineTo(-5, 2);
  ctx.lineTo(0, -1);
  ctx.stroke();

  // Painted wooden/inflatable decoy turkey silhouette
  ctx.fillStyle = '#d97706';
  ctx.strokeStyle = '#1e0d05';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(-8, -8, 11, Math.PI * 0.6, Math.PI * 1.9);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#ea580c';
  ctx.beginPath();
  ctx.ellipse(0, -6, 12, 9.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.arc(9, -15, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fbbf24';
  ctx.beginPath();
  ctx.moveTo(14, -17);
  ctx.lineTo(21, -14);
  ctx.lineTo(14, -12);
  ctx.closePath();
  ctx.fill();

  // Comic painted bullseye on decoy side!
  ctx.fillStyle = '#fef2f2';
  ctx.beginPath();
  ctx.arc(-1, -6, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.arc(-1, -6, 2.5, 0, Math.PI * 2);
  ctx.fill();

  if (!decoy.inFlight) {
    ctx.rotate(-wobble);
    ctx.font = '900 10px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3;
    ctx.strokeText('DECOY!', 0, -28);
    ctx.fillStyle = '#7dd3fc';
    ctx.fillText('DECOY!', 0, -28);
  }

  ctx.restore();
}
