import { createLibraryWorld } from './world3d.js';
import { createBookmarkGame } from './game3d.js';
import { createBookmarkForge, renderBookmarkMiniSVG } from './forge3d.js';
import { audio } from './audio.js';
import { FAMILIES, FAMILY_MAP, WILD_CONFIG, REALMS, TROPHIES, CREW } from './data.js';

const STORAGE_KEY = 'madeline_bookmarks_3d_v1';

const CREW_AVATAR_MAP = Object.fromEntries(CREW.map((c) => [c.id, c.image]));

function defaultProgress() {
  return {
    bestScore: 0,
    lifetimePoints: 0,
    activeRealm: 'twilight',
    customBookmarks: [],
    equippedBookmarkId: null,
    unlockedTrophies: [],
    totalCatches: 0,
    hexBusters: 0,
    maxStreak: 0,
    bossWins: 0,
    moonFlights: 0,
    petTaps: 0,
    recipesCast: 0,
    maxChapter: 1
  };
}

function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultProgress();
    const parsed = JSON.parse(raw);
    return Object.assign(defaultProgress(), parsed);
  } catch {
    return defaultProgress();
  }
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderTrophyIconSVG(iconName, unlocked) {
  const stroke = unlocked ? '#FFF9E8' : '#6A7B80';
  const fill = unlocked ? '#FFF9E8' : 'none';
  switch (iconName) {
    case 'moon':
      return `<svg viewBox="0 0 28 28" width="26" height="26" fill="none" aria-hidden="true">
        <path d="M18.8 18.2A8.2 8.2 0 1 1 11.4 6.2a6.4 6.4 0 0 0 7.4 12z" fill="${fill}" stroke="${stroke}" stroke-width="1.8" stroke-linejoin="round"/>
      </svg>`;
    case 'leaf':
      return `<svg viewBox="0 0 28 28" width="26" height="26" fill="none" aria-hidden="true">
        <path d="M14 4.5l2.2 4.6 4.7-1.4-2.1 4.5 4.2 2.2-5 1.8.8 4.2-4.8-2.4-4.8 2.4.8-4.2-5-1.8 4.2-2.2-2.1-4.5 4.7 1.4L14 4.5z" fill="${fill}" stroke="${stroke}" stroke-width="1.6" stroke-linejoin="round"/>
      </svg>`;
    case 'potion':
      return `<svg viewBox="0 0 28 28" width="26" height="26" fill="none" aria-hidden="true">
        <path d="M11 5.5h6v3.2l4.4 7a4.6 4.6 0 0 1-3.9 7.1h-7a4.6 4.6 0 0 1-3.9-7.1l4.4-7V5.5z" fill="${fill}" stroke="${stroke}" stroke-width="1.7" stroke-linejoin="round"/>
      </svg>`;
    case 'hat':
      return `<svg viewBox="0 0 28 28" width="26" height="26" fill="none" aria-hidden="true">
        <path d="M14 5l5.5 13h4.2c.6 0 .8.8.2 1.2-3 1.9-6.6 2.7-9.9 2.7s-6.9-.8-9.9-2.7c-.6-.4-.4-1.2.2-1.2h4.2L14 5z" fill="${fill}" stroke="${stroke}" stroke-width="1.6" stroke-linejoin="round"/>
      </svg>`;
    case 'heart':
      return `<svg viewBox="0 0 28 28" width="26" height="26" fill="none" aria-hidden="true">
        <path d="M14 22.8S5.2 17.3 5.2 11.7a4.9 4.9 0 0 1 8.8-3 4.9 4.9 0 0 1 8.8 3c0 5.6-8.8 11.1-8.8 11.1z" fill="${fill}" stroke="${stroke}" stroke-width="1.7" stroke-linejoin="round"/>
      </svg>`;
    case 'star':
    default:
      return `<svg viewBox="0 0 28 28" width="26" height="26" fill="none" aria-hidden="true">
        <path d="M14 4.6l2.8 5.9 6.5.8-4.8 4.4 1.3 6.4L14 18.9l-5.8 3.2 1.3-6.4-4.8-4.4 6.5-.8L14 4.6z" fill="${fill}" stroke="${stroke}" stroke-width="1.6" stroke-linejoin="round"/>
      </svg>`;
  }
}

