// ============================================================================
// Gobble Break: The Great Thanksgiving Escape
// Module 13B — Tactical Framed HUD: Stage Goals, Live Corridor Mini-Map,
// Equipped Feather Refits Cooldowns, Pursuit Radar & Hand-Drawn Avatar SVGs
// ============================================================================

import {
  STORYBOOK_CANVAS_DIMENSIONS,
  FARMER_PURSUER_TUNING,
} from '../config/campaign-balance.js';
import { FEATHER_UPGRADE_CATALOG } from '../progression/feather-upgrades-and-feats.js';
import { clampScalar, distanceBetweenPoints } from '../core/seeded-random-and-math.js';

export function evaluateLiveStageEscapeGoals(actNumber, telemetry) {
  const stageLen = telemetry.stageLengthMeters || 210;
  const meters = Math.min(stageLen, Math.max(0, Math.round(telemetry.stageMetersRun || 0)));
  const escapedStage = Boolean(telemetry.escaped) || meters >= stageLen;
  const dodges = telemetry.dodgedHazardCount || 0;
  const grazes = telemetry.closeCallGrazes || 0;
  const bladeVolleys = Math.max(dodges, grazes);
  const lures = telemetry.decoysLuredCount || 0;
  const covers = telemetry.coverSpotsUsedCount || 0;
  const lungesEvaded = telemetry.farmerLungesEvaded || 0;
  const trips = telemetry.farmerTrips || 0;
  const corn = telemetry.cornRunTotal || 0;
  const acorns = telemetry.acornRunTotal || 0;

  if (actNumber === 1) {
    return [
      {
        id: 'farm_cover',
        done: covers >= 1 || Boolean(telemetry.isHiddenInCover),
        label: 'Sneak by Hollow Haystack',
        counter: covers >= 1 || telemetry.isHiddenInCover ? '1/1' : '0/1',
      },
      {
        id: 'farm_decoy',
        done: lures >= 1,
        label: 'Lure Barnaby w/ Corn Decoy',
        counter: `${Math.min(1, lures)}/1`,
      },
      {
        id: 'farm_corn',
        done: corn >= 35,
        label: 'Gather Sweet Corn Trail',
        counter: `${Math.min(35, corn)}/35`,
      },
      {
        id: 'farm_exit',
        done: escapedStage,
        label: 'Breach Harvest Barn Gate',
        counter: `${meters}/${stageLen}m`,
      },
    ];
  }

  if (actNumber === 2) {
    return [
      {
        id: 'barn_hound',
        done: lures >= 1,
        label: 'Bait Biscuit w/ Corn Decoy',
        counter: `${Math.min(1, lures)}/1`,
      },
      {
        id: 'barn_cleavers',
        done: bladeVolleys >= 4,
        label: 'Dodge 4 Barn Cleavers',
        counter: `${Math.min(4, bladeVolleys)}/4`,
      },
      {
        id: 'barn_hide',
        done: covers >= 1 || Boolean(telemetry.isHiddenInCover),
        label: 'Hide in Haystack or Kettle',
        counter: `${Math.min(1, covers + (telemetry.isHiddenInCover ? 1 : 0))}/1`,
      },
      {
        id: 'barn_exit',
        done: escapedStage,
        label: 'Breach Kitchen Corridor',
        counter: `${meters}/${stageLen}m`,
      },
    ];
  }

  if (actNumber === 3) {
    return [
      {
        id: 'kitchen_lunge',
        done: lungesEvaded >= 1,
        label: "Outrun Farmer's Lunge",
        counter: lungesEvaded >= 1 ? 'DONE' : '0/1',
      },
      {
        id: 'kitchen_knives',
        done: bladeVolleys >= 4,
        label: 'Dodge 4 Carving Knives',
        counter: `${Math.min(4, bladeVolleys)}/4`,
      },
      {
        id: 'kitchen_hound',
        done: lures >= 1,
        label: 'Lure Hound w/ Corn Decoy',
        counter: `${Math.min(1, lures)}/1`,
      },
      {
        id: 'kitchen_door',
        done: escapedStage,
        label: 'Breach Kitchen Door',
        counter: `${meters}/${stageLen}m`,
      },
    ];
  }

  return [
    {
      id: 'woods_gravy',
      done: trips >= 1,
      label: 'Trip Barnaby in Gravy',
      counter: `${Math.min(1, trips)}/1`,
    },
    {
      id: 'woods_blades',
      done: bladeVolleys >= 6,
      label: 'Dodge 6 Oven & Blade Volleys',
      counter: `${Math.min(6, bladeVolleys)}/6`,
    },
    {
      id: 'woods_acorns',
      done: acorns >= 4,
      label: 'Collect 4 Golden Acorns',
      counter: `${Math.min(4, acorns)}/4`,
    },
    {
      id: 'woods_sanctuary',
      done: escapedStage,
      label: 'Escape to Sanctuary Woods',
      counter: `${meters}/${stageLen}m`,
    },
  ];
}

