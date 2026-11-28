// ============================================================================
// Gobble Break: The Great Thanksgiving Escape
// Module 13 — 4-Edge Tactical Framed HUD, Title Loadout Dock, Shop & Modals
// ============================================================================

import {
  CAMPAIGN_STAGES_CONFIG,
  TURKEY_BREEDS_CATALOG,
  ESCAPE_ALMANAC_ENTRIES,
  computeTotalCampaignLengthMeters,
} from '../config/campaign-balance.js';
import {
  FEATHER_UPGRADE_CATALOG,
  THANKSGIVING_FEATS_CATALOG,
} from '../progression/feather-upgrades-and-feats.js';
import {
  evaluateLiveStageEscapeGoals,
  evaluateEndRunCampaignChecklist,
  buildEquippedFeatherRefitsReadout,
  computePursuitRadarReadout,
  renderTacticalEscapeMiniMap,
  getCharacterCalloutPortraitSvg,
} from './tactical-minimap-and-goals.js';

export class StorybookHudAndScreensController {
  constructor(progressionManager, callbacks = {}) {
    this.progression = progressionManager;
    this.callbacks = callbacks;
    this.bannerHideTimeout = null;
    this.lastRenderedLivesKey = '';
    this.lastGoalsKey = '';
    this.lastRefitsKey = '';
    this.lastMiniRouteKey = '';
    this.lastAvatarKey = '';
    this.selectedTitleActNumber = 1;

    this.cacheDomElements();
    this.bindMenuInteractions();
    this.refreshTitleCurrenciesAndDailyBadge();
  }

  cacheDomElements() {
    const byId = (id) => document.getElementById(id);
    this.viewport = byId('storybook-viewport');

    // 1. Top Tactical Header
    this.topHudBar = byId('hud-top-bar');
    this.hudStageKicker = byId('hud-stage-kicker');
    this.hudStageName = byId('hud-stage-name');
    this.hudScoreValue = byId('hud-score-value');
    this.hudComboPill = byId('hud-combo-pill');
    this.hudShaveStreakBadge = byId('hud-shave-streak-badge');
    this.hudShaveStreakText = byId('hud-shave-streak-text');
    this.hudDistanceValue = byId('hud-distance-value');
    this.hudDistanceFill = byId('hud-distance-fill');
    this.hudLivesFeathers = byId('hud-lives-feathers');
    this.hudShieldChip = byId('hud-shield-chip');
    this.hudStaminaValue = byId('hud-stamina-value');
    this.hudStaminaFill = byId('hud-stamina-fill');
    this.hudCornValue = byId('hud-corn-value');
    this.hudAcornValue = byId('hud-acorn-value');
    this.hudDecoyChip = byId('hud-decoy-chip');
    this.hudSoundButton = byId('hud-sound-button');
    this.hudSoundGlyph = byId('hud-sound-glyph');
    this.hudPauseButton = byId('hud-pause-button');

    // 2. Left Tactical Rail (Escape Goals & Live Mini-Map)
    this.leftHudRail = byId('hud-left-rail');
    this.hudGoalsDonePill = byId('hud-goals-done-pill');
    this.hudStageGoalsList = byId('hud-stage-goals-list');
    this.hudMinimapActPill = byId('hud-minimap-act-pill');
    this.hudMinimapCanvas = byId('hud-minimap-canvas');
    this.hudRouteMiniStrip = byId('hud-route-mini-strip');

    // 3. Right Tactical Rail (Feather Refits & Pursuit Radar)
    this.rightHudRail = byId('hud-right-rail');
    this.hudRefitsCountPill = byId('hud-refits-count-pill');
    this.hudActiveRefitsList = byId('hud-active-refits-list');
    this.hudExtraRefitsStrip = byId('hud-extra-refits-strip');
    this.hudFarmerAlert = byId('hud-farmer-alert');
    this.hudFarmerStateText = byId('hud-farmer-state-text');
    this.hudRadarDistanceLine = byId('hud-radar-distance-line');
    this.hudRadarAlertPct = byId('hud-radar-alert-pct');
    this.hudRadarAlertFill = byId('hud-radar-alert-fill');
    this.hudRadarToolChip = byId('hud-radar-tool-chip');
    this.hudRadarHoundChip = byId('hud-radar-hound-chip');

    // 4. Bottom Tactical Bar (Avatar Callout + Full Keybind Bar)
    this.bottomHudBar = byId('hud-bottom-bar');
    this.hudCalloutAvatar = byId('hud-callout-avatar');
    this.hudCalloutSpeaker = byId('hud-callout-speaker');
    this.hudCalloutText = byId('hud-callout-text');
    this.hudCalloutReply = byId('hud-callout-reply');
    this.hudCalloutReplyText = byId('hud-callout-reply-text');

    // Stage Banner
    this.stageBannerToast = byId('stage-banner-toast');
    this.stageBannerAct = byId('stage-banner-act');
    this.stageBannerReward = byId('stage-banner-reward');
    this.stageBannerTitle = byId('stage-banner-title');
    this.stageBannerSubtitle = byId('stage-banner-subtitle');
    this.stageBannerRouteMap = byId('stage-banner-route-map');

    // Title Screen & Loadout Dock
    this.titleOverlay = byId('title-screen-overlay');
    this.titleBreedIcon = byId('title-breed-icon');
    this.titleBreedName = byId('title-breed-name');
    this.btnQuickBreedBadge = byId('btn-quick-breed-badge');
    this.titleCornBank = byId('title-corn-bank');
    this.titleAcornBank = byId('title-acorn-bank');
    this.titleSoundToggle = byId('title-sound-toggle');
    this.titleSoundIcon = byId('title-sound-icon');
    this.titleSoundLabel = byId('title-sound-label');
    this.btnPlayCampaign = byId('btn-play-campaign');
    this.btnPlaySubtag = byId('btn-play-subtag');
    this.btnPlayDailySeed = byId('btn-play-daily-seed');
    this.dailySeedChip = byId('daily-seed-chip');
    this.btnOpenStages = byId('btn-open-stages');
    this.btnOpenUpgrades = byId('btn-open-upgrades');
    this.btnOpenJournal = byId('btn-open-journal');

    this.titleActsQuickGrid = byId('title-acts-quick-grid');
    this.titleUpgradesPreviewGrid = byId('title-upgrades-preview-grid');
    this.titleFeatsPreviewRow = byId('title-feats-preview-row');
    this.titleFeatsSummaryLabel = byId('title-feats-summary-label');
    this.btnDockOpenShop = byId('btn-dock-open-shop');
    this.btnDockOpenFeats = byId('btn-dock-open-feats');

    // Modals
    this.stageSelectModal = byId('stage-select-modal');
    this.btnCloseStages = byId('btn-close-stages');
    this.stageSelectRoutePreview = byId('stage-select-route-preview');
    this.stageCardsGrid = byId('stage-cards-grid');

    this.upgradesModal = byId('upgrades-modal');
    this.workshopCornCount = byId('workshop-corn-count');
    this.workshopAcornCount = byId('workshop-acorn-count');
    this.btnCloseUpgrades = byId('btn-close-upgrades');
    this.breedsCardsGrid = byId('breeds-cards-grid');
    this.upgradesCardsGrid = byId('upgrades-cards-grid');

    this.journalModal = byId('journal-modal');
    this.btnCloseJournal = byId('btn-close-journal');
    this.journalCareerSummary = byId('journal-career-summary');
    this.featsBadgesList = byId('feats-badges-list');
    this.journalAlmanacList = byId('journal-almanac-list');
    this.journalRecentRuns = byId('journal-recent-runs');

    this.pauseModal = byId('pause-modal');
    this.pauseStageSummary = byId('pause-stage-summary');
    this.btnResumeGame = byId('btn-resume-game');
    this.btnRestartFromPause = byId('btn-restart-from-pause');
    this.btnQuitToTitle = byId('btn-quit-to-title');

    this.endScreenModal = byId('end-screen-modal');
    this.endModalFrame = byId('end-modal-frame');
    this.endStarsRow = byId('end-stars-row');
    this.endHeadlineStamp = byId('end-headline-stamp');
    this.endSubtitleLine = byId('end-subtitle-line');
    this.endRouteMapStrip = byId('end-route-map-strip');
    this.endGradeLetter = byId('end-grade-letter');
    this.endGradeTitle = byId('end-grade-title');
    this.endHighlightTag = byId('end-highlight-tag');
    this.endObjectivesChecklist = byId('end-objectives-checklist');
    this.endStatScore = byId('end-stat-score');
    this.endStatScoreNote = byId('end-stat-score-note');
    this.endStatDistance = byId('end-stat-distance');
    this.endStatStageReached = byId('end-stat-stage-reached');
    this.endStatDodges = byId('end-stat-dodges');
    this.endStatGrazes = byId('end-stat-grazes');
    this.endStatFeathers = byId('end-stat-feathers');
    this.endStatFeats = byId('end-stat-feats');
    this.btnPlayAgain = byId('btn-play-again');
    this.btnPlayAgainLabel = byId('btn-play-again-label');
    this.btnEndStages = byId('btn-end-stages');
    this.btnEndUpgrades = byId('btn-end-upgrades');
    this.btnEndJournal = byId('btn-end-journal');
  }