document.addEventListener('DOMContentLoaded', () => {
  let progress = loadProgress();
  let currentView = 'play';
  let currentMode = 'quest';
  let hasStarted = false;
  let previewingRealmId = null;
  let lastUnlockNote = '';
  let toastTimer = null;
  let bubbleTimer = null;
  const crewQuoteIdx = {};

  // DOM refs
  const els = {
    worldCanvas: document.getElementById('world-canvas'),
    webglFallback: document.getElementById('webgl-fallback'),
    brandHomeBtn: document.getElementById('brand-home-btn'),
    viewTabs: Array.from(document.querySelectorAll('.view-tab')),
    soundToggle: document.getElementById('sound-toggle'),

    welcomeOverlay: document.getElementById('welcome-overlay'),
    startPlayBtn: document.getElementById('start-play-btn'),

    hudChapterWrap: document.getElementById('hud-chapter-wrap'),
    hudChapterLabel: document.getElementById('hud-chapter-label'),
    hudChapter: document.getElementById('hud-chapter'),
    hudChapterDivider: document.getElementById('hud-chapter-divider'),
    hudLanterns: document.getElementById('hud-lanterns'),
    hudLanternsDivider: document.getElementById('hud-lanterns-divider'),
    hudScore: document.getElementById('hud-score'),
    hudBest: document.getElementById('hud-best'),
    hudStreak: document.getElementById('hud-streak'),
    hudStreakStat: document.getElementById('hud-streak-stat'),
    hudTimerWrap: document.getElementById('hud-timer-wrap'),
    hudTimerDivider: document.getElementById('hud-timer-divider'),
    hudTimer: document.getElementById('hud-timer'),
    recipePill: document.getElementById('recipe-pill'),
    recipeSteps: document.getElementById('recipe-steps'),
    recipeReward: document.getElementById('recipe-reward'),
    moonMeter: document.getElementById('moon-meter'),
    moonLabel: document.getElementById('moon-label'),
    moonCount: document.getElementById('moon-count'),
    moonProgressbar: document.getElementById('moon-progressbar'),
    moonFill: document.getElementById('moon-fill'),
    paceQuest: document.getElementById('pace-quest'),
    paceCozy: document.getElementById('pace-cozy'),
    paceRush: document.getElementById('pace-rush'),
    newRoundBtn: document.getElementById('new-round-btn'),

    companionBubble: document.getElementById('companion-bubble'),
    companionAvatar: document.getElementById('companion-avatar'),
    companionText: document.getElementById('companion-text'),

    ribbonFamilyGroup: document.getElementById('ribbon-family-group'),
    ribbonCustomBtn: document.getElementById('ribbon-custom-btn'),
    ribbonCustomSwatch: document.getElementById('ribbon-custom-swatch'),
    ribbonCustomLabel: document.getElementById('ribbon-custom-label'),
    ribbonCustomSpools: document.getElementById('ribbon-custom-spools'),
    ribbonWildBtn: document.getElementById('ribbon-wild-btn'),
    ribbonWildSwatch: document.getElementById('ribbon-wild-swatch'),
    wildChargeBadge: document.getElementById('wild-charge-badge'),

    roundOverlay: document.getElementById('round-overlay'),
    roundOverTitle: document.getElementById('round-over-title'),
    roundOverSubtitle: document.getElementById('round-over-subtitle'),
    roundOverScore: document.getElementById('round-over-score'),
    roundOverMidLabel: document.getElementById('round-over-mid-label'),
    roundOverMid: document.getElementById('round-over-mid'),
    roundOverRightLabel: document.getElementById('round-over-right-label'),
    roundOverRight: document.getElementById('round-over-right'),
    roundOverUnlock: document.getElementById('round-over-unlock'),
    replayRushBtn: document.getElementById('replay-rush-btn'),
    switchCozyBtn: document.getElementById('switch-cozy-btn'),

    forgePanel: document.getElementById('forge-panel'),
    forgeCanvas: document.getElementById('forge-canvas'),
    closeForgeBtn: document.getElementById('close-forge-btn'),

    realmsPanel: document.getElementById('realms-panel'),
    closeRealmsBtn: document.getElementById('close-realms-btn'),
    lifetimePoints: document.getElementById('lifetime-points'),
    realmActiveHint: document.getElementById('realm-active-hint'),
    realmsGrid: document.getElementById('realms-grid'),
    trophyCountLabel: document.getElementById('trophy-count-label'),
    trophiesGrid: document.getElementById('trophies-grid'),
    crewGrid: document.getElementById('crew-grid'),

    resetBtn: document.getElementById('reset-progress-btn'),
    resetConfirm: document.getElementById('reset-confirm'),
    resetYes: document.getElementById('reset-confirm-yes'),
    resetNo: document.getElementById('reset-confirm-no'),

    achievementToast: document.getElementById('achievement-toast')
  };

  function saveProgress() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Ignore private browsing storage quota errors
    }
  }

  function showToast(message) {
    if (!els.achievementToast) return;
    els.achievementToast.textContent = message;
    els.achievementToast.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      els.achievementToast.hidden = true;
    }, 3400);
  }

  function showCompanionBubble(who, text) {
    if (!els.companionBubble || !text) return;
    const avatarSrc = CREW_AVATAR_MAP[who] || CREW_AVATAR_MAP.pip || './assets/cauldron-pip.jpg';
    els.companionAvatar.src = avatarSrc;
    const friend = CREW.find((c) => c.id === who);
    els.companionAvatar.alt = friend ? `${friend.name} the ${friend.role}` : 'Library friend';
    els.companionText.textContent = text;
    els.companionBubble.hidden = false;
    if (bubbleTimer) clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => {
      els.companionBubble.hidden = true;
    }, 4600);
  }

  function getEquippedBookmark() {
    if (!progress.equippedBookmarkId) return null;
    return progress.customBookmarks.find((b) => b.id === progress.equippedBookmarkId) || null;
  }

  // Initialize 3D Library World
  let world = null;
  try {
    world = createLibraryWorld(els.worldCanvas);
  } catch (err) {
    console.error('Failed to start 3D library world:', err);
    if (els.webglFallback) els.webglFallback.hidden = false;
    return;
  }

  // Restore saved realm if still unlocked
  const savedRealmMeta = REALMS.find((r) => r.id === progress.activeRealm);
  if (savedRealmMeta && progress.lifetimePoints >= savedRealmMeta.unlockAt) {
    world.setRealm?.(progress.activeRealm);
  } else {
    progress.activeRealm = 'twilight';
    world.setRealm?.('twilight');
  }

  function spoolPipsMarkup(count = 3, max = 3) {
    let html = '';
    for (let i = 0; i < max; i += 1) {
      html += `<span class="spool-pip ${i < count ? 'is-filled' : ''}"></span>`;
    }
    return html;
  }

  function renderRecipeSteps(recipe, chapter) {
    if (!els.recipeSteps || !recipe || !Array.isArray(recipe.steps)) return;
    els.recipeSteps.innerHTML = recipe.steps
      .map((famId, idx) => {
        const fam = FAMILY_MAP[famId] || FAMILIES[0];
        const done = idx < recipe.index;
        const next = idx === recipe.index;
        const sep = idx < recipe.steps.length - 1 ? '<span class="recipe-arrow" aria-hidden="true">&#8250;</span>' : '';
        return `<span class="recipe-step ${done ? 'is-done' : ''} ${next ? 'is-next' : ''}" style="--step-color:${fam.color};--step-glow:${fam.glow};" title="${escapeHtml(fam.name)}">${done ? '&#10003;' : escapeHtml(fam.short)}</span>${sep}`;
      })
      .join('');
    if (els.recipeReward) {
      els.recipeReward.textContent = chapter >= 2 ? '+150' : '+120';
    }
  }

  // Build tactile Ribbon Dock buttons
  function buildRibbonDock() {
    if (els.ribbonFamilyGroup) {
      els.ribbonFamilyGroup.innerHTML = FAMILIES.map(
        (fam, idx) => `<button
          type="button"
          class="ribbon-btn"
          data-ribbon="${fam.id}"
          aria-pressed="false"
          style="--ribbon-glow:${fam.glow || fam.color};"
          title="${fam.name} (Key ${idx + 1})"
        >
          <span class="ribbon-key-hint" aria-hidden="true">${idx + 1}</span>
          <span class="ribbon-swatch-wrap">${renderBookmarkMiniSVG(fam)}</span>
          <span class="ribbon-btn-label">${escapeHtml(fam.short || fam.name)}</span>
          <span class="spool-pips" data-spool-for="${fam.id}" aria-hidden="true">${spoolPipsMarkup(3, 3)}</span>
        </button>`
      ).join('');
    }
    if (els.ribbonWildSwatch) {
      els.ribbonWildSwatch.innerHTML = renderBookmarkMiniSVG(WILD_CONFIG);
    }
  }

  function syncCustomRibbonButton() {
    const equipped = getEquippedBookmark();
    if (!els.ribbonCustomBtn) return;
    if (equipped) {
      els.ribbonCustomBtn.hidden = false;
      els.ribbonCustomBtn.style.setProperty('--ribbon-glow', equipped.glow || equipped.color);
      els.ribbonCustomSwatch.innerHTML = renderBookmarkMiniSVG(equipped);
      els.ribbonCustomLabel.textContent = equipped.name || 'My Bookmark';
      if (els.ribbonCustomSpools) {
        els.ribbonCustomSpools.innerHTML = spoolPipsMarkup(3, 3);
      }
    } else {
      els.ribbonCustomBtn.hidden = true;
    }
  }

  function updateHud(state) {
    if (!state) return;
    const modeName = state.mode || 'quest';
    const isQuest = modeName === 'quest';
    const isRush = modeName === 'rush';
    const isCozy = modeName === 'cozy';

    if (els.hudScore) els.hudScore.textContent = String(state.score ?? 0);
    if (els.hudBest) els.hudBest.textContent = String(Math.max(progress.bestScore, state.score ?? 0));
    if (els.hudStreak) els.hudStreak.textContent = String(state.streak ?? 0);
    if (els.hudStreakStat) els.hudStreakStat.classList.toggle('is-hot', (state.streak ?? 0) >= 3);

    // Chapter progress & Enchanted Lanterns (Quest mode)
    if (els.hudChapterWrap) els.hudChapterWrap.hidden = !isQuest;
    if (els.hudChapterDivider) els.hudChapterDivider.hidden = !isQuest;
    if (els.hudLanterns) els.hudLanterns.hidden = !isQuest;
    if (els.hudLanternsDivider) els.hudLanternsDivider.hidden = !isQuest;

    if (isQuest) {
      if (els.hudChapterLabel) els.hudChapterLabel.textContent = `Ch. ${state.chapter || 1}`;
      if (els.hudChapter) {
        els.hudChapter.textContent = state.bossActive
          ? `Boss!`
          : `${state.chapterCatches ?? 0}/${state.chapterGoal ?? 6}`;
      }
      if (els.hudLanterns) {
        const litCount = state.lanterns ?? 3;
        els.hudLanterns.querySelectorAll('.lantern-icon').forEach((icon, i) => {
          const lit = i < litCount;
          icon.classList.toggle('is-lit', lit);
          icon.classList.toggle('is-lost', !lit);
        });
        els.hudLanterns.setAttribute('aria-label', `${litCount} of ${state.maxLanterns || 3} Enchanted Lanterns lit`);
      }
    }

    // Rush timer
    if (els.hudTimerWrap) els.hudTimerWrap.hidden = !isRush;
    if (els.hudTimerDivider) els.hudTimerDivider.hidden = !isRush;
    if (isRush && els.hudTimer) {
      const secs = Math.max(0, state.timeLeft ?? 0);
      els.hudTimer.textContent = `${secs}s`;
      els.hudTimerWrap.classList.toggle('is-urgent', secs <= 10);
    }

    // Barnaby's 3-Step Spell Recipe pill
    if (state.recipe) {
      renderRecipeSteps(state.recipe, state.chapter || 1);
    }

    // Moonlight Flight meter
    const maxMoon = state.moonlightMax || 10;
    const charge = Math.min(maxMoon, state.moonlightCharge ?? 0);
    const fever = Boolean(state.moonlightActive);
    if (els.moonMeter) els.moonMeter.classList.toggle('is-fever', fever);
    if (els.moonLabel) els.moonLabel.textContent = fever ? 'Fever 2x!' : 'Moonlight';
    if (els.moonCount) {
      els.moonCount.textContent = fever
        ? `${Math.ceil(state.moonlightRemaining || 0)}s`
        : `${charge} / ${maxMoon}`;
    }
    if (els.moonFill) {
      els.moonFill.style.width = fever ? '100%' : `${Math.round((charge / maxMoon) * 100)}%`;
    }
    if (els.moonProgressbar) {
      els.moonProgressbar.setAttribute('aria-valuemax', String(maxMoon));
      els.moonProgressbar.setAttribute('aria-valuenow', String(fever ? maxMoon : charge));
    }

    // Mode switcher buttons (Quest / 60s Rush / Cozy)
    if (els.paceQuest) {
      els.paceQuest.classList.toggle('is-active', isQuest);
      els.paceQuest.setAttribute('aria-checked', String(isQuest));
    }
    if (els.paceRush) {
      els.paceRush.classList.toggle('is-active', isRush);
      els.paceRush.setAttribute('aria-checked', String(isRush));
    }
    if (els.paceCozy) {
      els.paceCozy.classList.toggle('is-active', isCozy);
      els.paceCozy.setAttribute('aria-checked', String(isCozy));
    }

    // Active ribbon highlight & Silk Spool ammo pips
    const activeId = state.activeRibbonId || 'maple';
    const spools = state.spools || {};
    const maxSpool = state.maxSpool || 3;
    document.querySelectorAll('.ribbon-btn').forEach((btn) => {
      const rid = btn.dataset.ribbon;
      const isAct = rid === activeId;
      btn.classList.toggle('is-active', isAct);
      btn.setAttribute('aria-pressed', String(isAct));

      if (rid && rid !== 'wild') {
        const count = spools[rid] ?? maxSpool;
        btn.classList.toggle('is-empty-spool', count <= 0);
        const pipHost = rid === 'custom'
          ? els.ribbonCustomSpools
          : btn.querySelector(`[data-spool-for="${rid}"]`);
        if (pipHost) {
          pipHost.innerHTML = spoolPipsMarkup(count, maxSpool);
        }
      }
    });

    // Wild Star button glow & charge badge
    const wildCount = state.wildCharges ?? 0;
    if (els.wildChargeBadge) els.wildChargeBadge.textContent = String(wildCount);
    if (els.ribbonWildBtn) {
      els.ribbonWildBtn.classList.toggle('has-charge', wildCount > 0);
    }
  }

  function unlockTrophy(trophyId) {
    if (progress.unlockedTrophies.includes(trophyId)) return false;
    progress.unlockedTrophies.push(trophyId);
    const meta = TROPHIES.find((t) => t.id === trophyId);
    if (meta) {
      lastUnlockNote = `Trophy Unlocked: ${meta.name}!`;
      audio.playUnlock();
      showToast(`Trophy Unlocked: ${meta.name}!`);
    }
    return true;
  }

  function checkRealmUnlocks(prevLifetime, nextLifetime) {
    for (const realm of REALMS) {
      if (realm.unlockAt > 0 && prevLifetime < realm.unlockAt && nextLifetime >= realm.unlockAt) {
        const label = realm.name || realm.title;
        lastUnlockNote = `New 3D Realm Unlocked: ${label}!`;
        audio.playUnlock();
        showToast(`New 3D Realm Unlocked: ${label}! Visit Realms & Crew.`);
      }
    }
  }

  function evaluateUnlocks() {
    let changed = false;
    if (progress.totalCatches >= 1) changed = unlockTrophy('first_catch') || changed;
    if (progress.hexBusters >= 3) changed = unlockTrophy('hex_buster') || changed;
    if (progress.maxStreak >= 5) changed = unlockTrophy('streak_wizard') || changed;
    if (progress.bossWins >= 1) changed = unlockTrophy('boss_tamer') || changed;
    if (progress.moonFlights >= 1) changed = unlockTrophy('moon_flyer') || changed;
    if (progress.petTaps >= 3) changed = unlockTrophy('pet_friend') || changed;
    if (progress.customBookmarks.length >= 1) changed = unlockTrophy('forge_artist') || changed;
    if (progress.lifetimePoints >= 500) changed = unlockTrophy('grand_witch') || changed;

    if (changed) {
      saveProgress();
      renderRealmsAndTrophies();
    }
  }

  // Initialize 3D Bookmark Game
  const game = createBookmarkGame(world, {
    onHudChange(state) {
      updateHud(state);
    },
    onScore(delta, roundScore, meta = {}) {
      const prevLifetime = progress.lifetimePoints;
      progress.lifetimePoints += Math.max(0, delta || 0);
      if (roundScore > progress.bestScore) {
        progress.bestScore = roundScore;
      }
      if (meta && typeof meta.streak === 'number' && meta.streak > progress.maxStreak) {
        progress.maxStreak = meta.streak;
      }
      if (meta && typeof meta.chapter === 'number' && meta.chapter > progress.maxChapter) {
        progress.maxChapter = meta.chapter;
      }
      if (meta && typeof meta.recipesCast === 'number' && meta.recipesCast > progress.recipesCast) {
        progress.recipesCast = meta.recipesCast;
      }
      checkRealmUnlocks(prevLifetime, progress.lifetimePoints);
      saveProgress();
      evaluateUnlocks();
      if (els.lifetimePoints) els.lifetimePoints.textContent = String(progress.lifetimePoints);
    },
    onEvent(type, payload = {}) {
      if (type === 'catch') {
        progress.totalCatches += 1;
        if (payload && typeof payload.streak === 'number' && payload.streak > progress.maxStreak) {
          progress.maxStreak = payload.streak;
        }
      } else if (type === 'hex_calmed') {
        progress.hexBusters += 1;
      } else if (type === 'boss_tamed') {
        progress.bossWins += 1;
      } else if (type === 'moonlight_start') {
        progress.moonFlights += 1;
      } else if (type === 'pet_tap') {
        progress.petTaps += 1;
      } else if (type === 'recipe_complete') {
        progress.recipesCast = (progress.recipesCast || 0) + 1;
      }
      saveProgress();
      evaluateUnlocks();
    },
    onCompanionTip(who, text) {
      showCompanionBubble(who, text);
    },
    onRoundEnd(summary = {}) {
      const isGameOver = summary.reason === 'gameover';
      if (els.roundOverTitle) {
        els.roundOverTitle.textContent = isGameOver
          ? 'The Hexes Got Too Rowdy!'
          : '60s Rush Complete!';
      }
      if (els.roundOverSubtitle) {
        els.roundOverSubtitle.textContent = isGameOver
          ? 'All 3 Enchanted Lanterns blinked out. Ready to rematch?'
          : 'You calmed a whirlwind of silly flying spellbooks!';
      }
      if (els.roundOverScore) els.roundOverScore.textContent = String(summary.score ?? 0);
      if (isGameOver) {
        if (els.roundOverMidLabel) els.roundOverMidLabel.textContent = 'Chapter';
        if (els.roundOverMid) els.roundOverMid.textContent = String(summary.chapter ?? 1);
        if (els.roundOverRightLabel) els.roundOverRightLabel.textContent = 'Recipes';
        if (els.roundOverRight) els.roundOverRight.textContent = String(summary.recipesCast ?? 0);
        if (els.replayRushBtn) els.replayRushBtn.textContent = 'Try Quest Again!';
      } else {
        if (els.roundOverMidLabel) els.roundOverMidLabel.textContent = 'Best Streak';
        if (els.roundOverMid) els.roundOverMid.textContent = String(summary.maxStreak ?? 0);
        if (els.roundOverRightLabel) els.roundOverRightLabel.textContent = 'Total Stars';
        if (els.roundOverRight) els.roundOverRight.textContent = String(progress.lifetimePoints);
        if (els.replayRushBtn) els.replayRushBtn.textContent = 'Play Rush Again!';
      }
      if (els.roundOverUnlock) {
        if (lastUnlockNote) {
          els.roundOverUnlock.textContent = lastUnlockNote;
          els.roundOverUnlock.hidden = false;
          lastUnlockNote = '';
        } else {
          els.roundOverUnlock.hidden = true;
        }
      }
      if (els.roundOverlay) els.roundOverlay.hidden = false;
    }
  });

  // Initialize 3D Bookmark Forge
  const forge = createBookmarkForge(els.forgeCanvas, {
    onEquip(newBm) {
      progress.customBookmarks.unshift(newBm);
      if (progress.customBookmarks.length > 8) {
        progress.customBookmarks = progress.customBookmarks.slice(0, 8);
      }
      progress.equippedBookmarkId = newBm.id;
      saveProgress();
      syncCustomRibbonButton();
      game.setEquippedCustom(newBm);
      forge.renderSavedList(progress.customBookmarks, progress.equippedBookmarkId);
      evaluateUnlocks();
      showToast(`"${newBm.name}" equipped in your 3D Ribbon Dock!`);
    },
    onSelectSaved(bm) {
      progress.equippedBookmarkId = bm.id;
      saveProgress();
      syncCustomRibbonButton();
      game.setEquippedCustom(bm);
      forge.renderSavedList(progress.customBookmarks, progress.equippedBookmarkId);
      showToast(`Switched custom bookmark to "${bm.name}"!`);
    },
    onRemove(id) {
      progress.customBookmarks = progress.customBookmarks.filter((b) => b.id !== id);
      if (progress.equippedBookmarkId === id) {
        const nextBm = progress.customBookmarks[0] || null;
        progress.equippedBookmarkId = nextBm ? nextBm.id : null;
        game.setEquippedCustom(nextBm);
      }
      saveProgress();
      syncCustomRibbonButton();
      forge.renderSavedList(progress.customBookmarks, progress.equippedBookmarkId);
      showToast('Custom bookmark removed.');
    }
  });

  // Restore previously equipped custom bookmark if present
  buildRibbonDock();
  const initialEquipped = getEquippedBookmark();
  if (initialEquipped) {
    game.setEquippedCustom(initialEquipped);
    forge.loadConfig(initialEquipped);
  }
  syncCustomRibbonButton();
  forge.renderSavedList(progress.customBookmarks, progress.equippedBookmarkId);

  // Wire Ribbon Dock clicks
  document.getElementById('ribbon-dock')?.addEventListener('click', (e) => {
    const btn = e.target.closest('.ribbon-btn');
    if (!btn) return;
    const ribbonId = btn.dataset.ribbon;
    if (ribbonId === 'wild') {
      const ok = game.setActiveRibbon('wild');
      if (!ok) {
        audio.playBoop();
        showCompanionBubble('pip', 'Match 4 books to fill my cauldron ring, complete a Spell Recipe, or hit a 5 streak for a Wild Star!');
      }
      return;
    }
    game.setActiveRibbon(ribbonId);
  });

  // Realms, Trophies & Crew rendering
  function renderRealmsAndTrophies() {
    if (els.lifetimePoints) els.lifetimePoints.textContent = String(progress.lifetimePoints);

    if (els.realmsGrid) {
      els.realmsGrid.innerHTML = REALMS.map((realm) => {
        const title = realm.name || realm.title;
        const unlocked = progress.lifetimePoints >= realm.unlockAt;
        const isActive = progress.activeRealm === realm.id;
        const needed = Math.max(0, realm.unlockAt - progress.lifetimePoints);
        const pct = realm.unlockAt > 0 ? Math.min(100, Math.round((progress.lifetimePoints / realm.unlockAt) * 100)) : 100;

        return `<article class="realm-card ${unlocked ? 'is-unlocked' : 'is-locked'} ${isActive ? 'is-active' : ''}" data-realm-id="${realm.id}">
          <div class="realm-img-wrap">
            <img src="${realm.image}" alt="${escapeHtml(realm.alt)}" class="realm-img" />
            <span class="realm-badge">${isActive ? 'Active 3D' : unlocked ? 'Unlocked' : `${realm.unlockAt} pts`}</span>
          </div>
          <div class="realm-body">
            <h4 class="realm-title">${escapeHtml(title)}</h4>
            <p class="realm-desc">${escapeHtml(realm.desc)}</p>
            <div class="realm-footer-row">
              ${
                unlocked
                  ? `<span class="realm-status-text">${isActive ? 'Currently glowing live!' : 'Ready to explore'}</span>
                     <button type="button" class="realm-action-btn" data-select-realm="${realm.id}">${isActive ? 'Active' : 'Enter Realm'}</button>`
                  : `<div class="realm-progress-wrap">
                       <span class="realm-status-text">${needed} more pts to unlock</span>
                       <div class="realm-progress-track"><div class="realm-progress-fill" style="width:${pct}%;"></div></div>
                     </div>
                     <button type="button" class="realm-action-btn is-preview" data-preview-realm="${realm.id}">Peek 3D</button>`
              }
            </div>
          </div>
        </article>`;
      }).join('');

      els.realmsGrid.querySelectorAll('.realm-card.is-unlocked').forEach((card) => {
        card.addEventListener('click', (e) => {
          if (e.target.closest('[data-preview-realm]')) return;
          const id = card.dataset.realmId;
          activateRealm(id);
        });
      });

      els.realmsGrid.querySelectorAll('[data-preview-realm]').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const id = btn.dataset.previewRealm;
          const realm = REALMS.find((r) => r.id === id);
          if (!realm) return;
          previewingRealmId = id;
          world.setRealm?.(id);
          audio.playSelect();
          const needed = Math.max(0, realm.unlockAt - progress.lifetimePoints);
          showToast(`Peeking at ${realm.name || realm.title}! Earn ${needed} more pts to keep it.`);
        });
      });
    }

    if (els.trophiesGrid) {
      const unlockedCount = progress.unlockedTrophies.length;
      if (els.trophyCountLabel) {
        els.trophyCountLabel.textContent = `${unlockedCount} / ${TROPHIES.length} Unlocked`;
      }
      els.trophiesGrid.innerHTML = TROPHIES.map((tr) => {
        const unlocked = progress.unlockedTrophies.includes(tr.id);
        return `<div class="trophy-card ${unlocked ? 'is-unlocked' : ''}">
          <div class="trophy-badge-art" style="--trophy-color:${tr.color};">
            ${renderTrophyIconSVG(tr.icon, unlocked)}
          </div>
          <h4 class="trophy-name">${escapeHtml(tr.name)}</h4>
          <p class="trophy-goal">${unlocked ? 'Collected!' : escapeHtml(tr.goal)}</p>
        </div>`;
      }).join('');
    }
  }

  function activateRealm(realmId) {
    const realm = REALMS.find((r) => r.id === realmId);
    if (!realm || progress.lifetimePoints < realm.unlockAt) return;
    previewingRealmId = null;
    progress.activeRealm = realmId;
    saveProgress();
    world.setRealm?.(realmId);
    audio.playUnlock();
    renderRealmsAndTrophies();
    showToast(`Transformed 3D library into ${realm.name || realm.title}!`);
  }

  function renderCrew() {
    if (!els.crewGrid) return;
    els.crewGrid.innerHTML = CREW.map(
      (member) => `<button type="button" class="crew-card" data-crew-id="${member.id}">
        <div class="crew-portrait-wrap">
          <img src="${member.image}" alt="${escapeHtml(member.alt)}" class="crew-portrait" />
        </div>
        <h4 class="crew-name">${escapeHtml(member.name)}</h4>
        <span class="crew-role">${escapeHtml(member.role)}</span>
        <p class="crew-quote" id="crew-quote-${member.id}">${escapeHtml(member.quotes[0])}</p>
      </button>`
    ).join('');

    els.crewGrid.querySelectorAll('.crew-card').forEach((card) => {
      card.addEventListener('click', () => {
        const id = card.dataset.crewId;
        const member = CREW.find((m) => m.id === id);
        if (!member) return;
        const nextIdx = ((crewQuoteIdx[id] || 0) + 1) % member.quotes.length;
        crewQuoteIdx[id] = nextIdx;
        const qEl = document.getElementById(`crew-quote-${id}`);
        if (qEl) qEl.textContent = member.quotes[nextIdx];
        card.classList.add('is-talking');
        if (id === 'pip') audio.playPip();
        else if (id === 'clover') audio.playClover();
        else audio.playSelect();
        setTimeout(() => card.classList.remove('is-talking'), 340);
      });
    });
  }

  // View Switcher (Play 3D / 3D Forge / Realms & Crew)
  function switchView(nextView) {
    if (currentView === nextView) return;

    // Restore permanent realm if user was peeking a locked realm
    if (previewingRealmId && nextView !== 'realms') {
      world.setRealm?.(progress.activeRealm);
      previewingRealmId = null;
    }

    currentView = nextView;

    els.viewTabs.forEach((tab) => {
      const active = tab.dataset.view === nextView;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
    });

    const isForge = nextView === 'forge';
    const isRealms = nextView === 'realms';
    const isModal = isForge || isRealms;

    if (els.forgePanel) els.forgePanel.hidden = !isForge;
    if (els.realmsPanel) els.realmsPanel.hidden = !isRealms;
    document.body.classList.toggle('is-modal-open', isModal);

    if (isModal) {
      if (els.welcomeOverlay) els.welcomeOverlay.hidden = true;
      if (els.roundOverlay) els.roundOverlay.hidden = true;
      game.pause();
      audio.playSelect();
      if (isForge) {
        requestAnimationFrame(() => forge.resize());
      } else if (isRealms) {
        renderRealmsAndTrophies();
      }
    } else {
      if (!hasStarted) {
        if (els.welcomeOverlay) els.welcomeOverlay.hidden = false;
      } else {
        game.resume();
      }
    }
  }

  els.viewTabs.forEach((tab) => {
    tab.addEventListener('click', () => switchView(tab.dataset.view));
  });

  els.brandHomeBtn?.addEventListener('click', () => switchView('play'));
  els.closeForgeBtn?.addEventListener('click', () => switchView('play'));
  els.closeRealmsBtn?.addEventListener('click', () => switchView('play'));

  // Backdrop click closes modal cleanly
  els.forgePanel?.addEventListener('click', (e) => {
    if (e.target === els.forgePanel) switchView('play');
  });
  els.realmsPanel?.addEventListener('click', (e) => {
    if (e.target === els.realmsPanel) switchView('play');
  });

  // Sound toggle
  els.soundToggle?.addEventListener('click', () => {
    const next = !audio.isEnabled();
    audio.setEnabled(next);
    els.soundToggle.setAttribute('aria-pressed', String(next));
    showToast(next ? 'Magic sound effects turned on!' : 'Sound effects muted.');
  });

  // Start Game from Welcome Overlay
  els.startPlayBtn?.addEventListener('click', () => {
    hasStarted = true;
    document.body.classList.remove('is-welcome');
    if (els.welcomeOverlay) els.welcomeOverlay.hidden = true;
    if (els.roundOverlay) els.roundOverlay.hidden = true;
    audio.playUnlock();
    game.start(currentMode);
  });

  // Mode Switcher & New Round
  function selectMode(mode) {
    currentMode = mode === 'rush' || mode === 'cozy' ? mode : 'quest';
    if (els.roundOverlay) els.roundOverlay.hidden = true;
    audio.playSelect();
    if (hasStarted) {
      game.start(currentMode);
    } else {
      updateHud({ ...game.getState(), mode: currentMode });
    }
  }

  els.paceQuest?.addEventListener('click', () => selectMode('quest'));
  els.paceCozy?.addEventListener('click', () => selectMode('cozy'));
  els.paceRush?.addEventListener('click', () => selectMode('rush'));
  els.newRoundBtn?.addEventListener('click', () => {
    if (els.roundOverlay) els.roundOverlay.hidden = true;
    audio.playSelect();
    if (!hasStarted) {
      hasStarted = true;
      document.body.classList.remove('is-welcome');
      if (els.welcomeOverlay) els.welcomeOverlay.hidden = true;
    }
    game.start(currentMode);
  });

  els.replayRushBtn?.addEventListener('click', () => {
    if (els.roundOverlay) els.roundOverlay.hidden = true;
    audio.playUnlock();
    game.start(currentMode === 'rush' ? 'rush' : 'quest');
  });

  els.switchCozyBtn?.addEventListener('click', () => {
    if (els.roundOverlay) els.roundOverlay.hidden = true;
    currentMode = 'cozy';
    audio.playSelect();
    game.start('cozy');
  });

  // Reset Progress with Inline Confirmation
  els.resetBtn?.addEventListener('click', () => {
    els.resetBtn.hidden = true;
    if (els.resetConfirm) els.resetConfirm.hidden = false;
  });
  els.resetNo?.addEventListener('click', () => {
    if (els.resetConfirm) els.resetConfirm.hidden = true;
    if (els.resetBtn) els.resetBtn.hidden = false;
  });
  els.resetYes?.addEventListener('click', () => {
    progress = defaultProgress();
    previewingRealmId = null;
    lastUnlockNote = '';
    saveProgress();
    world.setRealm?.('twilight');
    game.setEquippedCustom(null);
    syncCustomRibbonButton();
    forge.renderSavedList(progress.customBookmarks, null);
    renderRealmsAndTrophies();
    updateHud(game.getState());
    if (els.resetConfirm) els.resetConfirm.hidden = true;
    if (els.resetBtn) els.resetBtn.hidden = false;
    audio.playBoop();
    showToast('Saved progress cleared for a brand new adventure!');
  });

  // Pointer & Touch events on full-viewport 3D canvas
  els.worldCanvas.addEventListener('pointerdown', (e) => {
    if (currentView !== 'play') return;
    if (els.worldCanvas.setPointerCapture) {
      try {
        els.worldCanvas.setPointerCapture(e.pointerId);
      } catch {
        // ignore synthetic events
      }
    }
    game.handlePointerDown(e);
  });

  window.addEventListener('pointermove', (e) => {
    const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
    const ny = -(e.clientY / Math.max(1, window.innerHeight)) * 2 + 1;
    world.setPointerNDC?.(nx, ny);
    if (currentView === 'play') {
      game.handlePointerMove(e);
    }
  });

  window.addEventListener('pointerup', (e) => {
    if (currentView === 'play') {
      game.handlePointerUp(e);
    }
  });

  window.addEventListener('pointercancel', (e) => {
    if (currentView === 'play') {
      game.handlePointerUp(e);
    }
  });

  // Keyboard shortcuts
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && currentView !== 'play') {
      switchView('play');
      return;
    }
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (currentView === 'play' && hasStarted) {
      game.handleKeyDown(e);
    }
  });

  // Resize handler
  window.addEventListener('resize', () => {
    world.resize?.();
    if (currentView === 'forge') {
      forge.resize();
    }
  });

  // Initial UI render
  renderRealmsAndTrophies();
  renderCrew();
  updateHud(game.getState());

  // Single unified requestAnimationFrame loop
  let lastTime = performance.now();
  function animate(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    const t = now / 1000;

    game.update(dt, t);
    world.update(dt, t);

    if (currentView === 'forge') {
      forge.update(dt, t);
    }

    requestAnimationFrame(animate);
  }
  requestAnimationFrame(animate);
});
