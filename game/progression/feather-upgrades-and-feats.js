// ============================================================================
// Gobble Break: The Great Thanksgiving Escape
// Module 03 — Roost Upgrade Shop (12 Skills), 4 Breeds, 16 Feats & Daily Log
// ============================================================================

import {
  TURKEY_BREEDS_CATALOG,
  getTurkeyBreedById,
} from '../config/campaign-balance.js';
import { computeUtcDailySeedPack } from '../core/seeded-random-and-math.js';

const SAVE_STORAGE_KEY_V2 = 'gobble_break_storybook_save_v2';
const LEGACY_SAVE_KEY_V1 = 'gobble_break_storybook_save_v1';

export const FEATHER_UPGRADE_CATALOG = Object.freeze([
  {
    id: 'smokeBasterDash',
    icon: '💨',
    title: 'Smoke Baster Dash',
    category: 'Tactical',
    maxTier: 3,
    baseCost: 22,
    costStep: 18,
    description: 'Feather Dash puffs a butter-herb smoke cloud behind you, blinding Farmer Barnaby for 1.5s.',
  },
  {
    id: 'doubleWingFlutter',
    icon: '🪽',
    title: 'Double Wing Flutter',
    category: 'Mobility',
    maxTier: 3,
    baseCost: 26,
    costStep: 20,
    description: 'Unlocks a mid-air 2nd Flutter Jump to clear stacked traps & plunging blades (-10% cost/tier).',
  },
  {
    id: 'decoyCornToss',
    icon: '📯',
    title: 'Gobble Decoy Toss',
    category: 'Stealth',
    maxTier: 4,
    baseCost: 18,
    costStep: 15,
    description: '-14% Gobble Decoy (R-Click / E) cooldown & +22% acoustic lure range to bait Barnaby & Biscuit.',
  },
  {
    id: 'castIronTailShield',
    icon: '🍳',
    title: 'Cast-Iron Tail Shield',
    category: 'Defense',
    maxTier: 3,
    baseCost: 30,
    costStep: 24,
    description: 'Straps a cast-iron skillet to your tail that clangs off 1 Carving Knife or Oven hit per Act!',
  },
  {
    id: 'haystackCamouflage',
    icon: '🌾',
    title: 'Haystack Camouflage',
    category: 'Stealth',
    maxTier: 3,
    baseCost: 20,
    costStep: 16,
    description: '+18% cover-sneak speed inside Soup Pots & Haystacks and +25% faster Farmer alert decay.',
  },
  {
    id: 'tailwindPlumage',
    icon: '🍂',
    title: 'Tailwind Plumage',
    category: 'Mobility',
    maxTier: 4,
    baseCost: 16,
    costStep: 14,
    description: '+6% top sprint velocity per tier to outrun Farmer Barnaby down open corridors.',
  },
  {
    id: 'closeShaveReflexes',
    icon: '✨',
    title: 'Close-Shave Reflexes',
    category: 'Mastery',
    maxTier: 4,
    baseCost: 20,
    costStep: 16,
    description: 'Widens Close Shave! slow-mo detection halo (+7px/tier) & awards +3 bonus Corn per shave.',
  },
  {
    id: 'butterSkateTalons',
    icon: '🧈',
    title: 'Butter-Skate Talons',
    category: 'Mobility',
    maxTier: 3,
    baseCost: 18,
    costStep: 15,
    description: 'Turns slippery butter skillets into +28% turbo-skate speed boosts with crisp steering.',
  },
  {
    id: 'gravySaboteurBoots',
    icon: '🥣',
    title: 'Gravy Saboteur Boots',
    category: 'Tactical',
    maxTier: 3,
    baseCost: 20,
    costStep: 16,
    description: 'Negates turkey slowdown in spilled gravy & extends Farmer Barnaby’s slip-stun by +0.4s/tier.',
  },
  {
    id: 'goldenAcornMagnet',
    icon: '🌰',
    title: 'Golden Acorn Magnet',
    category: 'Harvest',
    maxTier: 3,
    baseCost: 16,
    costStep: 14,
    description: 'Expands wing vacuum pull (+34px/tier) to sweep up Corn Kernels & Golden Acorns safely.',
  },
  {
    id: 'cranberryHeartiness',
    icon: '❤️',
    title: 'Cranberry Heartiness',
    category: 'Defense',
    maxTier: 2,
    baseCost: 34,
    costStep: 28,
    description: '+1 extra starting Turkey Life at the start of every escape campaign (up to 6 max).',
  },
  {
    id: 'secondChancePardon',
    icon: '📜',
    title: 'Presidential Pardon',
    category: 'Defense',
    maxTier: 2,
    baseCost: 42,
    costStep: 36,
    description: 'Once per run, losing your last life triggers a feather shockwave & revives you with +1–2 lives!',
  },
]);