export function evaluateEndRunCampaignChecklist(summary) {
  const escaped = Boolean(summary.escaped);
  const dodges = summary.hazardsDodged || 0;
  const shaves = summary.closeCallGrazes || 0;
  const tricks = (summary.decoysLuredCount || 0) + (summary.farmerTrips || 0);
  const dist = Math.round(summary.distanceMeters || 0);

  return [
    {
      done: escaped || (summary.actsCleared || 0) >= 1,
      title: 'Outran Farmer Barnaby & Catcher Net',
      detail: escaped ? `${summary.actsCleared || 4}/4 Acts Cleared` : `Stopped by ${summary.lastHitCause || 'Pursuit'}`,
    },
    {
      done: dodges >= 6 || shaves >= 3,
      title: 'Shaved Past 425°F Ovens & Carving Knives',
      detail: `${dodges} Dodged · ${shaves} Close Shaves!`,
    },
    {
      done: tricks >= 1,
      title: 'Bamboozled Pursuers w/ Decoys & Gravy',
      detail: `${summary.decoysLuredCount || 0} Decoy Lures · ${summary.farmerTrips || 0} Gravy Trips`,
    },
    {
      done: escaped,
      title: 'Reached Sanctuary Woods Unroasted',
      detail: escaped ? `${dist}m / 1020m Complete!` : `${dist}m / 1020m Reached`,
    },
  ];
}

export function buildEquippedFeatherRefitsReadout(progression, telemetry) {
  const equippedCount = progression.getEquippedUpgradesCount();
  const smokeTier = progression.getUpgradeCurrentTier('smokeBasterDash');
  const flutterTier = progression.getUpgradeCurrentTier('doubleWingFlutter');
  const shieldTier = progression.getUpgradeCurrentTier('castIronTailShield');
  const decoyTier = progression.getUpgradeCurrentTier('decoyCornToss');

  const dashCd = Math.max(0, telemetry.dashCooldownSec || 0);
  const dashMax = Math.max(0.25, telemetry.dashMaxCooldownSec || 0.7);
  const dashReady = dashCd <= 0.04;
  const dashPct = dashReady ? 100 : clampScalar((1 - dashCd / dashMax) * 100, 8, 99);

  const stamPct = clampScalar(Math.round(telemetry.staminaPercent || 0), 0, 100);
  const decoyCd = Math.max(0, telemetry.decoyCooldownSec || 0);
  const decoyMax = Math.max(0.5, telemetry.decoyMaxCooldownSec || 4.1);
  const decoyReady = decoyCd <= 0.05;
  const decoyPct = decoyReady ? 100 : clampScalar((1 - decoyCd / decoyMax) * 100, 6, 99);

  const hasShield = Boolean(telemetry.hasCastIronShield);
  const shieldRecharge = Math.max(0, telemetry.tailShieldRechargeSec || 0);

  const slots = [
    {
      id: 'smokeBasterDash',
      icon: '💨',
      name: 'Smoke Baster',
      keyHint: 'SHIFT',
      tier: smokeTier,
      isReady: dashReady,
      statusText: telemetry.isDashing ? 'ACTIVE!' : dashReady ? 'READY' : `${dashCd.toFixed(1)}s CD`,
      fillPct: dashPct,
      tone: 'amber',
    },
    {
      id: 'doubleWingFlutter',
      icon: '🪽',
      name: 'Wing Flutter',
      keyHint: 'SPACE',
      tier: flutterTier,
      isReady: stamPct >= 25,
      statusText: telemetry.isAirborne ? 'AIRBORNE' : `${stamPct}% STAM`,
      fillPct: stamPct,
      tone: 'gold',
    },
    {
      id: 'castIronTailShield',
      icon: '🍳',
      name: 'Cast-Iron Tail',
      keyHint: 'ARMOR',
      tier: shieldTier,
      isReady: hasShield,
      statusText: hasShield ? 'ARMED ✓' : shieldRecharge > 0 ? `${Math.ceil(shieldRecharge)}s` : 'SPENT',
      fillPct: hasShield ? 100 : shieldRecharge > 0 ? 45 : 0,
      tone: 'steel',
    },
    {
      id: 'decoyCornToss',
      icon: '📯',
      name: 'Corn Decoy',
      keyHint: 'E / R-CLK',
      tier: decoyTier,
      isReady: decoyReady,
      statusText: decoyReady ? 'READY' : `${decoyCd.toFixed(1)}s CD`,
      fillPct: decoyPct,
      tone: 'sky',
    },
  ];

  const coreIds = new Set(['smokeBasterDash', 'doubleWingFlutter', 'castIronTailShield', 'decoyCornToss']);
  const extraBadges = [];
  for (let i = 0; i < FEATHER_UPGRADE_CATALOG.length; i++) {
    const upg = FEATHER_UPGRADE_CATALOG[i];
    if (coreIds.has(upg.id)) continue;
    const t = progression.getUpgradeCurrentTier(upg.id);
    if (t > 0) {
      extraBadges.push(`${upg.icon} ${upg.title.split(' ')[0]} ★${t}`);
    }
  }

  return {
    equippedCount,
    totalCount: FEATHER_UPGRADE_CATALOG.length,
    slots,
    extraBadges,
  };
}

