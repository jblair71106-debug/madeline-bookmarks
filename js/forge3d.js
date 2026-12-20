import * as THREE from '../vendor/three.module.js';
import { createBookmark3D } from './models3d.js';
import { FAMILY_MAP, RIBBON_COLORS, TASSEL_COLORS, PATTERNS, FINISHES, CHARMS } from './data.js';
import { resolveCustomMatchFamilies } from './game3d.js';
import { audio } from './audio.js';

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function charmPathSVG(charm) {
  switch (charm) {
    case 'moon':
      return `<path d="M29 38a9 9 0 1 1-9.5-11.2 7 7 0 0 0 9.5 11.2z" fill="#FFF7DF" stroke="#E8B54C" stroke-width="1.2"/>`;
    case 'leaf':
      return `<path d="M24 23l2.2 4.5 4.8-1.4-2.3 4.4 4.1 2.2-5 1.8.8 4-4.6-2.4-4.6 2.4.8-4-5-1.8 4.1-2.2-2.3-4.4 4.8 1.4L24 23z" fill="#FFF7DF" stroke="#E8B54C" stroke-width="1.1"/>`;
    case 'potion':
      return `<path d="M21.5 23h5v3.2l4.2 6.8a4.5 4.5 0 0 1-3.8 6.8h-5.8a4.5 4.5 0 0 1-3.8-6.8l4.2-6.8V23z" fill="#FFF7DF" stroke="#E8B54C" stroke-width="1.2"/>`;
    case 'hat':
      return `<path d="M24 22l5.2 12.2h4.2c.6 0 .8.8.2 1.2-2.8 1.8-6.4 2.6-9.6 2.6s-6.8-.8-9.6-2.6c-.6-.4-.4-1.2.2-1.2h4.2L24 22z" fill="#FFF7DF" stroke="#E8B54C" stroke-width="1.1"/>`;
    case 'heart':
      return `<path d="M24 39.2s-8.8-5.4-8.8-10.7a4.9 4.9 0 0 1 8.8-3 4.9 4.9 0 0 1 8.8 3c0 5.3-8.8 10.7-8.8 10.7z" fill="#FFF7DF" stroke="#E8B54C" stroke-width="1.1"/>`;
    case 'star':
    default:
      return `<path d="M24 22.5l2.5 5.4 5.9.7-4.4 4 1.2 5.8-5.2-2.9-5.2 2.9 1.2-5.8-4.4-4 5.9-.7 2.5-5.4z" fill="#FFF7DF" stroke="#E8B54C" stroke-width="1.1"/>`;
  }
}

function patternOverlaySVG(pattern) {
  switch (pattern) {
    case 'moons':
      return `<g fill="rgba(255,248,225,0.28)">
        <circle cx="15" cy="18" r="2.2"/><circle cx="33" cy="22" r="1.8"/>
        <circle cx="14" cy="48" r="2.2"/><circle cx="34" cy="52" r="2"/>
      </g>`;
    case 'leaves':
      return `<g fill="rgba(255,236,198,0.26)">
        <ellipse cx="15" cy="19" rx="2.6" ry="1.4" transform="rotate(-30 15 19)"/>
        <ellipse cx="33" cy="21" rx="2.6" ry="1.4" transform="rotate(30 33 21)"/>
        <ellipse cx="15" cy="49" rx="2.6" ry="1.4" transform="rotate(28 15 49)"/>
        <ellipse cx="33" cy="50" rx="2.6" ry="1.4" transform="rotate(-28 33 50)"/>
      </g>`;
    case 'runes':
      return `<g stroke="rgba(255,248,225,0.34)" stroke-width="1.2" fill="none">
        <circle cx="15" cy="19" r="2.2"/><circle cx="33" cy="19" r="2.2"/>
        <path d="M13 49h4M15 47v4M31 49h4M33 47v4"/>
      </g>`;
    case 'stars':
    default:
      return `<g fill="rgba(255,248,225,0.35)">
        <circle cx="14" cy="18" r="1.6"/><circle cx="34" cy="17" r="1.4"/>
        <circle cx="35" cy="47" r="1.6"/><circle cx="14" cy="51" r="1.4"/>
      </g>`;
  }
}