export const THANKSGIVING_FEATS_CATALOG = Object.freeze([
  { id: 'farmyard_breakout', icon: '🎃', rewardCorn: 15, title: 'Coop Breaker', desc: 'Clear Act I: Golden Pumpkin Farmyard.' },
  { id: 'barn_phantom', icon: '🏚️', rewardCorn: 20, title: 'Haystack Houdini', desc: 'Clear Act II: Harvest Barn & Hay Maze.' },
  { id: 'oven_survivor', icon: '🔥', rewardCorn: 30, title: '425°F Survivor', desc: 'Clear Act III: The Blazing Kitchen.' },
  { id: 'pardoned_legend', icon: '🌲', rewardCorn: 55, title: 'Freedom Woods Legend', desc: 'Escape all 4 Acts into Sanctuary Woods!' },
  { id: 'close_shave_novice', icon: '⚡', rewardCorn: 18, title: 'Feather Trimmer', desc: 'Pull off 4+ Close Shave! dodges in one run.' },
  { id: 'razor_wing_master', icon: '🔪', rewardCorn: 35, title: 'Cleaver Whisperer', desc: 'Pull off 10+ Close Shave! dodges in one run.' },
  { id: 'decoy_trickster', icon: '📯', rewardCorn: 22, title: 'Stuffed Bamboozler', desc: 'Lure Farmer Barnaby or Biscuit with 3 Gobble Decoys.' },
  { id: 'gravy_prankster', icon: '🥣', rewardCorn: 20, title: 'Gravy Boat Saboteur', desc: 'Trip pursuing Farmer Barnaby in spilled gravy.' },
  { id: 'gate_crasher', icon: '🚧', rewardCorn: 24, title: 'No Cornering Today', desc: 'Outsmart or vault past a slammed Cornering Gate.' },
  { id: 'smoke_artist', icon: '💨', rewardCorn: 25, title: 'Herb-Butter Ninja', desc: 'Blind Farmer Barnaby with Smoke Baster Dash.' },
  { id: 'skillet_knight', icon: '🍳', rewardCorn: 25, title: 'Cast-Iron Tail', desc: 'Block a knife or oven blast with a Tail Shield.' },
  { id: 'pot_peeker', icon: '🍲', rewardCorn: 18, title: 'Soup-Pot Spy', desc: 'Hide inside 3 cover spots in a single run.' },
  { id: 'acorn_collector', icon: '🌰', rewardCorn: 28, title: 'Golden Acorn Hoarder', desc: 'Collect 4+ Golden Acorns in a single escape run.' },
  { id: 'untouched_plumage', icon: '👑', rewardCorn: 60, title: 'Unruffled Plumage', desc: 'Escape Freedom Woods taking 0 damage hits.' },
  { id: 'daily_challenger', icon: '📅', rewardCorn: 25, title: 'Daily Harvest Runner', desc: 'Finish an official Daily Seed Run attempt.' },
  { id: 'full_roost_flock', icon: '🦃', rewardCorn: 30, title: 'Flock Recruiter', desc: 'Unlock an extra Turkey Breed in the Roost Shop.' },
]);

function buildDefaultProgressionState() {
  const defaultTiers = {};
  for (let i = 0; i < FEATHER_UPGRADE_CATALOG.length; i++) {
    defaultTiers[FEATHER_UPGRADE_CATALOG[i].id] = 0;
  }
  // Equip 4 signature starter Tier-1 Feather Refits out of 12 right out of the box!
  defaultTiers.smokeBasterDash = 1;
  defaultTiers.doubleWingFlutter = 1;
  defaultTiers.decoyCornToss = 1;
  defaultTiers.castIronTailShield = 1;

  return {
    cornBanked: 124,
    goldenAcornsBanked: 3,
    selectedBreedId: 'heritage_bronze',
    unlockedBreeds: {
      heritage_bronze: true,
    },
    bestScore: 0,
    bestDistanceMeters: 0,
    highestActUnlocked: 4,
    totalRunsPlayed: 0,
    totalEscapesWon: 0,
    lifetimeCornCollected: 124,
    lifetimeAcornsCollected: 3,
    lifetimeCloseShaves: 0,
    lifetimeDecoysUsed: 0,
    lifetimeGravyTrips: 0,
    lifetimeDistanceMeters: 0,
    dailyRecords: {},
    recentRunsLog: [],
    upgradeTiers: defaultTiers,
    unlockedFeats: {
      farmyard_breakout: true,
      close_shave_novice: true,
      decoy_trickster: true,
      skillet_knight: true,
    },
  };
}