export function computePursuitRadarReadout(telemetry) {
  const {
    farmerState,
    farmerX = 0,
    farmerY = 0,
    heroX = 0,
    heroY = 0,
    farmerAlertMeter = 0,
    farmerLuredTimer = 0,
    farmerSmokeBlindTimer = 0,
    farmerSlipTimer = 0,
    farmerSightConeLocked = false,
    farmerTool = 'basting_ladle',
    houndActive = false,
    houndDistracted = false,
    isHiddenInCover = false,
  } = telemetry;

  if (farmerState === 'escaped') {
    return {
      stateBadge: 'STATE: OUTRUN!',
      tone: 'escaped',
      distanceLine: 'SAFE IN WOODS · GATE SEALED',
      coneLine: 'SIGHT CONE EVADED ✓',
      alertPct: 0,
      toolLabel: 'ROAST DENIED!',
      houndLabel: '🐕 HOUND LEFT AT FENCE',
    };
  }

  const rawDistPx = distanceBetweenPoints(farmerX, farmerY, heroX, heroY);
  const metersGap = Math.max(0.8, (rawDistPx - 42) / (STORYBOOK_CANVAS_DIMENSIONS.pixelsPerMeter * 2.45));
  const directionWord = farmerX <= heroX + 18 ? 'BEHIND' : 'AHEAD';

  let stateBadge = 'STATE: PATROL';
  let tone = 'patrol';
  let coneLine = 'SCANNING CORRIDOR';
  let alertPct = clampScalar(Math.round(farmerAlertMeter), 8, 100);

  if (farmerSlipTimer > 0.05) {
    stateBadge = 'STATE: SLIPPED!';
    tone = 'suspicious';
    coneLine = 'WIPED OUT IN GRAVY!';
    alertPct = 35;
  } else if (farmerSmokeBlindTimer > 0.05) {
    stateBadge = 'STATE: BLINDED!';
    tone = 'suspicious';
    coneLine = 'BASTER SMOKE IN EYES!';
    alertPct = 42;
  } else if (farmerLuredTimer > 0.05) {
    stateBadge = 'STATE: SEARCHING!';
    tone = 'suspicious';
    coneLine = 'BAITED BY CORN DECOY';
    alertPct = 68;
  } else if (farmerState === 'cornering') {
    stateBadge = 'STATE: CORNERING!';
    tone = 'cornering';
    coneLine = isHiddenInCover ? 'SWEEPING COVER!' : 'SIGHT CONE LOCKED';
    alertPct = 98;
  } else if (farmerState === 'sighted') {
    stateBadge = 'STATE: SIGHTED!';
    tone = 'sighted';
    coneLine = farmerSightConeLocked ? 'SIGHT CONE LOCKED' : 'HOT PURSUIT';
    alertPct = 92;
  } else if (farmerState === 'suspicious') {
    stateBadge = 'STATE: SEARCHING!';
    tone = 'suspicious';
    coneLine = isHiddenInCover ? 'CHECKING HAY & POTS' : 'SEARCH CONE ACTIVE';
    alertPct = Math.max(58, alertPct);
  } else {
    alertPct = 18;
  }

  let toolLabel = 'LADLE PATROL';
  if (farmerTool === 'catcher_net') {
    toolLabel = farmerState === 'cornering' ? 'NET + CARVING KNIFE' : 'CATCHER NET';
  } else if (farmerTool === 'carving_knife') {
    toolLabel = 'THROWING KNIFE!';
  }

  let houndLabel = '🐕 BISCUIT: KENNELLED';
  if (houndActive) {
    houndLabel = houndDistracted ? '🐕 BISCUIT: MUNCHING CORN' : '🐕 BISCUIT: SNIFFING TRAIL!';
  }

  return {
    stateBadge,
    tone,
    distanceLine: `${metersGap.toFixed(1)}m ${directionWord} · ${coneLine}`,
    coneLine,
    alertPct,
    toolLabel,
    houndLabel,
  };
}