export function renderBookmarkMiniSVG(config) {
  const color = config.color || '#C9385B';
  const dark = config.dark || '#7A1934';
  const tassel = config.tassel || '#F5C656';
  const charm = config.charm || 'star';
  const pattern = config.pattern || 'stars';
  const finish = config.finish || 'velvet';
  const uid = `bm_${Math.random().toString(36).slice(2, 8)}`;

  const gradStops =
    finish === 'rainbow'
      ? `<stop offset="0%" stop-color="#FF7B9C"/><stop offset="35%" stop-color="#F5C656"/><stop offset="68%" stop-color="#4FD1C5"/><stop offset="100%" stop-color="#8A56C8"/>`
      : finish === 'gold'
      ? `<stop offset="0%" stop-color="#FFE694"/><stop offset="48%" stop-color="${color}"/><stop offset="100%" stop-color="${dark}"/>`
      : `<stop offset="0%" stop-color="${color}"/><stop offset="100%" stop-color="${dark}"/>`;

  const glitterOverlay =
    finish === 'glitter' || finish === 'rainbow'
      ? `<g fill="#FFFDF5" opacity="0.65"><circle cx="16" cy="15" r="1"/><circle cx="31" cy="24" r="1.1"/><circle cx="18" cy="44" r="1"/><circle cx="30" cy="54" r="1.1"/></g>`
      : '';

  return `<svg viewBox="0 0 48 68" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs>
      <linearGradient id="${uid}" x1="0" y1="0" x2="1" y2="1">${gradStops}</linearGradient>
    </defs>
    <path d="M24 2v7" stroke="${tassel}" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M21 5.5c1.5 2 4.5 2 6 0" stroke="${tassel}" stroke-width="2" stroke-linecap="round"/>
    <path d="M9 10a4 4 0 0 1 4-4h22a4 4 0 0 1 4 4v52L24 51.5 9 62V10z" fill="url(#${uid})" stroke="#E8B54C" stroke-width="2"/>
    <path d="M12.5 11.5h23v44.2L24 47.6l-11.5 8.1V11.5z" stroke="rgba(248,220,136,0.55)" stroke-width="1" stroke-dasharray="2.5 2"/>
    <circle cx="24" cy="11.5" r="2.2" fill="#122429" stroke="#E8B54C" stroke-width="1.2"/>
    ${patternOverlaySVG(pattern)}
    ${glitterOverlay}
    ${charmPathSVG(charm)}
  </svg>`;
}

function disposeObject3D(obj) {
  if (!obj) return;
  obj.traverse((child) => {
    if (child.geometry) child.geometry.dispose();
    if (child.material) {
      if (Array.isArray(child.material)) {
        child.material.forEach((m) => {
          if (m.map) m.map.dispose();
          m.dispose();
        });
      } else {
        if (child.material.map) child.material.map.dispose();
        child.material.dispose();
      }
    }
  });
}