  bindMenuInteractions() {
    if (this.btnPlayCampaign) {
      this.btnPlayCampaign.addEventListener('click', () => {
        if (typeof this.callbacks.onStartCampaignFromAct === 'function') {
          this.callbacks.onStartCampaignFromAct(this.selectedTitleActNumber || 1, false);
        }
      });
    }

    if (this.btnPlayDailySeed) {
      this.btnPlayDailySeed.addEventListener('click', () => {
        if (typeof this.callbacks.onStartDailySeedRun === 'function') {
          this.callbacks.onStartDailySeedRun();
        }
      });
    }

    if (this.btnQuickBreedBadge) {
      this.btnQuickBreedBadge.addEventListener('click', () => this.openFeatherUpgradesWorkshop());
    }

    if (this.btnOpenStages) {
      this.btnOpenStages.addEventListener('click', () => this.openStageSelectDrawer());
    }
    if (this.btnEndStages) {
      this.btnEndStages.addEventListener('click', () => this.openStageSelectDrawer());
    }
    if (this.btnCloseStages) {
      this.btnCloseStages.addEventListener('click', () => this.stageSelectModal.classList.add('is-hidden'));
    }

    if (this.btnOpenUpgrades) {
      this.btnOpenUpgrades.addEventListener('click', () => this.openFeatherUpgradesWorkshop());
    }
    if (this.btnDockOpenShop) {
      this.btnDockOpenShop.addEventListener('click', () => this.openFeatherUpgradesWorkshop());
    }
    if (this.btnEndUpgrades) {
      this.btnEndUpgrades.addEventListener('click', () => this.openFeatherUpgradesWorkshop());
    }
    if (this.btnCloseUpgrades) {
      this.btnCloseUpgrades.addEventListener('click', () => {
        this.upgradesModal.classList.add('is-hidden');
        this.refreshTitleCurrenciesAndDailyBadge();
      });
    }

    if (this.btnOpenJournal) {
      this.btnOpenJournal.addEventListener('click', () => this.openJourneyJournalModal());
    }
    if (this.btnDockOpenFeats) {
      this.btnDockOpenFeats.addEventListener('click', () => this.openJourneyJournalModal());
    }
    if (this.btnEndJournal) {
      this.btnEndJournal.addEventListener('click', () => this.openJourneyJournalModal());
    }
    if (this.btnCloseJournal) {
      this.btnCloseJournal.addEventListener('click', () => this.journalModal.classList.add('is-hidden'));
    }

    if (this.titleSoundToggle) {
      this.titleSoundToggle.addEventListener('click', () => {
        if (typeof this.callbacks.onToggleSoundMute === 'function') {
          this.callbacks.onToggleSoundMute();
        }
      });
    }
    if (this.hudSoundButton) {
      this.hudSoundButton.addEventListener('click', () => {
        if (typeof this.callbacks.onToggleSoundMute === 'function') {
          this.callbacks.onToggleSoundMute();
        }
      });
    }

    if (this.hudPauseButton) {
      this.hudPauseButton.addEventListener('click', () => {
        if (typeof this.callbacks.onTogglePause === 'function') {
          this.callbacks.onTogglePause();
        }
      });
    }

    if (this.btnResumeGame) {
      this.btnResumeGame.addEventListener('click', () => {
        if (typeof this.callbacks.onResumeGame === 'function') {
          this.callbacks.onResumeGame();
        }
      });
    }
    if (this.btnRestartFromPause) {
      this.btnRestartFromPause.addEventListener('click', () => {
        if (typeof this.callbacks.onRestartCurrentAct === 'function') {
          this.callbacks.onRestartCurrentAct();
        } else if (typeof this.callbacks.onRestartCurrentRun === 'function') {
          this.callbacks.onRestartCurrentRun();
        }
      });
    }
    if (this.btnQuitToTitle) {
      this.btnQuitToTitle.addEventListener('click', () => {
        if (typeof this.callbacks.onReturnToTitle === 'function') {
          this.callbacks.onReturnToTitle();
        }
      });
    }
    if (this.btnPlayAgain) {
      this.btnPlayAgain.addEventListener('click', () => {
        if (typeof this.callbacks.onRestartCurrentRun === 'function') {
          this.callbacks.onRestartCurrentRun();
        }
      });
    }
  }

