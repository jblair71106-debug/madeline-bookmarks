import * as THREE from '../vendor/three.module.js';
import { createPipCauldron3D, createCloverKitten3D } from './models3d.js';

// ============================================================================
// Realm Presets (smoothly interpolated on setRealm)
// ============================================================================

const REALM_PRESETS = {
  twilight: {
    bg: new THREE.Color('#131b2e'),
    fog: new THREE.Color('#162138'),
    fogDensity: 0.028,
    skyTint: new THREE.Color('#7f94cc'),
    hemiSky: new THREE.Color('#95b2f0'),
    hemiGround: new THREE.Color('#3b2434'),
    hemiIntensity: 1.05,
    moonLightColor: new THREE.Color('#cde0ff'),
    moonLightIntensity: 1.35,
    lanternColor: new THREE.Color('#ffbe5c'),
    lanternIntensity: 2.8,
    deskLightColor: new THREE.Color('#ffd394'),
    deskLightIntensity: 1.85,
    moonColor: new THREE.Color('#fff1cc'),
    moonHaloColor: new THREE.Color('#ffd98a'),
    moonScale: 1.0,
    leavesOpacity: 1.0,
    firefliesOpacity: 0.0,
    auroraOpacity: 0.0,
    vinesVisible: false,
    astrolabeOpacity: 0.0
  },
  lanternwood: {
    bg: new THREE.Color('#171f1a'),
    fog: new THREE.Color('#1d2c23'),
    fogDensity: 0.027,
    skyTint: new THREE.Color('#8bb88c'),
    hemiSky: new THREE.Color('#a4d9a8'),
    hemiGround: new THREE.Color('#4d2e1b'),
    hemiIntensity: 1.1,
    moonLightColor: new THREE.Color('#ffe09e'),
    moonLightIntensity: 1.45,
    lanternColor: new THREE.Color('#ffaa42'),
    lanternIntensity: 3.3,
    deskLightColor: new THREE.Color('#ffcf7a'),
    deskLightIntensity: 1.95,
    moonColor: new THREE.Color('#ffe094'),
    moonHaloColor: new THREE.Color('#ffb957'),
    moonScale: 1.18,
    leavesOpacity: 0.55,
    firefliesOpacity: 1.0,
    auroraOpacity: 0.0,
    vinesVisible: true,
    astrolabeOpacity: 0.0
  },
  observatory: {
    bg: new THREE.Color('#0c1530'),
    fog: new THREE.Color('#101d42'),
    fogDensity: 0.023,
    skyTint: new THREE.Color('#6db4ff'),
    hemiSky: new THREE.Color('#8bd4ff'),
    hemiGround: new THREE.Color('#271c47'),
    hemiIntensity: 1.15,
    moonLightColor: new THREE.Color('#c2ecff'),
    moonLightIntensity: 1.65,
    lanternColor: new THREE.Color('#9ad6ff'),
    lanternIntensity: 2.6,
    deskLightColor: new THREE.Color('#d8e8ff'),
    deskLightIntensity: 1.9,
    moonColor: new THREE.Color('#eef8ff'),
    moonHaloColor: new THREE.Color('#85d4ff'),
    moonScale: 1.38,
    leavesOpacity: 0.0,
    firefliesOpacity: 0.25,
    auroraOpacity: 1.0,
    vinesVisible: false,
    astrolabeOpacity: 1.0
  }
};

// ============================================================================
// Procedural Textures for World Elements
// ============================================================================

function createSkyTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, '#101836');
  grad.addColorStop(0.35, '#1d2d57');
  grad.addColorStop(0.68, '#2f3d6e');
  grad.addColorStop(1.0, '#1a2038');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Soft nebula clouds
  for (let i = 0; i < 14; i++) {
    const nx = (i * 73) % 512;
    const ny = 40 + ((i * 47) % 130);
    const nr = 38 + (i % 4) * 20;
    const ng = ctx.createRadialGradient(nx, ny, 2, nx, ny, nr);
    ng.addColorStop(0, i % 2 === 0 ? 'rgba(130, 175, 255, 0.2)' : 'rgba(195, 140, 255, 0.16)');
    ng.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = ng;
    ctx.fillRect(nx - nr, ny - nr, nr * 2, nr * 2);
  }

  // Crisp stars
  let seed = 7919;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 320; i++) {
    const sx = rand() * 512;
    const sy = rand() * 210;
    const sr = 0.6 + rand() * 1.7;
    ctx.fillStyle = rand() > 0.25 ? 'rgba(255, 252, 238, 0.92)' : 'rgba(182, 224, 255, 0.92)';
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMoonTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#FFF7DF';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle storybook watercolor craters
  const craters = [
    [68, 86, 28], [156, 70, 22], [184, 148, 34], [96, 176, 26],
    [136, 126, 18], [46, 148, 16], [208, 96, 15], [122, 54, 14]
  ];
  craters.forEach(([x, y, r]) => {
    const g = ctx.createRadialGradient(x, y, r * 0.15, x, y, r);
    g.addColorStop(0, 'rgba(196, 174, 136, 0.34)');
    g.addColorStop(0.75, 'rgba(218, 198, 160, 0.18)');
    g.addColorStop(1, 'rgba(255, 247, 223, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSoftGlowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
  g.addColorStop(0.28, 'rgba(255, 250, 232, 0.65)');
  g.addColorStop(0.62, 'rgba(255, 236, 190, 0.18)');
  g.addColorStop(1.0, 'rgba(255, 230, 170, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createStarRugTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#3d1c32';
  ctx.fillRect(0, 0, 256, 256);

  const g = ctx.createRadialGradient(128, 128, 18, 128, 128, 124);
  g.addColorStop(0, '#5f2344');
  g.addColorStop(0.65, '#3b1930');
  g.addColorStop(0.88, '#261428');
  g.addColorStop(1, '#c9973b');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(128, 128, 124, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#e8b54c';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(128, 128, 110, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 2;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.arc(128, 128, 96, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Center 8-point compass star
  ctx.fillStyle = 'rgba(232, 181, 76, 0.52)';
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8;
    const r = i % 2 === 0 ? 58 : 22;
    const x = 128 + Math.cos(a) * r;
    const y = 128 + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createDeskRuneTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);

  const g = ctx.createRadialGradient(128, 128, 10, 128, 128, 122);
  g.addColorStop(0, 'rgba(255, 226, 138, 0.36)');
  g.addColorStop(0.65, 'rgba(232, 181, 76, 0.16)');
  g.addColorStop(1, 'rgba(232, 181, 76, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(255, 224, 138, 0.85)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(128, 128, 98, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 2.2;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.arc(128, 128, 80, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Cute star emblem in center
  ctx.strokeStyle = 'rgba(255, 240, 186, 0.85)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const r = i % 2 === 0 ? 54 : 23;
    const x = 128 + Math.cos(a) * r;
    const y = 128 + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createAuroraTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  const g = ctx.createLinearGradient(0, 0, 256, 128);
  g.addColorStop(0.0, 'rgba(84, 232, 198, 0.0)');
  g.addColorStop(0.22, 'rgba(92, 235, 206, 0.72)');
  g.addColorStop(0.52, 'rgba(130, 178, 255, 0.8)');
  g.addColorStop(0.78, 'rgba(196, 126, 255, 0.65)');
  g.addColorStop(1.0, 'rgba(196, 126, 255, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 128);

  // Soft vertical edge fade
  ctx.globalCompositeOperation = 'destination-in';
  const vg = ctx.createLinearGradient(0, 0, 0, 128);
  vg.addColorStop(0.0, 'rgba(255,255,255,0)');
  vg.addColorStop(0.35, 'rgba(255,255,255,1)');
  vg.addColorStop(0.7, 'rgba(255,255,255,0.8)');
  vg.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, 256, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMapleLeafGeometry() {
  const s = 0.16;
  const shape = new THREE.Shape();
  shape.moveTo(0, -s * 0.9);
  shape.lineTo(s * 0.12, -s * 0.42);
  shape.lineTo(s * 0.72, -s * 0.48);
  shape.lineTo(s * 0.5, -s * 0.12);
  shape.lineTo(s * 0.92, s * 0.12);
  shape.lineTo(s * 0.45, s * 0.26);
  shape.lineTo(s * 0.56, s * 0.68);
  shape.lineTo(s * 0.2, s * 0.48);
  shape.lineTo(0, s * 1.0);
  shape.lineTo(-s * 0.2, s * 0.48);
  shape.lineTo(-s * 0.56, s * 0.68);
  shape.lineTo(-s * 0.45, s * 0.26);
  shape.lineTo(-s * 0.92, s * 0.12);
  shape.lineTo(-s * 0.5, -s * 0.12);
  shape.lineTo(-s * 0.72, -s * 0.48);
  shape.lineTo(-s * 0.12, -s * 0.42);
  shape.closePath();
  return new THREE.ShapeGeometry(shape);
}

// ============================================================================
// createLibraryWorld(canvas)
// ============================================================================

export function createLibraryWorld(canvas) {
  const scene = new THREE.Scene();
  scene.background = REALM_PRESETS.twilight.bg.clone();
  scene.fog = new THREE.FogExp2(REALM_PRESETS.twilight.fog.getHex(), REALM_PRESETS.twilight.fogDensity);

  // Camera configured so flying books (x:-4.2..4.2, y:-0.4..2.7, z:-2.2..1.4),
  // deskAnchor (0, -1.65, 4.6), Pip, and Clover are all framed cleanly!
  const camera = new THREE.PerspectiveCamera(52, window.innerWidth / Math.max(window.innerHeight, 1), 0.1, 100);
  const baseCamPos = new THREE.Vector3(0, 0.35, 10.2);
  const baseLookAt = new THREE.Vector3(0, -0.05, 0.0);
  camera.position.copy(baseCamPos);
  camera.lookAt(baseLookAt);

  // Renderer with graceful WebGL fallback guard
  let renderer = null;
  let webglAvailable = true;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance'
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
  } catch (err) {
    webglAvailable = false;
    console.warn('[world3d] WebGL unavailable, using safe fallback stub:', err);
    renderer = {
      domElement: canvas,
      setPixelRatio() {},
      setSize() {},
      render() {},
      dispose() {}
    };
  }

  const softGlowTex = createSoftGlowTexture();

  // ==========================================================================
  // Lighting Rig (warm, storybook-vivid, never murky)
  // ==========================================================================

  const hemiLight = new THREE.HemisphereLight(
    REALM_PRESETS.twilight.hemiSky.getHex(),
    REALM_PRESETS.twilight.hemiGround.getHex(),
    REALM_PRESETS.twilight.hemiIntensity
  );
  scene.add(hemiLight);

  const moonDirLight = new THREE.DirectionalLight(
    REALM_PRESETS.twilight.moonLightColor.getHex(),
    REALM_PRESETS.twilight.moonLightIntensity
  );
  moonDirLight.position.set(0, 6.5, -10);
  scene.add(moonDirLight);

  const deskFillLight = new THREE.PointLight(
    REALM_PRESETS.twilight.deskLightColor.getHex(),
    REALM_PRESETS.twilight.deskLightIntensity,
    18,
    1.1
  );
  deskFillLight.position.set(0, 1.8, 6.8);
  scene.add(deskFillLight);

  const leftLanternLight = new THREE.PointLight(
    REALM_PRESETS.twilight.lanternColor.getHex(),
    REALM_PRESETS.twilight.lanternIntensity,
    16,
    1.25
  );
  leftLanternLight.position.set(-4.6, 2.3, -1.6);
  scene.add(leftLanternLight);

  const rightLanternLight = new THREE.PointLight(
    REALM_PRESETS.twilight.lanternColor.getHex(),
    REALM_PRESETS.twilight.lanternIntensity,
    16,
    1.25
  );
  rightLanternLight.position.set(4.6, 2.3, -1.6);
  scene.add(rightLanternLight);

  // ==========================================================================
  // Starry Sky Dome & Giant Glowing Moon
  // ==========================================================================

  const skyMat = new THREE.MeshBasicMaterial({
    map: createSkyTexture(),
    color: REALM_PRESETS.twilight.skyTint.clone(),
    side: THREE.BackSide,
    fog: false
  });
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(42, 32, 22), skyMat);
  scene.add(skyDome);

  // Twinkling 3D starfield behind the arched window
  const starCount = 240;
  const starPositions = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = (Math.random() - 0.5) * Math.PI * 0.9;
    const phi = Math.random() * Math.PI * 0.48 + 0.06;
    const r = 18 + Math.random() * 14;
    starPositions[i * 3] = Math.sin(theta) * r;
    starPositions[i * 3 + 1] = Math.sin(phi) * r - 1.5;
    starPositions[i * 3 + 2] = -Math.cos(theta) * r;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0xfff6d6,
    size: 0.24,
    map: softGlowTex,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false
  });
  const starField = new THREE.Points(starGeo, starMat);
  scene.add(starField);

  // Giant glowing moon group framed through the stained-glass arch
  const moonGroup = new THREE.Group();
  moonGroup.position.set(0, 2.45, -16.5);
  scene.add(moonGroup);

  const moonMat = new THREE.MeshBasicMaterial({
    map: createMoonTexture(),
    color: REALM_PRESETS.twilight.moonColor.clone(),
    fog: false
  });
  const moonMesh = new THREE.Mesh(new THREE.SphereGeometry(2.55, 28, 24), moonMat);
  moonGroup.add(moonMesh);

  const moonHaloMat = new THREE.SpriteMaterial({
    map: softGlowTex,
    color: REALM_PRESETS.twilight.moonHaloColor.clone(),
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false
  });
  const moonHalo = new THREE.Sprite(moonHaloMat);
  moonHalo.scale.set(11.5, 11.5, 1);
  moonHalo.position.z = -0.3;
  moonGroup.add(moonHalo);

  // Observatory golden astrolabe rings orbiting the moon (visible in Observatory realm)
  const astrolabeGroup = new THREE.Group();
  const astrolabeMat = new THREE.MeshStandardMaterial({
    color: 0xffd770,
    emissive: 0xc28a1d,
    emissiveIntensity: 0.6,
    roughness: 0.25,
    metalness: 0.85,
    transparent: true,
    opacity: 0.0,
    fog: false
  });
  const astroRing1 = new THREE.Mesh(new THREE.TorusGeometry(3.55, 0.075, 10, 64), astrolabeMat);
  const astroRing2 = new THREE.Mesh(new THREE.TorusGeometry(4.25, 0.06, 10, 64), astrolabeMat);
  astroRing2.rotation.x = Math.PI * 0.28;
  const astroRing3 = new THREE.Mesh(new THREE.TorusGeometry(4.9, 0.045, 8, 64), astrolabeMat);
  astroRing3.rotation.y = Math.PI * 0.35;
  astrolabeGroup.add(astroRing1, astroRing2, astroRing3);
  astrolabeGroup.visible = false;
  moonGroup.add(astrolabeGroup);

  // ==========================================================================
  // Enchanted Circular Witch Tower Architecture
  // ==========================================================================

  const worldStatic = new THREE.Group();
  scene.add(worldStatic);

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x262a3d,
    roughness: 0.86,
    metalness: 0.08
  });
  const darkWoodMat = new THREE.MeshStandardMaterial({
    color: 0x45281c,
    roughness: 0.68,
    metalness: 0.08
  });
  const warmWoodMat = new THREE.MeshStandardMaterial({
    color: 0x623926,
    roughness: 0.58,
    metalness: 0.1
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xe6b44c,
    emissive: 0x5c3c08,
    emissiveIntensity: 0.25,
    roughness: 0.26,
    metalness: 0.82
  });

  // Circular oak floor + cozy woven star rug
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(11.5, 11.5, 0.3, 36), darkWoodMat);
  floor.position.set(0, -3.55, -0.5);
  worldStatic.add(floor);

  const starRug = new THREE.Mesh(
    new THREE.CircleGeometry(4.9, 36),
    new THREE.MeshStandardMaterial({ map: createStarRugTexture(), roughness: 0.88 })
  );
  starRug.rotation.x = -Math.PI / 2;
  starRug.position.set(0, -3.38, -0.6);
  worldStatic.add(starRug);

  // Curved tower walls flanking the huge central arched window
  // Open gap around back center (-0.37 rad to +0.37 rad) for the grand stained glass window
  const leftWall = new THREE.Mesh(
    new THREE.CylinderGeometry(8.8, 8.8, 13.5, 24, 1, true, Math.PI + 0.36, Math.PI * 0.72),
    new THREE.MeshStandardMaterial({ color: 0x22273a, roughness: 0.88, side: THREE.BackSide })
  );
  leftWall.position.set(0, 2.2, 0.2);
  worldStatic.add(leftWall);

  const rightWall = new THREE.Mesh(
    new THREE.CylinderGeometry(8.8, 8.8, 13.5, 24, 1, true, Math.PI - 0.36 - Math.PI * 0.72, Math.PI * 0.72),
    new THREE.MeshStandardMaterial({ color: 0x22273a, roughness: 0.88, side: THREE.BackSide })
  );
  rightWall.position.set(0, 2.2, 0.2);
  worldStatic.add(rightWall);

  // Overhead arched timber ceiling ribs
  for (let i = -2; i <= 2; i++) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(8.6, 0.2, 8, 28, Math.PI), darkWoodMat);
    rib.position.set(0, 3.6, 0.2);
    rib.rotation.y = i * 0.42;
    worldStatic.add(rib);
  }

  // Soaring Gothic Arched Stained-Glass Window in the back (z = -7.8)
  const windowGroup = new THREE.Group();
  windowGroup.position.set(0, 0.85, -7.85);
  worldStatic.add(windowGroup);

  // Stone pillars flanking window
  for (const sx of [-3.15, 3.15]) {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 8.8, 12), stoneMat);
    pillar.position.set(sx, 0.4, 0);
    windowGroup.add(pillar);

    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.38, 0.38, 12), brassMat);
    cap.position.set(sx, 3.05, 0);
    windowGroup.add(cap);
  }

  // Grand gothic stone & brass arch top
  const outerArch = new THREE.Mesh(new THREE.TorusGeometry(3.15, 0.34, 10, 36, Math.PI), stoneMat);
  outerArch.position.y = 3.05;
  windowGroup.add(outerArch);

  const brassArch = new THREE.Mesh(new THREE.TorusGeometry(2.82, 0.08, 8, 36, Math.PI), brassMat);
  brassArch.position.y = 3.05;
  windowGroup.add(brassArch);

  // Delicate stained-glass tracery mullions (keeping center clean so the giant moon shines!)
  const roseRing = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.055, 8, 28), brassMat);
  roseRing.position.set(0, 4.65, 0.05);
  windowGroup.add(roseRing);

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.85, 0.04), brassMat);
    spoke.position.set(0, 4.65, 0.05);
    spoke.rotation.z = a;
    windowGroup.add(spoke);
  }

  for (const mx of [-1.75, 1.75]) {
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.08, 6.2, 0.08), brassMat);
    mullion.position.set(mx, 0.7, 0.05);
    windowGroup.add(mullion);
  }

  // Translucent jewel-tinted stained glass side panes (warm berry, teal, gold, violet)
  const jewelColors = [0xc9385b, 0x2ca67a, 0x8a56c8, 0xf2b830];
  for (const side of [-1, 1]) {
    for (let row = 0; row < 3; row++) {
      const paneMat = new THREE.MeshBasicMaterial({
        color: jewelColors[(row + (side > 0 ? 1 : 0)) % jewelColors.length],
        transparent: true,
        opacity: 0.2,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.75), paneMat);
      pane.position.set(side * 2.38, -1.0 + row * 1.85, -0.02);
      windowGroup.add(pane);
    }
  }

  // Window stone sill
  const windowSill = new THREE.Mesh(new THREE.BoxGeometry(6.9, 0.36, 0.9), stoneMat);
  windowSill.position.set(0, -2.35, 0.15);
  windowGroup.add(windowSill);

  // Woodland ivy/foliage garlands framing the arch (shown in Lanternwood realm!)
  const vinesGroup = new THREE.Group();
  const vineLeafMat = new THREE.MeshStandardMaterial({
    color: 0x3da864,
    emissive: 0x164a28,
    emissiveIntensity: 0.35,
    roughness: 0.55
  });
  const berryMat = new THREE.MeshStandardMaterial({
    color: 0xffb84d,
    emissive: 0xff8c1a,
    emissiveIntensity: 0.75
  });
  for (let i = 0; i < 22; i++) {
    const t = i / 21;
    const angle = t * Math.PI;
    const vx = Math.cos(angle) * 2.95;
    const vy = 3.05 + Math.sin(angle) * 2.95;
    const leafCluster = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24 + (i % 3) * 0.06, 0), vineLeafMat);
    leafCluster.position.set(vx, vy, 0.25);
    vinesGroup.add(leafCluster);

    if (i % 3 === 1) {
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), berryMat);
      orb.position.set(vx * 0.96, vy - 0.12, 0.42);
      vinesGroup.add(orb);
    }
  }
  vinesGroup.visible = false;
  windowGroup.add(vinesGroup);

  // ==========================================================================
  // Curved 3D Wooden Bookshelves + ~150 Colorful Resting Books + 12 shelfTargets
  // ==========================================================================

  const shelfTargets = [];
  const bookPalette = [
    0x9e2a47, 0x345b8a, 0x2e8b6e, 0x6c4a8d,
    0xc87b24, 0x278b9c, 0xb84637, 0x4d3c7a, 0x3d7d57
  ];

  // Build curved side bookcase units along left & right tower walls
  const bayAngles = [-1.06, -0.68, 0.68, 1.06]; // radians from back center (-Z)
  const bayRadius = 7.4;

  // Deterministic pseudo-random helper for decorative books
  let bookSeed = 1337;
  const nextRand = () => {
    bookSeed = (bookSeed * 16807) % 2147483647;
    return (bookSeed - 1) / 2147483646;
  };

  // Pre-collect decorative book transforms for fast instanced rendering
  const decoBookMatrices = [];
  const decoBookColors = [];
  const dummy = new THREE.Object3D();

  bayAngles.forEach((angle, bayIdx) => {
    const bay = new THREE.Group();
    const bx = Math.sin(angle) * bayRadius;
    const bz = -Math.cos(angle) * bayRadius;
    bay.position.set(bx, -0.35, bz);
    bay.rotation.y = -angle;
    worldStatic.add(bay);

    // Back panel & side walnut pilasters
    const back = new THREE.Mesh(new THREE.BoxGeometry(2.5, 6.0, 0.14), darkWoodMat);
    back.position.set(0, 0.3, -0.38);
    bay.add(back);

    for (const px of [-1.22, 1.22]) {
      const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.18, 6.2, 0.78), warmWoodMat);
      pilaster.position.set(px, 0.3, 0);
      bay.add(pilaster);
    }

    // Crown molding
    const crown = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.28, 0.92), warmWoodMat);
    crown.position.set(0, 3.35, 0.04);
    bay.add(crown);

    const shelfYs = [-2.2, -0.95, 0.3, 1.55, 2.7];
    shelfYs.forEach((sy, sIdx) => {
      const plank = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.14, 0.78), warmWoodMat);
      plank.position.set(0, sy, 0);
      bay.add(plank);

      const trim = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.035, 0.04), brassMat);
      trim.position.set(0, sy + 0.04, 0.39);
      bay.add(trim);

      // Register 2 open glowing target niches per bay on middle shelves (8 targets from side bays)
      const isTargetShelf = (sIdx === 1 || sIdx === 2);
      const nicheX = bayIdx % 2 === 0 ? -0.38 : 0.38;

      if (isTargetShelf) {
        // Compute world position of this shelf slot
        const localPos = new THREE.Vector3(nicheX, sy + 0.44, 0.06);
        bay.updateMatrixWorld(true);
        const worldPos = localPos.clone().applyMatrix4(bay.matrixWorld);
        shelfTargets.push(worldPos);

        // Subtle warm brass niche marker pad so the open shelf slot looks inviting
        const pad = new THREE.Mesh(
          new THREE.BoxGeometry(0.68, 0.03, 0.46),
          new THREE.MeshStandardMaterial({
            color: 0xf4ca62,
            emissive: 0xc98a18,
            emissiveIntensity: 0.45,
            roughness: 0.3,
            metalness: 0.7
          })
        );
        pad.position.set(nicheX, sy + 0.085, 0.06);
        bay.add(pad);
      }

      // Fill rest of shelf with charming varied 3D books (leaving target niche open!)
      if (sIdx < shelfYs.length - 1) {
        let cx = -1.04;
        while (cx < 1.0) {
          const bw = 0.12 + nextRand() * 0.11;
          const bh = 0.56 + nextRand() * 0.36;
          const bd = 0.42 + nextRand() * 0.14;

          // Leave clear space for target niche
          if (isTargetShelf && Math.abs(cx + bw * 0.5 - nicheX) < 0.44) {
            cx += 0.2;
            continue;
          }

          const lean = nextRand() > 0.85 ? (nextRand() - 0.5) * 0.22 : 0;
          dummy.position.set(cx + bw * 0.5, sy + 0.07 + bh * 0.5, 0.04);
          dummy.rotation.set(0, (nextRand() - 0.5) * 0.08, lean);
          dummy.scale.set(bw, bh, bd);
          dummy.updateMatrix();

          const worldMat = new THREE.Matrix4().multiplyMatrices(bay.matrixWorld, dummy.matrix);
          decoBookMatrices.push(worldMat);
          decoBookColors.push(new THREE.Color(bookPalette[Math.floor(nextRand() * bookPalette.length)]));

          cx += bw + 0.02 + nextRand() * 0.03;
        }
      }
    });
  });

  // Center-back low wooden credenza under the stained-glass window (adds 4 more shelfTargets = 12 total!)
  const credenza = new THREE.Group();
  credenza.position.set(0, -2.55, -6.65);
  worldStatic.add(credenza);

  const credBody = new THREE.Mesh(new THREE.BoxGeometry(5.8, 1.5, 0.95), darkWoodMat);
  credenza.add(credBody);

  const credTop = new THREE.Mesh(new THREE.BoxGeometry(6.1, 0.16, 1.1), warmWoodMat);
  credTop.position.y = 0.82;
  credenza.add(credTop);

  const credTrim = new THREE.Mesh(new THREE.BoxGeometry(6.05, 0.04, 0.05), brassMat);
  credTrim.position.set(0, 0.84, 0.55);
  credenza.add(credTrim);

  credenza.updateMatrixWorld(true);
  for (const cx of [-2.1, -0.7, 0.7, 2.1]) {
    const slotWorld = new THREE.Vector3(cx, 1.24, 0.02).applyMatrix4(credenza.matrixWorld);
    shelfTargets.push(slotWorld);

    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.03, 0.46),
      new THREE.MeshStandardMaterial({
        color: 0xf4ca62,
        emissive: 0xc98a18,
        emissiveIntensity: 0.4,
        roughness: 0.3,
        metalness: 0.7
      })
    );
    pad.position.set(cx, 0.91, 0.02);
    credenza.add(pad);
  }

  // Create single InstancedMesh for all ~150 decorative shelf books (1 draw call!)
  if (decoBookMatrices.length > 0) {
    const bookGeo = new THREE.BoxGeometry(1, 1, 1);
    const bookMat = new THREE.MeshStandardMaterial({ roughness: 0.58, metalness: 0.12 });
    const instancedBooks = new THREE.InstancedMesh(bookGeo, bookMat, decoBookMatrices.length);
    for (let i = 0; i < decoBookMatrices.length; i++) {
      instancedBooks.setMatrixAt(i, decoBookMatrices[i]);
      instancedBooks.setColorAt(i, decoBookColors[i]);
    }
    instancedBooks.instanceMatrix.needsUpdate = true;
    if (instancedBooks.instanceColor) instancedBooks.instanceColor.needsUpdate = true;
    worldStatic.add(instancedBooks);
  }

  // ==========================================================================
  // Madeline's Carved Foreground Wooden Desk + Pip & Clover
  // ==========================================================================

  const deskGroup = new THREE.Group();
  deskGroup.position.set(0, -2.4, 4.35);
  worldStatic.add(deskGroup);

  // Curved tabletop
  const deskTop = new THREE.Mesh(
    new THREE.CylinderGeometry(4.2, 4.35, 0.28, 32, 1, false, -Math.PI * 0.45, Math.PI * 0.9),
    warmWoodMat
  );
  deskTop.position.set(0, 0.06, -1.6);
  deskGroup.add(deskTop);

  // Broad flat center writing slab so Pip, Clover & deskAnchor sit evenly
  const deskSlab = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.28, 2.2), warmWoodMat);
  deskSlab.position.set(0, 0.06, -0.2);
  deskGroup.add(deskSlab);

  const deskBrassRim = new THREE.Mesh(new THREE.BoxGeometry(7.26, 0.06, 2.26), brassMat);
  deskBrassRim.position.set(0, 0.16, -0.2);
  deskGroup.add(deskBrassRim);

  const deskBase = new THREE.Mesh(new THREE.BoxGeometry(6.5, 1.35, 1.65), darkWoodMat);
  deskBase.position.set(0, -0.75, -0.2);
  deskGroup.add(deskBase);

  // Glowing summoning rune circle right under deskAnchor (0, -1.65, 4.6)
  const runeMat = new THREE.MeshBasicMaterial({
    map: createDeskRuneTexture(),
    color: 0xffe494,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const deskRune = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 1.45), runeMat);
  deskRune.rotation.x = -Math.PI / 2;
  deskRune.position.set(0, 0.22, 0.25);
  deskGroup.add(deskRune);

  // Plush cushion for Clover on right side of desk
  const cushion = new THREE.Mesh(
    new THREE.CylinderGeometry(0.54, 0.62, 0.12, 20),
    new THREE.MeshStandardMaterial({ color: 0x7a1c38, roughness: 0.85 })
  );
  cushion.position.set(2.35, 0.24, -0.5);
  deskGroup.add(cushion);

  const cushionTrim = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.025, 8, 24), brassMat);
  cushionTrim.rotation.x = Math.PI / 2;
  cushionTrim.position.set(2.35, 0.24, -0.5);
  deskGroup.add(cushionTrim);

  // Pip the Cauldron (left side of desk, clickable!)
  const pipMesh = createPipCauldron3D();
  pipMesh.position.set(-2.35, -2.21, 3.85);
  pipMesh.rotation.y = 0.34;
  scene.add(pipMesh);

  // Clover the Kitten (right side of desk, clickable!)
  const cloverMesh = createCloverKitten3D();
  cloverMesh.position.set(2.35, -2.10, 3.85);
  cloverMesh.rotation.y = -0.36;
  scene.add(cloverMesh);

  // ==========================================================================
  // Floating Brass Lanterns & Hovering Enchanted Candles
  // ==========================================================================

  const lanterns = [];
  const lanternCoords = [
    [-5.1, 2.75, -2.4],
    [-3.7, 3.65, -4.6],
    [3.7, 3.65, -4.6],
    [5.1, 2.75, -2.4],
    [-5.8, 0.9, 0.3],
    [5.8, 0.9, 0.3]
  ];

  const lanternGlassMat = new THREE.MeshStandardMaterial({
    color: 0xffe9a6,
    emissive: 0xffb845,
    emissiveIntensity: 1.35,
    roughness: 0.2
  });

  lanternCoords.forEach(([lx, ly, lz], idx) => {
    const lGroup = new THREE.Group();
    lGroup.position.set(lx, ly, lz);

    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.42, 6), lanternGlassMat);
    lGroup.add(glass);

    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.26, 6), brassMat);
    roof.position.y = 0.32;
    lGroup.add(roof);

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.08, 0.14, 6), brassMat);
    base.position.y = -0.26;
    lGroup.add(base);

    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: softGlowTex,
        color: 0xffcf70,
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    halo.scale.set(1.65, 1.65, 1);
    lGroup.add(halo);

    scene.add(lGroup);
    lanterns.push({ group: lGroup, baseY: ly, phase: idx * 1.15, halo });
  });

  // Hovering wax candles floating gently around the upper room
  const candles = [];
  const waxMat = new THREE.MeshStandardMaterial({ color: 0xfff3d6, roughness: 0.65 });
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xffdf78 });

  const candleCoords = [
    [-4.3, 1.7, -0.5], [-2.9, 3.3, -1.8], [-1.7, 4.1, -3.2],
    [1.7, 4.1, -3.2], [2.9, 3.3, -1.8], [4.3, 1.7, -0.5],
    [-3.4, 2.2, 1.2], [3.4, 2.2, 1.2], [-2.2, 3.7, 0.4],
    [2.2, 3.7, 0.4], [-5.2, 3.4, -0.2], [5.2, 3.4, -0.2]
  ];

  candleCoords.forEach(([cx, cy, cz], idx) => {
    const cGroup = new THREE.Group();
    cGroup.position.set(cx, cy, cz);

    const h = 0.32 + (idx % 3) * 0.12;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.062, h, 8), waxMat);
    cGroup.add(body);

    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.13, 6), flameMat);
    flame.position.y = h * 0.5 + 0.08;
    cGroup.add(flame);

    const glow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: softGlowTex,
        color: 0xffc85c,
        transparent: true,
        opacity: 0.52,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    glow.scale.set(0.62, 0.62, 1);
    glow.position.y = h * 0.5 + 0.08;
    cGroup.add(glow);

    scene.add(cGroup);
    candles.push({ group: cGroup, baseY: cy, flame, glow, phase: idx * 0.87 });
  });

  // ==========================================================================
  // Realm Ambient Systems: Swirling 3D Autumn Leaves, Fireflies, Aurora, Dust Motes
  // ==========================================================================

  // 1. Swirling 3D Autumn Maple Leaves (Twilight & Lanternwood)
  const leafGeo = createMapleLeafGeometry();
  const leafColors = [0xd64550, 0xe87b35, 0xf2b830, 0xb83254];
  const leavesGroup = new THREE.Group();
  const leafItems = [];
  const leafMats = leafColors.map(
    (hex) =>
      new THREE.MeshStandardMaterial({
        color: hex,
        emissive: hex,
        emissiveIntensity: 0.28,
        roughness: 0.55,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.92
      })
  );

  for (let i = 0; i < 24; i++) {
    const mesh = new THREE.Mesh(leafGeo, leafMats[i % leafMats.length]);
    const item = {
      mesh,
      angle: Math.random() * Math.PI * 2,
      radius: 2.5 + Math.random() * 4.4,
      y: -2.2 + Math.random() * 6.8,
      fallSpeed: 0.25 + Math.random() * 0.35,
      swirlSpeed: (0.28 + Math.random() * 0.35) * (i % 2 === 0 ? 1 : -1),
      spinX: 0.8 + Math.random() * 1.4,
      spinY: 0.6 + Math.random() * 1.2,
      phase: Math.random() * Math.PI * 2
    };
    mesh.scale.setScalar(0.85 + Math.random() * 0.65);
    leavesGroup.add(mesh);
    leafItems.push(item);
  }
  scene.add(leavesGroup);

  // 2. Glowing Woodland Fireflies (Lanternwood)
  const fireflyCount = 46;
  const fireflyPos = new Float32Array(fireflyCount * 3);
  const fireflySeeds = [];
  for (let i = 0; i < fireflyCount; i++) {
    const s = {
      x: (Math.random() - 0.5) * 11,
      y: -1.8 + Math.random() * 5.6,
      z: -5.5 + Math.random() * 8.5,
      phase: Math.random() * Math.PI * 2,
      speed: 0.6 + Math.random() * 0.9
    };
    fireflySeeds.push(s);
    fireflyPos[i * 3] = s.x;
    fireflyPos[i * 3 + 1] = s.y;
    fireflyPos[i * 3 + 2] = s.z;
  }
  const fireflyGeo = new THREE.BufferGeometry();
  fireflyGeo.setAttribute('position', new THREE.BufferAttribute(fireflyPos, 3));
  const fireflyMat = new THREE.PointsMaterial({
    color: 0xa6ff7a,
    size: 0.42,
    map: softGlowTex,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const fireflyPoints = new THREE.Points(fireflyGeo, fireflyMat);
  scene.add(fireflyPoints);

  // 3. Shimmering Celestial Aurora Ribbons (Observatory)
  const auroraGroup = new THREE.Group();
  const auroraTex = createAuroraTexture();
  const auroraMat = new THREE.MeshBasicMaterial({
    map: auroraTex,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false
  });
  const auroraRibbons = [];
  for (let i = 0; i < 3; i++) {
    const geo = new THREE.PlaneGeometry(16, 2.8, 24, 1);
    const mesh = new THREE.Mesh(geo, auroraMat);
    mesh.position.set(0, 4.4 + i * 0.95, -10.5 - i * 1.8);
    mesh.rotation.x = 0.22;
    mesh.rotation.z = (i - 1) * 0.14;
    auroraGroup.add(mesh);
    auroraRibbons.push({ mesh, basePos: geo.attributes.position.array.slice(), phase: i * 2.1 });
  }
  scene.add(auroraGroup);

  // 4. Golden Glowing Dust Motes / Moonlight Starlight Swirl
  const moteCount = 95;
  const motePos = new Float32Array(moteCount * 3);
  const moteSeeds = [];
  for (let i = 0; i < moteCount; i++) {
    const s = {
      angle: Math.random() * Math.PI * 2,
      radius: 1.4 + Math.random() * 6.2,
      y: -2.0 + Math.random() * 6.4,
      speed: 0.12 + Math.random() * 0.24,
      phase: Math.random() * Math.PI * 2
    };
    moteSeeds.push(s);
    motePos[i * 3] = Math.cos(s.angle) * s.radius;
    motePos[i * 3 + 1] = s.y;
    motePos[i * 3 + 2] = Math.sin(s.angle) * s.radius * 0.85 - 1.2;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const moteMat = new THREE.PointsMaterial({
    color: 0xffe49c,
    size: 0.22,
    map: softGlowTex,
    transparent: true,
    opacity: 0.65,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const motePoints = new THREE.Points(moteGeo, moteMat);
  scene.add(motePoints);

  // ==========================================================================
  // Dynamic Group (for Gameplay Books, Bookmarks, Aim Lines, Halos)
  // ==========================================================================

  const dynamicGroup = new THREE.Group();
  dynamicGroup.name = 'DynamicGameplayGroup';
  scene.add(dynamicGroup);

  // ==========================================================================
  // Juicy 3D Particle Bursts & Floating Score Popups
  // ==========================================================================

  const fxGroup = new THREE.Group();
  scene.add(fxGroup);

  const activeParticles = [];
  const activePopups = [];
  const burstStarGeo = new THREE.OctahedronGeometry(0.11, 0);
  const burstConfettiGeo = new THREE.BoxGeometry(0.12, 0.12, 0.03);

  function spawnBurst3D(worldPos, colorHex = '#FFE680', count = 24) {
    const origin = worldPos instanceof THREE.Vector3
      ? worldPos
      : new THREE.Vector3(worldPos?.x || 0, worldPos?.y || 0, worldPos?.z || 0);

    const baseColor = new THREE.Color(colorHex);
    const goldColor = new THREE.Color('#FFF1A8');

    for (let i = 0; i < count; i++) {
      const useStar = i % 2 === 0;
      const col = i % 3 === 0 ? goldColor : baseColor;
      const mat = new THREE.MeshBasicMaterial({
        color: col,
        transparent: true,
        opacity: 1.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const mesh = new THREE.Mesh(useStar ? burstStarGeo : burstConfettiGeo, mat);
      mesh.position.copy(origin);

      const theta = Math.random() * Math.PI * 2;
      const elev = (Math.random() - 0.3) * Math.PI;
      const spd = 2.4 + Math.random() * 4.4;
      const vel = new THREE.Vector3(
        Math.cos(theta) * Math.cos(elev) * spd,
        Math.sin(elev) * spd + 1.6,
        Math.sin(theta) * Math.cos(elev) * spd
      );

      const baseScale = 0.75 + Math.random() * 0.95;
      mesh.scale.setScalar(baseScale);
      fxGroup.add(mesh);

      activeParticles.push({
        mesh,
        mat,
        vel,
        spin: new THREE.Vector3(
          (Math.random() - 0.5) * 10,
          (Math.random() - 0.5) * 10,
          (Math.random() - 0.5) * 10
        ),
        age: 0,
        life: 0.68 + Math.random() * 0.45,
        baseScale
      });
    }
  }

  function spawnScorePopup3D(worldPos, text, colorHex = '#FFE680') {
    const origin = worldPos instanceof THREE.Vector3
      ? worldPos
      : new THREE.Vector3(worldPos?.x || 0, worldPos?.y || 0, worldPos?.z || 0);

    const pCanvas = document.createElement('canvas');
    pCanvas.width = 512;
    pCanvas.height = 160;
    const ctx = pCanvas.getContext('2d');
    ctx.clearRect(0, 0, 512, 160);

    const str = String(text);
    const fontSize = str.length > 12 ? 44 : str.length > 8 ? 54 : 68;
    ctx.font = `900 ${fontSize}px "Fraunces", "Nunito", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Warm outer shadow glow
    ctx.shadowColor = 'rgba(18, 12, 34, 0.92)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 4;

    // Thick dark plum outline for crisp kid-friendly readability against any background
    ctx.strokeStyle = '#1d1028';
    ctx.lineWidth = 12;
    ctx.lineJoin = 'round';
    ctx.strokeText(str, 256, 82);

    ctx.shadowColor = colorHex;
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 0;
    ctx.fillStyle = colorHex;
    ctx.fillText(str, 256, 82);

    const tex = new THREE.CanvasTexture(pCanvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.SpriteMaterial({
      map: tex,
      transparent: true,
      opacity: 1.0,
      depthTest: false,
      depthWrite: false
    });
    const sprite = new THREE.Sprite(mat);
    sprite.position.copy(origin);
    sprite.position.y += 0.45;
    sprite.position.z += 0.35;
    sprite.renderOrder = 50;
    fxGroup.add(sprite);

    activePopups.push({
      sprite,
      tex,
      mat,
      age: 0,
      life: 1.15,
      baseW: 3.1,
      baseH: 0.96
    });
  }

  // ==========================================================================
  // Realm State, Moonlight Fever, Camera Parallax & Shake
  // ==========================================================================

  let targetRealm = REALM_PRESETS.twilight;
  let currentRealmId = 'twilight';
  let moonlightFever = false;
  let feverBlend = 0;

  let currentLeavesOpacity = 1.0;
  let currentFirefliesOpacity = 0.0;
  let currentAuroraOpacity = 0.0;
  let currentAstrolabeOpacity = 0.0;
  let currentMoonScale = 1.0;

  let pointerTargetX = 0;
  let pointerTargetY = 0;
  let pointerSmoothX = 0;
  let pointerSmoothY = 0;
  let shakeIntensity = 0;

  const deskAnchor = new THREE.Vector3(0, -1.65, 4.6);

  function setRealm(realmId) {
    const key = REALM_PRESETS[realmId] ? realmId : 'twilight';
    currentRealmId = key;
    targetRealm = REALM_PRESETS[key];
    vinesGroup.visible = targetRealm.vinesVisible;
  }

  function setMoonlightFever(active) {
    moonlightFever = Boolean(active);
  }

  function triggerShake(intensity = 0.2) {
    shakeIntensity = Math.min(0.65, Math.max(shakeIntensity, intensity));
  }

  function setPointerNDC(nx, ny) {
    pointerTargetX = THREE.MathUtils.clamp(nx || 0, -1, 1);
    pointerTargetY = THREE.MathUtils.clamp(ny || 0, -1, 1);
  }

  function resize() {
    const width = canvas.clientWidth || window.innerWidth || 1280;
    const height = canvas.clientHeight || window.innerHeight || 800;
    const aspect = width / Math.max(height, 1);

    camera.aspect = aspect;
    // Smart adaptive framing so mobile portrait never crops Pip, Clover, or flying books!
    if (aspect < 1.0) {
      camera.fov = THREE.MathUtils.clamp(52 / Math.pow(aspect, 0.42), 52, 74);
      baseCamPos.set(0, 0.45, 10.2 + (1.0 - aspect) * 3.8);
    } else {
      camera.fov = 52;
      baseCamPos.set(0, 0.35, 10.2);
    }
    camera.updateProjectionMatrix();

    if (webglAvailable) {
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height, false);
    }
  }

  resize();
  const handleResize = () => resize();
  window.addEventListener('resize', handleResize);

  // ==========================================================================
  // Main World Update Loop
  // ==========================================================================

  const feverBg = new THREE.Color('#142044');
  const feverFog = new THREE.Color('#192c5c');
  const feverMoonColor = new THREE.Color('#fffbe8');
  const feverHaloColor = new THREE.Color('#ffe894');
  const feverLightColor = new THREE.Color('#e8f4ff');
  const feverMoteColor = new THREE.Color('#fff5b8');
  const normalMoteColor = new THREE.Color('#ffe49c');

  function update(dt = 0.016, time = 0) {
    const safeDt = Math.min(Math.max(dt, 0.001), 0.06);
    const t = time || 0;
    const lerpRate = Math.min(1, safeDt * 2.6);

    // Smooth Moonlight Fever blend
    feverBlend = THREE.MathUtils.lerp(feverBlend, moonlightFever ? 1 : 0, Math.min(1, safeDt * 3.8));

    // Smooth realm + fever color/lighting transitions
    const goalBg = targetRealm.bg.clone().lerp(feverBg, feverBlend * 0.65);
    const goalFog = targetRealm.fog.clone().lerp(feverFog, feverBlend * 0.65);
    scene.background.lerp(goalBg, lerpRate);
    scene.fog.color.lerp(goalFog, lerpRate);
    scene.fog.density = THREE.MathUtils.lerp(
      scene.fog.density,
      targetRealm.fogDensity * (1 - feverBlend * 0.25),
      lerpRate
    );

    skyMat.color.lerp(targetRealm.skyTint, lerpRate);
    hemiLight.color.lerp(
      targetRealm.hemiSky.clone().lerp(feverLightColor, feverBlend * 0.55),
      lerpRate
    );
    hemiLight.groundColor.lerp(targetRealm.hemiGround, lerpRate);
    hemiLight.intensity = THREE.MathUtils.lerp(
      hemiLight.intensity,
      targetRealm.hemiIntensity + feverBlend * 0.45,
      lerpRate
    );

    moonDirLight.color.lerp(
      targetRealm.moonLightColor.clone().lerp(feverLightColor, feverBlend * 0.6),
      lerpRate
    );
    moonDirLight.intensity = THREE.MathUtils.lerp(
      moonDirLight.intensity,
      targetRealm.moonLightIntensity + feverBlend * 0.75,
      lerpRate
    );

    const lanternFlicker = 1 + Math.sin(t * 5.1) * 0.06 + Math.cos(t * 8.3) * 0.03;
    leftLanternLight.color.lerp(targetRealm.lanternColor, lerpRate);
    rightLanternLight.color.lerp(targetRealm.lanternColor, lerpRate);
    leftLanternLight.intensity = THREE.MathUtils.lerp(
      leftLanternLight.intensity,
      targetRealm.lanternIntensity * lanternFlicker,
      lerpRate
    );
    rightLanternLight.intensity = leftLanternLight.intensity;

    deskFillLight.color.lerp(targetRealm.deskLightColor, lerpRate);
    deskFillLight.intensity = THREE.MathUtils.lerp(
      deskFillLight.intensity,
      targetRealm.deskLightIntensity + feverBlend * 0.35,
      lerpRate
    );

    // Moon transitions & subtle celestial glow pulse
    moonMat.color.lerp(
      targetRealm.moonColor.clone().lerp(feverMoonColor, feverBlend),
      lerpRate
    );
    moonHaloMat.color.lerp(
      targetRealm.moonHaloColor.clone().lerp(feverHaloColor, feverBlend),
      lerpRate
    );
    currentMoonScale = THREE.MathUtils.lerp(
      currentMoonScale,
      targetRealm.moonScale + feverBlend * 0.22,
      lerpRate
    );
    moonGroup.scale.setScalar(currentMoonScale);
    moonHaloMat.opacity = 0.68 + Math.sin(t * 1.9) * 0.08 + feverBlend * 0.25;
    moonMesh.rotation.y = t * 0.04;

    // Observatory astrolabe rings
    currentAstrolabeOpacity = THREE.MathUtils.lerp(
      currentAstrolabeOpacity,
      Math.max(targetRealm.astrolabeOpacity, feverBlend * 0.55),
      lerpRate
    );
    astrolabeGroup.visible = currentAstrolabeOpacity > 0.02;
    if (astrolabeGroup.visible) {
      astrolabeMat.opacity = currentAstrolabeOpacity * 0.85;
      astroRing1.rotation.z = t * 0.22;
      astroRing2.rotation.y = -t * 0.3;
      astroRing3.rotation.x = t * 0.18;
    }

    // Slow starry sky drift
    skyDome.rotation.y = t * 0.008;
    starField.rotation.y = t * 0.012;
    starMat.opacity = 0.72 + Math.sin(t * 2.4) * 0.18 + feverBlend * 0.15;

    // Desk rune subtle magic rotation
    deskRune.rotation.z = t * 0.28;
    runeMat.opacity = 0.58 + Math.sin(t * 3.0) * 0.14 + feverBlend * 0.22;

    // Animate Pip & Clover companions
    if (pipMesh.userData.update) pipMesh.userData.update(safeDt, t);
    if (cloverMesh.userData.update) cloverMesh.userData.update(safeDt, t);

    // Animate floating lanterns
    lanterns.forEach((l) => {
      l.group.position.y = l.baseY + Math.sin(t * 1.35 + l.phase) * 0.14;
      l.group.rotation.y = Math.sin(t * 0.7 + l.phase) * 0.18;
      l.halo.material.opacity = 0.55 + Math.sin(t * 3.8 + l.phase) * 0.14;
    });

    // Animate hovering candles
    candles.forEach((c) => {
      c.group.position.y = c.baseY + Math.sin(t * 1.65 + c.phase) * 0.12;
      const flk = 1 + Math.sin(t * 13 + c.phase) * 0.16;
      c.flame.scale.set(1, flk, 1);
      c.glow.scale.setScalar(0.58 + Math.sin(t * 11 + c.phase) * 0.08);
    });

    // Swirling 3D Autumn Leaves
    currentLeavesOpacity = THREE.MathUtils.lerp(currentLeavesOpacity, targetRealm.leavesOpacity, lerpRate);
    leavesGroup.visible = currentLeavesOpacity > 0.02;
    if (leavesGroup.visible) {
      leafMats.forEach((m) => {
        m.opacity = currentLeavesOpacity * 0.92;
      });
      leafItems.forEach((leaf) => {
        leaf.angle += leaf.swirlSpeed * safeDt;
        leaf.y -= leaf.fallSpeed * safeDt;
        if (leaf.y < -2.4) leaf.y = 4.6;
        leaf.mesh.position.set(
          Math.cos(leaf.angle) * leaf.radius,
          leaf.y + Math.sin(t * 1.8 + leaf.phase) * 0.15,
          Math.sin(leaf.angle) * leaf.radius * 0.72 - 1.5
        );
        leaf.mesh.rotation.x += leaf.spinX * safeDt;
        leaf.mesh.rotation.y += leaf.spinY * safeDt;
      });
    }

    // Glowing Fireflies
    currentFirefliesOpacity = THREE.MathUtils.lerp(currentFirefliesOpacity, targetRealm.firefliesOpacity, lerpRate);
    fireflyPoints.visible = currentFirefliesOpacity > 0.02;
    if (fireflyPoints.visible) {
      fireflyMat.opacity = currentFirefliesOpacity * (0.78 + Math.sin(t * 3.4) * 0.2);
      const posAttr = fireflyGeo.attributes.position;
      for (let i = 0; i < fireflyCount; i++) {
        const s = fireflySeeds[i];
        posAttr.setXYZ(
          i,
          s.x + Math.sin(t * s.speed + s.phase) * 0.85,
          s.y + Math.cos(t * s.speed * 0.9 + s.phase) * 0.55,
          s.z + Math.sin(t * s.speed * 0.7 + s.phase * 1.4) * 0.65
        );
      }
      posAttr.needsUpdate = true;
    }

    // Celestial Aurora Ribbons
    currentAuroraOpacity = THREE.MathUtils.lerp(
      currentAuroraOpacity,
      Math.max(targetRealm.auroraOpacity, feverBlend * 0.55),
      lerpRate
    );
    auroraGroup.visible = currentAuroraOpacity > 0.02;
    if (auroraGroup.visible) {
      auroraMat.opacity = currentAuroraOpacity * (0.58 + Math.sin(t * 1.4) * 0.14);
      auroraRibbons.forEach((r) => {
        const pos = r.mesh.geometry.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          const bx = r.basePos[i * 3];
          const by = r.basePos[i * 3 + 1];
          const wave = Math.sin(bx * 0.45 + t * 1.2 + r.phase) * 0.62;
          const waveZ = Math.cos(bx * 0.35 + t * 0.9 + r.phase) * 0.7;
          pos.setXYZ(i, bx, by + wave, waveZ);
        }
        pos.needsUpdate = true;
      });
    }

    // Golden Dust Motes / Starlight Swirl
    const moteSpeedMult = 1 + feverBlend * 2.8;
    moteMat.color.lerp(feverBlend > 0.3 ? feverMoteColor : normalMoteColor, lerpRate);
    moteMat.opacity = 0.58 + feverBlend * 0.36;
    moteMat.size = 0.22 + feverBlend * 0.14;
    const mPos = moteGeo.attributes.position;
    for (let i = 0; i < moteCount; i++) {
      const s = moteSeeds[i];
      s.angle += s.speed * moteSpeedMult * safeDt;
      s.y += (0.14 + feverBlend * 0.45) * safeDt;
      if (s.y > 4.6) s.y = -2.2;
      mPos.setXYZ(
        i,
        Math.cos(s.angle) * s.radius,
        s.y + Math.sin(t * 1.5 + s.phase) * 0.12,
        Math.sin(s.angle) * s.radius * 0.78 - 1.2
      );
    }
    mPos.needsUpdate = true;

    // Update 3D burst particles
    for (let i = activeParticles.length - 1; i >= 0; i--) {
      const p = activeParticles[i];
      p.age += safeDt;
      if (p.age >= p.life) {
        fxGroup.remove(p.mesh);
        p.mat.dispose();
        activeParticles.splice(i, 1);
        continue;
      }
      const u = p.age / p.life;
      p.vel.y -= 6.2 * safeDt;
      p.mesh.position.addScaledVector(p.vel, safeDt);
      p.mesh.rotation.x += p.spin.x * safeDt;
      p.mesh.rotation.y += p.spin.y * safeDt;
      p.mesh.rotation.z += p.spin.z * safeDt;
      const s = p.baseScale * (1 - u * 0.85);
      p.mesh.scale.setScalar(Math.max(0.01, s));
      p.mat.opacity = Math.max(0, 1 - u * u);
    }

    // Update 3D floating score popups
    for (let i = activePopups.length - 1; i >= 0; i--) {
      const pop = activePopups[i];
      pop.age += safeDt;
      if (pop.age >= pop.life) {
        fxGroup.remove(pop.sprite);
        pop.tex.dispose();
        pop.mat.dispose();
        activePopups.splice(i, 1);
        continue;
      }
      const u = pop.age / pop.life;
      pop.sprite.position.y += 1.35 * safeDt * (1 - u * 0.4);
      // Elastic pop-in curve
      const popScale = u < 0.16 ? 0.4 + (u / 0.16) * 0.78 : 1.18 - Math.min(0.18, (u - 0.16) * 0.9);
      pop.sprite.scale.set(pop.baseW * popScale, pop.baseH * popScale, 1);
      pop.mat.opacity = u > 0.65 ? Math.max(0, 1 - (u - 0.65) / 0.35) : 1.0;
    }

    // Smooth camera parallax + gentle decaying shake
    pointerSmoothX = THREE.MathUtils.lerp(pointerSmoothX, pointerTargetX, Math.min(1, safeDt * 4.5));
    pointerSmoothY = THREE.MathUtils.lerp(pointerSmoothY, pointerTargetY, Math.min(1, safeDt * 4.5));

    let shakeX = 0;
    let shakeY = 0;
    if (shakeIntensity > 0.002) {
      shakeX = (Math.random() - 0.5) * 2 * shakeIntensity;
      shakeY = (Math.random() - 0.5) * 2 * shakeIntensity;
      shakeIntensity *= Math.pow(0.04, safeDt);
    } else {
      shakeIntensity = 0;
    }

    camera.position.set(
      baseCamPos.x + pointerSmoothX * 0.68 + shakeX,
      baseCamPos.y + pointerSmoothY * 0.38 + shakeY,
      baseCamPos.z
    );
    camera.lookAt(
      baseLookAt.x + pointerSmoothX * 0.25,
      baseLookAt.y + pointerSmoothY * 0.15,
      baseLookAt.z
    );

    if (webglAvailable) {
      renderer.render(scene, camera);
    }
  }

  function dispose() {
    window.removeEventListener('resize', handleResize);
    activeParticles.forEach((p) => {
      fxGroup.remove(p.mesh);
      p.mat.dispose();
    });
    activeParticles.length = 0;
    activePopups.forEach((pop) => {
      fxGroup.remove(pop.sprite);
      pop.tex.dispose();
      pop.mat.dispose();
    });
    activePopups.length = 0;

    scene.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });
    if (webglAvailable) {
      renderer.dispose();
    }
  }

  return {
    scene,
    camera,
    renderer,
    dynamicGroup,
    deskAnchor,
    shelfTargets,
    pipMesh,
    cloverMesh,
    setRealm,
    setMoonlightFever,
    spawnBurst3D,
    spawnScorePopup3D,
    triggerShake,
    setPointerNDC,
    resize,
    update,
    dispose
  };
}