export class FeatherUpgradesAndFeatsManager {
  constructor() {
    this.memoryFallbackState = buildDefaultProgressionState();
    this.state = this.loadSavedProgression();
  }

  get goldenPlumesBanked() {
    return this.state.cornBanked;
  }

  loadSavedProgression() {
    const base = buildDefaultProgressionState();
    try {
      let rawJson = window.localStorage.getItem(SAVE_STORAGE_KEY_V2);
      if (!rawJson) {
        const legacyRaw = window.localStorage.getItem(LEGACY_SAVE_KEY_V1);
        if (legacyRaw) {
          const legacy = JSON.parse(legacyRaw);
          base.cornBanked = Math.max(72, Number(legacy.goldenPlumesBanked || 0) * 8);
          base.bestScore = Number(legacy.bestScore || 0);
          base.bestDistanceMeters = Number(legacy.bestDistanceMeters || 0);
          base.totalRunsPlayed = Number(legacy.totalRunsPlayed || 0);
          base.totalEscapesWon = Number(legacy.totalEscapesWon || 0);
          base.unlockedFeats = { ...(legacy.unlockedFeats || {}) };
          return base;
        }
        return base;
      }

      const parsed = JSON.parse(rawJson);
      return {
        ...base,
        ...parsed,
        highestActUnlocked: 4,
        unlockedBreeds: {
          ...base.unlockedBreeds,
          ...(parsed.unlockedBreeds || {}),
          heritage_bronze: true,
        },
        upgradeTiers: {
          ...base.upgradeTiers,
          ...(parsed.upgradeTiers || {}),
        },
        unlockedFeats: { ...(parsed.unlockedFeats || {}) },
        dailyRecords: { ...(parsed.dailyRecords || {}) },
        recentRunsLog: Array.isArray(parsed.recentRunsLog) ? parsed.recentRunsLog.slice(0, 8) : [],
      };
    } catch {
      return JSON.parse(JSON.stringify(this.memoryFallbackState));
    }
  }

  persistProgression() {
    this.memoryFallbackState = JSON.parse(JSON.stringify(this.state));
    try {
      window.localStorage.setItem(SAVE_STORAGE_KEY_V2, JSON.stringify(this.state));
    } catch {
      // Sandboxed / restricted storage contexts keep in-memory progression cleanly.
    }
  }

  getActiveTurkeyBreed() {
    return getTurkeyBreedById(this.state.selectedBreedId);
  }

  isBreedUnlocked(breedId) {
    const breed = getTurkeyBreedById(breedId);
    return Boolean(breed.unlockedByDefault || this.state.unlockedBreeds[breed.id]);
  }

  selectOrUnlockTurkeyBreed(breedId) {
    const breed = getTurkeyBreedById(breedId);
    if (!breed) return { ok: false, reason: 'invalid_breed' };

    if (this.isBreedUnlocked(breed.id)) {
      this.state.selectedBreedId = breed.id;
      this.persistProgression();
      return { ok: true, action: 'equipped', breed };
    }

    if (
      this.state.cornBanked < breed.unlockCornCost ||
      this.state.goldenAcornsBanked < breed.unlockAcornCost
    ) {
      return {
        ok: false,
        reason: 'insufficient_currency',
        neededCorn: breed.unlockCornCost,
        neededAcorns: breed.unlockAcornCost,
      };
    }

    this.state.cornBanked -= breed.unlockCornCost;
    this.state.goldenAcornsBanked -= breed.unlockAcornCost;
    this.state.unlockedBreeds[breed.id] = true;
    this.state.selectedBreedId = breed.id;

    let bonusFeatCorn = 0;
    if (!this.state.unlockedFeats.full_roost_flock) {
      this.state.unlockedFeats.full_roost_flock = true;
      bonusFeatCorn = 30;
      this.state.cornBanked += bonusFeatCorn;
    }

    this.persistProgression();
    return { ok: true, action: 'unlocked_and_equipped', breed, bonusFeatCorn };
  }