  syncSoundMuteIndicators(isMuted) {
    if (this.titleSoundIcon) this.titleSoundIcon.textContent = isMuted ? '🔇' : '🔊';
    if (this.titleSoundLabel) this.titleSoundLabel.textContent = isMuted ? 'SOUND: OFF' : 'SOUND: ON';
    if (this.hudSoundGlyph) this.hudSoundGlyph.textContent = isMuted ? '🔇' : '🔊';
  }

  refreshTitleCurrenciesAndDailyBadge() {
    const corn = this.progression.state.cornBanked;
    const acorns = this.progression.state.goldenAcornsBanked;
    const activeBreed = this.progression.getActiveTurkeyBreed();
    const dailyInfo = this.progression.getTodayDailyChallengeRecord();

    if (this.titleCornBank) this.titleCornBank.textContent = String(corn);
    if (this.titleAcornBank) this.titleAcornBank.textContent = String(acorns);
    if (this.workshopCornCount) this.workshopCornCount.textContent = String(corn);
    if (this.workshopAcornCount) this.workshopAcornCount.textContent = String(acorns);

    if (this.titleBreedIcon) this.titleBreedIcon.textContent = activeBreed.badgeIcon;
    if (this.titleBreedName) this.titleBreedName.textContent = activeBreed.name.toUpperCase();

    if (this.dailySeedChip) {
      this.dailySeedChip.textContent =
        dailyInfo.bestScore > 0
          ? `${dailyInfo.code} · BEST ${dailyInfo.bestScore.toLocaleString('en-US')}`
          : `${dailyInfo.code} · ${dailyInfo.dateKey}`;
    }

    this.refreshTitleLoadoutDock();
  }

  refreshTitleLoadoutDock() {
    // 1. 4-Act Escape Selector on Title Screen
    if (this.titleActsQuickGrid) {
      this.titleActsQuickGrid.innerHTML = '';
      for (let i = 0; i < CAMPAIGN_STAGES_CONFIG.length; i++) {
        const st = CAMPAIGN_STAGES_CONFIG[i];
        const isSelected = st.actNumber === this.selectedTitleActNumber;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = isSelected ? 'title-act-card is-selected' : 'title-act-card';
        btn.innerHTML = `
          <div class="title-act-top">
            <span>${st.routeIcon} ${st.romanAct}</span>
            <span class="tabular-nums">${st.lengthMeters}m</span>
          </div>
          <div class="title-act-name">${st.routeStopName}</div>
        `;
        btn.addEventListener('click', () => {
          if (this.selectedTitleActNumber === st.actNumber) {
            if (typeof this.callbacks.onStartCampaignFromAct === 'function') {
              this.callbacks.onStartCampaignFromAct(st.actNumber, false);
            }
          } else {
            this.selectedTitleActNumber = st.actNumber;
            if (this.btnPlaySubtag) {
              this.btnPlaySubtag.textContent = `START ${st.romanAct}`;
            }
            this.refreshTitleLoadoutDock();
          }
        });
        this.titleActsQuickGrid.appendChild(btn);
      }
    }

    if (this.btnPlaySubtag) {
      const selStage = CAMPAIGN_STAGES_CONFIG[(this.selectedTitleActNumber || 1) - 1] || CAMPAIGN_STAGES_CONFIG[0];
      this.btnPlaySubtag.textContent = `START ${selStage.romanAct}`;
    }

    // 2. Feather Refit Workshop Preview (12 Upgrades)
    const equippedTotal = this.progression.getEquippedUpgradesCount();
    if (this.btnDockOpenShop) {
      this.btnDockOpenShop.textContent = `EQUIPPED ${equippedTotal}/12 · SHOP ➔`;
    }

    if (this.titleUpgradesPreviewGrid) {
      this.titleUpgradesPreviewGrid.innerHTML = '';
      const previewCount = Math.min(6, FEATHER_UPGRADE_CATALOG.length);
      for (let i = 0; i < previewCount; i++) {
        const upg = FEATHER_UPGRADE_CATALOG[i];
        const tier = this.progression.getUpgradeCurrentTier(upg.id);
        const stars = '★'.repeat(tier) + '☆'.repeat(upg.maxTier - tier);
        const shortName = upg.title.replace(' Dash', '').replace(' Toss', '').replace(' Shield', '');

        const tile = document.createElement('button');
        tile.type = 'button';
        tile.className = tier > 0 ? 'title-upg-mini-card is-equipped' : 'title-upg-mini-card';
        tile.title = `${upg.title}: ${upg.description}`;
        tile.innerHTML = `
          <span class="title-upg-mini-title">${upg.icon} ${shortName}</span>
          <span class="title-upg-mini-stars">${stars}</span>
        `;
        tile.addEventListener('click', () => this.openFeatherUpgradesWorkshop());
        this.titleUpgradesPreviewGrid.appendChild(tile);
      }
    }

    // 3. 16 Escape Feats Summary Strip
    const featsDone = this.progression.getUnlockedFeatsCount();
    if (this.titleFeatsSummaryLabel) {
      this.titleFeatsSummaryLabel.textContent = `${featsDone} / 16 FEATS ➔`;
    }

    if (this.titleFeatsPreviewRow) {
      this.titleFeatsPreviewRow.innerHTML = '';
      const unlockedMap = this.progression.state.unlockedFeats || {};
      const featuredIds = ['farmyard_breakout', 'close_shave_novice', 'decoy_trickster', 'pardoned_legend'];
      for (let i = 0; i < featuredIds.length; i++) {
        const feat = THANKSGIVING_FEATS_CATALOG.find((f) => f.id === featuredIds[i]) || THANKSGIVING_FEATS_CATALOG[i];
        const isDone = Boolean(unlockedMap[feat.id]);
        const chip = document.createElement('div');
        chip.className = isDone ? 'title-feat-chip is-unlocked' : 'title-feat-chip';
        chip.textContent = `${isDone ? '✓' : '○'} ${feat.icon} ${feat.title}`;
        this.titleFeatsPreviewRow.appendChild(chip);
      }
    }
  }