export function renderTacticalEscapeMiniMap(canvas, mapState) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  const {
    stageWorld,
    turkeyHero,
    farmerPursuer,
    farmHound,
    activeDecoys = [],
    cameraFocusX = 640,
    cameraZoom = 1.72,
  } = mapState;

  if (!stageWorld || !turkeyHero || !farmerPursuer) return;

  const worldW = Math.max(1200, stageWorld.worldWidthPx || 5800);
  const laneTop = STORYBOOK_CANVAS_DIMENSIONS.laneTopY;
  const laneBot = STORYBOOK_CANVAS_DIMENSIONS.laneBottomY;
  const laneSpan = Math.max(200, laneBot - laneTop);

  const padX = 8;
  const padY = 10;
  const innerW = w - padX * 2;
  const innerH = h - padY * 2;

  const toMapX = (wx) => padX + clampScalar(wx / worldW, 0, 1) * innerW;
  const toMapY = (wy) => padY + clampScalar((wy - laneTop) / laneSpan, 0, 1) * innerH;

  // 1. Rich warm radar background
  ctx.clearRect(0, 0, w, h);
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#1c0c04');
  bg.addColorStop(0.5, '#2b1408');
  bg.addColorStop(1, '#180903');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Corridor floor strip
  ctx.fillStyle = 'rgba(180, 110, 52, 0.22)';
  ctx.fillRect(padX, padY, innerW, innerH);

  // Distance quarter grid lines
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.16)';
  ctx.lineWidth = 1;
  for (let q = 1; q <= 3; q++) {
    const gx = padX + (innerW * q) / 4;
    ctx.beginPath();
    ctx.moveTo(gx, padY);
    ctx.lineTo(gx, padY + innerH);
    ctx.stroke();
  }

  // Exit Sanctuary Zone on right
  const exitX = toMapX(stageWorld.exitGateX);
  ctx.fillStyle = 'rgba(34, 197, 94, 0.36)';
  ctx.fillRect(exitX, padY, Math.max(6, padX + innerW - exitX), innerH);
  ctx.strokeStyle = '#4ade80';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(exitX, padY);
  ctx.lineTo(exitX, padY + innerH);
  ctx.stroke();

  // Top & bottom corridor rails
  ctx.strokeStyle = '#b45309';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(padX, padY, innerW, innerH);

  // 2. Current 1.72x Camera Viewport Box
  const halfViewWorldW = 414 / Math.max(1, cameraZoom);
  const camLeft = toMapX(cameraFocusX - halfViewWorldW);
  const camRight = toMapX(cameraFocusX + halfViewWorldW);
  ctx.save();
  ctx.strokeStyle = 'rgba(253, 224, 71, 0.55)';
  ctx.fillStyle = 'rgba(253, 224, 71, 0.08)';
  ctx.lineWidth = 1.2;
  ctx.fillRect(camLeft, padY + 1, Math.max(12, camRight - camLeft), innerH - 2);
  ctx.strokeRect(camLeft, padY + 1, Math.max(12, camRight - camLeft), innerH - 2);
  ctx.restore();

  // 3. Cover Spots (subtle teal dots)
  if (Array.isArray(stageWorld.coverSpots)) {
    ctx.strokeStyle = 'rgba(94, 234, 212, 0.65)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < stageWorld.coverSpots.length; i++) {
      const c = stageWorld.coverSpots[i];
      ctx.beginPath();
      ctx.arc(toMapX(c.x), toMapY(c.y), 2.3, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // 4. Cornering Gates
  if (Array.isArray(stageWorld.obstacles)) {
    for (let i = 0; i < stageWorld.obstacles.length; i++) {
      const obs = stageWorld.obstacles[i];
      if (!obs.isCorneringGate) continue;
      const gx = toMapX(obs.x);
      const gy1 = toMapY(obs.y);
      const gy2 = toMapY(obs.y + obs.h);
      ctx.strokeStyle = obs.isOpenGate ? 'rgba(251, 191, 36, 0.55)' : '#ef4444';
      ctx.lineWidth = obs.isOpenGate ? 1.4 : 2.6;
      ctx.beginPath();
      ctx.moveTo(gx, gy1);
      ctx.lineTo(gx, gy2);
      ctx.stroke();
    }
  }

  // 5. 425°F Roasting Ovens
  if (Array.isArray(stageWorld.roastingOvens)) {
    for (let i = 0; i < stageWorld.roastingOvens.length; i++) {
      const ov = stageWorld.roastingOvens[i];
      const ox = toMapX(ov.x);
      const oy = clampScalar(toMapY(ov.y), padY + 2, padY + innerH - 2);
      if (ov.phase === 'blasting') {
        ctx.fillStyle = 'rgba(249, 115, 22, 0.42)';
        ctx.beginPath();
        ctx.arc(ox, oy, 6.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = ov.phase === 'blasting' ? '#fde047' : '#f97316';
      ctx.beginPath();
      ctx.arc(ox, oy, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 6. Active Thrown Corn / Gobble Decoys
  for (let i = 0; i < activeDecoys.length; i++) {
    const d = activeDecoys[i];
    const dx = toMapX(d.x);
    const dy = toMapY(d.y);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(dx, dy, 5.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#bae6fd';
    ctx.beginPath();
    ctx.arc(dx, dy, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // 7. Farmer Barnaby + Directional Sight Cone
  const fx = toMapX(farmerPursuer.x);
  const fy = toMapY(farmerPursuer.y);
  const coneLenPx = (FARMER_PURSUER_TUNING.visionRangePx / worldW) * innerW * 1.45;
  const isRed = farmerPursuer.state === 'sighted' || farmerPursuer.state === 'cornering';
  ctx.save();
  ctx.translate(fx, fy);
  ctx.fillStyle = isRed ? 'rgba(239, 68, 68, 0.45)' : 'rgba(250, 204, 21, 0.40)';
  ctx.strokeStyle = isRed ? '#fca5a5' : '#fde047';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, Math.max(12, coneLenPx), farmerPursuer.facingAngle - 0.52, farmerPursuer.facingAngle + 0.52);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = isRed ? '#ef4444' : '#f59e0b';
  ctx.strokeStyle = '#fffaf0';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(fx, fy, 4.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 8. Biscuit the Coonhound
  if (farmHound && farmHound.active) {
    ctx.fillStyle = '#fb923c';
    ctx.strokeStyle = '#1e0d05';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(toMapX(farmHound.x), toMapY(farmHound.y), 3.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // 9. Plucky Turkey Hero Beacon
  const hx = toMapX(turkeyHero.x);
  const hy = toMapY(turkeyHero.y);
  ctx.fillStyle = 'rgba(253, 224, 71, 0.35)';
  ctx.beginPath();
  ctx.arc(hx, hy, 7.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#fde047';
  ctx.strokeStyle = '#1e0d05';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(hx, hy, 4.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

export function getCharacterCalloutPortraitSvg(speakerKind = 'turkey', isUrgent = false) {
  if (speakerKind === 'farmer') {
    const rim = isUrgent ? '#ef4444' : '#f59e0b';
    return `
      <svg viewBox="0 0 48 48" width="40" height="40" aria-hidden="true">
        <circle cx="24" cy="24" r="22" fill="#451a03" stroke="${rim}" stroke-width="2.6" />
        <path d="M12 40 C13 33 35 33 36 40 Z" fill="#1d4ed8" stroke="#1e0d05" stroke-width="1.8" />
        <rect x="19" y="34" width="10" height="6" rx="1.5" fill="#d97706" />
        <circle cx="24" cy="24" r="10.5" fill="#fdba74" stroke="#1e0d05" stroke-width="1.8" />
        <ellipse cx="24" cy="14" rx="16" ry="4.5" fill="#facc15" stroke="#1e0d05" stroke-width="1.8" />
        <path d="M15 14 C16 7 32 7 33 14 Z" fill="#eab308" stroke="#1e0d05" stroke-width="1.8" />
        <rect x="15.5" y="12" width="17" height="2.6" fill="#dc2626" />
        <path d="M18 20 L22.5 22 M30 20 L25.5 22" stroke="#1e0d05" stroke-width="2.2" stroke-linecap="round" />
        <circle cx="20.5" cy="23.5" r="1.7" fill="#1e0d05" />
        <circle cx="27.5" cy="23.5" r="1.7" fill="#1e0d05" />
        <circle cx="24" cy="26" r="2.3" fill="#ef4444" />
        <path d="M17 29.5 Q24 26.5 31 29.5 Q27 32.5 24 30 Q21 32.5 17 29.5 Z" fill="#57280e" stroke="#1e0d05" stroke-width="1.2" />
      </svg>
    `;
  }

  if (speakerKind === 'hound') {
    return `
      <svg viewBox="0 0 48 48" width="40" height="40" aria-hidden="true">
        <circle cx="24" cy="24" r="22" fill="#3b2114" stroke="#fb923c" stroke-width="2.5" />
        <ellipse cx="14" cy="26" rx="5" ry="9" transform="rotate(14 14 26)" fill="#7c2d12" stroke="#1e0d05" stroke-width="1.8" />
        <ellipse cx="34" cy="26" rx="5" ry="9" transform="rotate(-14 34 26)" fill="#7c2d12" stroke="#1e0d05" stroke-width="1.8" />
        <circle cx="24" cy="24" r="10.5" fill="#c2410c" stroke="#1e0d05" stroke-width="1.8" />
        <ellipse cx="24" cy="28" rx="6.5" ry="5" fill="#fed7aa" />
        <circle cx="20.5" cy="22" r="1.8" fill="#1e0d05" />
        <circle cx="27.5" cy="22" r="1.8" fill="#1e0d05" />
        <ellipse cx="24" cy="26.5" rx="3" ry="2.1" fill="#1e0d05" />
        <rect x="17" y="34" width="14" height="3.5" rx="1.5" fill="#dc2626" />
        <circle cx="24" cy="37.5" r="2.2" fill="#fbbf24" />
      </svg>
    `;
  }

  return `
    <svg viewBox="0 0 48 48" width="40" height="40" aria-hidden="true">
      <circle cx="24" cy="24" r="22" fill="#3b1d0c" stroke="#fde047" stroke-width="2.6" />
      <g stroke="#1e0d05" stroke-width="1.4">
        <ellipse cx="13" cy="23" rx="4.5" ry="11" transform="rotate(-34 13 23)" fill="#b91c1c" />
        <ellipse cx="17" cy="18" rx="4.5" ry="11" transform="rotate(-18 17 18)" fill="#ea580c" />
        <ellipse cx="22" cy="16" rx="4.5" ry="11" fill="#f59e0b" />
        <ellipse cx="27" cy="18" rx="4.5" ry="11" transform="rotate(18 27 18)" fill="#ea580c" />
      </g>
      <ellipse cx="22" cy="33" rx="10" ry="8" fill="#9a3412" stroke="#1e0d05" stroke-width="1.8" />
      <circle cx="26" cy="23" r="8.5" fill="#38bdf8" stroke="#1e0d05" stroke-width="1.8" />
      <path d="M17.5 19.5 L34.5 19.5 L34 22.8 L18 22.8 Z" fill="#dc2626" stroke="#1e0d05" stroke-width="1.2" />
      <path d="M12 18 L18 20.5 L13.5 23.5" fill="#dc2626" stroke="#1e0d05" stroke-width="1.2" />
      <circle cx="28.5" cy="22.5" r="2.4" fill="#ffffff" />
      <circle cx="29.2" cy="22.5" r="1.3" fill="#1e0d05" />
      <polygon points="33,22.5 41,25 33,27.5" fill="#fbbf24" stroke="#1e0d05" stroke-width="1.5" />
      <path d="M32.5 26.5 C35 29.5 34.5 33.5 31.5 33 C29.5 32.5 30.5 28.5 32.5 26.5 Z" fill="#ef4444" stroke="#1e0d05" stroke-width="1.3" />
    </svg>
  `;
}