  getUpgradeCurrentTier(upgradeId) {
    return Number(this.state.upgradeTiers[upgradeId] || 0);
  }

  getEquippedUpgradesCount() {
    let count = 0;
    for (let i = 0; i < FEATHER_UPGRADE_CATALOG.length; i++) {
      if (this.getUpgradeCurrentTier(FEATHER_UPGRADE_CATALOG[i].id) > 0) {
        count += 1;
      }
    }
    return count;
  }

  getUnlockedFeatsCount() {
    const map = this.state.unlockedFeats || {};
    return THANKSGIVING_FEATS_CATALOG.filter((f) => Boolean(map[f.id])).length;
  }

  getUpgradeNextCost(upgradeDef) {
    const tier = this.getUpgradeCurrentTier(upgradeDef.id);
    if (tier >= upgradeDef.maxTier) return null;
    return upgradeDef.baseCost + tier * upgradeDef.costStep;
  }

  purchasePlumageUpgradeTier(upgradeId) {
    const def = FEATHER_UPGRADE_CATALOG.find((item) => item.id === upgradeId);
    if (!def) return { purchased: false, reason: 'unknown_upgrade' };
    const currentTier = this.getUpgradeCurrentTier(upgradeId);
    if (currentTier >= def.maxTier) return { purchased: false, reason: 'max_tier' };
    const cost = this.getUpgradeNextCost(def);
    if (this.state.cornBanked < cost) {
      return { purchased: false, reason: 'insufficient_corn', cost };
    }

    this.state.cornBanked -= cost;
    this.state.upgradeTiers[upgradeId] = currentTier + 1;
    this.persistProgression();
    return {
      purchased: true,
      newTier: currentTier + 1,
      remainingCorn: this.state.cornBanked,
    };
  }

  computeHeroUpgradeModifiers() {
    const tiers = this.state.upgradeTiers;
    const breed = this.getActiveTurkeyBreed();
    const bStats = breed.stats;

    const smokeTier = tiers.smokeBasterDash || 0;
    const doubleFlutterTier = tiers.doubleWingFlutter || 0;
    const decoyTier = tiers.decoyCornToss || 0;
    const tailShieldTier = tiers.castIronTailShield || 0;
    const camoTier = tiers.haystackCamouflage || 0;
    const tailwindTier = tiers.tailwindPlumage || 0;
    const shaveTier = tiers.closeShaveReflexes || 0;
    const skateTier = tiers.butterSkateTalons || 0;
    const gravyTier = tiers.gravySaboteurBoots || 0;
    const magnetTier = tiers.goldenAcornMagnet || 0;
    const heartTier = tiers.cranberryHeartiness || 0;
    const pardonTier = tiers.secondChancePardon || 0;

    return {
      breedId: breed.id,
      breedName: breed.name,
      breedColors: breed.colors,
      runSpeedMultiplier: bStats.runSpeedMultiplier * (1 + tailwindTier * 0.06),
      staminaRegenMultiplier: bStats.staminaRegenMultiplier * (1 + doubleFlutterTier * 0.06),
      jumpDurationMultiplier: 1 + doubleFlutterTier * 0.06,
      jumpStaminaDiscount: Math.max(0.65, 1 - doubleFlutterTier * 0.08),
      allowsDoubleWingFlutter: doubleFlutterTier >= 1,
      dashCooldownMultiplier: bStats.dashCooldownMultiplier * Math.max(0.56, 1 - smokeTier * 0.07),
      smokeBasterBlindSeconds: smokeTier > 0 ? 1.15 + smokeTier * 0.38 : 0,
      smokeBasterRadiusPx: smokeTier > 0 ? 68 + smokeTier * 14 : 0,
      decoyCooldownMultiplier: bStats.decoyCooldownMultiplier * Math.max(0.45, 1 - decoyTier * 0.14),
      decoyRangeMultiplier: 1 + decoyTier * 0.18,
      decoyLureRadiusMultiplier: 1 + decoyTier * 0.22,
      grantsCastIronTailShield: Boolean(bStats.startsWithCastIronShield || tailShieldTier >= 1),
      tailShieldRechargeSeconds: tailShieldTier >= 3 ? 18 : tailShieldTier >= 2 ? 26 : 0,
      tailShieldKnockbackScale: 1 + tailShieldTier * 0.25,
      stealthSpeedMultiplier: bStats.stealthSpeedMultiplier * (1 + camoTier * 0.18),
      suspicionDecayMultiplier: 1 + camoTier * 0.25,
      footprintFadeMultiplier: 1 + camoTier * 0.35,
      grazeBonusRadiusPx: bStats.closeShaveBonusPx + shaveTier * 7,
      closeShaveBonusCorn: shaveTier * 3,
      butterSkateSpeedBoost: skateTier > 0 ? 1.06 + skateTier * 0.11 : 1.0,
      butterControlGrip: skateTier > 0 ? Math.min(1, 0.48 + skateTier * 0.2) : 0,
      gravySlowdownImmunity: gravyTier >= 1,
      farmerGravyStunBonusSec: gravyTier * 0.4,
      pickupMagnetRadiusPx: 38 + magnetTier * 34,
      extraStartingLives: bStats.extraLives + heartTier,
      pardonReviveLives: pardonTier,
    };
  }