  isAnySubModalOpen() {
    return (
      (this.stageSelectModal && !this.stageSelectModal.classList.contains('is-hidden')) ||
      (this.upgradesModal && !this.upgradesModal.classList.contains('is-hidden')) ||
      (this.journalModal && !this.journalModal.classList.contains('is-hidden'))
    );
  }

  closeAllSubModals() {
    if (this.stageSelectModal) this.stageSelectModal.classList.add('is-hidden');
    if (this.upgradesModal) this.upgradesModal.classList.add('is-hidden');
    if (this.journalModal) this.journalModal.classList.add('is-hidden');
  }

  buildEscapeRouteMapHtml(currentActNumber, escapedFreedom = false, clearedActs = null) {
    const hasExplicitClearedList = Array.isArray(clearedActs);
    const clearedSet = hasExplicitClearedList ? new Set(clearedActs) : null;
    const nodesHtml = [];
    for (let i = 0; i < CAMPAIGN_STAGES_CONFIG.length; i++) {
      const st = CAMPAIGN_STAGES_CONFIG[i];
      const isCleared = hasExplicitClearedList
        ? clearedSet.has(st.actNumber)
        : escapedFreedom || st.actNumber < currentActNumber;
      const isCurrent = !escapedFreedom && st.actNumber === currentActNumber;
      const stateClass = isCleared ? 'is-cleared' : isCurrent ? 'is-current' : 'is-upcoming';
      const marker = isCurrent ? '🦃' : isCleared ? '✓' : st.routeIcon;

      nodesHtml.push(`
        <div class="route-stop-node ${stateClass}">
          <span class="route-stop-badge">${marker}</span>
          <span class="route-stop-label">${st.routeStopName}</span>
        </div>
      `);

      if (i < CAMPAIGN_STAGES_CONFIG.length - 1) {
        nodesHtml.push(`<span class="route-connector-dash ${isCleared ? 'is-cleared' : ''}">──→</span>`);
      }
    }

    const woodsClass = escapedFreedom ? 'is-cleared is-current' : 'is-upcoming';
    nodesHtml.push(`<span class="route-connector-dash ${escapedFreedom ? 'is-cleared' : ''}">──→</span>`);
    nodesHtml.push(`
      <div class="route-stop-node ${woodsClass}">
        <span class="route-stop-badge">${escapedFreedom ? '🦃🏆' : '🌲'}</span>
        <span class="route-stop-label">Sanctuary</span>
      </div>
    `);

    return nodesHtml.join('');
  }

  setScreenVisibilityByMode(mode, currentStageConfig = null) {
    if (this.viewport) {
      this.viewport.setAttribute('data-screen', mode);
    }

    const showTitle = mode === 'title';
    const showHud = mode === 'playing' || mode === 'paused' || mode === 'caught' || mode === 'escaped';
    const showPause = mode === 'paused';
    const showEnd = mode === 'caught' || mode === 'escaped';

    this.closeAllSubModals();
    this.titleOverlay.classList.toggle('is-hidden', !showTitle);
    this.topHudBar.classList.toggle('is-hidden', !showHud);
    if (this.leftHudRail) this.leftHudRail.classList.toggle('is-hidden', !showHud);
    if (this.rightHudRail) this.rightHudRail.classList.toggle('is-hidden', !showHud);
    if (this.bottomHudBar) this.bottomHudBar.classList.toggle('is-hidden', !showHud);
    this.pauseModal.classList.toggle('is-hidden', !showPause);
    this.endScreenModal.classList.toggle('is-hidden', !showEnd);

    if (showTitle) {
      this.refreshTitleCurrenciesAndDailyBadge();
    }

    if (showPause && currentStageConfig && this.pauseStageSummary) {
      this.pauseStageSummary.textContent = `${currentStageConfig.title} — Catch your breath!`;
    }
  }

  triggerStageIntroBanner(stageConfig, bonusToastText = '') {
    if (!this.stageBannerToast) return;
    this.stageBannerToast.removeAttribute('data-compact');
    this.stageBannerAct.textContent = `${stageConfig.romanAct} OF IV`;
    if (this.stageBannerReward) {
      this.stageBannerReward.textContent = bonusToastText || 'FARMYARD ➔ BARN ➔ KITCHEN ➔ SANCTUARY WOODS';
    }
    this.stageBannerTitle.textContent = stageConfig.shortTitle.toUpperCase();
    this.stageBannerSubtitle.textContent = stageConfig.subtitle;
    if (this.stageBannerRouteMap) {
      this.stageBannerRouteMap.innerHTML = this.buildEscapeRouteMapHtml(stageConfig.actNumber, false);
    }
    this.stageBannerToast.classList.remove('is-hidden');

    if (this.bannerHideTimeout) clearTimeout(this.bannerHideTimeout);
    this.bannerHideTimeout = setTimeout(() => {
      this.stageBannerToast.classList.add('is-hidden');
    }, 2400);
  }

  showCompactStageRouteStrip() {
    // Route progress is now permanently visible in the Left Tactical Mini-Map card!
    if (this.stageBannerToast) {
      this.stageBannerToast.classList.add('is-hidden');
    }
  }

  renderLivesFeatherBadges(currentLives, maxLives) {
    if (!this.hudLivesFeathers) return;
    const desiredKey = `${currentLives}/${maxLives}`;
    if (this.lastRenderedLivesKey === desiredKey) return;
    this.lastRenderedLivesKey = desiredKey;

    this.hudLivesFeathers.innerHTML = '';
    for (let i = 0; i < maxLives; i++) {
      const span = document.createElement('span');
      span.className = i < currentLives ? 'life-heart-badge' : 'life-heart-badge is-lost';
      span.textContent = '❤';
      this.hudLivesFeathers.appendChild(span);
    }
  }