export function createBookmarkForge(canvas, callbacks = {}) {
  const defaultColor = RIBBON_COLORS[0];
  const defaultTassel = TASSEL_COLORS[0];

  const draft = {
    name: 'Starlight Ribbon',
    color: defaultColor.hex,
    dark: defaultColor.dark,
    glow: defaultColor.glow || '#FF7B9C',
    tassel: defaultTassel.hex,
    pattern: PATTERNS[0].id,
    finish: FINISHES[1] ? FINISHES[1].id : FINISHES[0].id,
    charm: CHARMS[0].id
  };

  // DOM references
  const els = {
    form: document.getElementById('forge-form'),
    nameInput: document.getElementById('forge-name-input'),
    previewName: document.getElementById('forge-preview-name'),
    previewFinish: document.getElementById('forge-preview-finish'),
    perkCallout: document.getElementById('forge-perk-callout'),
    colorRow: document.getElementById('forge-color-row'),
    finishRow: document.getElementById('forge-finish-row'),
    patternRow: document.getElementById('forge-pattern-row'),
    charmRow: document.getElementById('forge-charm-row'),
    tasselRow: document.getElementById('forge-tassel-row'),
    printBtn: document.getElementById('forge-print-btn'),
    feedback: document.getElementById('forge-feedback'),
    savedList: document.getElementById('forge-saved-list'),
    printPair: document.getElementById('print-bookmark-pair')
  };

  // Three.js Turntable Scene
  let renderer = null;
  let scene = null;
  let camera = null;
  let turntable = null;
  let bookmarkMesh = null;
  let sparkles = null;
  let pedestalRing = null;

  let isDragging = false;
  let lastPointerX = 0;
  let lastPointerY = 0;
  let spinVelY = 0;
  let targetTiltX = 0.08;
  let currentTiltX = 0.08;
  let celebrateSpin = 0;

  function initThree() {
    if (!canvas) return;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.18;

      scene = new THREE.Scene();
      camera = new THREE.PerspectiveCamera(34, 1, 0.1, 40);
      camera.position.set(0, 0.08, 4.05);
      camera.lookAt(0, 0.02, 0);

      // Warm golden spotlighting
      const ambient = new THREE.HemisphereLight('#FFF3D6', '#16343B', 0.95);
      scene.add(ambient);

      const keyLight = new THREE.DirectionalLight('#FFE5A3', 2.1);
      keyLight.position.set(2.4, 3.2, 3.0);
      scene.add(keyLight);

      const rimLight = new THREE.PointLight('#FF8DB4', 1.6, 12);
      rimLight.position.set(-2.4, 1.0, -1.6);
      scene.add(rimLight);

      const warmSpot = new THREE.PointLight('#F5C656', 1.8, 10);
      warmSpot.position.set(0.2, -1.6, 2.2);
      scene.add(warmSpot);

      // Subtle glowing brass pedestal ring beneath the bookmark
      const ringGeo = new THREE.TorusGeometry(0.56, 0.02, 12, 48);
      const ringMat = new THREE.MeshStandardMaterial({
        color: '#E8B54C',
        metalness: 0.78,
        roughness: 0.24,
        emissive: '#8A5B10',
        emissiveIntensity: 0.45
      });
      pedestalRing = new THREE.Mesh(ringGeo, ringMat);
      pedestalRing.rotation.x = Math.PI / 2;
      pedestalRing.position.y = -0.76;
      scene.add(pedestalRing);

      // Orbiting golden fairy motes
      const moteCount = 32;
      const positions = new Float32Array(moteCount * 3);
      for (let i = 0; i < moteCount; i += 1) {
        const angle = (i / moteCount) * Math.PI * 2;
        const radius = 0.72 + Math.random() * 0.55;
        positions[i * 3] = Math.cos(angle) * radius;
        positions[i * 3 + 1] = (Math.random() - 0.5) * 1.5;
        positions[i * 3 + 2] = Math.sin(angle) * radius;
      }
      const moteGeo = new THREE.BufferGeometry();
      moteGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const moteMat = new THREE.PointsMaterial({
        color: '#FFE699',
        size: 0.055,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });
      sparkles = new THREE.Points(moteGeo, moteMat);
      scene.add(sparkles);

      turntable = new THREE.Group();
      scene.add(turntable);

      rebuildBookmark3D();
      resize();
    } catch {
      renderer = null;
    }
  }

  function rebuildBookmark3D() {
    if (!turntable) return;
    if (bookmarkMesh) {
      turntable.remove(bookmarkMesh);
      disposeObject3D(bookmarkMesh);
      bookmarkMesh = null;
    }

    const config = {
      id: 'forge-preview',
      name: (draft.name || '').trim() || 'Starlight Ribbon',
      color: draft.color,
      dark: draft.dark,
      glow: draft.glow,
      tassel: draft.tassel,
      charm: draft.charm,
      pattern: draft.pattern,
      finish: draft.finish
    };

    bookmarkMesh = createBookmark3D(config);
    bookmarkMesh.scale.setScalar(1.04);
    bookmarkMesh.position.y = 0.05;
    turntable.add(bookmarkMesh);
  }

  function updatePreviewLabels() {
    const cleanName = (draft.name || '').trim() || 'Magic Bookmark';
    if (els.previewName) els.previewName.textContent = cleanName;
    const finishMeta = FINISHES.find((f) => f.id === draft.finish);
    if (els.previewFinish) {
      els.previewFinish.textContent = finishMeta ? finishMeta.label : 'Magic Finish';
    }
    if (els.perkCallout && finishMeta) {
      if (finishMeta.id === 'rainbow') {
        const { primaryFamilyId, secondaryFamilyId } = resolveCustomMatchFamilies(
          draft.color,
          draft.charm,
          'rainbow'
        );
        const f1 = FAMILY_MAP[primaryFamilyId]?.short || primaryFamilyId;
        const f2 = FAMILY_MAP[secondaryFamilyId]?.short || secondaryFamilyId;
        els.perkCallout.textContent = `${finishMeta.perkTitle}: Matches BOTH ${f1} and ${f2} spellbooks!`;
      } else {
        els.perkCallout.textContent = `${finishMeta.perkTitle}: ${finishMeta.perkDesc}`;
      }
    }
  }

  function renderControls() {
    if (els.colorRow) {
      els.colorRow.innerHTML = RIBBON_COLORS.map(
        (c) =>
          `<button type="button" class="color-swatch ${draft.color === c.hex ? 'is-active' : ''}" data-hex="${c.hex}" data-dark="${c.dark}" data-glow="${c.glow || c.hex}" style="background-color:${c.hex};" aria-label="${c.label}" aria-pressed="${draft.color === c.hex}" title="${c.label}"></button>`
      ).join('');
      els.colorRow.querySelectorAll('button').forEach((btn) => {
        btn.addEventListener('click', () => {
          draft.color = btn.dataset.hex;
          draft.dark = btn.dataset.dark;
          draft.glow = btn.dataset.glow;
          audio.playSelect();
          renderControls();
          updatePreviewLabels();
          rebuildBookmark3D();
        });
      });
    }

    if (els.finishRow) {
      els.finishRow.innerHTML = FINISHES.map(
        (f) =>
          `<button type="button" class="choice-chip ${draft.finish === f.id ? 'is-active' : ''}" data-finish="${f.id}" aria-pressed="${draft.finish === f.id}">${f.label}</button>`
      ).join('');
      els.finishRow.querySelectorAll('button').forEach((btn) => {
        btn.addEventListener('click', () => {
          draft.finish = btn.dataset.finish;
          audio.playSelect();
          renderControls();
          updatePreviewLabels();
          rebuildBookmark3D();
        });
      });
    }

    if (els.patternRow) {
      els.patternRow.innerHTML = PATTERNS.map(
        (p) =>
          `<button type="button" class="choice-chip ${draft.pattern === p.id ? 'is-active' : ''}" data-pattern="${p.id}" aria-pressed="${draft.pattern === p.id}">${p.label}</button>`
      ).join('');
      els.patternRow.querySelectorAll('button').forEach((btn) => {
        btn.addEventListener('click', () => {
          draft.pattern = btn.dataset.pattern;
          audio.playSelect();
          renderControls();
          rebuildBookmark3D();
        });
      });
    }

    if (els.charmRow) {
      els.charmRow.innerHTML = CHARMS.map(
        (ch) =>
          `<button type="button" class="choice-chip ${draft.charm === ch.id ? 'is-active' : ''}" data-charm="${ch.id}" aria-pressed="${draft.charm === ch.id}">${ch.label}</button>`
      ).join('');
      els.charmRow.querySelectorAll('button').forEach((btn) => {
        btn.addEventListener('click', () => {
          draft.charm = btn.dataset.charm;
          audio.playSelect();
          renderControls();
          updatePreviewLabels();
          rebuildBookmark3D();
        });
      });
    }

    if (els.tasselRow) {
      els.tasselRow.innerHTML = TASSEL_COLORS.map(
        (t) =>
          `<button type="button" class="color-swatch ${draft.tassel === t.hex ? 'is-active' : ''}" data-hex="${t.hex}" style="background-color:${t.hex};" aria-label="${t.label}" aria-pressed="${draft.tassel === t.hex}" title="${t.label}"></button>`
      ).join('');
      els.tasselRow.querySelectorAll('button').forEach((btn) => {
        btn.addEventListener('click', () => {
          draft.tassel = btn.dataset.hex;
          audio.playSelect();
          renderControls();
          rebuildBookmark3D();
        });
      });
    }
  }

  function preparePrintSheet() {
    if (!els.printPair) return;
    const cleanName = (draft.name || '').trim() || 'Magic Bookmark';
    const svg = renderBookmarkMiniSVG(draft);
    const cardHtml = `<div class="print-cut-frame">
      <div class="print-bm-svg">${svg}</div>
      <span class="print-bm-title">${escapeHtml(cleanName)}</span>
      <span class="print-bm-site">MadelineBookMarks.com</span>
    </div>`;
    els.printPair.innerHTML = cardHtml + cardHtml;
  }

  function renderSavedList(list = [], equippedId = null) {
    if (!els.savedList) return;
    if (!list.length) {
      els.savedList.innerHTML = `<p class="saved-empty-note">Craft your first custom 3D bookmark above and tap "Equip in 3D Game!" to throw it right into the library!</p>`;
      return;
    }

    els.savedList.innerHTML = list
      .map((bm) => {
        const isEquipped = bm.id === equippedId;
        const charmMeta = CHARMS.find((c) => c.id === bm.charm);
        const finishMeta = FINISHES.find((f) => f.id === bm.finish);
        return `<div class="saved-bm-card ${isEquipped ? 'is-equipped' : ''}">
          <div class="saved-bm-preview">${renderBookmarkMiniSVG(bm)}</div>
          <p class="saved-bm-name">${escapeHtml(bm.name)}</p>
          <p class="saved-bm-meta">${charmMeta ? charmMeta.label : 'Star'} · ${finishMeta ? finishMeta.label : 'Velvet'}</p>
          <div class="saved-bm-actions">
            <button type="button" class="saved-equip-btn" data-equip-id="${bm.id}">${isEquipped ? 'Equipped' : 'Equip'}</button>
            <button type="button" class="saved-del-btn" data-remove-id="${bm.id}" aria-label="Remove ${escapeHtml(bm.name)}">Remove</button>
          </div>
        </div>`;
      })
      .join('');

    els.savedList.querySelectorAll('.saved-equip-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const found = list.find((b) => b.id === btn.dataset.equipId);
        if (!found) return;
        loadConfig(found);
        audio.playUnlock();
        celebrateSpin = 1.0;
        if (els.feedback) {
          els.feedback.textContent = `"${found.name}" is now equipped in your 3D Ribbon Dock!`;
        }
        if (callbacks.onSelectSaved) callbacks.onSelectSaved(found);
      });
    });

    els.savedList.querySelectorAll('.saved-del-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        audio.playSelect();
        if (callbacks.onRemove) callbacks.onRemove(btn.dataset.removeId);
      });
    });
  }

  function loadConfig(bm) {
    if (!bm) return;
    draft.name = bm.name || 'Starlight Ribbon';
    draft.color = bm.color || RIBBON_COLORS[0].hex;
    draft.dark = bm.dark || RIBBON_COLORS[0].dark;
    draft.glow = bm.glow || bm.color || '#FF7B9C';
    draft.tassel = bm.tassel || TASSEL_COLORS[0].hex;
    draft.pattern = bm.pattern || 'stars';
    draft.finish = bm.finish || 'velvet';
    draft.charm = bm.charm || 'star';
    if (els.nameInput) els.nameInput.value = draft.name;
    renderControls();
    updatePreviewLabels();
    rebuildBookmark3D();
  }

  function bindEvents() {
    if (els.nameInput) {
      els.nameInput.addEventListener('input', () => {
        draft.name = els.nameInput.value;
        updatePreviewLabels();
      });
    }

    if (els.form) {
      els.form.addEventListener('submit', (e) => {
        e.preventDefault();
        const cleanName = (els.nameInput ? els.nameInput.value : draft.name || '').trim() || 'Magic Bookmark';
        const customBookmark = {
          id: `custom-${Date.now()}`,
          name: cleanName.slice(0, 22),
          color: draft.color,
          dark: draft.dark,
          glow: draft.glow,
          tassel: draft.tassel,
          charm: draft.charm,
          pattern: draft.pattern,
          finish: draft.finish
        };
        audio.playUnlock();
        celebrateSpin = 1.15;
        if (els.feedback) {
          els.feedback.textContent = `Equipped "${customBookmark.name}"! Switch back to Play 3D to fling it at flying books.`;
        }
        if (callbacks.onEquip) callbacks.onEquip(customBookmark);
      });
    }

    if (els.printBtn) {
      els.printBtn.addEventListener('click', () => {
        audio.playSelect();
        preparePrintSheet();
        window.print();
      });
    }

    // 360-degree interactive drag spin on #forge-canvas
    if (canvas) {
      canvas.addEventListener('pointerdown', (e) => {
        isDragging = true;
        lastPointerX = e.clientX;
        lastPointerY = e.clientY;
        spinVelY = 0;
        if (canvas.setPointerCapture) {
          try {
            canvas.setPointerCapture(e.pointerId);
          } catch {
            // ignore synthetic event capture errors
          }
        }
      });

      canvas.addEventListener('pointermove', (e) => {
        if (!isDragging || !turntable) return;
        const dx = e.clientX - lastPointerX;
        const dy = e.clientY - lastPointerY;
        lastPointerX = e.clientX;
        lastPointerY = e.clientY;
        turntable.rotation.y += dx * 0.014;
        spinVelY = dx * 0.014;
        targetTiltX = THREE.MathUtils.clamp(targetTiltX + dy * 0.006, -0.45, 0.45);
      });

      const endDrag = () => {
        isDragging = false;
      };
      canvas.addEventListener('pointerup', endDrag);
      canvas.addEventListener('pointercancel', endDrag);
    }
  }

  let lastCanvasW = 0;
  let lastCanvasH = 0;

  function resize() {
    if (!renderer || !camera || !canvas) return;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(1, Math.floor(rect.width));
    const h = Math.max(1, Math.floor(rect.height));
    if (w === lastCanvasW && h === lastCanvasH) return;
    lastCanvasW = w;
    lastCanvasH = h;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.z = camera.aspect > 1.15 ? 4.45 : 4.05;
    camera.updateProjectionMatrix();
  }

  function update(dt, t) {
    if (!renderer || !scene || !camera || !turntable) return;

    const rect = canvas.getBoundingClientRect();
    if (rect.width > 1 && rect.height > 1 && (Math.floor(rect.width) !== lastCanvasW || Math.floor(rect.height) !== lastCanvasH)) {
      resize();
    }

    const clampedDt = Math.min(dt, 0.05);

    if (!isDragging) {
      if (celebrateSpin > 0) {
        turntable.rotation.y += clampedDt * 8.5 * celebrateSpin;
        celebrateSpin = Math.max(0, celebrateSpin - clampedDt * 1.4);
      } else {
        turntable.rotation.y += clampedDt * 0.65 + spinVelY;
        spinVelY *= Math.pow(0.08, clampedDt);
      }
      targetTiltX += (0.08 - targetTiltX) * Math.min(1, clampedDt * 2.5);
    }

    currentTiltX += (targetTiltX - currentTiltX) * Math.min(1, clampedDt * 10);
    turntable.rotation.x = currentTiltX;
    turntable.position.y = Math.sin(t * 2.1) * 0.045;

    if (bookmarkMesh && bookmarkMesh.userData) {
      bookmarkMesh.userData.update?.(clampedDt, t);
      if (bookmarkMesh.userData.tassel) {
        const sway = Math.sin(t * 3.1) * 0.1 + THREE.MathUtils.clamp(-spinVelY * 3.5, -0.42, 0.42);
        bookmarkMesh.userData.tassel.rotation.z = sway;
      }
    }

    if (sparkles) {
      sparkles.rotation.y = t * 0.35;
      sparkles.position.y = Math.sin(t * 1.4) * 0.06;
    }

    if (pedestalRing) {
      pedestalRing.rotation.z = -t * 0.4;
    }

    renderer.render(scene, camera);
  }

  function dispose() {
    if (bookmarkMesh) disposeObject3D(bookmarkMesh);
    if (renderer) renderer.dispose();
  }

  renderControls();
  updatePreviewLabels();
  bindEvents();
  initThree();

  return {
    update,
    resize,
    renderSavedList,
    loadConfig,
    getDraft: () => ({ ...draft }),
    dispose
  };
}
