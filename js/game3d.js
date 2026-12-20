import * as THREE from '../vendor/three.module.js';
import { createBookmark3D, createSpellbook3D, createMatchHalo3D } from './models3d.js';
import { FAMILIES, FAMILY_MAP, WILD_CONFIG } from './data.js';
import { audio } from './audio.js';

const MOONLIGHT_MAX = 10;
const MOONLIGHT_DURATION = 7.5;
const RUSH_DURATION = 60.0;
const MAX_LANTERNS = 3;
const MAX_SPOOL = 3;
const SPOOL_RECHARGE_SEC = 1.75;
const PIP_BREW_MAX = 4;
const CLOVER_COOLDOWN = 12.0;
const CLOVER_INITIAL_COOLDOWN = 3.5;
const CLOVER_FREEZE_DURATION = 4.0;
const MAX_WILD_CHARGES = 3;
const AIM_DOT_COUNT = 14;
const BOSS_HEX_TIME = 10.5;
const RECIPE_HEX_COOL = 4.0;
const WRONG_COLOR_HEX_AGITATE = 1.8;

const DEFAULT_DESK_ANCHOR = new THREE.Vector3(0, -1.65, 4.6);

const SUPER_TIPS = [
  { who: 'madeline', text: 'Clean color match! Your streak multiplier is climbing!' },
  { who: 'barnaby', text: 'Splendid! Check the Spell Recipe above for +120 and a relit Lantern!' },
  { who: 'pip', text: 'Blub blub! Every match charges my cauldron closer to a Wild Star!' },
  { who: 'clover', text: 'Purr-fect! Try Drag-Slingshot to refund a Silk Spool on hit!' }
];

const CHARM_FAMILY = {
  leaf: 'maple',
  moon: 'moon',
  star: 'sprout',
  potion: 'potion'
};