  syncTopHarvestHudTelemetry(telemetry) {
    const {
      stageConfig,
      score,
      comboMultiplier,
      closeShaveStreak = 0,
      closeCallGrazes = 0,
      stageMetersRun,
      stageLengthMeters,
      lives,
      maxLives,
      hasCastIronShield,
      staminaPercent,
      cornRunTotal,
      acornRunTotal,
      decoyCooldownSec,
      farmerState,
      isHiddenInCover,
      dailySeedCode,
      stageWorld,
      turkeyHero,
      farmerPursuer,
      farmHound,
      activeDecoys,
      cameraFocusX,
      cameraZoom,
    } = telemetry;

    // 1. Top Header Bar
    if (this.hudStageName) this.hudStageName.textContent = stageConfig.title;
    if (this.hudStageKicker) {
      if (isHiddenInCover) {
        this.hudStageKicker.innerHTML = `<strong class="win-tag">HIDDEN:</strong> Peeking in ${stageConfig.coverLabel} · <strong class="lose-tag">LOSE:</strong> Caught or Roasted`;
      } else if (dailySeedCode) {
        this.hudStageKicker.innerHTML = `<strong class="win-tag">DAILY ${dailySeedCode}:</strong> Escape to Sanctuary Woods · <strong class="lose-tag">LOSE:</strong> Caught or Roasted`;
      } else {
        this.hudStageKicker.innerHTML = `<strong class="win-tag">WIN:</strong> Escape to Sanctuary Woods · <strong class="lose-tag">LOSE:</strong> Caught or Roasted`;
      }
    }

    if (this.hudScoreValue) {
      this.hudScoreValue.textContent = Math.round(score).toLocaleString('en-US');
    }

    if (this.hudComboPill) {
      if (comboMultiplier > 1.05) {
        this.hudComboPill.textContent = `x${comboMultiplier.toFixed(2)}`;
        this.hudComboPill.classList.remove('is-hidden');
      } else {
        this.hudComboPill.classList.add('is-hidden');
      }
    }

    if (this.hudShaveStreakBadge && this.hudShaveStreakText) {
      const displayStreak = closeShaveStreak > 0 ? closeShaveStreak : closeCallGrazes;
      if (displayStreak > 0) {
        this.hudShaveStreakText.textContent = `CLOSE SHAVE! x${displayStreak}`;
        this.hudShaveStreakBadge.className =
          closeShaveStreak >= 2 ? 'hud-shave-streak-badge is-hot' : 'hud-shave-streak-badge is-active';
      } else {
        this.hudShaveStreakText.textContent = 'CLOSE SHAVE! x0';
        this.hudShaveStreakBadge.className = 'hud-shave-streak-badge is-idle';
      }
    }

    const clampedStageM = Math.min(stageLengthMeters, Math.max(0, Math.round(stageMetersRun)));
    const distPct = Math.min(100, Math.max(0, (stageMetersRun / stageLengthMeters) * 100));
    if (this.hudDistanceValue) {
      this.hudDistanceValue.textContent = `${clampedStageM}m / ${stageLengthMeters}m`;
    }
    if (this.hudDistanceFill) {
      this.hudDistanceFill.style.width = `${distPct.toFixed(1)}%`;
    }

    this.renderLivesFeatherBadges(lives, maxLives);
    if (this.hudShieldChip) {
      this.hudShieldChip.classList.toggle('is-hidden', !hasCastIronShield);
    }

    const stamRounded = Math.round(staminaPercent);
    if (this.hudStaminaValue) this.hudStaminaValue.textContent = `${stamRounded}%`;
    if (this.hudStaminaFill) this.hudStaminaFill.style.width = `${stamRounded}%`;

    if (this.hudCornValue) this.hudCornValue.textContent = String(cornRunTotal || 0);
    if (this.hudAcornValue) this.hudAcornValue.textContent = String(acornRunTotal || 0);

    if (this.hudDecoyChip) {
      if ((decoyCooldownSec || 0) <= 0.05) {
        this.hudDecoyChip.textContent = '📯 DECOY [E] READY';
        this.hudDecoyChip.classList.add('is-ready');
      } else {
        this.hudDecoyChip.textContent = `📯 DECOY ${decoyCooldownSec.toFixed(1)}s`;
        this.hudDecoyChip.classList.remove('is-ready');
      }
    }

    // 2. Left Rail: Escape Goals + Live Corridor Mini-Map
    const goals = evaluateLiveStageEscapeGoals(stageConfig.actNumber, telemetry);
    const doneGoals = goals.filter((g) => g.done).length;
    if (this.hudGoalsDonePill) {
      this.hudGoalsDonePill.textContent = `${doneGoals}/4 ✓`;
    }
    if (this.hudStageGoalsList) {
      const goalsKey = goals.map((g) => `${g.id}:${g.done ? 1 : 0}:${g.counter}`).join('|');
      if (goalsKey !== this.lastGoalsKey) {
        this.lastGoalsKey = goalsKey;
        this.hudStageGoalsList.innerHTML = goals
          .map(
            (g) => `
              <li class="tactical-goal-item ${g.done ? 'is-done' : ''}">
                <span class="goal-check-box">${g.done ? '✓' : ' '}</span>
                <div class="goal-copy-wrap">
                  <span class="goal-label-text">${g.label}</span>
                  <span class="goal-counter-tag tabular-nums">${g.counter}</span>
                </div>
              </li>
            `,
          )
          .join('');
      }
    }

    if (this.hudMinimapActPill) {
      this.hudMinimapActPill.textContent = `ACT ${stageConfig.actNumber}/4`;
    }

    if (this.hudMinimapCanvas && stageWorld && turkeyHero && farmerPursuer) {
      renderTacticalEscapeMiniMap(this.hudMinimapCanvas, {
        stageWorld,
        turkeyHero,
        farmerPursuer,
        farmHound,
        activeDecoys,
        cameraFocusX,
        cameraZoom,
      });
    }

    if (this.hudRouteMiniStrip) {
      const escapedNow = farmerState === 'escaped';
      const routeKey = `${stageConfig.actNumber}:${escapedNow ? 1 : 0}`;
      if (routeKey !== this.lastMiniRouteKey) {
        this.lastMiniRouteKey = routeKey;
        const labels = ['Farm', 'Barn', 'Kitchen', 'Woods'];
        this.hudRouteMiniStrip.innerHTML = labels
          .map((lbl, idx) => {
            const act = idx + 1;
            const isDone = escapedNow || act < stageConfig.actNumber;
            const isActive = !escapedNow && act === stageConfig.actNumber;
            const cls = isDone ? 'mini-act-step is-done' : isActive ? 'mini-act-step is-active' : 'mini-act-step';
            const prefix = isDone ? '✓ ' : isActive ? '🦃 ' : '';
            return `<div class="${cls}">${prefix}${lbl}</div>`;
          })
          .join('');
      }
    }

    // 3. Right Rail: Equipped Feather Refits + Pursuit Radar
    const refits = buildEquippedFeatherRefitsReadout(this.progression, telemetry);
    if (this.hudRefitsCountPill) {
      this.hudRefitsCountPill.textContent = `EQUIPPED ${refits.equippedCount}/${refits.totalCount}`;
    }
    if (this.hudActiveRefitsList) {
      const refitsKey = refits.slots
        .map((s) => `${s.id}:${s.tier}:${s.statusText}:${Math.round(s.fillPct)}`)
        .join('|');
      if (refitsKey !== this.lastRefitsKey) {
        this.lastRefitsKey = refitsKey;
        this.hudActiveRefitsList.innerHTML = refits.slots
          .map(
            (s) => `
              <div class="refit-slot-row">
                <div class="refit-slot-top">
                  <span class="refit-slot-name">${s.icon} ${s.name}</span>
                  <span class="refit-status-pill ${s.isReady ? 'is-ready' : ''} tabular-nums">${s.statusText}</span>
                </div>
                <div class="refit-bar-row">
                  <span class="refit-key-tag">[${s.keyHint}]</span>
                  <div class="refit-mini-track">
                    <div class="refit-mini-fill tone-${s.tone}" style="width:${s.fillPct}%"></div>
                  </div>
                </div>
              </div>
            `,
          )
          .join('');
      }
    }
    if (this.hudExtraRefitsStrip) {
      if (refits.extraBadges.length > 0) {
        this.hudExtraRefitsStrip.innerHTML = refits.extraBadges
          .slice(0, 3)
          .map((b) => `<span class="extra-refit-chip">${b}</span>`)
          .join('');
        this.hudExtraRefitsStrip.classList.remove('is-hidden');
      } else {
        this.hudExtraRefitsStrip.classList.add('is-hidden');
      }
    }

    const radar = computePursuitRadarReadout(telemetry);
    if (this.hudFarmerAlert) {
      this.hudFarmerAlert.className = `tactical-oak-card tactical-radar-card alert-${radar.tone}`;
    }
    if (this.hudFarmerStateText) {
      this.hudFarmerStateText.textContent = radar.stateBadge;
    }
    if (this.hudRadarDistanceLine) {
      this.hudRadarDistanceLine.textContent = radar.distanceLine;
    }
    if (this.hudRadarAlertPct) {
      this.hudRadarAlertPct.textContent = `${radar.alertPct}%`;
    }
    if (this.hudRadarAlertFill) {
      this.hudRadarAlertFill.style.width = `${radar.alertPct}%`;
    }
    if (this.hudRadarToolChip) {
      this.hudRadarToolChip.textContent = `🔪 ${radar.toolLabel}`;
    }
    if (this.hudRadarHoundChip) {
      this.hudRadarHoundChip.textContent = radar.houndLabel;
    }

    // 4. Bottom Bar: Hand-Drawn Portrait Callout & Banter
    const farmerLine =
      (farmerPursuer && farmerPursuer.speechBubbleText) ||
      'PREHEAT TO 425°F! WHERE IS THAT TURKEY?!';
    const turkeyLine =
      (turkeyHero && turkeyHero.speechBubbleText) ||
      'NOT TODAY, GRAVY BOAT!';
    const urgent = radar.tone === 'cornering' || radar.tone === 'sighted';
    const primaryIsFarmer = farmerState !== 'escaped';
    const avatarSpeaker = primaryIsFarmer ? 'farmer' : 'turkey';
    const avatarKey = `${avatarSpeaker}:${urgent ? 1 : 0}`;

    if (this.hudCalloutAvatar && avatarKey !== this.lastAvatarKey) {
      this.lastAvatarKey = avatarKey;
      this.hudCalloutAvatar.innerHTML = getCharacterCalloutPortraitSvg(avatarSpeaker, urgent);
    }
    if (this.hudCalloutSpeaker) {
      this.hudCalloutSpeaker.textContent = primaryIsFarmer
        ? `BARNABY · ${radar.stateBadge.replace('STATE: ', '')}`
        : `${this.progression.getActiveTurkeyBreed().name.toUpperCase()} · PARDONED!`;
    }
    if (this.hudCalloutText) {
      this.hudCalloutText.textContent = `“${primaryIsFarmer ? farmerLine : turkeyLine}”`;
    }
    if (this.hudCalloutReplyText) {
      this.hudCalloutReplyText.textContent = `“${primaryIsFarmer ? turkeyLine : 'MY THANKSGIVING ROAST IS RUINED!'}”`;
    }
  }

