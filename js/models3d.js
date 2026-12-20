import * as THREE from '../vendor/three.module.js';

// ============================================================================
// Procedural Texture & Geometry Cache (fast, low-memory, zero external assets)
// ============================================================================

const textureCache = new Map();

function normalizeShapeUVs(geometry) {
  geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox;
  const rangeX = Math.max(max.x - min.x, 1e-4);
  const rangeY = Math.max(max.y - min.y, 1e-4);
  const pos = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const u = (pos.getX(i) - min.x) / rangeX;
    const v = (pos.getY(i) - min.y) / rangeY;
    uv.setXY(i, u, v);
  }
  uv.needsUpdate = true;
}

function getBookmarkTexture(color, dark, pattern, finish) {
  const key = `bm:${color}:${dark}:${pattern}:${finish}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const w = 256;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // 1. Base silk/velvet/gold/rainbow gradient
  if (finish === 'rainbow') {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0.0, '#FF6B9D');
    grad.addColorStop(0.22, '#FFB84D');
    grad.addColorStop(0.45, '#FFE875');
    grad.addColorStop(0.66, '#58E6B3');
    grad.addColorStop(0.84, '#66B8FF');
    grad.addColorStop(1.0, '#C580FF');
    ctx.fillStyle = grad;
  } else {
    // Always preserve the player's chosen ribbon color/dark (including Magic Gold!)
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0.0, color);
    grad.addColorStop(0.58, color);
    grad.addColorStop(1.0, dark);
    ctx.fillStyle = grad;
  }
  ctx.fillRect(0, 0, w, h);

  // 2. Subtle silk sheen weave lines (+ rich luminous gold sheen sweep for Magic Gold)
  ctx.save();
  ctx.globalAlpha = finish === 'velvet' ? 0.12 : finish === 'gold' ? 0.22 : 0.18;
  const sheen = ctx.createLinearGradient(0, 0, w, 0);
  sheen.addColorStop(0, 'rgba(0,0,0,0.28)');
  sheen.addColorStop(0.28, finish === 'gold' ? 'rgba(255,234,158,0.65)' : 'rgba(255,255,255,0.48)');
  sheen.addColorStop(0.56, finish === 'gold' ? 'rgba(255,212,96,0.22)' : 'rgba(255,255,255,0.1)');
  sheen.addColorStop(1, 'rgba(0,0,0,0.34)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();

  // 2b. Magic Gold ornate filigree lattice & luminous diagonal gold shimmer
  if (finish === 'gold') {
    ctx.save();
    // Diagonal metallic gold sheen highlights (transparent enough so emerald/berry/indigo shines brightly!)
    const goldSweep = ctx.createLinearGradient(0, 0, w, h);
    goldSweep.addColorStop(0.0, 'rgba(255, 224, 118, 0.28)');
    goldSweep.addColorStop(0.28, 'rgba(255, 245, 196, 0.08)');
    goldSweep.addColorStop(0.5, 'rgba(255, 214, 92, 0.32)');
    goldSweep.addColorStop(0.75, 'rgba(255, 244, 184, 0.06)');
    goldSweep.addColorStop(1.0, 'rgba(244, 194, 66, 0.28)');
    ctx.fillStyle = goldSweep;
    ctx.fillRect(0, 0, w, h);

    // Delicate gold filigree diamond brocade + corner flourishes
    ctx.strokeStyle = 'rgba(255, 224, 120, 0.56)';
    ctx.lineWidth = 2.2;
    const step = 48;
    for (let y = -step; y < h + step; y += step) {
      for (let x = -step; x < w + step; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, y - 18);
        ctx.lineTo(x + 18, y);
        ctx.lineTo(x, y + 18);
        ctx.lineTo(x - 18, y);
        ctx.closePath();
        ctx.stroke();

        // Tiny gleaming gold dot at diamond intersections
        ctx.fillStyle = 'rgba(255, 242, 178, 0.72)';
        ctx.beginPath();
        ctx.arc(x, y, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Ornate corner filigree scrollwork near top and swallowtail bottom
    ctx.strokeStyle = 'rgba(255, 232, 146, 0.85)';
    ctx.lineWidth = 3;
    for (const side of [-1, 1]) {
      const cx = w * 0.5 + side * (w * 0.34);
      ctx.beginPath();
      ctx.arc(cx, 54, 16, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, h - 78, 14, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 3. Pattern motif
  ctx.save();
  const motifColor = finish === 'gold' ? 'rgba(255, 236, 152, 0.88)' : 'rgba(255, 245, 214, 0.52)';
  ctx.fillStyle = motifColor;
  ctx.strokeStyle = motifColor;
  ctx.lineWidth = finish === 'gold' ? 3.4 : 3;

  const drawMiniStar = (cx, cy, r) => {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const rad = i % 2 === 0 ? r : r * 0.36;
      const px = cx + Math.cos(a) * rad;
      const py = cy + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  };

  const drawMiniMoon = (cx, cy, r) => {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0.35, Math.PI * 2 - 0.35);
    ctx.arc(cx + r * 0.42, cy - r * 0.12, r * 0.78, Math.PI * 2 - 0.55, 0.55, true);
    ctx.closePath();
    ctx.fill();
  };

  const drawMiniLeaf = (cx, cy, r, rot) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.quadraticCurveTo(r * 0.9, -r * 0.2, 0, r);
    ctx.quadraticCurveTo(-r * 0.9, -r * 0.2, 0, -r);
    ctx.fill();
    ctx.restore();
  };

  const drawMiniRune = (cx, cy, r) => {
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.55, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.9, cy);
    ctx.lineTo(cx + r * 0.9, cy);
    ctx.moveTo(cx, cy - r * 0.9);
    ctx.lineTo(cx, cy + r * 0.9);
    ctx.stroke();
  };

  const spots = [
    [56, 86, 15], [198, 118, 12], [68, 250, 14], [190, 278, 16],
    [60, 355, 13], [196, 382, 15], [128, 320, 12], [128, 412, 11]
  ];
  spots.forEach(([sx, sy, sr], idx) => {
    if (pattern === 'moons') drawMiniMoon(sx, sy, sr);
    else if (pattern === 'leaves') drawMiniLeaf(sx, sy, sr * 1.15, (idx % 2 === 0 ? 0.35 : -0.4));
    else if (pattern === 'runes') drawMiniRune(sx, sy, sr * 0.9);
    else drawMiniStar(sx, sy, sr);
  });
  ctx.restore();

  // 4. Glitter / Magic Gold / Rainbow sparkles
  if (finish === 'glitter' || finish === 'rainbow' || finish === 'gold') {
    ctx.save();
    let seed = finish === 'gold' ? 9137 : 4219;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    const count = finish === 'gold' ? 92 : 110;
    for (let i = 0; i < count; i++) {
      const gx = 18 + rand() * (w - 36);
      const gy = 18 + rand() * (h - 50);
      const gr = finish === 'gold' ? 1.4 + rand() * 2.8 : 1.5 + rand() * 3.2;
      if (finish === 'gold') {
        ctx.fillStyle = rand() > 0.4 ? 'rgba(255, 224, 112, 0.92)' : 'rgba(255, 250, 210, 0.95)';
      } else {
        ctx.fillStyle = rand() > 0.35 ? 'rgba(255, 252, 232, 0.85)' : 'rgba(255, 226, 132, 0.9)';
      }
      ctx.beginPath();
      ctx.arc(gx, gy, gr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 5. Gold stitched inner border following swallowtail shape
  ctx.save();
  ctx.strokeStyle = finish === 'gold' ? '#FFE88A' : '#F4CA64';
  ctx.lineWidth = finish === 'gold' ? 5.5 : 4.5;
  ctx.setLineDash(finish === 'gold' ? [14, 6] : [12, 8]);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(22, 28);
  ctx.lineTo(w - 22, 28);
  ctx.lineTo(w - 22, h - 38);
  ctx.lineTo(w * 0.5, h - 102);
  ctx.lineTo(22, h - 38);
  ctx.closePath();
  ctx.stroke();

  // Solid delicate gold pinstripe just inside edge (double-bright filigree border for gold finish)
  ctx.setLineDash([]);
  ctx.lineWidth = finish === 'gold' ? 3.5 : 2;
  ctx.globalAlpha = finish === 'gold' ? 0.9 : 0.55;
  ctx.strokeStyle = finish === 'gold' ? '#FFD966' : '#F4CA64';
  ctx.strokeRect(12, 14, w - 24, h - 28);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  textureCache.set(key, tex);
  return tex;
}

function getParchmentTexture() {
  const key = 'parchment-lines';
  if (textureCache.has(key)) return textureCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#F7ECD3';
  ctx.fillRect(0, 0, 128, 128);

  // Subtle warm paper edge shading
  const g = ctx.createLinearGradient(0, 0, 128, 0);
  g.addColorStop(0, 'rgba(145, 110, 62, 0.25)');
  g.addColorStop(0.2, 'rgba(255, 250, 238, 0.0)');
  g.addColorStop(0.85, 'rgba(255, 250, 238, 0.0)');
  g.addColorStop(1, 'rgba(135, 98, 52, 0.28)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);

  // Stacked page lines
  ctx.strokeStyle = 'rgba(155, 122, 74, 0.35)';
  ctx.lineWidth = 2;
  for (let y = 10; y < 128; y += 12) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(128, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(key, tex);
  return tex;
}

function getHaloGlowTexture() {
  const key = 'halo-radial-glow';
  if (textureCache.has(key)) return textureCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(64, 64, 24, 64, 64, 64);
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 0.0)');
  grad.addColorStop(0.55, 'rgba(255, 255, 255, 0.06)');
  grad.addColorStop(0.76, 'rgba(255, 255, 255, 0.42)');
  grad.addColorStop(0.88, 'rgba(255, 255, 255, 0.14)');
  grad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(key, tex);
  return tex;
}

// ============================================================================
// Sculpted 3D Charm Builder (shared by Bookmarks & Spellbook Floating Badges)
// ============================================================================

function createStarShape(outerR, innerR, points = 5) {
  const shape = new THREE.Shape();
  for (let i = 0; i < points * 2; i++) {
    const angle = (i * Math.PI) / points + Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

function createCrescentShape(r) {
  const shape = new THREE.Shape();
  const d = r * 0.46;
  const ri = r * 0.86;
  const ix = (r * r - ri * ri + d * d) / (2 * d);
  const iy = Math.sqrt(Math.max(1e-6, r * r - ix * ix));
  const outerAngle = Math.atan2(iy, ix);
  const innerBottom = Math.atan2(-iy, ix - d);
  const innerTop = Math.atan2(iy, ix - d);

  shape.absarc(0, 0, r, outerAngle, Math.PI * 2 - outerAngle, false);
  shape.absarc(d, 0, ri, innerBottom, innerTop, true);
  shape.closePath();
  return shape;
}

function createMapleLeafShape(s) {
  const shape = new THREE.Shape();
  shape.moveTo(0, -s * 0.95);
  shape.lineTo(s * 0.1, -s * 0.45);
  shape.lineTo(s * 0.68, -s * 0.52);
  shape.lineTo(s * 0.52, -s * 0.18);
  shape.lineTo(s * 0.92, s * 0.08);
  shape.lineTo(s * 0.48, s * 0.22);
  shape.lineTo(s * 0.62, s * 0.62);
  shape.lineTo(s * 0.22, s * 0.45);
  shape.lineTo(0, s * 1.0);
  shape.lineTo(-s * 0.22, s * 0.45);
  shape.lineTo(-s * 0.62, s * 0.62);
  shape.lineTo(-s * 0.48, s * 0.22);
  shape.lineTo(-s * 0.92, s * 0.08);
  shape.lineTo(-s * 0.52, -s * 0.18);
  shape.lineTo(-s * 0.68, -s * 0.52);
  shape.lineTo(-s * 0.1, -s * 0.45);
  shape.closePath();
  return shape;
}

function createHeartShape(s) {
  const shape = new THREE.Shape();
  shape.moveTo(0, -s * 0.85);
  shape.bezierCurveTo(s * 0.95, -s * 0.15, s * 1.05, s * 0.72, s * 0.45, s * 0.86);
  shape.bezierCurveTo(s * 0.16, s * 0.92, 0, s * 0.65, 0, s * 0.48);
  shape.bezierCurveTo(0, s * 0.65, -s * 0.16, s * 0.92, -s * 0.45, s * 0.86);
  shape.bezierCurveTo(-s * 1.05, s * 0.72, -s * 0.95, -s * 0.15, 0, -s * 0.85);
  return shape;
}

function createCharmSculpture(charmId, primaryHex = '#FFF2BE', emissiveHex = '#E8B54C', scale = 1.0) {
  const group = new THREE.Group();
  const mainMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(primaryHex),
    emissive: new THREE.Color(emissiveHex),
    emissiveIntensity: 0.42,
    roughness: 0.26,
    metalness: 0.55
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: 0xffdf80,
    emissive: 0xd89624,
    emissiveIntensity: 0.35,
    roughness: 0.25,
    metalness: 0.75
  });

  const id = (charmId || 'star').toLowerCase();

  if (id === 'moon') {
    const geo = new THREE.ExtrudeGeometry(createCrescentShape(0.115), {
      depth: 0.032,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.008,
      bevelSegments: 2
    });
    geo.center();
    const moon = new THREE.Mesh(geo, mainMat);
    moon.rotation.z = 0.25;
    group.add(moon);

    const miniStarGeo = new THREE.ExtrudeGeometry(createStarShape(0.036, 0.016, 4), {
      depth: 0.02,
      bevelEnabled: true,
      bevelThickness: 0.005,
      bevelSize: 0.004,
      bevelSegments: 1
    });
    miniStarGeo.center();
    const miniStar = new THREE.Mesh(miniStarGeo, accentMat);
    miniStar.position.set(0.055, 0.035, 0.008);
    group.add(miniStar);
  } else if (id === 'leaf' || id === 'maple') {
    const geo = new THREE.ExtrudeGeometry(createMapleLeafShape(0.125), {
      depth: 0.028,
      bevelEnabled: true,
      bevelThickness: 0.009,
      bevelSize: 0.007,
      bevelSegments: 2
    });
    geo.center();
    const leaf = new THREE.Mesh(geo, mainMat);
    group.add(leaf);
  } else if (id === 'potion') {
    const bottleMat = new THREE.MeshStandardMaterial({
      color: 0xd9a8ff,
      emissive: new THREE.Color(emissiveHex),
      emissiveIntensity: 0.55,
      roughness: 0.18,
      metalness: 0.2
    });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.088, 16, 14), bottleMat);
    bulb.position.y = -0.028;
    bulb.scale.set(1.05, 0.92, 0.78);
    group.add(bulb);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.044, 0.075, 12), accentMat);
    neck.position.y = 0.068;
    group.add(neck);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.011, 8, 14), accentMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.102;
    group.add(rim);

    const cork = new THREE.Mesh(
      new THREE.CylinderGeometry(0.024, 0.02, 0.036, 10),
      new THREE.MeshStandardMaterial({ color: 0xb67b42, roughness: 0.8 })
    );
    cork.position.y = 0.12;
    group.add(cork);
  } else if (id === 'hat') {
    const hatMat = new THREE.MeshStandardMaterial({
      color: 0x3b2358,
      emissive: 0x5c2f91,
      emissiveIntensity: 0.35,
      roughness: 0.45,
      metalness: 0.2
    });
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.135, 0.018, 18), hatMat);
    brim.position.y = -0.055;
    brim.rotation.z = 0.08;
    group.add(brim);

    const crown = new THREE.Mesh(new THREE.ConeGeometry(0.078, 0.18, 14), hatMat);
    crown.position.set(0.01, 0.032, 0);
    crown.rotation.z = -0.18;
    group.add(crown);

    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.07, 10), hatMat);
    tip.position.set(0.046, 0.105, 0);
    tip.rotation.z = -0.82;
    group.add(tip);

    const band = new THREE.Mesh(new THREE.TorusGeometry(0.074, 0.014, 8, 18), accentMat);
    band.rotation.x = Math.PI / 2;
    band.position.set(-0.005, -0.038, 0);
    group.add(band);
  } else if (id === 'heart') {
    const heartMat = new THREE.MeshStandardMaterial({
      color: 0xff6b96,
      emissive: 0xd62e63,
      emissiveIntensity: 0.45,
      roughness: 0.22,
      metalness: 0.35
    });
    const geo = new THREE.ExtrudeGeometry(createHeartShape(0.115), {
      depth: 0.034,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.011,
      bevelSegments: 3
    });
    geo.center();
    const heart = new THREE.Mesh(geo, heartMat);
    group.add(heart);
  } else if (id === 'frog' || id === 'sprout') {
    const sproutMat = new THREE.MeshStandardMaterial({
      color: 0x6bf2b9,
      emissive: 0x2ca67a,
      emissiveIntensity: 0.45,
      roughness: 0.28,
      metalness: 0.25
    });
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.02, 0.14, 8), sproutMat);
    stem.position.y = -0.02;
    group.add(stem);
    const leafGeo = new THREE.SphereGeometry(0.058, 12, 10);
    const l1 = new THREE.Mesh(leafGeo, sproutMat);
    l1.scale.set(1.25, 0.58, 0.45);
    l1.position.set(-0.055, 0.04, 0);
    l1.rotation.z = 0.48;
    const l2 = new THREE.Mesh(leafGeo, sproutMat);
    l2.scale.set(1.25, 0.58, 0.45);
    l2.position.set(0.055, 0.055, 0);
    l2.rotation.z = -0.45;
    group.add(l1, l2);
  } else {
    // Default / 'star' / 'wild'
    const geo = new THREE.ExtrudeGeometry(createStarShape(0.125, 0.056, 5), {
      depth: 0.032,
      bevelEnabled: true,
      bevelThickness: 0.011,
      bevelSize: 0.008,
      bevelSegments: 2
    });
    geo.center();
    const star = new THREE.Mesh(geo, mainMat);
    group.add(star);
  }

  group.scale.setScalar(scale);
  return group;
}

// ============================================================================
// 1. createBookmark3D(config)
// ============================================================================

export function createBookmark3D(config = {}) {
  const color = config.color || config.colorHex || '#C9385B';
  const dark = config.dark || config.colorDark || config.coverDark || '#7A1934';
  const glow = config.glow || config.accent || '#FFE394';
  const tasselHex = config.tassel || config.tasselHex || '#F5C656';
  const charm = config.charm || (config.id === 'wild' ? 'star' : config.id) || 'star';
  const pattern = config.pattern || 'stars';
  const finish = config.finish || (config.id === 'wild' ? 'rainbow' : 'velvet');

  const group = new THREE.Group();
  group.name = `Bookmark3D_${config.id || 'custom'}`;

  // Swallowtail ribbon silhouette (~0.45 wide x 1.12 tall)
  const rw = 0.225;
  const topY = 0.54;
  const botY = -0.58;
  const notchY = -0.36;
  const shape = new THREE.Shape();
  shape.moveTo(-rw + 0.05, topY);
  shape.lineTo(rw - 0.05, topY);
  shape.quadraticCurveTo(rw, topY, rw, topY - 0.055);
  shape.lineTo(rw, botY);
  shape.lineTo(0, notchY);
  shape.lineTo(-rw, botY);
  shape.lineTo(-rw, topY - 0.055);
  shape.quadraticCurveTo(-rw, topY, -rw + 0.05, topY);

  const ribbonGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.026,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.01,
    bevelSegments: 3
  });
  ribbonGeo.translate(0, 0, -0.013);
  normalizeShapeUVs(ribbonGeo);

  const ribbonTex = getBookmarkTexture(color, dark, pattern, finish);

  const ribbonColorObj = new THREE.Color(color);
  const goldWarmTint = new THREE.Color('#FFCF54');
  const goldEmissive = ribbonColorObj.clone().lerp(goldWarmTint, 0.42);
  const baseEmissive = finish === 'rainbow'
    ? new THREE.Color('#FFAE52')
    : finish === 'gold'
      ? goldEmissive
      : ribbonColorObj.clone().lerp(new THREE.Color(glow), 0.35);

  const matProps = {
    map: ribbonTex,
    roughness: finish === 'velvet' ? 0.56 : finish === 'gold' ? 0.24 : finish === 'rainbow' ? 0.24 : 0.3,
    metalness: finish === 'gold' ? 0.46 : finish === 'rainbow' ? 0.44 : finish === 'glitter' ? 0.28 : 0.12,
    emissive: baseEmissive,
    emissiveIntensity: finish === 'rainbow' ? 0.32 : finish === 'gold' ? 0.26 : finish === 'glitter' ? 0.24 : 0.16
  };
  const ribbonMat = new THREE.MeshStandardMaterial(matProps);

  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: 0xf8d26a,
    emissive: 0x9e6a12,
    emissiveIntensity: finish === 'gold' ? 0.42 : 0.3,
    roughness: 0.2,
    metalness: 0.84
  });

  // Use ribbon texture on front/back faces and shiny gold trim on beveled edges
  const ribbonMesh = new THREE.Mesh(ribbonGeo, [ribbonMat, goldTrimMat]);
  ribbonMesh.castShadow = true;
  group.add(ribbonMesh);

  // Brass eyelet grommet at top center
  const eyelet = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.014, 10, 20), goldTrimMat);
  eyelet.position.set(0, 0.44, 0);
  group.add(eyelet);

  const eyeletHole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.034, 0.034, 0.056, 14),
    new THREE.MeshStandardMaterial({ color: 0x1a151c, roughness: 0.9 })
  );
  eyeletHole.rotation.x = Math.PI / 2;
  eyeletHole.position.set(0, 0.44, 0);
  group.add(eyeletHole);

  // Sculpted 3D Charm Medallion (front & back so 360° turntable looks gorgeous)
  const medallionGroup = new THREE.Group();
  medallionGroup.position.set(0, 0.14, 0);

  const bezel = new THREE.Mesh(new THREE.CylinderGeometry(0.158, 0.158, 0.064, 24), goldTrimMat);
  bezel.rotation.x = Math.PI / 2;
  medallionGroup.add(bezel);

  const insetMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(dark),
    emissive: new THREE.Color(glow),
    emissiveIntensity: 0.24,
    roughness: 0.35,
    metalness: 0.25
  });
  const insetDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.132, 0.132, 0.072, 22), insetMat);
  insetDisc.rotation.x = Math.PI / 2;
  medallionGroup.add(insetDisc);

  const frontCharm = createCharmSculpture(charm, '#FFF5D2', glow, 0.88);
  frontCharm.position.z = 0.042;
  medallionGroup.add(frontCharm);

  const backCharm = createCharmSculpture(charm, '#FFF5D2', glow, 0.88);
  backCharm.position.z = -0.042;
  backCharm.rotation.y = Math.PI;
  medallionGroup.add(backCharm);

  group.add(medallionGroup);

  // Cute multi-strand 3D Tassel pivoted right at the top eyelet so it sways dynamically
  const tasselGroup = new THREE.Group();
  tasselGroup.position.set(0, 0.47, 0);

  const cordMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(tasselHex),
    emissive: new THREE.Color(tasselHex),
    emissiveIntensity: 0.16,
    roughness: 0.55,
    metalness: 0.15
  });

  // Braided cord loop emerging from eyelet and curving slightly upward/sideways
  const cordCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.01, 0),
    new THREE.Vector3(0.03, 0.09, 0.015),
    new THREE.Vector3(0.09, 0.15, 0.018),
    new THREE.Vector3(0.13, 0.10, 0.01)
  ]);
  const cordMesh = new THREE.Mesh(new THREE.TubeGeometry(cordCurve, 12, 0.013, 8, false), cordMat);
  tasselGroup.add(cordMesh);

  // Gold bead & wrapped collar at the tassel head
  const tasselHead = new THREE.Group();
  tasselHead.position.set(0.13, 0.09, 0.01);

  const goldBead = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 10), goldTrimMat);
  tasselHead.add(goldBead);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.038, 0.036, 12), goldTrimMat);
  collar.position.y = -0.032;
  tasselHead.add(collar);

  // 8 plump silky tassel strands fanning gracefully downward
  const strandGeo = new THREE.CylinderGeometry(0.012, 0.008, 0.24, 7);
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    const strand = new THREE.Mesh(strandGeo, cordMat);
    const radius = 0.022;
    strand.position.set(Math.cos(angle) * radius, -0.155, Math.sin(angle) * radius);
    strand.rotation.z = Math.cos(angle) * 0.16;
    strand.rotation.x = -Math.sin(angle) * 0.16;
    tasselHead.add(strand);
  }
  const centerStrand = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.01, 0.255, 8), cordMat);
  centerStrand.position.y = -0.16;
  tasselHead.add(centerStrand);

  tasselGroup.add(tasselHead);
  group.add(tasselGroup);

  // Store helpful references & live animation updater
  group.userData.tassel = tasselGroup;
  group.userData.config = { ...config, color, dark, glow, tassel: tasselHex, charm, pattern, finish };
  group.userData.ribbonMaterial = ribbonMat;
  group.userData.update = (dt, time) => {
    const t = time || 0;
    // Gentle silky sway
    tasselGroup.rotation.z = Math.sin(t * 2.6) * 0.09;
    tasselGroup.rotation.x = Math.cos(t * 2.1) * 0.05;

    if (finish === 'rainbow') {
      const hue = (t * 0.18) % 1;
      ribbonMat.emissive.setHSL(hue, 0.85, 0.52);
      ribbonMat.emissiveIntensity = 0.3 + Math.sin(t * 4.5) * 0.09;
    } else if (finish === 'gold') {
      ribbonMat.emissiveIntensity = 0.24 + Math.sin(t * 3.8) * 0.08;
    } else if (finish === 'glitter') {
      ribbonMat.emissiveIntensity = 0.22 + Math.sin(t * 5.2) * 0.09;
    }
  };

  return group;
}

// ============================================================================
// 2. createSpellbook3D(family, options = {})
// ============================================================================

export function createSpellbook3D(family = {}, options = {}) {
  let isHexed = Boolean(options.isHexed);
  const isGolden = Boolean(options.isGolden);
  const isBoss = Boolean(options.isBoss);
  const isSwift = Boolean(options.isSwift);
  const shieldFamily = options.shieldFamily || null;
  const sealFamilies = Array.isArray(options.sealFamilies) && options.sealFamilies.length > 0
    ? options.sealFamilies
    : [
        { id: 'maple', color: '#C9385B', glow: '#FF7B9C', charm: 'leaf' },
        { id: 'moon', color: '#3B78C4', glow: '#7EC4FF', charm: 'moon' },
        { id: 'potion', color: '#8A56C8', glow: '#D0A4FF', charm: 'potion' }
      ];

  const baseColor = isGolden ? '#E8AE2A' : (family.color || '#C9385B');
  const darkColor = isGolden ? '#8F5B08' : (family.dark || family.coverDark || '#7A1934');
  const glowColor = isGolden ? '#FFF2A6' : (family.glow || family.accent || '#FF9EB8');
  const charmId = isGolden ? 'star' : (family.charm || family.id || 'star');

  const group = new THREE.Group();
  group.name = `Spellbook3D_${family.id || 'book'}`;

  // Inner content group allows scaling boss to 1.75x without conflicting with external scale pops
  const body = new THREE.Group();
  if (isBoss) body.scale.setScalar(1.75);
  group.add(body);

  const leatherMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(baseColor),
    emissive: new THREE.Color(isGolden ? '#A86B08' : glowColor),
    emissiveIntensity: isGolden ? 0.36 : isBoss ? 0.22 : 0.14,
    roughness: isGolden ? 0.22 : 0.46,
    metalness: isGolden ? 0.78 : isBoss ? 0.28 : 0.12
  });

  const spineMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(darkColor),
    emissive: new THREE.Color(glowColor),
    emissiveIntensity: isGolden ? 0.25 : 0.1,
    roughness: 0.42,
    metalness: isGolden ? 0.72 : 0.18
  });

  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xf4ca62,
    emissive: 0x805509,
    emissiveIntensity: 0.28,
    roughness: 0.24,
    metalness: 0.84
  });

  const pageMat = new THREE.MeshStandardMaterial({
    map: getParchmentTexture(),
    color: 0xfff7e4,
    roughness: 0.85,
    metalness: 0.02
  });

  // Rounded leather spine running along Z axis
  const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.86, 14, 1, false, 0, Math.PI), spineMat);
  spine.rotation.x = Math.PI / 2;
  spine.rotation.z = Math.PI;
  spine.position.y = -0.02;
  body.add(spine);

  const spineCore = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.86), spineMat);
  spineCore.position.y = -0.02;
  body.add(spineCore);

  // Brass raised spine ribs
  for (const rz of [-0.3, -0.1, 0.1, 0.3]) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.015, 8, 16, Math.PI), brassMat);
    rib.position.set(0, -0.02, rz);
    rib.rotation.z = Math.PI;
    body.add(rib);
  }

  // Helper to build a rich hinged 3D leather wing (cover + parchment block + corner clasps + embossed crest)
  const buildWing = (side) => {
    const wing = new THREE.Group();
    wing.position.set(side * 0.085, 0.0, 0);

    const coverW = 0.64;
    const coverH = 0.055;
    const coverD = 0.88;

    // Main leather cover slab
    const cover = new THREE.Mesh(new THREE.BoxGeometry(coverW, coverH, coverD), leatherMat);
    cover.position.set(side * (coverW * 0.5), -0.03, 0);
    wing.add(cover);

    // Gold decorative border frame on outer (bottom/back) & inner lip
    const outerEdge = new THREE.Mesh(new THREE.BoxGeometry(coverW + 0.02, 0.022, coverD + 0.02), brassMat);
    outerEdge.position.set(side * (coverW * 0.5), -0.048, 0);
    wing.add(outerEdge);

    // Stacked creamy parchment page block resting inside the cover
    const pages = new THREE.Mesh(new THREE.BoxGeometry(coverW - 0.06, 0.085, coverD - 0.08), pageMat);
    pages.position.set(side * (coverW * 0.48), 0.038, 0);
    wing.add(pages);

    // Brass corner clasps on the two outer corners
    const claspGeo = new THREE.BoxGeometry(0.11, 0.072, 0.11);
    for (const cz of [-coverD * 0.5 + 0.045, coverD * 0.5 - 0.045]) {
      const clasp = new THREE.Mesh(claspGeo, brassMat);
      clasp.position.set(side * (coverW - 0.045), -0.03, cz);
      wing.add(clasp);
    }

    // Glowing embossed emblem on the outer cover
    const crestRing = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.018, 8, 20), brassMat);
    crestRing.rotation.x = Math.PI / 2;
    crestRing.position.set(side * (coverW * 0.52), -0.062, 0);
    wing.add(crestRing);

    const crestCore = new THREE.Mesh(
      new THREE.CylinderGeometry(0.132, 0.132, 0.018, 18),
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(glowColor),
        emissive: new THREE.Color(glowColor),
        emissiveIntensity: 0.65,
        roughness: 0.25
      })
    );
    crestCore.position.set(side * (coverW * 0.52), -0.064, 0);
    wing.add(crestCore);

    return wing;
  };

  const leftWing = buildWing(-1);
  const rightWing = buildWing(1);
  body.add(leftWing, rightWing);

  // Two thin inner fluttering parchment sheets that lag behind wing flapping
  const buildFlutterPage = (side) => {
    const pGroup = new THREE.Group();
    pGroup.position.set(side * 0.04, 0.075, 0);
    const sheet = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.012, 0.78),
      new THREE.MeshStandardMaterial({ color: 0xfffaf0, roughness: 0.88 })
    );
    sheet.position.set(side * 0.28, 0, 0);
    pGroup.add(sheet);
    return pGroup;
  };
  const leftFlutter = buildFlutterPage(-1);
  const rightFlutter = buildFlutterPage(1);
  body.add(leftFlutter, rightFlutter);

  // Swift Dodger golden-white feathered spine winglets
  let swiftLeftWing = null;
  let swiftRightWing = null;
  if (isSwift && !isBoss) {
    const featherMat = new THREE.MeshStandardMaterial({
      color: 0xfff8dc,
      emissive: 0xf4c44e,
      emissiveIntensity: 0.5,
      roughness: 0.28,
      metalness: 0.35
    });
    const tipMat = new THREE.MeshStandardMaterial({
      color: 0xffe484,
      emissive: 0xffb830,
      emissiveIntensity: 0.7,
      roughness: 0.2,
      metalness: 0.65
    });

    const buildSwiftWinglet = (side) => {
      const wg = new THREE.Group();
      wg.position.set(side * 0.68, 0.14, -0.14);
      for (let f = 0; f < 3; f++) {
        const len = 0.42 - f * 0.08;
        const feather = new THREE.Mesh(
          new THREE.BoxGeometry(len, 0.032, 0.13 - f * 0.02),
          f === 0 ? tipMat : featherMat
        );
        feather.position.set(side * (len * 0.5 + 0.02), (1 - f) * 0.06, -f * 0.06);
        feather.rotation.z = side * (0.28 - f * 0.22);
        wg.add(feather);
      }
      return wg;
    };
    swiftLeftWing = buildSwiftWinglet(-1);
    swiftRightWing = buildSwiftWinglet(1);
    body.add(swiftLeftWing, swiftRightWing);
  }

  // Floating glowing 3D Icon Badge above the spine so kids spot family color & shape immediately!
  const badgeGroup = new THREE.Group();
  badgeGroup.position.set(0, 0.68, 0.05);

  const badgeRing = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.028, 10, 24), brassMat);
  badgeGroup.add(badgeRing);

  const badgeBackdrop = new THREE.Mesh(
    new THREE.CircleGeometry(0.22, 22),
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(baseColor),
      emissive: new THREE.Color(glowColor),
      emissiveIntensity: 0.55,
      roughness: 0.25,
      side: THREE.DoubleSide
    })
  );
  badgeGroup.add(badgeBackdrop);

  const badgeCharm = createCharmSculpture(charmId, '#FFFDF0', glowColor, 1.15);
  badgeCharm.position.z = 0.03;
  badgeGroup.add(badgeCharm);

  const badgeCharmBack = createCharmSculpture(charmId, '#FFFDF0', glowColor, 1.15);
  badgeCharmBack.position.z = -0.03;
  badgeCharmBack.rotation.y = Math.PI;
  badgeGroup.add(badgeCharmBack);

  body.add(badgeGroup);

  // Goofy glowing cartoon eyes (present on all normal/boss books so any book can become hexed dynamically!)
  const eyeGroup = new THREE.Group();
  eyeGroup.position.set(0, 0.14, 0.45);
  eyeGroup.visible = isHexed || isBoss;

  const scleraMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: isBoss ? 0xffe484 : 0xf2dcff,
    emissiveIntensity: 0.55,
    roughness: 0.18
  });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x1b1126, roughness: 0.15 });
  const browMat = new THREE.MeshStandardMaterial({ color: 0x2a1438, roughness: 0.6 });

  const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 12), scleraMat);
  leftEye.position.set(-0.11, 0.015, 0);
  const rightEye = new THREE.Mesh(new THREE.SphereGeometry(0.098, 14, 12), scleraMat);
  rightEye.position.set(0.11, -0.01, 0);

  const leftPupil = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 10), pupilMat);
  leftPupil.position.set(-0.085, 0.025, 0.095);
  const rightPupil = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 10), pupilMat);
  rightPupil.position.set(0.09, -0.015, 0.082);

  const catchMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const c1 = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), catchMat);
  c1.position.set(-0.072, 0.045, 0.132);
  const c2 = new THREE.Mesh(new THREE.SphereGeometry(0.016, 6, 6), catchMat);
  c2.position.set(0.105, 0.005, 0.118);

  const browL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.028, 0.03), browMat);
  browL.position.set(-0.11, 0.13, 0.04);
  browL.rotation.z = -0.25;
  const browR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.028, 0.03), browMat);
  browR.position.set(0.11, 0.12, 0.04);
  browR.rotation.z = 0.25;

  eyeGroup.add(leftEye, rightEye, leftPupil, rightPupil, c1, c2, browL, browR);
  body.add(eyeGroup);

  // Hexed swirling purple-gold magic rings (can be toggled on dynamically!)
  const hexAura = new THREE.Group();
  hexAura.visible = isHexed;
  const hexRingMat1 = new THREE.MeshBasicMaterial({
    color: 0xc57cff,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const hexRingMat2 = new THREE.MeshBasicMaterial({
    color: 0xffd66b,
    transparent: true,
    opacity: 0.65,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });

  const hRing1 = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.022, 8, 36), hexRingMat1);
  hRing1.rotation.x = Math.PI * 0.36;
  const hRing2 = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.018, 8, 32), hexRingMat2);
  hRing2.rotation.x = -Math.PI * 0.32;
  hRing2.rotation.y = Math.PI * 0.28;
  hexAura.add(hRing1, hRing2);

  const orbGeo = new THREE.OctahedronGeometry(0.055, 0);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const orb = new THREE.Mesh(orbGeo, i % 2 === 0 ? hexRingMat1 : hexRingMat2);
    orb.position.set(Math.cos(a) * 0.76, Math.sin(a) * 0.32, Math.sin(a) * 0.65);
    hexAura.add(orb);
  }
  body.add(hexAura);
  group.userData.hexAura = hexAura;

  // 12-segment ticking 3D Hex Countdown Ring (purple -> amber -> pulsing red)
  const HEX_SEGMENTS = 12;
  const hexTimerGroup = new THREE.Group();
  hexTimerGroup.position.set(0, 0.08, 0.12);
  hexTimerGroup.visible = isHexed || isBoss;

  const hexSegMats = [];
  const hexSegMeshes = [];
  const segRadius = isBoss ? 1.56 : 0.94;
  const segArc = ((Math.PI * 2) / HEX_SEGMENTS) * 0.74;
  const segGeo = new THREE.TorusGeometry(segRadius, isBoss ? 0.048 : 0.036, 6, 6, segArc);

  for (let i = 0; i < HEX_SEGMENTS; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xc57cff,
      transparent: true,
      opacity: 0.92,
      depthWrite: false
    });
    const seg = new THREE.Mesh(segGeo, mat);
    // Start at 12 o'clock and step clockwise
    seg.rotation.z = Math.PI / 2 - ((i + 0.87) / HEX_SEGMENTS) * Math.PI * 2;
    hexTimerGroup.add(seg);
    hexSegMats.push(mat);
    hexSegMeshes.push(seg);
  }
  group.add(hexTimerGroup);

  let hexUrgency = 0;
  const hexColorNormal = new THREE.Color('#C57CFF');
  const hexColorWarn = new THREE.Color('#FFB340');
  const hexColorDanger = new THREE.Color('#FF3358');
  const hexColorDim = new THREE.Color('#2D2338');

  // Dual-Lock Crystal Shield shell + front Shield Lock Crest
  let shieldGroup = null;
  if (shieldFamily && !isBoss) {
    shieldGroup = new THREE.Group();
    shieldGroup.name = 'CrystalShield';

    const sColor = new THREE.Color(shieldFamily.color || '#3B78C4');
    const sGlow = new THREE.Color(shieldFamily.glow || '#7EC4FF');

    const shellMat = new THREE.MeshStandardMaterial({
      color: sColor,
      emissive: sGlow,
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.28,
      roughness: 0.14,
      metalness: 0.3,
      depthWrite: false
    });
    const shell = new THREE.Mesh(new THREE.IcosahedronGeometry(0.96, 1), shellMat);
    shell.position.set(0, 0.12, 0);
    shieldGroup.add(shell);

    const wireMat = new THREE.MeshBasicMaterial({
      color: sGlow,
      wireframe: true,
      transparent: true,
      opacity: 0.48,
      depthWrite: false
    });
    const wire = new THREE.Mesh(new THREE.IcosahedronGeometry(0.975, 1), wireMat);
    wire.position.set(0, 0.12, 0);
    shieldGroup.add(wire);

    // Clear front-facing Shield Lock Crest displaying required outer color & charm
    const crestGroup = new THREE.Group();
    crestGroup.position.set(0, 0.12, 0.78);
    const lockRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.28, 0.04, 10, 26),
      new THREE.MeshStandardMaterial({
        color: sGlow,
        emissive: sGlow,
        emissiveIntensity: 0.85,
        roughness: 0.2
      })
    );
    crestGroup.add(lockRing);
    const lockDisc = new THREE.Mesh(
      new THREE.CircleGeometry(0.255, 22),
      new THREE.MeshStandardMaterial({
        color: sColor,
        emissive: sColor,
        emissiveIntensity: 0.55,
        roughness: 0.22,
        side: THREE.DoubleSide
      })
    );
    crestGroup.add(lockDisc);
    const lockCharm = createCharmSculpture(shieldFamily.charm || 'moon', '#FFFDF0', shieldFamily.glow || '#7EC4FF', 1.0);
    lockCharm.position.z = 0.04;
    crestGroup.add(lockCharm);
    shieldGroup.add(crestGroup);

    body.add(shieldGroup);
  }

  // Golden treasure grimoire orbiting stars
  let goldenStars = null;
  if (isGolden) {
    goldenStars = new THREE.Group();
    const starGeo = new THREE.ExtrudeGeometry(createStarShape(0.09, 0.04, 5), {
      depth: 0.02,
      bevelEnabled: false
    });
    starGeo.center();
    const starMat = new THREE.MeshStandardMaterial({
      color: 0xfff5b8,
      emissive: 0xffc83d,
      emissiveIntensity: 0.9,
      roughness: 0.15,
      metalness: 0.6
    });
    for (let i = 0; i < 5; i++) {
      const star = new THREE.Mesh(starGeo, starMat);
      star.userData.orbitIdx = i;
      goldenStars.add(star);
    }
    body.add(goldenStars);
  }

  // Boss royal glowing crown + color-coded orbiting breakable crystal lock-seals
  let bossCrown = null;
  const seals = [];
  if (isBoss) {
    bossCrown = new THREE.Group();
    bossCrown.position.set(0, 1.04, 0.04);

    const crownBand = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.14, 16, 1, true), brassMat);
    bossCrown.add(crownBand);

    const gemColors = [0xff4d7d, 0x58e6b3, 0x66c2ff, 0xffd24c, 0xc97cff];
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.18, 6), brassMat);
      spike.position.set(Math.cos(a) * 0.21, 0.13, Math.sin(a) * 0.21);
      bossCrown.add(spike);

      const gem = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.042, 0),
        new THREE.MeshStandardMaterial({
          color: gemColors[i],
          emissive: gemColors[i],
          emissiveIntensity: 0.9,
          roughness: 0.15
        })
      );
      gem.position.set(Math.cos(a) * 0.23, 0.02, Math.sin(a) * 0.23);
      bossCrown.add(gem);
    }
    body.add(bossCrown);

    // Color-coded orbiting crystal lock-seals with embedded family charm
    for (let i = 0; i < sealFamilies.length; i++) {
      const sealFam = sealFamilies[i];
      const seal = new THREE.Group();
      seal.name = `BossSeal_${i}_${sealFam.id}`;

      const crystalMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(sealFam.color),
        emissive: new THREE.Color(sealFam.glow || sealFam.color),
        emissiveIntensity: 0.85,
        transparent: true,
        opacity: 0.72,
        roughness: 0.12,
        metalness: 0.28
      });
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.27, 0), crystalMat);
      crystal.scale.set(0.88, 1.32, 0.88);
      seal.add(crystal);

      const sealRingMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(sealFam.glow || sealFam.color),
        emissive: new THREE.Color(sealFam.glow || sealFam.color),
        emissiveIntensity: 0.72,
        roughness: 0.2,
        metalness: 0.65
      });
      const sealRing = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.036, 8, 22), sealRingMat);
      sealRing.rotation.x = Math.PI * 0.22;
      seal.add(sealRing);

      // Embed recognizable family charm right inside/in front of each crystal seal
      const charmFront = createCharmSculpture(sealFam.charm || 'star', '#FFFDF0', sealFam.glow || sealFam.color, 0.92);
      charmFront.position.z = 0.22;
      seal.add(charmFront);

      const charmBack = createCharmSculpture(sealFam.charm || 'star', '#FFFDF0', sealFam.glow || sealFam.color, 0.92);
      charmBack.position.z = -0.22;
      charmBack.rotation.y = Math.PI;
      seal.add(charmBack);

      seal.userData.sealIndex = i;
      seal.userData.familyId = sealFam.id;
      group.add(seal);
      seals.push(seal);
    }
    group.userData.seals = seals;
  }

  // Gentle forward presentation tilt so player sees covers, spine & badge clearly
  body.rotation.x = 0.28;

  const phaseOffset = Math.random() * Math.PI * 2;
  group.userData.leftWing = leftWing;
  group.userData.rightWing = rightWing;
  group.userData.badge = badgeGroup;
  group.userData.family = family;
  group.userData.options = { isHexed, isGolden, isBoss, isSwift, shieldFamily };
  group.userData.hitRadius = isBoss ? 1.55 : 0.95;

  group.userData.setHexed = (active) => {
    isHexed = Boolean(active);
    hexAura.visible = isHexed && !group.userData.calmed;
    eyeGroup.visible = (isHexed || isBoss) && !group.userData.calmed;
    hexTimerGroup.visible = (isHexed || isBoss) && !group.userData.calmed;
    if (!isHexed && !isBoss) {
      hexUrgency = 0;
    }
  };

  group.userData.setHexUrgency = (u) => {
    hexUrgency = THREE.MathUtils.clamp(Number(u) || 0, 0, 1);
    const activeSegs = Math.ceil(hexUrgency * HEX_SEGMENTS);
    const segColor = hexUrgency >= 0.78
      ? hexColorDanger
      : hexUrgency >= 0.55
        ? hexColorWarn
        : hexColorNormal;
    for (let i = 0; i < HEX_SEGMENTS; i++) {
      if (i < activeSegs) {
        hexSegMats[i].color.copy(segColor);
        hexSegMats[i].opacity = 0.92;
      } else {
        hexSegMats[i].color.copy(hexColorDim);
        hexSegMats[i].opacity = 0.22;
      }
    }
    if (isHexed) {
      hexRingMat1.color.copy(hexUrgency >= 0.78 ? hexColorDanger : hexUrgency >= 0.55 ? hexColorWarn : hexColorNormal);
    }
  };

  group.userData.breakShield = () => {
    if (shieldGroup) {
      shieldGroup.visible = false;
    }
  };

  group.userData.update = (dt, time) => {
    const t = (time || 0) + phaseOffset;

    if (group.userData.calmed) {
      // Smoothly snap covers shut neatly when calmed onto a shelf
      leftWing.rotation.z = THREE.MathUtils.lerp(leftWing.rotation.z, -1.42, Math.min(1, dt * 10));
      rightWing.rotation.z = THREE.MathUtils.lerp(rightWing.rotation.z, 1.42, Math.min(1, dt * 10));
      leftFlutter.rotation.z = THREE.MathUtils.lerp(leftFlutter.rotation.z, -1.35, Math.min(1, dt * 10));
      rightFlutter.rotation.z = THREE.MathUtils.lerp(rightFlutter.rotation.z, 1.35, Math.min(1, dt * 10));
      badgeGroup.visible = false;
      hexAura.visible = false;
      hexTimerGroup.visible = false;
      eyeGroup.visible = false;
      if (shieldGroup) shieldGroup.visible = false;
      if (swiftLeftWing) swiftLeftWing.visible = false;
      if (swiftRightWing) swiftRightWing.visible = false;
      return;
    }

    // Joyful butterfly-like wing flapping (speeds up with hex urgency!)
    const urgencyBoost = (isHexed || isBoss) ? hexUrgency * 4.2 : 0;
    const flapSpeed = (isHexed ? 7.0 : isBoss ? 3.8 : isSwift ? 8.8 : 5.4) + urgencyBoost;
    const flapAmp = isBoss ? 0.36 : 0.48;
    const flap = Math.sin(t * flapSpeed) * flapAmp + 0.24;
    leftWing.rotation.z = -flap;
    rightWing.rotation.z = flap;

    // Fluttering inner parchment pages lag behind cover beat
    const pageLag = Math.sin(t * flapSpeed - 0.65) * (flapAmp * 0.78) + 0.34;
    leftFlutter.rotation.z = -pageLag;
    rightFlutter.rotation.z = pageLag;

    // Swift golden winglets flutter rapidly
    if (swiftLeftWing && swiftRightWing) {
      const swFlap = Math.sin(t * 14.5) * 0.42;
      swiftLeftWing.rotation.z = -swFlap;
      swiftRightWing.rotation.z = swFlap;
    }

    // Floating 3D icon badge gently bobs and faces viewer
    badgeGroup.position.y = 0.68 + Math.sin(t * 3.1) * 0.065;
    badgeGroup.rotation.y = Math.sin(t * 1.8) * 0.32;

    if (isHexed) {
      body.rotation.z = Math.sin(t * (6.5 + hexUrgency * 5.0)) * (0.14 + hexUrgency * 0.09);
      body.rotation.x = 0.28 + Math.cos(t * 5.2) * 0.09;
      if (hexAura.visible) {
        hexAura.rotation.y += dt * (2.2 + hexUrgency * 2.5);
        hexAura.rotation.z += dt * 1.1;
      }
      if (eyeGroup.visible) {
        const s = 1 + Math.sin(t * (9.0 + hexUrgency * 6.0)) * 0.07;
        eyeGroup.scale.set(s, 1 / s, 1);
      }
    } else {
      body.rotation.z = Math.sin(t * 2.4) * 0.05;
    }

    if (hexTimerGroup.visible) {
      const pulse = hexUrgency >= 0.78 ? 1 + Math.sin(t * 14.0) * 0.1 : 1.0;
      hexTimerGroup.scale.setScalar(pulse);
    }

    if (shieldGroup && shieldGroup.visible) {
      shieldGroup.rotation.y = Math.sin(t * 1.2) * 0.18;
      shieldGroup.children[0].rotation.y = t * 0.55;
      shieldGroup.children[1].rotation.y = -t * 0.4;
    }

    if (goldenStars) {
      goldenStars.children.forEach((star, i) => {
        const a = t * 2.1 + (i / 5) * Math.PI * 2;
        star.position.set(Math.cos(a) * 0.92, 0.25 + Math.sin(a * 2) * 0.26, Math.sin(a) * 0.72);
        star.rotation.y = a * 1.5;
      });
    }

    if (isBoss) {
      if (bossCrown) {
        bossCrown.position.y = 1.05 + Math.sin(t * 2.8) * 0.06;
        bossCrown.rotation.y = t * 0.75;
      }
      const sealCount = Math.max(1, seals.length);
      seals.forEach((seal, i) => {
        if (!seal.visible) return;
        const a = t * 1.35 + (i / sealCount) * Math.PI * 2;
        seal.position.set(Math.cos(a) * 1.65, 0.35 + Math.sin(a * 2.0) * 0.28, Math.sin(a) * 1.05 + 0.35);
        seal.rotation.y = Math.sin(t * 2.1 + i) * 0.38;
        seal.rotation.z = Math.sin(t * 3.0 + i) * 0.18;
      });
    }
  };

  return group;
}

// ============================================================================
// 3. createPipCauldron3D()
// ============================================================================

export function createPipCauldron3D() {
  const group = new THREE.Group();
  group.name = 'PipCauldron3D';

  const animRoot = new THREE.Group();
  group.add(animRoot);

  const bronzeMat = new THREE.MeshStandardMaterial({
    color: 0x5c3e2b,
    emissive: 0x1d1108,
    emissiveIntensity: 0.2,
    roughness: 0.36,
    metalness: 0.68
  });

  const brassRimMat = new THREE.MeshStandardMaterial({
    color: 0xd99e42,
    emissive: 0x4f3008,
    emissiveIntensity: 0.22,
    roughness: 0.28,
    metalness: 0.82
  });

  // Sculpted plump cauldron silhouette via LatheGeometry
  const lathePts = [
    new THREE.Vector2(0.0, 0.08),
    new THREE.Vector2(0.24, 0.10),
    new THREE.Vector2(0.43, 0.22),
    new THREE.Vector2(0.50, 0.44),
    new THREE.Vector2(0.46, 0.68),
    new THREE.Vector2(0.36, 0.80),
    new THREE.Vector2(0.43, 0.88),
    new THREE.Vector2(0.40, 0.92),
    new THREE.Vector2(0.32, 0.84)
  ];
  const potGeo = new THREE.LatheGeometry(lathePts, 28);
  const pot = new THREE.Mesh(potGeo, bronzeMat);
  animRoot.add(pot);

  // Gleaming brass lip ring
  const lip = new THREE.Mesh(new THREE.TorusGeometry(0.41, 0.038, 12, 28), brassRimMat);
  lip.rotation.x = Math.PI / 2;
  lip.position.y = 0.88;
  animRoot.add(lip);

  // 3 cute stubby bronze feet
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + Math.PI / 6;
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), bronzeMat);
    foot.scale.set(1.0, 0.85, 1.15);
    foot.position.set(Math.cos(a) * 0.28, 0.085, Math.sin(a) * 0.28);
    animRoot.add(foot);
  }

  // Two curved brass ring handles
  for (const side of [-1, 1]) {
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.025, 10, 18), brassRimMat);
    handle.position.set(side * 0.50, 0.56, 0);
    handle.rotation.y = Math.PI / 2;
    handle.rotation.x = side * 0.25;
    animRoot.add(handle);
  }

  // Adorable smiling face on the front belly (+Z)
  const faceGroup = new THREE.Group();
  faceGroup.position.set(0, 0.48, 0.465);

  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x160f12, roughness: 0.12, metalness: 0.15 });
  const sparkleMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const cheekMat = new THREE.MeshStandardMaterial({
    color: 0xff8a7a,
    emissive: 0xc4483a,
    emissiveIntensity: 0.35,
    roughness: 0.6
  });

  const eyes = [];
  for (const sx of [-0.145, 0.145]) {
    const eyeWrap = new THREE.Group();
    eyeWrap.position.set(sx, 0.05, 0);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.068, 14, 12), eyeMat);
    eye.scale.set(1, 1.12, 0.65);
    const glint1 = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), sparkleMat);
    glint1.position.set(0.022, 0.026, 0.04);
    const glint2 = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 6), sparkleMat);
    glint2.position.set(-0.02, -0.022, 0.042);
    eyeWrap.add(eye, glint1, glint2);
    faceGroup.add(eyeWrap);
    eyes.push(eyeWrap);

    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 8), cheekMat);
    cheek.scale.set(1.25, 0.72, 0.45);
    cheek.position.set(sx * 1.45, -0.045, -0.035);
    faceGroup.add(cheek);
  }

  // Happy brass-gold smile arc
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.018, 8, 18, Math.PI), brassRimMat);
  smile.position.set(0, -0.015, 0.025);
  smile.rotation.z = Math.PI;
  faceGroup.add(smile);

  animRoot.add(faceGroup);

  // Glowing emerald-gold bubbling brew on top
  const brewMat = new THREE.MeshStandardMaterial({
    color: 0x5ef0a2,
    emissive: 0x3ad97f,
    emissiveIntensity: 0.95,
    roughness: 0.16,
    metalness: 0.1
  });
  const brew = new THREE.Mesh(new THREE.CircleGeometry(0.36, 24), brewMat);
  brew.rotation.x = -Math.PI / 2;
  brew.position.y = 0.84;
  animRoot.add(brew);

  // Rising floating bubbles (regular + extra burst bubbles on bounce)
  const bubbles = [];
  const bubbleGeo = new THREE.SphereGeometry(1, 12, 10);
  const bubbleMatA = new THREE.MeshStandardMaterial({
    color: 0x8dffbe,
    emissive: 0x45e88e,
    emissiveIntensity: 0.75,
    roughness: 0.1,
    transparent: true,
    opacity: 0.88
  });
  const bubbleMatB = new THREE.MeshStandardMaterial({
    color: 0xffe885,
    emissive: 0xf5be36,
    emissiveIntensity: 0.75,
    roughness: 0.1,
    transparent: true,
    opacity: 0.88
  });

  for (let i = 0; i < 12; i++) {
    const isBurstOnly = i >= 7;
    const mesh = new THREE.Mesh(bubbleGeo, i % 3 === 0 ? bubbleMatB : bubbleMatA);
    const b = {
      mesh,
      isBurstOnly,
      active: !isBurstOnly,
      age: Math.random() * 2.2,
      life: 1.5 + Math.random() * 1.1,
      baseX: (Math.random() - 0.5) * 0.44,
      baseZ: (Math.random() - 0.5) * 0.44,
      speed: 0.45 + Math.random() * 0.35,
      size: 0.042 + Math.random() * 0.055,
      wobble: Math.random() * Math.PI * 2
    };
    mesh.visible = b.active;
    animRoot.add(mesh);
    bubbles.push(b);
  }

  // Glowing emerald base ring pulsing when Wild Star brew is ready (4/4)
  const readyRingMat = new THREE.MeshBasicMaterial({
    color: 0x5ef0a2,
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const readyRing = new THREE.Mesh(new THREE.RingGeometry(0.48, 0.66, 32), readyRingMat);
  readyRing.rotation.x = -Math.PI / 2;
  readyRing.position.y = 0.04;
  readyRing.visible = false;
  group.add(readyRing);

  // Mark every child mesh with interactive = 'pip' for easy raycasting
  group.userData.interactive = 'pip';
  group.traverse((obj) => {
    obj.userData.interactive = 'pip';
  });

  let bounceTimer = 0;
  let isReady = false;

  group.userData.setReady = (active) => {
    isReady = Boolean(active);
    readyRing.visible = isReady;
  };

  group.userData.bounce = () => {
    bounceTimer = 0.72;
    // Trigger burst bubbles!
    bubbles.forEach((b) => {
      if (b.isBurstOnly) {
        b.active = true;
        b.age = 0;
        b.life = 1.0 + Math.random() * 0.55;
        b.baseX = (Math.random() - 0.5) * 0.55;
        b.baseZ = (Math.random() - 0.5) * 0.55;
        b.speed = 1.15 + Math.random() * 0.6;
        b.size = 0.065 + Math.random() * 0.055;
        b.mesh.visible = true;
      }
    });
  };

  group.userData.update = (dt, time) => {
    const t = time || 0;

    // Gentle idle simmer breath
    let sy = 1 + Math.sin(t * 2.8) * 0.032;
    let sxz = 1 - Math.sin(t * 2.8) * 0.018;
    let py = 0;

    if (bounceTimer > 0) {
      bounceTimer = Math.max(0, bounceTimer - dt);
      const p = 1 - bounceTimer / 0.72; // 0 -> 1
      py = Math.sin(p * Math.PI) * 0.36;
      const squash = Math.sin(p * Math.PI * 3) * (1 - p) * 0.24;
      sy = 1 + squash;
      sxz = 1 - squash * 0.6;
      animRoot.rotation.y = Math.sin(p * Math.PI * 2) * 0.22;
    } else {
      animRoot.rotation.y = Math.sin(t * 0.9) * 0.07;
    }

    animRoot.scale.set(sxz, sy, sxz);
    animRoot.position.y = py;

    if (isReady) {
      const rp = 1 + Math.sin(t * 5.2) * 0.14;
      readyRing.scale.setScalar(rp);
      readyRingMat.opacity = 0.55 + Math.sin(t * 5.2) * 0.32;
    }

    // Brew pulse
    brewMat.emissiveIntensity = (isReady ? 1.25 : 0.85) + Math.sin(t * 4.5) * 0.2 + (bounceTimer > 0 ? 0.5 : 0);

    // Occasional cute blink
    const blinkCycle = t % 4.3;
    const blinkScale = blinkCycle > 4.14 ? 0.14 : 1.0;
    eyes.forEach((e) => {
      e.scale.y = blinkScale;
    });

    // Update floating bubbles
    bubbles.forEach((b) => {
      if (!b.active) return;
      b.age += dt;
      if (b.age >= b.life) {
        if (b.isBurstOnly) {
          b.active = false;
          b.mesh.visible = false;
          return;
        }
        b.age = 0;
        b.baseX = (Math.random() - 0.5) * 0.44;
        b.baseZ = (Math.random() - 0.5) * 0.44;
      }
      const u = b.age / b.life;
      const s = b.size * Math.sin(Math.min(1, u * 1.15) * Math.PI);
      b.mesh.scale.setScalar(Math.max(0.001, s));
      b.mesh.position.set(
        b.baseX + Math.sin(t * 3.2 + b.wobble) * 0.06,
        0.86 + u * b.speed * 1.15,
        b.baseZ + Math.cos(t * 2.6 + b.wobble) * 0.05
      );
    });
  };

  return group;
}

// ============================================================================
// 4. createCloverKitten3D()
// ============================================================================

export function createCloverKitten3D() {
  const group = new THREE.Group();
  group.name = 'CloverKitten3D';

  const animRoot = new THREE.Group();
  group.add(animRoot);

  const furMat = new THREE.MeshStandardMaterial({
    color: 0x26294a,
    emissive: 0x10132b,
    emissiveIntensity: 0.25,
    roughness: 0.68,
    metalness: 0.08
  });

  const innerEarMat = new THREE.MeshStandardMaterial({
    color: 0x99587a,
    roughness: 0.72
  });

  const scarfMat = new THREE.MeshStandardMaterial({
    color: 0xb83254,
    emissive: 0x450d1c,
    emissiveIntensity: 0.22,
    roughness: 0.62
  });

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xffd766,
    emissive: 0xf0a824,
    emissiveIntensity: 0.65,
    roughness: 0.22,
    metalness: 0.65
  });

  // Seated plush kitten body
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.32, 20, 18), furMat);
  torso.scale.set(0.95, 1.14, 0.92);
  torso.position.set(0, 0.34, 0);
  animRoot.add(torso);

  // Cute tucked front paws
  for (const sx of [-0.125, 0.125]) {
    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 10), furMat);
    paw.scale.set(0.95, 0.68, 1.25);
    paw.position.set(sx, 0.075, 0.23);
    animRoot.add(paw);
  }

  // Cozy berry scarf wrapped around neck + trailing tails
  const scarfRing = new THREE.Mesh(new THREE.TorusGeometry(0.225, 0.068, 12, 22), scarfMat);
  scarfRing.rotation.x = Math.PI / 2;
  scarfRing.position.set(0, 0.56, 0.02);
  animRoot.add(scarfRing);

  const scarfTail1 = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.26, 0.045), scarfMat);
  scarfTail1.position.set(0.1, 0.42, 0.24);
  scarfTail1.rotation.z = 0.22;
  scarfTail1.rotation.x = -0.22;
  animRoot.add(scarfTail1);

  const scarfStripe = new THREE.Mesh(new THREE.BoxGeometry(0.114, 0.032, 0.05), goldMat);
  scarfStripe.position.set(0.115, 0.34, 0.258);
  scarfStripe.rotation.z = 0.22;
  scarfStripe.rotation.x = -0.22;
  animRoot.add(scarfStripe);

  // Head group (tilts curiously!)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.80, 0.04);
  animRoot.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.30, 22, 18), furMat);
  head.scale.set(1.06, 0.94, 0.96);
  headGroup.add(head);

  // Pointy kitty ears with soft rose inner ear
  for (const sx of [-1, 1]) {
    const earGroup = new THREE.Group();
    earGroup.position.set(sx * 0.18, 0.24, -0.02);
    earGroup.rotation.z = -sx * 0.28;

    const outerEar = new THREE.Mesh(new THREE.ConeGeometry(0.125, 0.25, 4), furMat);
    outerEar.rotation.y = Math.PI / 4;
    earGroup.add(outerEar);

    const innerEar = new THREE.Mesh(new THREE.ConeGeometry(0.072, 0.16, 4), innerEarMat);
    innerEar.rotation.y = Math.PI / 4;
    innerEar.position.set(0, -0.015, 0.036);
    earGroup.add(innerEar);

    headGroup.add(earGroup);
  }

  // Big glowing amber eyes
  const amberEyeMat = new THREE.MeshStandardMaterial({
    color: 0xffc44d,
    emissive: 0xff9d1c,
    emissiveIntensity: 0.72,
    roughness: 0.15
  });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x160f1d, roughness: 0.1 });
  const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

  const eyes = [];
  for (const sx of [-0.115, 0.115]) {
    const eyeWrap = new THREE.Group();
    eyeWrap.position.set(sx, 0.015, 0.245);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.076, 14, 12), amberEyeMat);
    iris.scale.set(1.02, 1.08, 0.55);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 10), pupilMat);
    pupil.scale.set(0.65, 1.12, 0.6);
    pupil.position.z = 0.028;
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), glintMat);
    glint.position.set(0.022, 0.026, 0.046);

    eyeWrap.add(iris, pupil, glint);
    headGroup.add(eyeWrap);
    eyes.push(eyeWrap);
  }

  // Cute tiny pink nose
  const nose = new THREE.Mesh(
    new THREE.SphereGeometry(0.028, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0xf48fb1, roughness: 0.4 })
  );
  nose.scale.set(1.2, 0.85, 0.8);
  nose.position.set(0, -0.05, 0.285);
  headGroup.add(nose);

  // Whiskers
  const whiskerMat = new THREE.MeshBasicMaterial({ color: 0x9aa4d4 });
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 2; i++) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.003, 0.18, 5), whiskerMat);
      w.rotation.z = Math.PI / 2 + sx * (i === 0 ? 0.12 : -0.14);
      w.position.set(sx * 0.21, -0.045 - i * 0.032, 0.22);
      headGroup.add(w);
    }
  }

  // Glowing golden star gem on forehead!
  const starGeo = new THREE.ExtrudeGeometry(createStarShape(0.065, 0.028, 4), {
    depth: 0.018,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.004,
    bevelSegments: 1
  });
  starGeo.center();
  const foreheadStar = new THREE.Mesh(starGeo, goldMat);
  foreheadStar.position.set(0, 0.135, 0.27);
  headGroup.add(foreheadStar);

  // Expressive curving wagging tail
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.18, -0.25);

  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.08, 0.14, -0.22),
    new THREE.Vector3(0.22, 0.36, -0.20),
    new THREE.Vector3(0.14, 0.56, -0.08)
  ]);
  const tailMesh = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 16, 0.052, 8, false), furMat);
  const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), furMat);
  tailTip.position.set(0.14, 0.56, -0.08);
  tailPivot.add(tailMesh, tailTip);
  animRoot.add(tailPivot);

  // Glowing golden base ring pulsing when Time-Purr Slow-Mo is ready
  const readyRingMat = new THREE.MeshBasicMaterial({
    color: 0xffe47a,
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const readyRing = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.58, 32), readyRingMat);
  readyRing.rotation.x = -Math.PI / 2;
  readyRing.position.y = 0.03;
  readyRing.visible = false;
  group.add(readyRing);

  // Mark every child mesh with interactive = 'clover'
  group.userData.interactive = 'clover';
  group.traverse((obj) => {
    obj.userData.interactive = 'clover';
  });

  let pounceTimer = 0;
  let isReady = false;

  group.userData.setReady = (active) => {
    isReady = Boolean(active);
    readyRing.visible = isReady;
  };

  group.userData.pounce = () => {
    pounceTimer = 0.85;
  };

  group.userData.update = (dt, time) => {
    const t = time || 0;

    // Gentle idle purr breathing & curious head tilt
    headGroup.rotation.z = Math.sin(t * 1.4) * 0.11;
    headGroup.rotation.y = Math.sin(t * 0.85) * 0.16;

    // Wagging tail
    const wagSpeed = pounceTimer > 0 ? 14.0 : 3.2;
    const wagAmp = pounceTimer > 0 ? 0.55 : 0.28;
    tailPivot.rotation.y = Math.sin(t * wagSpeed) * wagAmp;

    // Forehead star twinkle
    const starScale = (isReady ? 1.25 : 1.0) + Math.sin(t * (isReady ? 7.0 : 4.2)) * 0.14;
    foreheadStar.scale.setScalar(starScale);

    if (isReady) {
      const rp = 1 + Math.sin(t * 5.2) * 0.14;
      readyRing.scale.setScalar(rp);
      readyRingMat.opacity = 0.55 + Math.sin(t * 5.2) * 0.32;
    }

    // Cute blink
    const blinkCycle = (t + 1.7) % 5.1;
    const blinkScale = blinkCycle > 4.94 ? 0.12 : 1.0;
    eyes.forEach((e) => {
      e.scale.y = blinkScale;
    });

    if (pounceTimer > 0) {
      pounceTimer = Math.max(0, pounceTimer - dt);
      const p = 1 - pounceTimer / 0.85;
      animRoot.position.y = Math.sin(p * Math.PI) * 0.52;
      animRoot.rotation.y = p * Math.PI * 2;
      const stretch = Math.sin(p * Math.PI) * 0.14;
      animRoot.scale.set(1 - stretch * 0.5, 1 + stretch, 1 - stretch * 0.5);
    } else {
      animRoot.position.y = 0;
      animRoot.rotation.y = Math.sin(t * 0.6) * 0.08;
      const breath = Math.sin(t * 2.4) * 0.025;
      animRoot.scale.set(1 + breath, 1 - breath * 0.6, 1 + breath);
    }
  };

  return group;
}

// ============================================================================
// 5. createMatchHalo3D(colorHex)
// ============================================================================

export function createMatchHalo3D(colorHex = '#FFE680') {
  const group = new THREE.Group();
  group.name = 'MatchHalo3D';

  const col = new THREE.Color(colorHex);

  const ringMat = new THREE.MeshBasicMaterial({
    color: col,
    transparent: true,
    opacity: 0.62,
    blending: THREE.NormalBlending,
    depthWrite: false
  });
  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.022, 10, 44), ringMat);
  group.add(outerRing);

  const glowMat = new THREE.MeshBasicMaterial({
    map: getHaloGlowTexture(),
    color: col,
    transparent: true,
    opacity: 0.36,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const glowDisc = new THREE.Mesh(new THREE.PlaneGeometry(1.96, 1.96), glowMat);
  group.add(glowDisc);

  // Orbiting delicate color-tinted diamond sparkles around the ring
  const sparklesGroup = new THREE.Group();
  const sparkGeo = new THREE.OctahedronGeometry(0.056, 0);
  const sparkColor = col.clone().lerp(new THREE.Color('#FFFFFF'), 0.42);
  const sparkMat = new THREE.MeshBasicMaterial({
    color: sparkColor,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const spark = new THREE.Mesh(sparkGeo, sparkMat);
    spark.position.set(Math.cos(a) * 0.87, Math.sin(a) * 0.87, 0.03);
    sparklesGroup.add(spark);
  }
  group.add(sparklesGroup);

  group.userData.setColor = (hex) => {
    const next = new THREE.Color(hex);
    ringMat.color.copy(next);
    glowMat.color.copy(next);
    sparkMat.color.copy(next).lerp(new THREE.Color('#FFFFFF'), 0.42);
  };

  group.userData.update = (dt, time) => {
    const t = time || 0;
    const pulse = 1.0 + Math.sin(t * 4.8) * 0.055;
    group.scale.setScalar(pulse);
    sparklesGroup.rotation.z = t * 1.45;
    outerRing.rotation.z = -t * 0.65;
    ringMat.opacity = 0.52 + Math.sin(t * 4.8) * 0.14;
    glowMat.opacity = 0.28 + Math.sin(t * 4.8) * 0.1;
  };

  return group;
}