function hexToRgb(hex) {
  const clean = String(hex || '').replace('#', '');
  if (clean.length !== 6) return null;
  const num = parseInt(clean, 16);
  if (Number.isNaN(num)) return null;
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function closestFamilyByColor(hex) {
  const rgb = hexToRgb(hex);
  if (!rgb) return FAMILIES[0];
  let best = FAMILIES[0];
  let bestDist = Infinity;
  FAMILIES.forEach((f) => {
    const frgb = hexToRgb(f.color);
    if (!frgb) return;
    const d =
      (rgb[0] - frgb[0]) ** 2 + (rgb[1] - frgb[1]) ** 2 + (rgb[2] - frgb[2]) ** 2;
    if (d < bestDist) {
      bestDist = d;
      best = f;
    }
  });
  return best;
}

export function resolveCustomMatchFamilies(color, charm, finish) {
  const exact = FAMILIES.find((f) => f.color.toLowerCase() === String(color || '').toLowerCase());
  const primaryId = exact ? exact.id : closestFamilyByColor(color).id;
  let secondaryId = (CHARM_FAMILY[charm] && FAMILY_MAP[CHARM_FAMILY[charm]])
    ? CHARM_FAMILY[charm]
    : null;
  if (!secondaryId || secondaryId === primaryId) {
    const pIdx = FAMILIES.findIndex((f) => f.id === primaryId);
    secondaryId = FAMILIES[(pIdx + 1) % FAMILIES.length].id;
  }
  return {
    primaryFamilyId: primaryId,
    secondaryFamilyId: secondaryId,
    matchFamilies: finish === 'rainbow' ? [primaryId, secondaryId] : [primaryId]
  };
}

function normalizeCustomBookmark(bm) {
  if (!bm) return null;
  const color = bm.color || bm.colorHex || '#C9385B';
  const dark = bm.dark || bm.colorDark || '#7A1934';
  const glow = bm.glow || bm.accent || color;
  const tassel = bm.tassel || bm.tasselHex || '#F5C656';
  const name = (bm.name || 'My Bookmark').trim() || 'My Bookmark';
  const charm = bm.charm || 'star';
  const finish = bm.finish || 'glitter';
  const { primaryFamilyId, secondaryFamilyId, matchFamilies } = resolveCustomMatchFamilies(
    color,
    charm,
    finish
  );

  return {
    id: bm.id || 'custom',
    name,
    short: name.length > 10 ? name.slice(0, 10) : name,
    color,
    dark,
    glow,
    tassel,
    charm,
    pattern: bm.pattern || 'stars',
    finish,
    primaryFamilyId,
    secondaryFamilyId,
    matchFamilyId: primaryFamilyId,
    matchFamilies,
    isCustom: true
  };
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutQuad(t) {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

function randRange(min, max) {
  return min + Math.random() * (max - min);
}

function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function getWorldPositionSafe(obj, out) {
  if (!obj) return null;
  obj.updateWorldMatrix(true, false);
  return obj.getWorldPosition(out);
}

function chapterGoalFor(ch) {
  return 6 + Math.max(0, ch - 1) * 2;
}

function hexMaxTimeFor(ch) {
  if (ch <= 1) return 13.5;
  if (ch === 2) return 12.0;
  return 10.5;
}

function createInitialSpools() {
  return { maple: MAX_SPOOL, moon: MAX_SPOOL, sprout: MAX_SPOOL, potion: MAX_SPOOL, custom: MAX_SPOOL };
}

function createInitialSpoolTimers() {
  return { maple: 0, moon: 0, sprout: 0, potion: 0, custom: 0 };
}

export function createBookmarkGame(world, callbacks = {}) {
  const rootGroup = new THREE.Group();
  rootGroup.name = 'BookmarkGameGroup';
  const parentGroup = world && world.dynamicGroup ? world.dynamicGroup : world.scene;
  if (parentGroup) {
    parentGroup.add(rootGroup);
  }

  const raycaster = new THREE.Raycaster();
  const pointerNDC = new THREE.Vector2(0, 0);
  const tmpVecA = new THREE.Vector3();
  const tmpVecB = new THREE.Vector3();
  const tmpVecC = new THREE.Vector3();
  const aimPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -0.15);

  // Core game state
  let phase = 'demo'; // 'demo' | 'playing' | 'paused' | 'ended'
  let mode = 'quest'; // 'quest' | 'rush' | 'cozy'
  let score = 0;
  let streak = 0;
  let maxStreak = 0;
  let calmedCount = 0;

  // Strategic Quest / Chapter / Economy state
  let chapter = 1;
  let chapterCatches = 0;
  let chapterGoal = chapterGoalFor(1);
  let bossSpawnedForChapter = false;
  let lanterns = MAX_LANTERNS;
  let spools = createInitialSpools();
  let spoolTimers = createInitialSpoolTimers();
  let recipe = { steps: ['maple', 'moon', 'potion'], index: 0 };
  let recipesCast = 0;
  let pipBrew = 0;
  let cloverCooldown = CLOVER_INITIAL_COOLDOWN;
  let cloverFreezeTimer = 0;

  let moonlightCharge = 0;
  let moonlightTimer = 0;
  let wildCharges = 0;
  let timeLeft = null;
  let activeRibbonId = 'maple';
  let previousRibbonId = 'maple';
  let equippedCustom = null;
  let spawnsSinceHex = 0;
  let spawnsSinceGolden = 0;
  let shelfSlotIndex = 0;
  let hudTimer = 0;
  let elapsed = 0;
  let bookIdCounter = 1;
  let tipIndex = 0;
  let lastTipTime = -10;

  // Dynamic entity pools
  const books = [];
  const projectiles = [];
  const bouncingBookmarks = [];
  const hexBeams = [];
  const shelfBooks = [];
  const trailParticles = [];

  // Desk preview bookmark
  const previewGroup = new THREE.Group();
  let previewMesh = null;
  let previewPop = 0;
  rootGroup.add(previewGroup);

  // Drag / slingshot aiming state
  let isPointerDown = false;
  let isDragging = false;
  let downTime = 0;
  let downClientX = 0;
  let downClientY = 0;
  let downBook = null;
  let lockedBook = null;
  const aimTargetPos = new THREE.Vector3(0, 1.0, 0.15);

  // Dotted 3D trajectory arc visuals
  const aimGroup = new THREE.Group();
  aimGroup.visible = false;
  rootGroup.add(aimGroup);

  const aimDots = [];
  const dotGeo = new THREE.SphereGeometry(0.068, 10, 10);
  const dotMat = new THREE.MeshBasicMaterial({
    color: 0xffe896,
    transparent: true,
    opacity: 0.92
  });
  for (let i = 0; i < AIM_DOT_COUNT; i += 1) {
    const dot = new THREE.Mesh(dotGeo, dotMat);
    const frac = i / (AIM_DOT_COUNT - 1);
    dot.scale.setScalar(0.65 + Math.sin(frac * Math.PI) * 0.55);
    aimGroup.add(dot);
    aimDots.push(dot);
  }

  const lockRingGeo = new THREE.RingGeometry(0.76, 0.92, 28);
  const lockRingMat = new THREE.MeshBasicMaterial({
    color: 0xffe680,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.85,
    depthWrite: false
  });
  const lockRingMesh = new THREE.Mesh(lockRingGeo, lockRingMat);
  lockRingMesh.visible = false;
  aimGroup.add(lockRingMesh);

  // Reusable geometry for sparkle trail particles
  const sparkleGeo = new THREE.OctahedronGeometry(0.065, 0);

  function getDeskAnchor() {
    if (world && world.deskAnchor) return world.deskAnchor;
    return DEFAULT_DESK_ANCHOR;
  }

  function getShelfTargets() {
    if (world && Array.isArray(world.shelfTargets) && world.shelfTargets.length > 0) {
      return world.shelfTargets;
    }
    const fallback = [];
    for (let i = 0; i < 12; i += 1) {
      const col = (i % 6) - 2.5;
      const row = Math.floor(i / 6);
      fallback.push(new THREE.Vector3(col * 1.4, 0.2 + row * 1.35, -4.6));
    }
    return fallback;
  }

  function getAspectFactor() {
    const aspect = world && world.camera && world.camera.aspect ? world.camera.aspect : 1.6;
    return Math.min(1.0, Math.max(0.46, aspect / 1.35));
  }

  function getActiveConfig() {
    if (activeRibbonId === 'wild' && wildCharges > 0) return WILD_CONFIG;
    if (activeRibbonId === 'custom' && equippedCustom) return equippedCustom;
    return FAMILY_MAP[activeRibbonId] || FAMILIES[0];
  }

  function getActiveMatchFamilies() {
    if (moonlightTimer > 0) return ['any'];
    if (activeRibbonId === 'wild' && wildCharges > 0) return ['any'];
    if (activeRibbonId === 'custom' && equippedCustom) {
      return Array.isArray(equippedCustom.matchFamilies) && equippedCustom.matchFamilies.length > 0
        ? equippedCustom.matchFamilies
        : [equippedCustom.primaryFamilyId || 'maple'];
    }
    return [activeRibbonId];
  }

  function getBookRequiredFamilies(book) {
    if (!book) return [];
    if (book.isBoss) {
      return book.sealList.filter((s) => !s.broken).map((s) => s.familyId);
    }
    if (book.shieldActive && book.shieldFamily) {
      return [book.shieldFamily.id];
    }
    return [book.family.id];
  }

  function doesFamilySetMatch(reqFamilies, matchFamilies) {
    if (!reqFamilies || reqFamilies.length === 0) return false;
    if (!matchFamilies || matchFamilies.length === 0) return false;
    if (matchFamilies.includes('any')) return true;
    return reqFamilies.some((r) => matchFamilies.includes(r));
  }

  function doesBookMatchActive(book) {
    if (!book || book.state !== 'flying') return false;
    const matchFams = getActiveMatchFamilies();
    if (matchFams.includes('any')) return true;
    const req = getBookRequiredFamilies(book);
    return doesFamilySetMatch(req, matchFams);
  }

  function getActiveBoss() {
    return books.find((b) => b.isBoss && b.state === 'flying') || null;
  }

  function rollNewRecipe() {
    const ids = FAMILIES.map((f) => f.id);
    const steps = [];
    for (let i = 0; i < 3; i += 1) {
      const pool = i === 0 ? ids : ids.filter((id) => id !== steps[i - 1]);
      steps.push(pickRandom(pool));
    }
    recipe = { steps, index: 0 };
  }

  function sendTip(who, text, force = false) {
    if (!callbacks.onCompanionTip) return;
    if (!force && elapsed - lastTipTime < 1.7) return;
    lastTipTime = elapsed;
    callbacks.onCompanionTip(who, text);
  }

  function syncPetReadyRings() {
    if (world && world.pipMesh && world.pipMesh.userData?.setReady) {
      world.pipMesh.userData.setReady(phase === 'playing' && pipBrew >= PIP_BREW_MAX);
    }
    if (world && world.cloverMesh && world.cloverMesh.userData?.setReady) {
      world.cloverMesh.userData.setReady(phase === 'playing' && cloverCooldown <= 0);
    }
  }

  function getState() {
    const boss = getActiveBoss();
    const activeBossSeals = boss
      ? boss.sealList.filter((s) => !s.broken).map((s) => s.familyId)
      : [];
    return {
      phase,
      mode,
      score,
      streak,
      maxStreak,
      calmedCount,
      chapter,
      chapterCatches,
      chapterGoal,
      lanterns,
      maxLanterns: MAX_LANTERNS,
      spools: { ...spools },
      maxSpool: MAX_SPOOL,
      recipe: { steps: recipe.steps.slice(), index: recipe.index },
      recipesCast,
      pipBrew,
      pipBrewMax: PIP_BREW_MAX,
      pipReady: pipBrew >= PIP_BREW_MAX,
      cloverReady: cloverCooldown <= 0,
      cloverCooldown: Math.max(0, Math.ceil(cloverCooldown)),
      cloverFreezeActive: cloverFreezeTimer > 0,
      moonlightCharge,
      moonlightMax: MOONLIGHT_MAX,
      moonlightActive: moonlightTimer > 0,
      moonlightRemaining: Math.max(0, moonlightTimer),
      wildCharges,
      activeRibbonId,
      equippedCustom: equippedCustom ? { ...equippedCustom } : null,
      timeLeft: mode === 'rush' ? Math.max(0, Math.ceil(timeLeft ?? 0)) : null,
      bossActive: Boolean(boss),
      bossSeals: activeBossSeals.length,
      bossSealColors: activeBossSeals
    };
  }

  function emitHud() {
    syncPetReadyRings();
    if (callbacks.onHudChange) {
      callbacks.onHudChange(getState());
    }
  }

  function rebuildPreviewBookmark() {
    if (previewMesh) {
      previewGroup.remove(previewMesh);
      previewMesh = null;
    }
    const cfg = getActiveConfig();
    try {
      previewMesh = createBookmark3D(cfg);
      previewMesh.scale.setScalar(0.84);
      previewGroup.add(previewMesh);
    } catch {
      previewMesh = null;
    }
    previewPop = 1.0;
    dotMat.color.set(cfg.glow || '#FFE896');
  }

  function updateBookHalos() {
    const matchFams = getActiveMatchFamilies();
    for (let i = 0; i < books.length; i += 1) {
      const b = books[i];
      if (!b.halo) continue;
      if (b.state !== 'flying' || phase === 'demo') {
        b.halo.visible = false;
        continue;
      }
      const req = getBookRequiredFamilies(b);
      const match = doesFamilySetMatch(req, matchFams);
      b.halo.visible = match;
      if (match) {
        let tint = '#FFE680';
        if (b.isBoss) {
          const hitSealFam = b.sealList.find(
            (s) => !s.broken && (matchFams.includes('any') || matchFams.includes(s.familyId))
          );
          tint = hitSealFam && FAMILY_MAP[hitSealFam.familyId]
            ? FAMILY_MAP[hitSealFam.familyId].glow
            : '#FFE680';
        } else if (b.shieldActive && b.shieldFamily) {
          tint = b.shieldFamily.glow || b.shieldFamily.color;
        } else if (b.isGolden && matchFams.includes('any')) {
          tint = '#FFE680';
        } else {
          tint = b.family.glow || b.family.color;
        }
        if (b.halo.userData && typeof b.halo.userData.setColor === 'function') {
          b.halo.userData.setColor(tint);
        } else if (b.halo.material && b.halo.material.color) {
          b.halo.material.color.set(tint);
        }
      }
    }
  }

  function chooseSpawnPosition(isBoss) {
    const aspectScale = getAspectFactor();
    if (isBoss) {
      return new THREE.Vector3(0, 1.38, 0.25);
    }
    let bestPos = new THREE.Vector3(
      randRange(-3.4, 3.4) * aspectScale,
      randRange(-0.1, 2.25),
      randRange(-1.7, 1.0)
    );
    let bestMinDist = -1;
    for (let attempt = 0; attempt < 12; attempt += 1) {
      const candidate = new THREE.Vector3(
        randRange(-3.5, 3.5) * aspectScale,
        randRange(-0.1, 2.25),
        randRange(-1.7, 1.0)
      );
      let minDist = Infinity;
      for (let i = 0; i < books.length; i += 1) {
        if (books[i].state !== 'flying') continue;
        const d = candidate.distanceTo(books[i].homePos);
        if (d < minDist) minDist = d;
      }
      if (minDist > bestMinDist) {
        bestMinDist = minDist;
        bestPos = candidate;
      }
    }
    return bestPos;
  }

  function pickNextFamily(preferId = null) {
    const flying = books.filter((b) => b.state === 'flying' && !b.isBoss);
    if (preferId && FAMILY_MAP[preferId]) {
      return FAMILY_MAP[preferId];
    }
    const counts = Object.fromEntries(FAMILIES.map((f) => [f.id, 0]));
    flying.forEach((b) => {
      if (counts[b.family.id] !== undefined) counts[b.family.id] += 1;
    });
    const minCount = Math.min(...Object.values(counts));
    const candidates = FAMILIES.filter((f) => counts[f.id] === minCount);
    return pickRandom(candidates);
  }

  function spawnBook(options = {}) {
    const isBoss = Boolean(options.isBoss);
    const isGolden = !isBoss && Boolean(options.isGolden);
    const isHexed = !isBoss && !isGolden && Boolean(options.isHexed);
    const isSwift = !isBoss && !isGolden && Boolean(options.isSwift);
    const family = options.family || pickNextFamily(options.preferFamilyId || null);

    let shieldFamily = null;
    if (!isBoss && !isGolden && options.shieldFamily) {
      shieldFamily = options.shieldFamily;
    }

    let sealList = [];
    let sealFamilies = null;
    if (isBoss) {
      const sealCount = chapter <= 1 ? 2 : 3;
      const shuffled = [...FAMILIES].sort(() => Math.random() - 0.5);
      sealFamilies = shuffled.slice(0, sealCount);
      sealList = sealFamilies.map((f, idx) => ({
        index: idx,
        familyId: f.id,
        broken: false
      }));
    }

    const mesh = createSpellbook3D(family, {
      isHexed,
      isGolden,
      isBoss,
      isSwift,
      shieldFamily,
      sealFamilies
    });
    const homePos = chooseSpawnPosition(isBoss);

    const startPos = isBoss
      ? new THREE.Vector3(0, 3.9, -2.5)
      : new THREE.Vector3(
          homePos.x + (homePos.x >= 0 ? 1.8 : -1.8),
          homePos.y + 1.4,
          homePos.z - 2.2
        );
    mesh.position.copy(startPos);
    mesh.scale.setScalar(0.01);

    const haloColor = shieldFamily
      ? shieldFamily.glow
      : (isBoss || isGolden ? '#FFE680' : family.glow || family.color);
    let halo = null;
    try {
      halo = createMatchHalo3D(haloColor);
      halo.scale.setScalar(isBoss ? 1.65 : isGolden ? 1.2 : 1.05);
      halo.visible = false;
      mesh.add(halo);
    } catch {
      halo = null;
    }

    rootGroup.add(mesh);

    const maxHex = isBoss ? BOSS_HEX_TIME : hexMaxTimeFor(chapter);

    const book = {
      id: bookIdCounter++,
      family,
      isHexed,
      isGolden,
      isBoss,
      isSwift,
      shieldFamily,
      shieldActive: Boolean(shieldFamily),
      sealList,
      sealsRemaining: sealList.length,
      mesh,
      halo,
      state: 'flying', // 'flying' | 'tucking'
      homePos,
      startPos,
      spawnProgress: 0,
      orbitPhase: Math.random() * Math.PI * 2,
      orbitSpeedX: isBoss ? 0.55 : isSwift ? 1.55 : isGolden ? 1.45 : randRange(0.75, 1.15),
      orbitSpeedY: isBoss ? 0.85 : isSwift ? 2.0 : isGolden ? 1.8 : randRange(1.0, 1.48),
      orbitAmpX: isBoss ? 0.65 : isSwift ? 1.15 : isGolden ? 1.45 : randRange(0.45, 0.86),
      orbitAmpY: isBoss ? 0.25 : isGolden ? 0.48 : randRange(0.24, 0.44),
      orbitAmpZ: isBoss ? 0.22 : randRange(0.18, 0.45),
      hitRadius: isBoss ? 1.85 : isGolden || isHexed || shieldFamily ? 1.16 : 1.02,
      recoilTimer: 0,
      squashTimer: 0,
      dodgeTimer: 0,
      dodgeOffsetX: 0,
      dodgeVelX: 0,
      hexTimer: 0,
      hexMaxTime: maxHex,
      hexWarned: false,
      lifeTimer: 0,
      goldenMaxLife: isGolden ? 11.5 : Infinity,
      tuckStart: new THREE.Vector3(),
      tuckEnd: new THREE.Vector3(),
      tuckProgress: 0,
      tuckBookmark: null,
      targetShelfIndex: 0
    };

    books.push(book);
    updateBookHalos();

    if (phase === 'playing') {
      if (isBoss) {
        audio.playHexSpawn();
        world.triggerShake?.(0.2);
        world.spawnBurst3D?.(homePos, '#FFD966', 26);
        const names = sealFamilies.map((f) => f.short).join(' + ');
        sendTip('barnaby', `Chapter ${chapter} Boss Tome! Match its ${names} crystal seals!`, true);
      } else if (isGolden) {
        audio.playSelect();
        sendTip('clover', 'Rare Golden Grimoire! Match its color for +75 treasure pts!', true);
      } else if (shieldFamily) {
        sendTip('madeline', `Crystal Shield! Crack ${shieldFamily.short} first, then ${family.short}!`);
      } else if (isSwift) {
        sendTip('clover', 'Swift Wing book! Drag-Slingshot or Time-Purr so it cannot dodge!');
      } else if (isHexed) {
        audio.playHexSpawn();
      }
    }

    return book;
  }

  function ensureBookPopulation() {
    const flying = books.filter((b) => b.state === 'flying');
    if (phase === 'demo') {
      if (flying.length < 4) {
        const fam = FAMILIES[flying.length % FAMILIES.length];
        spawnBook({ family: fam, isHexed: flying.length === 2 });
      }
      return;
    }

    if (phase !== 'playing') return;

    const boss = getActiveBoss();
    const desiredCount = boss ? 3 : 5;
    if (flying.length >= desiredCount) return;

    // Spawn Chapter Boss once Quest catch goal is reached
    if (mode === 'quest' && !boss && !bossSpawnedForChapter && chapterCatches >= chapterGoal) {
      bossSpawnedForChapter = true;
      spawnBook({ isBoss: true, family: pickRandom(FAMILIES) });
      emitHud();
      return;
    }

    // Periodic Boss in Rush/Cozy too
    if (mode !== 'quest' && !boss && calmedCount > 0 && calmedCount % 10 === 0 && !books.some((b) => b.isBoss)) {
      spawnBook({ isBoss: true, family: pickRandom(FAMILIES) });
      emitHud();
      return;
    }

    spawnsSinceHex += 1;
    spawnsSinceGolden += 1;

    const hasGolden = flying.some((b) => b.isGolden);
    const hasHexed = flying.some((b) => b.isHexed);
    const neededRecipeId = recipe.steps[recipe.index];
    const hasNeededRecipe = !boss && flying.some((b) => getBookRequiredFamilies(b).includes(neededRecipeId));

    if (!hasGolden && spawnsSinceGolden >= 7 && Math.random() < 0.35) {
      spawnsSinceGolden = 0;
      spawnBook({ isGolden: true, preferFamilyId: !hasNeededRecipe ? neededRecipeId : null });
      return;
    }

    const shouldHex = (!hasHexed && spawnsSinceHex >= 2) || Math.random() < (chapter >= 2 ? 0.36 : 0.28);
    if (shouldHex) spawnsSinceHex = 0;

    // Escalating archetypes by Chapter (or late Rush)
    const allowShields = chapter >= 2 || (mode === 'rush' && calmedCount >= 6);
    const allowSwift = chapter >= 3 || (mode === 'rush' && calmedCount >= 12);

    let chosenFamily = !hasNeededRecipe ? FAMILY_MAP[neededRecipeId] : pickNextFamily(null);
    let shieldFamily = null;
    if (!boss && allowShields && !shouldHex && Math.random() < 0.38) {
      const otherFams = FAMILIES.filter((f) => f.id !== chosenFamily.id);
      if (!hasNeededRecipe && FAMILY_MAP[neededRecipeId]) {
        // Put the needed recipe color on the outer shield so it's immediately reachable
        shieldFamily = FAMILY_MAP[neededRecipeId];
        chosenFamily = pickRandom(FAMILIES.filter((f) => f.id !== shieldFamily.id));
      } else {
        shieldFamily = pickRandom(otherFams);
      }
    }

    const isSwift = !boss && !shieldFamily && allowSwift && Math.random() < 0.34;
    spawnBook({
      family: chosenFamily,
      isHexed: shouldHex,
      shieldFamily,
      isSwift
    });
  }

  function spawnSparkleParticle(pos, colorHex, velocityScale = 1) {
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex || '#FFE680',
      transparent: true,
      opacity: 0.95
    });
    const mesh = new THREE.Mesh(sparkleGeo, mat);
    mesh.position.copy(pos);
    mesh.position.x += randRange(-0.12, 0.12);
    mesh.position.y += randRange(-0.12, 0.12);
    mesh.position.z += randRange(-0.12, 0.12);
    const s = randRange(0.55, 1.25);
    mesh.scale.setScalar(s);
    rootGroup.add(mesh);

    trailParticles.push({
      mesh,
      vel: new THREE.Vector3(
        randRange(-0.55, 0.55) * velocityScale,
        randRange(0.15, 0.85) * velocityScale,
        randRange(-0.4, 0.4) * velocityScale
      ),
      life: 0,
      maxLife: randRange(0.32, 0.56),
      baseScale: s
    });
  }

  function spawnHexZapBeam(fromPos, toPos) {
    const pts = [];
    const segs = 9;
    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const p = new THREE.Vector3().lerpVectors(fromPos, toPos, u);
      if (i > 0 && i < segs) {
        p.x += randRange(-0.28, 0.28);
        p.y += randRange(-0.22, 0.22);
      }
      pts.push(p);
    }
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineBasicMaterial({
      color: 0xff4d7d,
      transparent: true,
      opacity: 1
    });
    const line = new THREE.Line(geo, mat);
    rootGroup.add(line);
    hexBeams.push({ line, life: 0, maxLife: 0.52 });

    for (let i = 0; i < 6; i++) {
      const sample = pts[Math.min(pts.length - 1, Math.floor(Math.random() * pts.length))];
      spawnSparkleParticle(sample, i % 2 === 0 ? '#FF4D7D' : '#C57CFF', 1.4);
    }
  }

  function clearEntities() {
    while (books.length > 0) {
      const b = books.pop();
      rootGroup.remove(b.mesh);
    }
    while (projectiles.length > 0) {
      const p = projectiles.pop();
      rootGroup.remove(p.mesh);
    }
    while (bouncingBookmarks.length > 0) {
      const bb = bouncingBookmarks.pop();
      rootGroup.remove(bb.mesh);
    }
    while (hexBeams.length > 0) {
      const hb = hexBeams.pop();
      rootGroup.remove(hb.line);
      hb.line.geometry.dispose();
      hb.line.material.dispose();
    }
    while (shelfBooks.length > 0) {
      const sb = shelfBooks.pop();
      if (sb) rootGroup.remove(sb);
    }
    while (trailParticles.length > 0) {
      const tp = trailParticles.pop();
      rootGroup.remove(tp.mesh);
      tp.mesh.material.dispose();
    }
    shelfSlotIndex = 0;
    lockedBook = null;
    downBook = null;
    isDragging = false;
    isPointerDown = false;
    aimGroup.visible = false;
  }

  function refundSpool(ribbonKey, amount = 1) {
    if (!ribbonKey || ribbonKey === 'wild') return;
    if (spools[ribbonKey] === undefined) return;
    spools[ribbonKey] = Math.min(MAX_SPOOL, spools[ribbonKey] + amount);
    if (spools[ribbonKey] >= MAX_SPOOL) {
      spoolTimers[ribbonKey] = 0;
    }
  }

  function coolAllHexTimers(secondsOrFactor, isFactor = false) {
    books.forEach((b) => {
      if (b.state !== 'flying') return;
      if (b.isHexed || b.isBoss) {
        if (isFactor) {
          b.hexTimer *= secondsOrFactor;
        } else {
          b.hexTimer = Math.max(0, b.hexTimer - secondsOrFactor);
        }
        if (b.hexTimer / b.hexMaxTime < 0.72) b.hexWarned = false;
        b.mesh.userData?.setHexUrgency?.(b.hexTimer / b.hexMaxTime);
      }
    });
  }

  function addScorePoints(points, meta = {}) {
    if (points <= 0) return;
    score += points;
    if (callbacks.onScore) {
      callbacks.onScore(points, score, { streak, chapter, recipesCast, ...meta });
    }
  }

  function addMoonlightCharge(amount) {
    if (moonlightTimer > 0) return;
    moonlightCharge = Math.min(MOONLIGHT_MAX, moonlightCharge + amount);
    if (moonlightCharge >= MOONLIGHT_MAX) {
      moonlightCharge = 0;
      moonlightTimer = MOONLIGHT_DURATION;
      world.setMoonlightFever?.(true);
      audio.playMoonlight();
      world.triggerShake?.(0.22);
      world.spawnBurst3D?.(new THREE.Vector3(0, 1.2, 0), '#FFF2A6', 36);
      world.spawnScorePopup3D?.(new THREE.Vector3(0, 2.0, 0.5), 'MOONLIGHT 2X FEVER!', '#FFF3A8');
      callbacks.onEvent?.('moonlight_start', {});
      sendTip('pip', 'Moonlight Flight Fever! Every color matches and hex timers pause!', true);
      updateBookHalos();
    }
  }

  function startTuckingBook(book, bookmarkMesh) {
    book.state = 'tucking';
    book.tuckProgress = 0;
    book.tuckStart.copy(book.mesh.position);
    book.squashTimer = 0.26;
    if (book.halo) book.halo.visible = false;
    if (book.mesh.userData) {
      book.mesh.userData.calmed = true;
      book.mesh.userData.setHexed?.(false);
    }

    const targets = getShelfTargets();
    const slot = shelfSlotIndex % targets.length;
    shelfSlotIndex += 1;
    book.targetShelfIndex = slot;
    book.tuckEnd.copy(targets[slot]);

    if (bookmarkMesh) {
      rootGroup.remove(bookmarkMesh);
      bookmarkMesh.position.set(0, 0.25, 0.08);
      bookmarkMesh.rotation.set(0, 0, 0.14);
      bookmarkMesh.scale.setScalar(book.isBoss ? 0.5 : 0.65);
      book.mesh.add(bookmarkMesh);
      book.tuckBookmark = bookmarkMesh;
    }
  }

  function spawnBouncingDeflection(proj, targetPos) {
    const mesh = proj.mesh;
    mesh.position.copy(targetPos);
    const awayDir = new THREE.Vector3(
      randRange(-1.8, 1.8),
      randRange(2.2, 3.3),
      randRange(2.4, 3.6)
    );
    bouncingBookmarks.push({
      mesh,
      vel: awayDir,
      spinX: randRange(9, 14) * (Math.random() < 0.5 ? -1 : 1),
      spinZ: randRange(6, 12) * (Math.random() < 0.5 ? -1 : 1),
      life: 0,
      maxLife: 0.68
    });
  }

  function triggerHexZap(book) {
    if (phase !== 'playing') return;
    const bookPos = book.mesh.position.clone();
    const anchor = getDeskAnchor();
    spawnHexZapBeam(bookPos, anchor.clone().add(new THREE.Vector3(0, 0.4, -0.2)));
    world.spawnBurst3D?.(bookPos, '#FF4D7D', 24);
    world.triggerShake?.(0.32);
    audio.playHexZap();

    // Reset timer and spread mischief to 1 unhexed flying book
    book.hexTimer = 0;
    book.hexWarned = false;
    book.mesh.userData?.setHexUrgency?.(0);

    const spreadTarget = books.find((b) => b.state === 'flying' && !b.isBoss && !b.isGolden && !b.isHexed && b !== book);
    if (spreadTarget) {
      spreadTarget.isHexed = true;
      spreadTarget.hexTimer = 0;
      spreadTarget.hexWarned = false;
      spreadTarget.hexMaxTime = hexMaxTimeFor(chapter);
      spreadTarget.mesh.userData?.setHexed?.(true);
      world.spawnScorePopup3D?.(spreadTarget.mesh.position, 'HEX SPREAD!', '#FF7BB0');
    }

    // Relocate rowdy book gently
    if (!book.isBoss) {
      book.homePos.copy(chooseSpawnPosition(false));
    }

    if (mode === 'quest') {
      lanterns = Math.max(0, lanterns - 1);
      world.spawnScorePopup3D?.(bookPos, 'HEX ZAP! -1 LANTERN', '#FF5B7F');
      sendTip('barnaby', `Oh no! A hex zapped a Lantern! ${lanterns} left. Match ticking books first!`, true);
      if (lanterns <= 0) {
        endRound('gameover');
        return;
      }
    } else if (mode === 'rush') {
      timeLeft = Math.max(0, (timeLeft ?? 0) - 4);
      world.spawnScorePopup3D?.(bookPos, 'HEX ZAP! -4s', '#FF5B7F');
      sendTip('pip', 'Yikes! Hex zap stole 4 seconds! Snipe ticking books first!', true);
    } else {
      score = Math.max(0, score - 20);
      world.spawnScorePopup3D?.(bookPos, 'HEX ZAP! -20', '#FF5B7F');
      sendTip('pip', 'Oops! Calm ticking books before their ring turns red!', true);
    }

    emitHud();
  }

  function advanceRecipe(familyId, isPriorityThreat, pos, ribbonKey) {
    const needed = recipe.steps[recipe.index];
    if (familyId === needed) {
      recipe.index += 1;
      refundSpool(ribbonKey, 1);
      if (recipe.index >= recipe.steps.length) {
        // Grand Spell complete!
        recipesCast += 1;
        let bonus = chapter >= 2 ? 150 : 120;
        if (moonlightTimer > 0) bonus *= 2;
        addScorePoints(bonus, { isRecipeComplete: true });
        audio.playRecipeStep(3);
        if (wildCharges < MAX_WILD_CHARGES) wildCharges += 1;
        coolAllHexTimers(RECIPE_HEX_COOL, false);
        world.spawnBurst3D?.(pos, '#FFE47A', 38);
        let healNote = '';
        if (mode === 'quest' && lanterns < MAX_LANTERNS) {
          lanterns += 1;
          healNote = ' +1 LANTERN!';
        } else if (mode === 'rush') {
          timeLeft = (timeLeft ?? 0) + 5;
          healNote = ' +5s!';
        }
        world.spawnScorePopup3D?.(
          pos.clone().add(new THREE.Vector3(0, 0.85, 0)),
          `SPELL +${bonus}!${healNote}`,
          '#FFE680'
        );
        sendTip('barnaby', `Grand Spell Cast! +${bonus} pts, +1 Wild Star${healNote}!`, true);
        callbacks.onEvent?.('recipe_complete', { recipesCast, bonus });
        rollNewRecipe();
      } else {
        audio.playRecipeStep(recipe.index);
        world.spawnScorePopup3D?.(
          pos.clone().add(new THREE.Vector3(0, 0.72, 0)),
          `RECIPE ${recipe.index}/3! +1 SPOOL`,
          '#7EC4FF'
        );
      }
      return;
    }

    // Tactical Mercy Rule: emergency-sniping Hexed / Golden / Boss preserves recipe!
    if (isPriorityThreat) return;

    // Plain unhexed wrong-sequence book resets recipe progress
    recipe.index = familyId === recipe.steps[0] ? 1 : 0;
  }

  function advanceQuestChapterCheck() {
    if (mode !== 'quest') return;
    if (chapterCatches < chapterGoal) {
      chapterCatches += 1;
    }
    if (chapterCatches >= chapterGoal && !bossSpawnedForChapter && !getActiveBoss()) {
      bossSpawnedForChapter = true;
      spawnBook({ isBoss: true, family: pickRandom(FAMILIES) });
    }
  }

  function endRound(reason = 'rush') {
    if (phase === 'ended') return;
    phase = 'ended';
    isPointerDown = false;
    isDragging = false;
    aimGroup.visible = false;
    world.setMoonlightFever?.(false);
    if (reason === 'gameover') {
      audio.playGameOver();
    } else {
      audio.playFanfare();
    }
    emitHud();
    callbacks.onRoundEnd?.({
      reason,
      score,
      calmedCount,
      maxStreak,
      chapter,
      recipesCast,
      mode
    });
  }

  function resolveWildBlast(primaryBook, bookmarkMesh) {
    audio.playWild();
    world.triggerShake?.(0.28);

    const targets = books.filter(
      (b) => b.state === 'flying' && (b === primaryBook || b.isHexed)
    );
    let totalCalmed = 0;

    targets.forEach((b, idx) => {
      const pos = b.mesh.position.clone();
      if (b.isBoss) {
        handleBossHit(b, ['any'], true, false, false, idx === 0 ? bookmarkMesh : null);
        return;
      }
      totalCalmed += 1;
      calmedCount += 1;
      streak += 1;
      maxStreak = Math.max(maxStreak, streak);

      let pts = 55 + Math.min(streak, 10) * 10 + (b.isGolden ? 75 : 0) + (b.shieldActive ? 25 : 0);
      if (moonlightTimer > 0) pts *= 2;

      addScorePoints(pts, { isWild: true, isMatch: true, isHexed: b.isHexed, isGolden: b.isGolden });
      world.spawnBurst3D?.(pos, '#FFF3A8', 28);
      world.spawnBurst3D?.(pos, b.family.glow || '#FF7B9C', 16);
      world.spawnScorePopup3D?.(pos, `WILD! +${pts}`, '#FFF3A8');

      if (b.isHexed) callbacks.onEvent?.('hex_calmed', { points: pts });
      callbacks.onEvent?.('catch', {
        isMatch: true,
        isWild: true,
        isHexed: b.isHexed,
        isGolden: b.isGolden,
        isCustom: false,
        points: pts,
        streak,
        calmedCount
      });

      advanceQuestChapterCheck();
      startTuckingBook(b, idx === 0 ? bookmarkMesh : null);
    });

    if (targets.length === 0 && bookmarkMesh) {
      rootGroup.remove(bookmarkMesh);
    }

    addMoonlightCharge(2);
    callbacks.onEvent?.('wild_used', { calmedCount: totalCalmed });
    sendTip('madeline', 'Rainbow Wild Star! Cleared every hexed spellbook at once!', true);

    if (activeRibbonId === 'wild') {
      activeRibbonId = previousRibbonId && previousRibbonId !== 'wild' ? previousRibbonId : 'maple';
      rebuildPreviewBookmark();
    }
    updateBookHalos();
    ensureBookPopulation();
    emitHud();
  }

  function handleBossHit(boss, matchFamilies, usedWild, usedCustom, isSlingshot, bookmarkMesh = null, proj = null) {
    const pos = boss.mesh.position.clone();
    const unbroken = boss.sealList.filter((s) => !s.broken);
    const matchingSeal = usedWild || matchFamilies.includes('any')
      ? unbroken[0]
      : unbroken.find((s) => matchFamilies.includes(s.familyId));

    if (!matchingSeal) {
      // Wrong seal color: bounce off!
      streak = 0;
      boss.recoilTimer = 0.25;
      audio.playBounce();
      if (proj) {
        spawnBouncingDeflection(proj, pos);
      } else if (bookmarkMesh) {
        rootGroup.remove(bookmarkMesh);
      }
      const needNames = unbroken.map((s) => FAMILY_MAP[s.familyId]?.short || '').filter(Boolean).join('/');
      world.spawnScorePopup3D?.(pos, `MATCH ${needNames.toUpperCase()} SEAL!`, '#FF8DA6');
      sendTip('barnaby', `Bounce! Match one of the Boss Tome's glowing seals: ${needNames}!`, true);
      emitHud();
      return;
    }

    // Break the matching color seal!
    matchingSeal.broken = true;
    boss.sealsRemaining = boss.sealList.filter((s) => !s.broken).length;
    boss.recoilTimer = 0.35;
    boss.hexTimer = 0; // Stuns Boss mischief cast timer!
    boss.hexWarned = false;
    boss.mesh.userData?.setHexUrgency?.(0);

    const sealsMeshes = boss.mesh.userData && Array.isArray(boss.mesh.userData.seals)
      ? boss.mesh.userData.seals
      : [];
    const sealObj = sealsMeshes[matchingSeal.index];
    if (sealObj) {
      const sealPos = getWorldPositionSafe(sealObj, tmpVecC) || pos;
      sealObj.visible = false;
      const sFam = FAMILY_MAP[matchingSeal.familyId];
      world.spawnBurst3D?.(sealPos, sFam ? sFam.glow : '#7EC4FF', 26);
    }

    streak += 1;
    maxStreak = Math.max(maxStreak, streak);
    if (isSlingshot && proj) refundSpool(proj.ribbonKey, 1);

    if (boss.sealsRemaining > 0) {
      let pts = 45 + (usedCustom ? 10 : 0) + (isSlingshot ? 20 : 0);
      if (moonlightTimer > 0) pts *= 2;
      addScorePoints(pts, { isBossHit: true, isCustom: usedCustom });
      addMoonlightCharge(2);
      audio.playBossHit();
      world.triggerShake?.(0.2);
      world.spawnBurst3D?.(pos, '#FFE680', 22);
      world.spawnScorePopup3D?.(pos, `SEAL CRACKED! +${pts}`, '#FFE680');
      if (bookmarkMesh) rootGroup.remove(bookmarkMesh);
      const nextColors = boss.sealList
        .filter((s) => !s.broken)
        .map((s) => FAMILY_MAP[s.familyId]?.short)
        .join(' or ');
      sendTip('barnaby', `Seal shattered! Next match ${nextColors}!`, true);
    } else {
      // Boss defeated! Advance Chapter in Quest mode
      calmedCount += 1;
      let pts = (mode === 'quest' ? 150 * chapter : 140) + (usedCustom ? 10 : 0) + (isSlingshot ? 25 : 0);
      if (moonlightTimer > 0) pts *= 2;
      addScorePoints(pts, { isBossTamed: true, isCustom: usedCustom });
      addMoonlightCharge(3);
      audio.playBossBurst();
      world.triggerShake?.(0.36);

      world.spawnBurst3D?.(pos, '#FFE680', 38);
      world.spawnBurst3D?.(pos.clone().add(new THREE.Vector3(-0.7, 0.4, 0)), '#FF7B9C', 24);
      world.spawnBurst3D?.(pos.clone().add(new THREE.Vector3(0.7, 0.4, 0)), '#7EC4FF', 24);

      callbacks.onEvent?.('boss_tamed', { points: pts, chapter });
      callbacks.onEvent?.('catch', {
        isMatch: true,
        isBoss: true,
        isHexed: false,
        isGolden: false,
        isCustom: usedCustom,
        points: pts,
        streak,
        calmedCount
      });

      startTuckingBook(boss, bookmarkMesh);

      if (mode === 'quest') {
        chapter += 1;
        chapterCatches = 0;
        bossSpawnedForChapter = false;
        chapterGoal = chapterGoalFor(chapter);
        if (lanterns < MAX_LANTERNS) lanterns += 1;
        rollNewRecipe();
        world.spawnScorePopup3D?.(pos, `CHAPTER ${chapter}! +${pts}!`, '#FFF3A8');
        const nextMsg = chapter === 2
          ? 'Chapter 2: Crystal Shields unlocked! Crack the outer shield color first!'
          : chapter === 3
            ? 'Chapter 3: Swift Wings unlocked! Use Drag-Slingshot or Clover Slow-Mo!'
            : `Chapter ${chapter}! You are a Master Bookmark Witch!`;
        sendTip('madeline', nextMsg, true);
      } else {
        world.spawnScorePopup3D?.(pos, `BOSS TAMED! +${pts}!`, '#FFF3A8');
        sendTip('madeline', `Boss Tome tamed! +${pts} starlight points!`, true);
      }
    }

    if (streak > 0 && streak % 5 === 0 && !usedWild && wildCharges < MAX_WILD_CHARGES) {
      wildCharges += 1;
      world.spawnScorePopup3D?.(pos.clone().add(new THREE.Vector3(0, 0.72, 0)), '+1 WILD STAR!', '#FFF3A8');
    }

    ensureBookPopulation();
    updateBookHalos();
    emitHud();
  }

  function resolveBookImpact(proj) {
    const book = proj.targetBook;
    if (!book || book.state !== 'flying') {
      rootGroup.remove(proj.mesh);
      return;
    }

    if (proj.isWild) {
      resolveWildBlast(book, proj.mesh);
      return;
    }

    if (book.isBoss) {
      handleBossHit(
        book,
        proj.matchFamilies,
        false,
        proj.isCustom,
        proj.isSlingshot,
        proj.mesh,
        proj
      );
      return;
    }

    const pos = book.mesh.position.clone();
    const reqFamilies = getBookRequiredFamilies(book);
    const isMatch =
      moonlightTimer > 0 ||
      doesFamilySetMatch(reqFamilies, proj.matchFamilies);

    // TRUE COLOR-LOCK: wrong colors bounce off!
    if (!isMatch) {
      streak = 0;
      book.recoilTimer = 0.3;
      if (book.isHexed) {
        book.hexTimer = Math.min(book.hexMaxTime - 0.8, book.hexTimer + WRONG_COLOR_HEX_AGITATE);
        book.mesh.userData?.setHexUrgency?.(book.hexTimer / book.hexMaxTime);
      }
      audio.playBounce();
      world.spawnBurst3D?.(pos, '#FF8DA6', 10);
      spawnBouncingDeflection(proj, pos);

      const needFam = FAMILY_MAP[reqFamilies[0]];
      const needName = needFam ? needFam.short.toUpperCase() : 'MATCH';
      world.spawnScorePopup3D?.(pos, `NEED ${needName}!`, '#FF8DA6');
      sendTip('madeline', `Bounce! That book needs a ${needFam ? needFam.name : 'matching'} ribbon (no auto-switch)!`);
      emitHud();
      return;
    }

    // Handle Dual-Lock Crystal Shield
    if (book.shieldActive && book.shieldFamily) {
      const pierceShield = proj.customFinish === 'gold' || moonlightTimer > 0;
      const shieldColor = book.shieldFamily.glow || '#7EC4FF';
      book.shieldActive = false;
      book.mesh.userData?.breakShield?.();
      audio.playShieldCrack();
      world.spawnBurst3D?.(pos, shieldColor, 26);

      if (!pierceShield) {
        // Shield cracked, inner book still flying!
        streak += 1;
        maxStreak = Math.max(maxStreak, streak);
        const pts = 30 + (proj.isSlingshot ? 15 : 0);
        addScorePoints(pts, { isShieldCrack: true });
        addMoonlightCharge(1);
        if (proj.isSlingshot) refundSpool(proj.ribbonKey, 1);
        world.spawnScorePopup3D?.(pos, `SHIELD CRACKED! +${pts}`, shieldColor);
        rootGroup.remove(proj.mesh);
        updateBookHalos();
        sendTip('barnaby', `Shield broken! Now throw ${book.family.short} to tuck the book!`, true);
        emitHud();
        return;
      }
      // Gold Seal Piercer continues right through to calm the inner book!
      world.spawnScorePopup3D?.(
        pos.clone().add(new THREE.Vector3(0, 0.72, 0)),
        'SHIELD PIERCE!',
        '#FFE680'
      );
    }

    // Clean match calms & tucks the book!
    calmedCount += 1;
    streak += 1;
    maxStreak = Math.max(maxStreak, streak);

    let pts = 35 + Math.min(streak, 10) * 10;
    if (book.isHexed) pts += 20;
    if (book.isGolden) pts += 75;
    if (book.isSwift) pts += 25;
    if (proj.isSlingshot) pts += 25;
    if (proj.isCustom) {
      pts += proj.customFinish === 'gold' ? 25 : 10;
    }
    if (moonlightTimer > 0) pts *= 2;

    // Apply Custom Finish perks
    if (proj.isCustom && proj.customFinish === 'velvet') {
      coolAllHexTimers(0.65, true);
    }

    addScorePoints(pts, {
      isMatch: true,
      isHexed: book.isHexed,
      isGolden: book.isGolden,
      isCustom: proj.isCustom,
      isSlingshot: proj.isSlingshot
    });

    if (proj.isSlingshot) {
      refundSpool(proj.ribbonKey, 1);
    }

    pipBrew = Math.min(PIP_BREW_MAX, pipBrew + 1);

    audio.playMatch(streak);
    world.triggerShake?.(book.isGolden ? 0.22 : proj.isSlingshot ? 0.16 : 0.12);
    world.spawnBurst3D?.(pos, book.isGolden ? '#FFE680' : book.family.glow, book.isGolden ? 34 : 26);

    const label = book.isGolden
      ? `GOLDEN! +${pts}!`
      : moonlightTimer > 0
        ? `MOON 2X! +${pts}!`
        : proj.isSlingshot
          ? `SLINGSHOT! +${pts}`
          : streak >= 3
            ? `COMBO x${streak}! +${pts}`
            : `MATCH! +${pts}`;
    world.spawnScorePopup3D?.(pos, label, '#FFE680');

    if (pipBrew >= PIP_BREW_MAX) {
      sendTip('pip', 'Blub blub! My brew is full (4/4)! Tap me on the desk for a Wild Star!', true);
    } else if (book.isGolden) {
      sendTip('clover', 'Golden Grimoire caught! Sparkling treasure points!', true);
    } else if (streak >= 3 && Math.random() < 0.35) {
      const tip = SUPER_TIPS[tipIndex % SUPER_TIPS.length];
      tipIndex += 1;
      sendTip(tip.who, tip.text);
    }

    if (streak > 0 && streak % 5 === 0 && wildCharges < MAX_WILD_CHARGES) {
      wildCharges += 1;
      world.spawnScorePopup3D?.(
        pos.clone().add(new THREE.Vector3(0, 0.72, 0)),
        '+1 WILD STAR!',
        '#FFF3A8'
      );
    }

    // Star Glitter finish grants +3 Moonlight instead of +2
    const moonGain = proj.isCustom && proj.customFinish === 'glitter' ? 3 : 2;
    addMoonlightCharge(moonGain);

    // Advance Barnaby's 3-Step Spell Recipe
    const isPriority = book.isHexed || book.isGolden || book.isBoss;
    advanceRecipe(book.family.id, isPriority, pos, proj.ribbonKey);

    if (book.isHexed) {
      callbacks.onEvent?.('hex_calmed', { points: pts });
    }
    callbacks.onEvent?.('catch', {
      isMatch: true,
      isHexed: book.isHexed,
      isGolden: book.isGolden,
      isCustom: proj.isCustom,
      isSlingshot: proj.isSlingshot,
      streak,
      calmedCount
    });

    advanceQuestChapterCheck();
    startTuckingBook(book, proj.mesh);
    ensureBookPopulation();
    updateBookHalos();
    emitHud();
  }

  function launchBookmarkAt(targetBook, fallbackWorldPos = null, isSlingshot = false) {
    if (phase !== 'playing') return;

    const useWild = activeRibbonId === 'wild' && wildCharges > 0;
    const ribbonKey = useWild ? 'wild' : (activeRibbonId === 'custom' && equippedCustom ? 'custom' : activeRibbonId);

    // Check Silk Spool ammo economy (Wild Star bypasses spool)
    if (!useWild && (spools[ribbonKey] ?? 0) <= 0) {
      audio.playEmptySpool();
      const anchor = getDeskAnchor();
      world.spawnScorePopup3D?.(anchor.clone().add(new THREE.Vector3(0, 0.9, -0.3)), 'SPOOL REWINDING!', '#FFD39E');
      sendTip('clover', 'That spool is rewinding! Swap colors or tap me to refill all spools!', true);
      emitHud();
      return;
    }

    const cfg = useWild ? WILD_CONFIG : getActiveConfig();
    const matchFamilies = useWild ? ['any'] : getActiveMatchFamilies().slice();

    if (useWild) {
      wildCharges = Math.max(0, wildCharges - 1);
      activeRibbonId = previousRibbonId && previousRibbonId !== 'wild' ? previousRibbonId : 'maple';
      rebuildPreviewBookmark();
      updateBookHalos();
    } else {
      spools[ribbonKey] = Math.max(0, spools[ribbonKey] - 1);
    }

    const startPos = getDeskAnchor().clone().add(new THREE.Vector3(0, 0.35, -0.35));
    let mesh;
    try {
      mesh = createBookmark3D(cfg);
    } catch {
      mesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.9, 0.06),
        new THREE.MeshStandardMaterial({ color: cfg.color || '#C9385B' })
      );
    }
    mesh.scale.setScalar(isSlingshot ? 0.84 : 0.76);
    mesh.position.copy(startPos);
    rootGroup.add(mesh);

    const endPos = targetBook
      ? targetBook.mesh.position.clone()
      : (fallbackWorldPos ? fallbackWorldPos.clone() : new THREE.Vector3(0, 1.2, 0));

    projectiles.push({
      mesh,
      startPos,
      endPos,
      targetBook: targetBook || null,
      progress: 0,
      duration: targetBook ? (isSlingshot ? 0.24 : 0.34) : 0.38,
      arcHeight: isSlingshot ? randRange(0.95, 1.25) : randRange(1.25, 1.75),
      glowColor: isSlingshot ? '#FFE680' : (cfg.glow || '#FFE680'),
      ribbonKey,
      isWild: useWild,
      isSlingshot,
      isCustom: Boolean(cfg.isCustom && !useWild),
      customFinish: cfg.isCustom ? cfg.finish : null,
      matchFamilies,
      dodgeChecked: false,
      sparkleAcc: 0
    });

    previewPop = 0.85;
    audio.playThrow();
    emitHud();
  }

  function interactWithPip() {
    if (!world || !world.pipMesh) return;
    world.pipMesh.userData?.bounce?.();
    audio.playPip();
    const pos = getWorldPositionSafe(world.pipMesh, tmpVecA) || new THREE.Vector3(-2.4, -1.2, 3.2);
    world.spawnBurst3D?.(pos.clone().add(new THREE.Vector3(0, 0.65, 0)), '#6BF2B9', 22);
    callbacks.onEvent?.('pet_tap', { pet: 'pip' });

    if (phase === 'playing' && pipBrew >= PIP_BREW_MAX) {
      pipBrew = 0;
      if (wildCharges < MAX_WILD_CHARGES) {
        wildCharges += 1;
        world.spawnScorePopup3D?.(
          pos.clone().add(new THREE.Vector3(0, 1.15, 0)),
          '+1 WILD STAR!',
          '#6BF2B9'
        );
        sendTip('pip', 'Blub blub! Brew complete! Rainbow Wild Star ready in your dock!', true);
      } else {
        addScorePoints(40, { isPet: true, pet: 'pip' });
        world.spawnScorePopup3D?.(pos.clone().add(new THREE.Vector3(0, 1.15, 0)), '+40 BUBBLES!', '#6BF2B9');
        sendTip('pip', 'Wild Stars are full! Enjoy +40 bubbly points!', true);
      }
      emitHud();
    } else if (phase === 'playing') {
      const left = PIP_BREW_MAX - pipBrew;
      sendTip('pip', `Blub blub! Match ${left} more book${left === 1 ? '' : 's'} to finish brewing a Wild Star!`, true);
    } else {
      sendTip('pip', 'Blub blub! Match books in Spell Quest to brew Wild Stars!', true);
    }
  }

  function interactWithClover() {
    if (!world || !world.cloverMesh) return;
    world.cloverMesh.userData?.pounce?.();
    audio.playClover();
    const pos = getWorldPositionSafe(world.cloverMesh, tmpVecA) || new THREE.Vector3(2.4, -1.2, 3.2);
    world.spawnBurst3D?.(pos.clone().add(new THREE.Vector3(0, 0.55, 0)), '#F5C656', 20);
    callbacks.onEvent?.('pet_tap', { pet: 'clover' });

    if (phase === 'playing' && cloverCooldown <= 0) {
      cloverCooldown = CLOVER_COOLDOWN;
      cloverFreezeTimer = CLOVER_FREEZE_DURATION;
      spools = createInitialSpools();
      spoolTimers = createInitialSpoolTimers();
      audio.playSlowMo();
      world.spawnScorePopup3D?.(
        pos.clone().add(new THREE.Vector3(0, 1.15, 0)),
        'TIME-PURR + FULL SPOOLS!',
        '#FFE680'
      );
      sendTip('clover', 'Purr! Time slowed by 80% for 4s and ALL Silk Spools refilled!', true);
      emitHud();
    } else if (phase === 'playing') {
      sendTip('clover', `Purr! Time-Purr recharges in ${Math.ceil(cloverCooldown)}s!`, true);
    } else {
      sendTip('clover', 'Purr! Tap me during play to slow time and refill Silk Spools!', true);
    }
  }

  function extractPointerCoords(argA, argB) {
    const dom = world && world.renderer ? world.renderer.domElement : null;
    const rect = dom ? dom.getBoundingClientRect() : { left: 0, top: 0, width: window.innerWidth || 1280, height: window.innerHeight || 800 };

    if (argA && typeof argA === 'object') {
      const touch = argA.touches && argA.touches[0] ? argA.touches[0] : (argA.changedTouches && argA.changedTouches[0] ? argA.changedTouches[0] : null);
      const cx = touch ? touch.clientX : argA.clientX;
      const cy = touch ? touch.clientY : argA.clientY;
      const nx = ((cx - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      const ny = -((cy - rect.top) / Math.max(1, rect.height)) * 2 + 1;
      return { nx, ny, clientX: cx, clientY: cy };
    }

    if (typeof argA === 'number' && typeof argB === 'number') {
      if (Math.abs(argA) <= 1.05 && Math.abs(argB) <= 1.05) {
        return {
          nx: argA,
          ny: argB,
          clientX: rect.left + ((argA + 1) * 0.5) * rect.width,
          clientY: rect.top + ((1 - argB) * 0.5) * rect.height
        };
      }
      const nx = ((argA - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      const ny = -((argB - rect.top) / Math.max(1, rect.height)) * 2 + 1;
      return { nx, ny, clientX: argA, clientY: argB };
    }

    return { nx: 0, ny: 0, clientX: 0, clientY: 0 };
  }

  function findInteractiveToy(nx, ny) {
    if (!world || !world.camera) return null;
    pointerNDC.set(nx, ny);
    raycaster.setFromCamera(pointerNDC, world.camera);

    const targets = [];
    if (world.pipMesh) targets.push(world.pipMesh);
    if (world.cloverMesh) targets.push(world.cloverMesh);
    if (targets.length > 0) {
      const hits = raycaster.intersectObjects(targets, true);
      for (let i = 0; i < hits.length; i += 1) {
        let obj = hits[i].object;
        while (obj) {
          if (obj.userData && (obj.userData.interactive === 'pip' || obj.userData.interactive === 'clover')) {
            return obj.userData.interactive;
          }
          obj = obj.parent;
        }
      }
    }

    if (world.pipMesh) {
      const pPos = getWorldPositionSafe(world.pipMesh, tmpVecA);
      if (pPos && raycaster.ray.distanceToPoint(pPos) < 1.0) return 'pip';
    }
    if (world.cloverMesh) {
      const cPos = getWorldPositionSafe(world.cloverMesh, tmpVecB);
      if (cPos && raycaster.ray.distanceToPoint(cPos) < 1.0) return 'clover';
    }
    return null;
  }

  function findBookUnderPointer(nx, ny, magneticMultiplier = 1.0) {
    if (!world || !world.camera) return null;
    pointerNDC.set(nx, ny);
    raycaster.setFromCamera(pointerNDC, world.camera);

    let bestBook = null;
    let bestScore = Infinity;

    for (let i = 0; i < books.length; i += 1) {
      const b = books[i];
      if (b.state !== 'flying') continue;
      const distToRay = raycaster.ray.distanceToPoint(b.mesh.position);
      const radius = b.hitRadius * magneticMultiplier;
      if (distToRay <= radius) {
        const normalized = distToRay / radius;
        if (normalized < bestScore) {
          bestScore = normalized;
          bestBook = b;
        }
      }
    }

    if (bestBook) return bestBook;

    // Tight honest screen-space NDC check (no wide auto-homing across empty air!)
    const screenThreshold = 0.11 * magneticMultiplier;
    let bestNdcDist = screenThreshold;
    for (let i = 0; i < books.length; i += 1) {
      const b = books[i];
      if (b.state !== 'flying') continue;
      tmpVecA.copy(b.mesh.position).project(world.camera);
      const d = Math.hypot(tmpVecA.x - nx, tmpVecA.y - ny);
      if (d < bestNdcDist) {
        bestNdcDist = d;
        bestBook = b;
      }
    }
    return bestBook;
  }

  function computeAimPoint(nx, ny) {
    if (!world || !world.camera) return new THREE.Vector3(0, 1.0, 0.15);
    pointerNDC.set(nx, ny);
    raycaster.setFromCamera(pointerNDC, world.camera);
    const hit = new THREE.Vector3();
    if (raycaster.ray.intersectPlane(aimPlane, hit)) {
      hit.x = THREE.MathUtils.clamp(hit.x, -4.6, 4.6);
      hit.y = THREE.MathUtils.clamp(hit.y, -0.6, 3.2);
      return hit;
    }
    return new THREE.Vector3(nx * 3.5, 1.1 + ny * 1.6, 0.15);
  }

  function updateTrajectoryArc(t) {
    if (!isDragging || phase !== 'playing') {
      aimGroup.visible = false;
      lockRingMesh.visible = false;
      return;
    }

    aimGroup.visible = true;
    const start = getDeskAnchor().clone().add(new THREE.Vector3(0, 0.35, -0.35));
    const end = lockedBook ? lockedBook.mesh.position.clone() : aimTargetPos;
    const mid = start.clone().lerp(end, 0.5);
    mid.y += 1.25;

    const activeCfg = getActiveConfig();
    const isMatch = lockedBook && doesBookMatchActive(lockedBook);
    dotMat.color.set(isMatch ? '#FFE680' : lockedBook ? '#FF6B8A' : (activeCfg.glow || '#FFE896'));

    for (let i = 0; i < AIM_DOT_COUNT; i += 1) {
      const u = ((i / AIM_DOT_COUNT) + (t * 1.1) % (1 / AIM_DOT_COUNT));
      const clampedU = Math.min(1, Math.max(0, u));
      const inv = 1 - clampedU;
      const dot = aimDots[i];
      dot.position.set(
        inv * inv * start.x + 2 * inv * clampedU * mid.x + clampedU * clampedU * end.x,
        inv * inv * start.y + 2 * inv * clampedU * mid.y + clampedU * clampedU * end.y,
        inv * inv * start.z + 2 * inv * clampedU * mid.z + clampedU * clampedU * end.z
      );
      dot.scale.setScalar(0.72 + Math.sin(clampedU * Math.PI) * 0.55);
    }

    if (lockedBook && lockedBook.state === 'flying') {
      lockRingMesh.visible = true;
      lockRingMesh.position.copy(lockedBook.mesh.position);
      if (world && world.camera) {
        lockRingMesh.quaternion.copy(world.camera.quaternion);
      }
      const s = (lockedBook.isBoss ? 1.55 : 1.0) * (1 + Math.sin(t * 9) * 0.08);
      lockRingMesh.scale.setScalar(s);
      lockRingMat.color.set(isMatch ? '#FFE680' : '#FF6B8A');
    } else {
      lockRingMesh.visible = false;
    }
  }

  function smartSwitchUrgentRibbon() {
    const flying = books.filter((b) => b.state === 'flying');
    if (flying.length === 0) return;

    // 1. Most urgent hexed book
    const hexed = flying
      .filter((b) => b.isHexed)
      .sort((a, b) => (b.hexTimer / b.hexMaxTime) - (a.hexTimer / a.hexMaxTime));
    if (hexed.length > 0) {
      const req = getBookRequiredFamilies(hexed[0]);
      if (req[0] && FAMILY_MAP[req[0]]) {
        setActiveRibbon(req[0]);
        return;
      }
    }

    // 2. Boss unbroken seal
    const boss = getActiveBoss();
    if (boss) {
      const req = getBookRequiredFamilies(boss);
      if (req[0] && FAMILY_MAP[req[0]]) {
        setActiveRibbon(req[0]);
        return;
      }
    }

    // 3. Next Recipe step
    const nextRecipeId = recipe.steps[recipe.index];
    if (nextRecipeId && FAMILY_MAP[nextRecipeId]) {
      setActiveRibbon(nextRecipeId);
    }
  }

  // Public API methods
  function start(selectedMode = 'quest') {
    mode = selectedMode === 'rush' || selectedMode === 'cozy' ? selectedMode : 'quest';
    phase = 'playing';
    score = 0;
    streak = 0;
    maxStreak = 0;
    calmedCount = 0;

    chapter = 1;
    chapterCatches = 0;
    chapterGoal = chapterGoalFor(1);
    bossSpawnedForChapter = false;
    lanterns = MAX_LANTERNS;
    spools = createInitialSpools();
    spoolTimers = createInitialSpoolTimers();
    recipesCast = 0;
    pipBrew = 0;
    cloverCooldown = CLOVER_INITIAL_COOLDOWN;
    cloverFreezeTimer = 0;
    rollNewRecipe();

    moonlightCharge = 0;
    moonlightTimer = 0;
    wildCharges = 0;
    timeLeft = mode === 'rush' ? RUSH_DURATION : null;
    spawnsSinceHex = 0;
    spawnsSinceGolden = 0;
    hudTimer = 0;

    if (activeRibbonId === 'wild') {
      activeRibbonId = equippedCustom ? 'custom' : 'maple';
    }

    world.setMoonlightFever?.(false);
    clearEntities();
    rebuildPreviewBookmark();

    // Seed 5 varied flying books including active match & next recipe color
    const activeFams = getActiveMatchFamilies();
    const firstFam = FAMILY_MAP[activeFams[0]] || FAMILIES[0];
    const recipeFam = FAMILY_MAP[recipe.steps[0]] || FAMILIES[1];
    spawnBook({ family: firstFam, isHexed: false });
    spawnBook({ family: recipeFam.id === firstFam.id ? FAMILIES[1] : recipeFam, isHexed: true });
    for (let i = 0; i < 3; i += 1) {
      const fam = FAMILIES[(i + 2) % FAMILIES.length];
      spawnBook({ family: fam, isHexed: false });
    }

    updateBookHalos();
    emitHud();
    sendTip(
      'madeline',
      mode === 'quest'
        ? 'Spell Quest! Match ribbon colors to books before ticking Hex rings zap your 3 Lanterns!'
        : mode === 'rush'
          ? '60s Star Rush! Match colors fast and complete Recipes for +5s bonus time!'
          : 'Cozy Practice! Learn Color-Lock matching, Recipes, and Drag-Slingshots at your own pace!',
      true
    );
  }

  function pause() {
    if (phase === 'playing') {
      phase = 'paused';
      isPointerDown = false;
      isDragging = false;
      aimGroup.visible = false;
      emitHud();
    }
  }

  function resume() {
    if (phase === 'paused') {
      phase = 'playing';
      emitHud();
    }
  }

  function setActiveRibbon(id) {
    if (id === 'wild') {
      if (wildCharges <= 0) return false;
      if (activeRibbonId !== 'wild') previousRibbonId = activeRibbonId;
      activeRibbonId = 'wild';
    } else if (id === 'custom' || (equippedCustom && id === equippedCustom.id)) {
      if (!equippedCustom) return false;
      activeRibbonId = 'custom';
      previousRibbonId = 'custom';
    } else if (FAMILY_MAP[id]) {
      activeRibbonId = id;
      previousRibbonId = id;
    } else {
      return false;
    }

    audio.playSelect();
    rebuildPreviewBookmark();
    updateBookHalos();
    callbacks.onEvent?.('ribbon_change', { ribbonId: activeRibbonId });
    emitHud();
    return true;
  }

  function setEquippedCustom(bm) {
    equippedCustom = normalizeCustomBookmark(bm);
    if (equippedCustom) {
      activeRibbonId = 'custom';
      previousRibbonId = 'custom';
    } else if (activeRibbonId === 'custom') {
      activeRibbonId = 'maple';
      previousRibbonId = 'maple';
    }
    rebuildPreviewBookmark();
    updateBookHalos();
    emitHud();
  }

  function handlePointerDown(argA, argB) {
    const { nx, ny, clientX, clientY } = extractPointerCoords(argA, argB);
    world.setPointerNDC?.(nx, ny);

    const toy = findInteractiveToy(nx, ny);
    if (toy === 'pip') {
      interactWithPip();
      return;
    }
    if (toy === 'clover') {
      interactWithClover();
      return;
    }

    if (phase !== 'playing') return;

    isPointerDown = true;
    isDragging = false;
    downTime = elapsed;
    downClientX = clientX;
    downClientY = clientY;
    downBook = findBookUnderPointer(nx, ny, 1.05);
    lockedBook = downBook;
    aimTargetPos.copy(computeAimPoint(nx, ny));
  }

  function handlePointerMove(argA, argB) {
    const { nx, ny, clientX, clientY } = extractPointerCoords(argA, argB);
    world.setPointerNDC?.(nx, ny);

    if (!isPointerDown || phase !== 'playing') return;

    const moveDist = Math.hypot(clientX - downClientX, clientY - downClientY);
    if (moveDist > 16) {
      isDragging = true;
    }
    if (isDragging) {
      aimTargetPos.copy(computeAimPoint(nx, ny));
      lockedBook = findBookUnderPointer(nx, ny, 1.35);
    }
  }

  function handlePointerUp(argA, argB) {
    if (!isPointerDown) return;
    const { nx, ny } = extractPointerCoords(argA, argB);
    const wasDragging = isDragging;
    const heldTime = elapsed - downTime;
    const targetFromDown = downBook;
    const targetFromDrag = lockedBook;

    isPointerDown = false;
    isDragging = false;
    downBook = null;
    lockedBook = null;
    aimGroup.visible = false;
    lockRingMesh.visible = false;

    if (phase !== 'playing') return;

    if (wasDragging) {
      const isCharged = heldTime >= 0.25 || Boolean(targetFromDrag);
      const finalTarget = targetFromDrag || findBookUnderPointer(nx, ny, 1.35);
      launchBookmarkAt(finalTarget, aimTargetPos, isCharged);
      return;
    }

    // Honest tap hit check (no 2.0x empty-air auto-homing!)
    const tapTarget =
      (targetFromDown && targetFromDown.state === 'flying' ? targetFromDown : null) ||
      findBookUnderPointer(nx, ny, 1.05);

    if (tapTarget) {
      launchBookmarkAt(tapTarget, null, false);
    } else {
      // Throw straight into empty air -> genuine miss!
      const aimPos = computeAimPoint(nx, ny);
      launchBookmarkAt(null, aimPos, false);
    }
  }

  function handleKeyDown(eventOrKey) {
    const key = typeof eventOrKey === 'string' ? eventOrKey : eventOrKey && eventOrKey.key;
    const code = typeof eventOrKey === 'object' && eventOrKey ? eventOrKey.code : '';
    if (!key && !code) return;

    if (
      typeof eventOrKey === 'object' &&
      eventOrKey &&
      eventOrKey.target &&
      /INPUT|TEXTAREA|SELECT/i.test(eventOrKey.target.tagName || '')
    ) {
      return;
    }

    if (key === '1') {
      setActiveRibbon('maple');
    } else if (key === '2') {
      setActiveRibbon('moon');
    } else if (key === '3') {
      setActiveRibbon('sprout');
    } else if (key === '4') {
      setActiveRibbon('potion');
    } else if (key === '5') {
      if (equippedCustom) setActiveRibbon('custom');
    } else if (key === '6' || key === 'w' || key === 'W') {
      if (wildCharges > 0) setActiveRibbon('wild');
    } else if (key === ' ' || code === 'Space' || key === 'Space') {
      if (phase === 'playing') {
        if (typeof eventOrKey === 'object' && eventOrKey.preventDefault) {
          eventOrKey.preventDefault();
        }
        smartSwitchUrgentRibbon();
      }
    }
  }

  function update(dt, time = 0) {
    const safeDt = Math.min(0.05, Math.max(0.001, dt || 0.016));
    elapsed += safeDt;
    const t = time || elapsed;

    // Update desk preview bookmark
    const anchor = getDeskAnchor();
    previewGroup.visible = phase === 'playing' || phase === 'demo';
    if (previewGroup.visible) {
      previewGroup.position.set(
        anchor.x + (isDragging ? (aimTargetPos.x - anchor.x) * 0.08 : 0),
        anchor.y + 0.42 + Math.sin(t * 2.8) * 0.07 - (isDragging ? 0.14 : 0),
        anchor.z - 0.55 + (isDragging ? 0.18 : 0)
      );
      previewGroup.rotation.y = Math.sin(t * 1.6) * 0.25 + (isDragging ? (aimTargetPos.x * -0.06) : 0);
      previewGroup.rotation.z = Math.sin(t * 2.1) * 0.06;
      previewGroup.rotation.x = isDragging ? -0.35 : -0.14;

      if (previewPop > 0) {
        previewPop = Math.max(0, previewPop - safeDt * 4.2);
        previewGroup.scale.setScalar(1 + Math.sin(previewPop * Math.PI) * 0.26);
      } else {
        previewGroup.scale.setScalar(1);
      }

      if (previewMesh && previewMesh.userData?.update) {
        previewMesh.userData.update(safeDt, t);
      }
    }

    if (phase === 'paused') return;

    const worldTimeScale = cloverFreezeTimer > 0 ? 0.2 : 1.0;

    if (phase === 'playing') {
      let hudDirty = false;

      // Parallel Silk Spool Recharge
      for (const key of ['maple', 'moon', 'sprout', 'potion', 'custom']) {
        if (spools[key] < MAX_SPOOL) {
          spoolTimers[key] += safeDt;
          if (spoolTimers[key] >= SPOOL_RECHARGE_SEC) {
            spoolTimers[key] -= SPOOL_RECHARGE_SEC;
            spools[key] = Math.min(MAX_SPOOL, spools[key] + 1);
            hudDirty = true;
          }
        }
      }

      // Clover Time-Purr cooldown & slow-mo timer
      if (cloverCooldown > 0) {
        const prevSec = Math.ceil(cloverCooldown);
        cloverCooldown = Math.max(0, cloverCooldown - safeDt);
        if (Math.ceil(cloverCooldown) !== prevSec || cloverCooldown === 0) hudDirty = true;
      }
      if (cloverFreezeTimer > 0) {
        cloverFreezeTimer = Math.max(0, cloverFreezeTimer - safeDt);
        if (cloverFreezeTimer === 0) hudDirty = true;
      }

      // Moonlight Fever countdown
      if (moonlightTimer > 0) {
        moonlightTimer = Math.max(0, moonlightTimer - safeDt);
        if (moonlightTimer === 0) {
          world.setMoonlightFever?.(false);
          callbacks.onEvent?.('moonlight_end', {});
          updateBookHalos();
          hudDirty = true;
        }
      }

      // 60s Rush clock
      if (mode === 'rush' && timeLeft !== null) {
        const prevSec = Math.ceil(timeLeft);
        timeLeft = Math.max(0, timeLeft - safeDt);
        if (Math.ceil(timeLeft) !== prevSec) hudDirty = true;
        if (timeLeft <= 0) {
          endRound('rush');
          return;
        }
      }

      hudTimer += safeDt;
      if (hudDirty || (moonlightTimer > 0 && hudTimer >= 0.12)) {
        hudTimer = 0;
        emitHud();
      }
    }

    ensureBookPopulation();

    const aspectScale = getAspectFactor();

    // Update flying & tucking books
    for (let i = books.length - 1; i >= 0; i -= 1) {
      const b = books[i];
      if (b.state === 'flying') {
        const effDt = safeDt * worldTimeScale;
        b.lifeTimer += effDt;
        if (b.spawnProgress < 1) {
          b.spawnProgress = Math.min(1, b.spawnProgress + safeDt * 2.1);
        }
        const sp = easeOutCubic(b.spawnProgress);

        // Swift dodge lateral juke decay
        if (b.dodgeTimer > 0) {
          b.dodgeTimer = Math.max(0, b.dodgeTimer - safeDt);
          b.dodgeOffsetX += b.dodgeVelX * safeDt;
          b.dodgeVelX *= Math.pow(0.08, safeDt);
        } else {
          b.dodgeOffsetX *= Math.pow(0.18, safeDt);
        }

        const motionT = b.lifeTimer + b.orbitPhase;
        const ox = Math.sin(motionT * b.orbitSpeedX) * b.orbitAmpX * aspectScale;
        const oy = Math.cos(motionT * b.orbitSpeedY * 1.15) * b.orbitAmpY;
        const oz = Math.sin(motionT * 0.7) * b.orbitAmpZ;

        const targetX = THREE.MathUtils.clamp(b.homePos.x + ox + b.dodgeOffsetX, -4.1 * aspectScale, 4.1 * aspectScale);
        const targetY = THREE.MathUtils.clamp(b.homePos.y + oy, -0.35, 2.55);
        const targetZ = THREE.MathUtils.clamp(b.homePos.z + oz, -2.1, 1.35);

        b.mesh.position.set(
          THREE.MathUtils.lerp(b.startPos.x, targetX, sp),
          THREE.MathUtils.lerp(b.startPos.y, targetY, sp),
          THREE.MathUtils.lerp(b.startPos.z, targetZ, sp)
        );

        b.mesh.rotation.y = Math.sin(motionT * b.orbitSpeedX) * 0.28;
        b.mesh.rotation.z = Math.cos(motionT * b.orbitSpeedX) * (b.isHexed ? 0.24 : 0.11);
        b.mesh.rotation.x = Math.sin(motionT * 1.5) * 0.08;

        let scaleMul = sp;
        if (b.recoilTimer > 0) {
          b.recoilTimer = Math.max(0, b.recoilTimer - safeDt);
          const punch = Math.sin((b.recoilTimer / 0.35) * Math.PI);
          scaleMul *= 1 + punch * 0.2;
          b.mesh.rotation.z += Math.sin(t * 36) * 0.16 * punch;
        }
        b.mesh.scale.setScalar(Math.max(0.01, scaleMul));

        // Ticking Hex & Boss mischief timers (paused during Moonlight Fever, slowed during Time-Purr!)
        if (phase === 'playing' && moonlightTimer <= 0 && (b.isHexed || b.isBoss)) {
          b.hexTimer += effDt;
          const urgency = Math.min(1, b.hexTimer / b.hexMaxTime);
          b.mesh.userData?.setHexUrgency?.(urgency);
          if (urgency >= 0.72 && !b.hexWarned) {
            b.hexWarned = true;
            audio.playHexWarn();
          }
          if (b.hexTimer >= b.hexMaxTime) {
            triggerHexZap(b);
            if (phase === 'ended') return;
          }
        }

        b.mesh.userData?.update?.(effDt, t + b.orbitPhase);

        if (b.halo && b.halo.visible) {
          if (b.halo.userData && typeof b.halo.userData.update === 'function') {
            b.halo.userData.update(safeDt, t + b.orbitPhase);
            if (b.isBoss) b.halo.scale.multiplyScalar(1.68);
            else if (b.isGolden) b.halo.scale.multiplyScalar(1.18);
          }
        }

        if (b.isGolden) {
          if (Math.random() < safeDt * 12) {
            spawnSparkleParticle(b.mesh.position, '#FFE680', 0.8);
          }
          if (b.lifeTimer > b.goldenMaxLife) {
            rootGroup.remove(b.mesh);
            books.splice(i, 1);
          }
        }
      } else if (b.state === 'tucking') {
        b.tuckProgress = Math.min(1, b.tuckProgress + safeDt * 1.65);
        const u = easeInOutQuad(b.tuckProgress);
        const midX = (b.tuckStart.x + b.tuckEnd.x) * 0.5;
        const midY = Math.max(b.tuckStart.y, b.tuckEnd.y) + 1.1;
        const midZ = (b.tuckStart.z + b.tuckEnd.z) * 0.5;
        const inv = 1 - u;
        b.mesh.position.set(
          inv * inv * b.tuckStart.x + 2 * inv * u * midX + u * u * b.tuckEnd.x,
          inv * inv * b.tuckStart.y + 2 * inv * u * midY + u * u * b.tuckEnd.y,
          inv * inv * b.tuckStart.z + 2 * inv * u * midZ + u * u * b.tuckEnd.z
        );

        b.mesh.userData?.update?.(safeDt, t);
        b.mesh.rotation.x = THREE.MathUtils.lerp(b.mesh.rotation.x, 0, safeDt * 8);
        b.mesh.rotation.z = THREE.MathUtils.lerp(b.mesh.rotation.z, 0, safeDt * 8);
        b.mesh.rotation.y += safeDt * 4.5 * (1 - u);

        let sc = THREE.MathUtils.lerp(1.0, b.isBoss ? 0.42 : 0.56, u);
        if (b.squashTimer > 0) {
          b.squashTimer = Math.max(0, b.squashTimer - safeDt);
          sc *= 1 + Math.sin((b.squashTimer / 0.26) * Math.PI) * 0.28;
        }
        b.mesh.scale.setScalar(sc);

        if (b.tuckProgress >= 1) {
          const slot = b.targetShelfIndex;
          if (shelfBooks[slot]) rootGroup.remove(shelfBooks[slot]);
          b.mesh.position.copy(b.tuckEnd);
          b.mesh.rotation.set(0, 0, 0);
          shelfBooks[slot] = b.mesh;
          world.spawnBurst3D?.(b.tuckEnd, b.family.glow || '#FFE680', 10);
          books.splice(i, 1);
        }
      }
    }

    // Update flying bookmark projectiles
    for (let i = projectiles.length - 1; i >= 0; i -= 1) {
      const p = projectiles[i];
      p.progress = Math.min(1, p.progress + safeDt / p.duration);

      // Swift Dodger Book evades quick non-slingshot taps!
      if (
        p.targetBook &&
        p.targetBook.state === 'flying' &&
        p.targetBook.isSwift &&
        !p.targetBook.shieldActive &&
        !p.isSlingshot &&
        !p.isWild &&
        !p.dodgeChecked &&
        cloverFreezeTimer <= 0 &&
        moonlightTimer <= 0 &&
        p.progress >= 0.65
      ) {
        p.dodgeChecked = true;
        const b = p.targetBook;
        b.dodgeVelX = (b.mesh.position.x > 0 ? -1 : 1) * 4.6;
        b.dodgeTimer = 0.45;
        p.endPos.copy(b.mesh.position).add(new THREE.Vector3(0, 0.3, -1.2));
        p.targetBook = null;
        streak = 0;
        audio.playDodge();
        world.spawnScorePopup3D?.(b.mesh.position, 'DODGED! DRAG TO AIM!', '#FFE680');
        sendTip('clover', 'Whoosh! Swift books dodge quick taps. Hold and drag a Slingshot!', true);
        emitHud();
      } else if (p.targetBook && p.targetBook.state === 'flying') {
        p.endPos.copy(p.targetBook.mesh.position);
      }

      const u = p.progress;
      const inv = 1 - u;
      const midX = (p.startPos.x + p.endPos.x) * 0.5;
      const midY = Math.max(p.startPos.y, p.endPos.y) + p.arcHeight;
      const midZ = (p.startPos.z + p.endPos.z) * 0.5;

      p.mesh.position.set(
        inv * inv * p.startPos.x + 2 * inv * u * midX + u * u * p.endPos.x,
        inv * inv * p.startPos.y + 2 * inv * u * midY + u * u * p.endPos.y,
        inv * inv * p.startPos.z + 2 * inv * u * midZ + u * u * p.endPos.z
      );

      p.mesh.rotation.x += safeDt * (p.isSlingshot ? 18 : 13);
      p.mesh.rotation.y += safeDt * 7;
      p.mesh.rotation.z = Math.sin(u * Math.PI) * 0.5;
      p.mesh.userData?.update?.(safeDt, t);

      p.sparkleAcc += safeDt;
      if (p.sparkleAcc >= (p.isSlingshot ? 0.015 : 0.024)) {
        p.sparkleAcc = 0;
        spawnSparkleParticle(p.mesh.position, p.isWild ? '#FFF3A8' : p.glowColor, p.isSlingshot ? 1.2 : 0.9);
      }

      if (p.progress >= 1) {
        projectiles.splice(i, 1);
        if (p.targetBook && p.targetBook.state === 'flying') {
          resolveBookImpact(p);
        } else {
          // Honest empty-air miss!
          streak = 0;
          audio.playBounce();
          world.spawnBurst3D?.(p.endPos, p.glowColor, 8);
          world.spawnScorePopup3D?.(p.endPos, 'MISS!', '#CFE0DC');
          rootGroup.remove(p.mesh);
          emitHud();
        }
      }
    }

    // Update bouncing deflected bookmarks (wrong color bounce physics)
    for (let i = bouncingBookmarks.length - 1; i >= 0; i -= 1) {
      const bb = bouncingBookmarks[i];
      bb.life += safeDt;
      if (bb.life >= bb.maxLife) {
        rootGroup.remove(bb.mesh);
        bouncingBookmarks.splice(i, 1);
        continue;
      }
      bb.vel.y -= 10.5 * safeDt;
      bb.mesh.position.addScaledVector(bb.vel, safeDt);
      bb.mesh.rotation.x += bb.spinX * safeDt;
      bb.mesh.rotation.z += bb.spinZ * safeDt;
      const fade = 1 - bb.life / bb.maxLife;
      bb.mesh.scale.setScalar(0.76 * fade);
    }

    // Update Hex Zap beams
    for (let i = hexBeams.length - 1; i >= 0; i -= 1) {
      const hb = hexBeams[i];
      hb.life += safeDt;
      if (hb.life >= hb.maxLife) {
        rootGroup.remove(hb.line);
        hb.line.geometry.dispose();
        hb.line.material.dispose();
        hexBeams.splice(i, 1);
        continue;
      }
      hb.line.material.opacity = 1 - hb.life / hb.maxLife;
    }

    // Update sparkle trail particles
    for (let i = trailParticles.length - 1; i >= 0; i -= 1) {
      const tp = trailParticles[i];
      tp.life += safeDt;
      if (tp.life >= tp.maxLife) {
        rootGroup.remove(tp.mesh);
        tp.mesh.material.dispose();
        trailParticles.splice(i, 1);
        continue;
      }
      const frac = tp.life / tp.maxLife;
      tp.mesh.position.addScaledVector(tp.vel, safeDt);
      tp.mesh.rotation.y += safeDt * 5;
      tp.mesh.rotation.x += safeDt * 4;
      tp.mesh.scale.setScalar(tp.baseScale * (1 - frac));
      tp.mesh.material.opacity = 1 - frac;
    }

    updateTrajectoryArc(t);
  }

  // Initialize demo books right away so the background library is alive on load
  rebuildPreviewBookmark();
  for (let i = 0; i < 4; i += 1) {
    spawnBook({ family: FAMILIES[i % FAMILIES.length], isHexed: i === 2 });
  }
  emitHud();

  return {
    start,
    pause,
    resume,
    setActiveRibbon,
    setEquippedCustom,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    handleKeyDown,
    update,
    getState
  };
}