  getTodayDailyChallengeRecord() {
    const pack = computeUtcDailySeedPack();
    const record = this.state.dailyRecords[pack.dateKey] || null;
    return {
      ...pack,
      bestScore: record ? record.bestScore : 0,
      escaped: record ? Boolean(record.escaped) : false,
      attempts: record ? record.attempts : 0,
    };
  }

  recordCompletedRunAndEvaluateFeats(runSummary) {
    this.state.totalRunsPlayed += 1;
    if (runSummary.escaped) {
      this.state.totalEscapesWon += 1;
    }
    const roundedScore = Math.round(runSummary.finalScore || 0);
    const roundedDist = Math.round(runSummary.distanceMeters || 0);

    if (roundedScore > this.state.bestScore) {
      this.state.bestScore = roundedScore;
    }
    if (roundedDist > this.state.bestDistanceMeters) {
      this.state.bestDistanceMeters = roundedDist;
    }

    this.state.lifetimeDistanceMeters += roundedDist;
    this.state.lifetimeCloseShaves += Number(runSummary.closeCallGrazes || 0);
    this.state.lifetimeDecoysUsed += Number(runSummary.decoysUsed || 0);
    this.state.lifetimeGravyTrips += Number(runSummary.farmerTrips || 0);

    const cornEarnedFromRun = Math.max(
      8,
      Math.round(
        (runSummary.cornCollected || 0) +
          (runSummary.actsCleared || 0) * 10 +
          (runSummary.escaped ? 35 : 4),
      ),
    );
    const acornsEarnedFromRun = Math.max(
      0,
      Math.round((runSummary.acornsCollected || 0) + (runSummary.escaped ? 2 : 0)),
    );

    this.state.cornBanked += cornEarnedFromRun;
    this.state.goldenAcornsBanked += acornsEarnedFromRun;
    this.state.lifetimeCornCollected += cornEarnedFromRun;
    this.state.lifetimeAcornsCollected += acornsEarnedFromRun;

    if (runSummary.isDailySeedRun && runSummary.dailyDateKey) {
      const prev = this.state.dailyRecords[runSummary.dailyDateKey] || {
        bestScore: 0,
        escaped: false,
        attempts: 0,
      };
      this.state.dailyRecords[runSummary.dailyDateKey] = {
        bestScore: Math.max(prev.bestScore, roundedScore),
        escaped: Boolean(prev.escaped || runSummary.escaped),
        attempts: prev.attempts + 1,
      };
    }

    const newlyUnlocked = [];
    let featBonusCorn = 0;

    const unlock = (featId) => {
      if (!this.state.unlockedFeats[featId]) {
        this.state.unlockedFeats[featId] = true;
        const found = THANKSGIVING_FEATS_CATALOG.find((f) => f.id === featId);
        if (found) {
          newlyUnlocked.push(found);
          featBonusCorn += found.rewardCorn;
        }
      }
    };

    const clearedActs = Array.isArray(runSummary.clearedActs) ? runSummary.clearedActs : null;
    const clearedAct1 = clearedActs ? clearedActs.includes(1) : runSummary.actsCleared >= 1;
    const clearedAct2 = clearedActs ? clearedActs.includes(2) : runSummary.actsCleared >= 2;
    const clearedAct3 = clearedActs ? clearedActs.includes(3) : runSummary.actsCleared >= 3;
    const clearedAllFourActs = clearedActs
      ? clearedActs.includes(1) &&
        clearedActs.includes(2) &&
        clearedActs.includes(3) &&
        clearedActs.includes(4)
      : runSummary.escaped && (runSummary.actsCleared || 0) >= 4;

    if (clearedAct1) unlock('farmyard_breakout');
    if (clearedAct2) unlock('barn_phantom');
    if (clearedAct3) unlock('oven_survivor');
    if (runSummary.escaped && clearedAllFourActs) unlock('pardoned_legend');
    if ((runSummary.closeCallGrazes || 0) >= 4) unlock('close_shave_novice');
    if ((runSummary.closeCallGrazes || 0) >= 10) unlock('razor_wing_master');
    if ((runSummary.decoysLuredCount || 0) >= 3) unlock('decoy_trickster');
    if ((runSummary.farmerTrips || 0) >= 1) unlock('gravy_prankster');
    if ((runSummary.gatesOutsmarted || 0) >= 1) unlock('gate_crasher');
    if ((runSummary.smokeBlindsCount || 0) >= 1) unlock('smoke_artist');
    if ((runSummary.shieldBlocksCount || 0) >= 1) unlock('skillet_knight');
    if ((runSummary.coverSpotsUsedCount || 0) >= 3) unlock('pot_peeker');
    if ((runSummary.acornsCollected || 0) >= 4) unlock('acorn_collector');
    if (runSummary.escaped && clearedAllFourActs && (runSummary.hitsTaken || 0) === 0) {
      unlock('untouched_plumage');
    }
    if (runSummary.isDailySeedRun) unlock('daily_challenger');

    const unlockedBreedCount = TURKEY_BREEDS_CATALOG.filter((b) => this.isBreedUnlocked(b.id)).length;
    if (unlockedBreedCount >= 2) unlock('full_roost_flock');

    if (featBonusCorn > 0) {
      this.state.cornBanked += featBonusCorn;
      this.state.lifetimeCornCollected += featBonusCorn;
    }

    const grade = computeMasterEscapeeRankGrade(runSummary);

    this.state.recentRunsLog.unshift({
      outcome: runSummary.escaped ? 'ESCAPED' : 'CAUGHT',
      grade: grade.letter,
      score: roundedScore,
      distanceMeters: roundedDist,
      stageLabel: runSummary.stageShortTitle || `Act ${runSummary.actReached}`,
      breedName: this.getActiveTurkeyBreed().name,
      closeShaves: runSummary.closeCallGrazes || 0,
      dailyCode: runSummary.isDailySeedRun ? runSummary.dailySeedCode : null,
    });
    if (this.state.recentRunsLog.length > 8) {
      this.state.recentRunsLog.length = 8;
    }

    this.persistProgression();

    return {
      cornEarned: cornEarnedFromRun + featBonusCorn,
      acornsEarned: acornsEarnedFromRun,
      featBonusCorn,
      cornBankedTotal: this.state.cornBanked,
      acornsBankedTotal: this.state.goldenAcornsBanked,
      bestScore: this.state.bestScore,
      newlyUnlockedFeats: newlyUnlocked.map((f) => f.title),
      grade,
    };
  }
}