  openStageSelectDrawer() {
    this.upgradesModal.classList.add('is-hidden');
    this.journalModal.classList.add('is-hidden');

    if (this.stageSelectRoutePreview) {
      this.stageSelectRoutePreview.innerHTML = this.buildEscapeRouteMapHtml(1, false);
    }

    this.stageCardsGrid.innerHTML = '';

    for (let i = 0; i < CAMPAIGN_STAGES_CONFIG.length; i++) {
      const stage = CAMPAIGN_STAGES_CONFIG[i];
      const card = document.createElement('div');
      card.className = 'stage-select-card';

      const hazardBadges = stage.hazardSummary
        .map((h) => `<span class="hazard-chip">${h}</span>`)
        .join('');

      card.innerHTML = `
        <div>
          <div class="stage-card-header">
            <span class="stage-act-pill">${stage.routeIcon} ${stage.romanAct}</span>
            <span class="stage-length-pill">${stage.lengthMeters}m · +${stage.clearCornReward} 🌽</span>
          </div>
          <h3 class="stage-card-title">${stage.shortTitle}</h3>
          <p class="stage-card-desc">${stage.subtitle}</p>
        </div>
        <div class="stage-card-hazards">${hazardBadges}</div>
        <button class="stage-launch-btn" type="button">▶ PLAY FROM ${stage.romanAct}</button>
      `;

      const launchBtn = card.querySelector('.stage-launch-btn');
      launchBtn.addEventListener('click', () => {
        this.stageSelectModal.classList.add('is-hidden');
        if (typeof this.callbacks.onStartCampaignFromAct === 'function') {
          this.callbacks.onStartCampaignFromAct(stage.actNumber, false);
        }
      });

      this.stageCardsGrid.appendChild(card);
    }

    this.stageSelectModal.classList.remove('is-hidden');
  }

  openFeatherUpgradesWorkshop() {
    this.stageSelectModal.classList.add('is-hidden');
    this.journalModal.classList.add('is-hidden');
    this.refreshTitleCurrenciesAndDailyBadge();

    // 1. Render 4 Unlockable Turkey Breeds
    if (this.breedsCardsGrid) {
      this.breedsCardsGrid.innerHTML = '';
      const activeBreedId = this.progression.state.selectedBreedId;

      for (let i = 0; i < TURKEY_BREEDS_CATALOG.length; i++) {
        const breed = TURKEY_BREEDS_CATALOG[i];
        const unlocked = this.progression.isBreedUnlocked(breed.id);
        const isEquipped = activeBreedId === breed.id;
        const canUnlock =
          !unlocked &&
          this.progression.state.cornBanked >= breed.unlockCornCost &&
          this.progression.state.goldenAcornsBanked >= breed.unlockAcornCost;

        const card = document.createElement('div');
        card.className = isEquipped ? 'breed-card is-equipped' : 'breed-card';

        const swatchHtml = `
          <span class="breed-color-dot" style="background:${breed.colors.bodyPrimary}"></span>
          <span class="breed-color-dot" style="background:${breed.colors.tailMid}"></span>
          <span class="breed-color-dot" style="background:${breed.colors.headbandColor}"></span>
        `;

        let btnLabel = 'EQUIPPED ✓';
        if (!unlocked) {
          btnLabel = `UNLOCK · ${breed.unlockCornCost} 🌽 + ${breed.unlockAcornCost} 🌰`;
        } else if (!isEquipped) {
          btnLabel = 'SELECT RUNNER';
        }

        const btnDisabled = isEquipped || (!unlocked && !canUnlock);

        card.innerHTML = `
          <div>
            <div class="breed-card-top">
              <span class="breed-icon-crest">${breed.badgeIcon}</span>
              <div class="breed-swatches">${swatchHtml}</div>
            </div>
            <h4 class="breed-name">${breed.name}</h4>
            <div class="breed-subtitle">${breed.subtitle}</div>
            <p class="breed-perk">${breed.perkSummary}</p>
          </div>
          <button class="breed-select-btn ${isEquipped ? 'is-active' : ''}" type="button" ${btnDisabled ? 'disabled' : ''}>
            ${btnLabel}
          </button>
        `;

        const btn = card.querySelector('.breed-select-btn');
        if (!btnDisabled) {
          btn.addEventListener('click', () => {
            const res = this.progression.selectOrUnlockTurkeyBreed(breed.id);
            if (res.ok && typeof this.callbacks.onUpgradePurchased === 'function') {
              this.callbacks.onUpgradePurchased(breed.id);
            }
            this.openFeatherUpgradesWorkshop();
          });
        }

        this.breedsCardsGrid.appendChild(card);
      }
    }

    // 2. Render 12 Tactical Feather Upgrades
    this.upgradesCardsGrid.innerHTML = '';
    for (let i = 0; i < FEATHER_UPGRADE_CATALOG.length; i++) {
      const upg = FEATHER_UPGRADE_CATALOG[i];
      const tier = this.progression.getUpgradeCurrentTier(upg.id);
      const nextCost = this.progression.getUpgradeNextCost(upg);
      const canAfford = nextCost !== null && this.progression.state.cornBanked >= nextCost;

      const pips = '★'.repeat(tier) + '☆'.repeat(upg.maxTier - tier);
      const card = document.createElement('div');
      card.className = 'upgrade-card';
      card.innerHTML = `
        <div>
          <div class="upgrade-card-top">
            <h4 class="upgrade-title">${upg.icon} ${upg.title}</h4>
            <span class="upgrade-tier-pips">${pips}</span>
          </div>
          <p class="upgrade-desc">${upg.description}</p>
        </div>
        <button class="upgrade-buy-btn" type="button" ${!canAfford ? 'disabled' : ''}>
          ${nextCost === null ? 'MAXED OUT ★' : `UPGRADE · ${nextCost} 🌽`}
        </button>
      `;

      const btn = card.querySelector('.upgrade-buy-btn');
      if (nextCost !== null) {
        btn.addEventListener('click', () => {
          const res = this.progression.purchasePlumageUpgradeTier(upg.id);
          if (res.purchased && typeof this.callbacks.onUpgradePurchased === 'function') {
            this.callbacks.onUpgradePurchased(upg.id);
          }
          this.openFeatherUpgradesWorkshop();
        });
      }
      this.upgradesCardsGrid.appendChild(card);
    }

    this.upgradesModal.classList.remove('is-hidden');
  }