export function computeMasterEscapeeRankGrade(runSummary) {
  if (runSummary.escaped) {
    if (runSummary.finalScore >= 14000 && (runSummary.hitsTaken || 0) <= 1) {
      return { letter: 'S', title: 'GRADE S — PARDONED LEGEND', stars: '🌾 ★ ★ ★ 🌾' };
    }
    if (runSummary.finalScore >= 9500) {
      return { letter: 'A', title: 'GRADE A — MASTER ESCAPEE', stars: '🌾 ★ ★ ★ 🌾' };
    }
    return { letter: 'B', title: 'GRADE B — FREEDOM WOODS RUNNER', stars: '🌾 ★ ★ ☆ 🌾' };
  }

  if (runSummary.actReached >= 4 || runSummary.finalScore >= 8000) {
    return { letter: 'B', title: 'GRADE B — SO CLOSE TO FREEDOM!', stars: '🍂 ★ ★ ☆ 🍂' };
  }
  if (runSummary.actReached >= 2 || runSummary.finalScore >= 3600) {
    return { letter: 'C', title: 'GRADE C — PLUCKY CONTENDER', stars: '🍂 ★ ☆ ☆ 🍂' };
  }
  return { letter: 'D', title: 'GRADE D — BASTED & ROASTED', stars: '🍗 ☆ ☆ ☆ 🍗' };
}