  openJourneyJournalModal() {
    this.stageSelectModal.classList.add('is-hidden');
    this.upgradesModal.classList.add('is-hidden');
    const st = this.progression.state;
    const daily = this.progression.getTodayDailyChallengeRecord();

    if (this.journalCareerSummary) {
      const unlockedCount = this.progression.getUnlockedFeatsCount();
      this.journalCareerSummary.innerHTML = `
        <div class="career-stat-pill"><span>RUNS PLAYED</span><strong class="tabular-nums">${st.totalRunsPlayed}</strong></div>
        <div class="career-stat-pill"><span>ESCAPES WON</span><strong class="tabular-nums">${st.totalEscapesWon}</strong></div>
        <div class="career-stat-pill"><span>BEST SCORE</span><strong class="tabular-nums">${st.bestScore.toLocaleString('en-US')}</strong></div>
        <div class="career-stat-pill"><span>CLOSE SHAVES!</span><strong class="tabular-nums">${st.lifetimeCloseShaves}</strong></div>
        <div class="career-stat-pill"><span>FEATS UNLOCKED</span><strong class="tabular-nums">${unlockedCount} / 16</strong></div>
        <div class="career-stat-pill"><span>DAILY (${daily.code})</span><strong class="tabular-nums">${daily.bestScore.toLocaleString('en-US')}</strong></div>
      `;
    }

    if (this.featsBadgesList) {
      this.featsBadgesList.innerHTML = '';
      for (let i = 0; i < THANKSGIVING_FEATS_CATALOG.length; i++) {
        const feat = THANKSGIVING_FEATS_CATALOG[i];
        const unlocked = Boolean(st.unlockedFeats[feat.id]);
        const item = document.createElement('div');
        item.className = unlocked ? 'feat-card-item is-unlocked' : 'feat-card-item';
        item.innerHTML = `
          <div class="feat-card-header">
            <strong>${unlocked ? '🏆' : '🔒'} ${feat.icon} ${feat.title}</strong>
            <span class="feat-corn-tag">+${feat.rewardCorn} 🌽</span>
          </div>
          <div class="feat-card-desc">${feat.desc}</div>
        `;
        this.featsBadgesList.appendChild(item);
      }
    }

    if (this.journalAlmanacList) {
      this.journalAlmanacList.innerHTML = ESCAPE_ALMANAC_ENTRIES.map(
        (entry) => `
          <div class="almanac-card">
            <div class="almanac-card-title">${entry.icon} <strong>${entry.name}</strong> <span>· ${entry.role}</span></div>
            <p>${entry.tactic}</p>
          </div>
        `,
      ).join('');
    }

    if (this.journalRecentRuns) {
      if (!st.recentRunsLog || st.recentRunsLog.length === 0) {
        this.journalRecentRuns.innerHTML = `
          <div class="recent-run-empty">No runs logged yet—hit PLAY ESCAPE or DAILY SEED RUN to record your first breakout!</div>
        `;
      } else {
        this.journalRecentRuns.innerHTML = st.recentRunsLog
          .map(
            (r) => `
              <div class="recent-run-row">
                <div>
                  <strong class="${r.outcome === 'ESCAPED' ? 'outcome-win' : 'outcome-loss'}">${r.outcome} (${r.grade})</strong>
                  <span>· ${r.breedName} · ${r.stageLabel}${r.dailyCode ? ` [${r.dailyCode}]` : ''}</span>
                </div>
                <div class="tabular-nums"><strong>${r.score.toLocaleString('en-US')} pts</strong> · ${r.closeShaves} Shaves</div>
              </div>
            `,
          )
          .join('');
      }
    }

    this.journalModal.classList.remove('is-hidden');
  }

  presentEscapedOrCaughtEndModal(summary, evaluation) {
    const escaped = summary.escaped;
    const totalMetersCap = computeTotalCampaignLengthMeters();

    this.endModalFrame.setAttribute('data-outcome', escaped ? 'escaped' : 'caught');
    this.endStarsRow.textContent = evaluation.grade.stars;
    this.endHeadlineStamp.textContent = escaped ? 'ESCAPED!' : 'CAUGHT!';
    this.endSubtitleLine.textContent = escaped
      ? 'THE THANKSGIVING ROAST HAS BEEN DENIED — SANCTUARY WOODS REACHED!'
      : `CAPTURED BY FARMER BARNABY IN ${summary.stageTitle.toUpperCase()}!`;

    if (this.endRouteMapStrip) {
      this.endRouteMapStrip.innerHTML = this.buildEscapeRouteMapHtml(
        summary.actReached,
        escaped,
        summary.clearedActs,
      );
    }

    this.endGradeLetter.textContent = evaluation.grade.letter;
    this.endGradeTitle.textContent = evaluation.grade.title;
    this.endHighlightTag.textContent = escaped
      ? summary.isDailySeedRun
        ? `DAILY ${summary.dailySeedCode} CLEARED!`
        : '+3,800 FREEDOM WOODS BONUS!'
      : `CAUSE: ${summary.lastHitCause.toUpperCase()}`;

    if (this.endObjectivesChecklist) {
      const checklist = evaluateEndRunCampaignChecklist(summary);
      this.endObjectivesChecklist.innerHTML = checklist
        .map(
          (item) => `
            <div class="end-objective-row ${item.done ? 'is-done' : ''}">
              <span class="end-obj-badge">${item.done ? '✓' : '✕'}</span>
              <div class="end-obj-copy">
                <strong>${item.title}</strong>
                <span>${item.detail}</span>
              </div>
            </div>
          `,
        )
        .join('');
    }

    this.endStatScore.textContent = Math.round(summary.finalScore).toLocaleString('en-US');
    this.endStatScoreNote.textContent = `Personal Best: ${evaluation.bestScore.toLocaleString('en-US')}`;

    const clearedCount = Array.isArray(summary.clearedActs)
      ? summary.clearedActs.length
      : summary.actsCleared || 0;

    this.endStatDistance.textContent = `${Math.round(summary.distanceMeters)}m / ${totalMetersCap}m`;
    this.endStatStageReached.textContent = escaped
      ? clearedCount >= 4
        ? `All 4 Acts Cleared · ${summary.breedName}`
        : `${clearedCount} Act${clearedCount === 1 ? '' : 's'} Cleared · ${summary.breedName}`
      : `Stopped at Act ${summary.actReached}: ${summary.stageShortTitle}`;

    this.endStatDodges.textContent = `${summary.hazardsDodged} Dodged`;
    this.endStatGrazes.textContent = `${summary.closeCallGrazes} Close Shaves! · ${summary.farmerTrips} Gravy Trips`;

    this.endStatFeathers.textContent = `+${evaluation.cornEarned} 🌽 · +${evaluation.acornsEarned} 🌰`;
    this.endStatFeats.textContent =
      evaluation.newlyUnlockedFeats.length > 0
        ? `🏆 Feat: ${evaluation.newlyUnlockedFeats[0]}`
        : `Roost Bank: ${evaluation.cornBankedTotal} 🌽 · ${evaluation.acornsBankedTotal} 🌰`;

    if (this.btnPlayAgainLabel) {
      this.btnPlayAgainLabel.textContent = '↻ PLAY AGAIN / RESTART';
    }
  }
}
