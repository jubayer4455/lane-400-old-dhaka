import * as THREE from 'three';
import {
  createBengaliSignTexture,
  createBillboardTexture,
  createDhakaAsphaltTexture,
  createAsphaltRoughnessTexture,
  createLightPoolTexture,
  createStripedAwningTexture,
  createCarromBoardTexture,
  createSidewalkBrickTexture,
  createCurbStripeTexture,
  createBrickTexture,
  createBangladeshFlagTexture,
  createShutterTexture,
  createGraffitiTexture,
} from './bengaliTextures.js';
import { createAnimatedCharacter3D } from './characterRig3D.js';
import { tryLoadRealisticGLB } from './glbCharacterLoader.js';
import { createDhakaTrafficSystem } from './dhakaVehicles.js';
import { soundEngine } from '../audio/soundEngine.js';

export const ZONE_TARGETS = {
  tea: { x: -4.4, z: 6.5, yaw: 0.72, pitch: -0.02 },
  alley: { x: -7.8, z: -12.0, yaw: 0.0, pitch: -0.03 },
  shops: { x: 8.2, z: -24.0, yaw: -1.15, pitch: -0.02 },
  house: { x: -7.8, z: -41.5, yaw: 0.9, pitch: 0.08 },
  balcony: { x: -9.0, z: -41.5, yaw: 0.2, pitch: -0.04, y: 5.95 },
  pharmacy: { x: -7.6, z: -58.0, yaw: 0.85, pitch: 0.0 },
  control: { x: -7.6, z: -74.0, yaw: 0.85, pitch: -0.02 },
  climax: { x: -5.2, z: -83.5, yaw: 0.58, pitch: 0.02 },
  chawkbazar: { x: -7.2, z: -98.0, yaw: 0.35, pitch: 0.0 },
  ghat: { x: 0.0, z: -112.0, yaw: 0.0, pitch: -0.05 },
};

export function createOldDhakaWorld(canvas, { onInteract, onHoverChange, onStealthSpotted, onStealthStateChange, onLightning }) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false,
    powerPreference: 'default',
    stencil: false,
    preserveDrawingBuffer: true,
  });
  const gl = renderer.getContext();
  const rendererName = renderer.capabilities.isWebGL2 ? (gl.getParameter(gl.RENDERER) || '') : '';
  const isLowEnd = (navigator.hardwareConcurrency || 4) <= 4 || /intel|uhd|hd graphics|swiftshader|llvmpipe/i.test(rendererName);
  let qualityMode = isLowEnd ? 'smooth' : 'balanced';
  const getPixelRatioForMode = (m) =>
    m === 'smooth' ? Math.min(window.devicePixelRatio, 0.88) : m === 'balanced' ? 1.05 : Math.min(window.devicePixelRatio, 1.5);
  renderer.setPixelRatio(getPixelRatioForMode(qualityMode));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = false;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.5;

  const baseSkyHex = 0x111e36;
  const flashSkyHex = 0x5d7aa6;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(baseSkyHex);
  scene.fog = new THREE.FogExp2('#15233d', 0.0108);

  const interactables = [];
  const characterRigs = {};
  const npcRigs = [];
  const photoTargets = [];
  const pedestrians = [];
  const dogs = [];
  let sunriseActive = false;
  let sunriseProgress = 0;

  const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.1, 230);
  camera.position.set(-4.4, 1.72, 6.5);

  // Starry Night Sky + Glowing Moon + Halo + Flying Airplane!
  const starsCount = 280;
  const starsGeo = new THREE.BufferGeometry();
  const starsPos = new Float32Array(starsCount * 3);
  for (let i = 0; i < starsCount; i++) {
    starsPos[i * 3] = (Math.random() - 0.5) * 210;
    starsPos[i * 3 + 1] = 28 + Math.random() * 56;
    starsPos[i * 3 + 2] = 20 - Math.random() * 210;
  }
  starsGeo.setAttribute('position', new THREE.BufferAttribute(starsPos, 3));
  scene.add(new THREE.Points(starsGeo, new THREE.PointsMaterial({ color: '#e2e8f0', size: 0.72 })));

  const moonDisc = new THREE.Mesh(new THREE.CircleGeometry(4.2, 22), new THREE.MeshBasicMaterial({ color: '#fef9c3' }));
  moonDisc.position.set(28, 48, -145);
  scene.add(moonDisc);

  const airplane = new THREE.Group();
  airplane.add(new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.45, 3.2), new THREE.MeshBasicMaterial({ color: '#cbd5e1' })));
  airplane.add(new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.12, 0.85), new THREE.MeshBasicMaterial({ color: '#94a3b8' })));
  const planeRed = new THREE.Mesh(new THREE.SphereGeometry(0.22, 6, 6), new THREE.MeshBasicMaterial({ color: '#ef4444' }));
  planeRed.position.set(-2.1, 0, 0);
  airplane.add(planeRed);
  const planeGreen = new THREE.Mesh(new THREE.SphereGeometry(0.22, 6, 6), new THREE.MeshBasicMaterial({ color: '#22c55e' }));
  planeGreen.position.set(2.1, 0, 0);
  airplane.add(planeGreen);
  airplane.position.set(16, 36, -120);
  airplane.rotation.y = 0.25;
  scene.add(airplane);

  // Night City Lighting (3 PointLights + Hemisphere + Directional Moon & Lightning Surge!)
  const hemiLight = new THREE.HemisphereLight('#a8cbf7', '#4a3c2f', 1.38);
  scene.add(hemiLight);
  const moonLight = new THREE.DirectionalLight('#cbe0ff', 1.08);
  moonLight.position.set(18, 40, 20);
  scene.add(moonLight);
  const cityFill = new THREE.DirectionalLight('#ffd59a', 0.58);
  cityFill.position.set(-12, 18, -45);
  scene.add(cityFill);

  // Shared PBR & Procedural Materials (including Wet Puddle Roughness Map!)
  const roadMat = new THREE.MeshStandardMaterial({
    map: createDhakaAsphaltTexture(),
    roughnessMap: createAsphaltRoughnessTexture(),
    roughness: 0.78,
    metalness: 0.22,
  });
  const sidewalkMat = new THREE.MeshStandardMaterial({ map: createSidewalkBrickTexture(), roughness: 0.76 });
  const curbMat = new THREE.MeshStandardMaterial({ map: createCurbStripeTexture(), roughness: 0.68 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: '#1b2029', roughness: 0.42, metalness: 0.78 });
  const woodMat = new THREE.MeshStandardMaterial({ color: '#5c3c24', roughness: 0.8 });
  const treeFoliageDark = new THREE.MeshStandardMaterial({ color: '#14532d', roughness: 0.78 });
  const treeFoliageMid = new THREE.MeshStandardMaterial({ color: '#166534', roughness: 0.74 });
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#4a3221', roughness: 0.88 });
  const brickWarm = new THREE.MeshStandardMaterial({ map: createBrickTexture('#5c3c31'), roughness: 0.84 });
  const brickCream = new THREE.MeshStandardMaterial({ map: createBrickTexture('#6c665d'), roughness: 0.84 });
  const brickTeal = new THREE.MeshStandardMaterial({ map: createBrickTexture('#2e4c52'), roughness: 0.84 });
  const brickRose = new THREE.MeshStandardMaterial({ map: createBrickTexture('#5a4248'), roughness: 0.84 });
  const shutterRust = new THREE.MeshStandardMaterial({ map: createShutterTexture('#4f3126'), roughness: 0.68 });
  const bulbWarmMat = new THREE.MeshBasicMaterial({ color: '#fde073' });
  const bulbTealMat = new THREE.MeshBasicMaterial({ color: '#5eead4' });
  const clearGlassMat = new THREE.MeshStandardMaterial({ color: '#bae6fd', roughness: 0.12, metalness: 0.3, transparent: true, opacity: 0.36 });

  const warmPoolMat = new THREE.MeshBasicMaterial({
    map: createLightPoolTexture('rgba(253, 224, 115, 0.36)', 'rgba(245, 158, 11, 0.14)'),
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const tealPoolMat = new THREE.MeshBasicMaterial({
    map: createLightPoolTexture('rgba(94, 234, 212, 0.34)', 'rgba(20, 184, 166, 0.13)'),
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  function addGroundLightPool(x, z, size = 5.6, isTeal = false, y = 0.025) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(size, size), isTeal ? tealPoolMat : warmPoolMat);
    p.rotation.x = -Math.PI / 2;
    p.position.set(x, y, z);
    scene.add(p);
  }

  // WIDE 4-LANE RAIN-SOAKED DHAKA AVENUE
  const road = new THREE.Mesh(new THREE.PlaneGeometry(16, 136), roadMat);
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0, -49);
  scene.add(road);

  // Interlocking Red/Tan Brick Sidewalks + Black/Yellow Striped Curbs
  [-10.2, 10.2].forEach((sx) => {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.24, 136), sidewalkMat);
    sw.position.set(sx, 0.12, -49);
    scene.add(sw);
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.26, 136), curbMat);
    curb.position.set(sx < 0 ? -7.95 : 7.95, 0.13, -49);
    scene.add(curb);
  });

  // Center Median Divider
  const median = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.26, 118), curbMat);
  median.position.set(0, 0.13, -48);
  scene.add(median);

  // LUSH ORGANIC BANGLADESHI AVENUE TREES (Mango / Neem / Banyan rounded multi-canopy instead of pine cones!)
  for (let z = 9; z >= -101; z -= 18) {
    const tg = new THREE.Group();
    tg.position.set(0, 0.24, z);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 2.0, 7), trunkMat);
    trunk.position.y = 1.0;
    tg.add(trunk);

    [
      [0, 2.65, 0, 1.05, treeFoliageMid],
      [-0.55, 2.35, 0.3, 0.78, treeFoliageDark],
      [0.58, 2.4, -0.25, 0.8, treeFoliageDark],
      [0.05, 3.25, -0.1, 0.76, treeFoliageMid],
    ].forEach(([cx, cy, cz, r, mat]) => {
      const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), mat);
      crown.scale.set(1.08, 0.82, 1.05);
      crown.position.set(cx, cy, cz);
      tg.add(crown);
    });
    scene.add(tg);

    const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 1), treeFoliageDark);
    bush.scale.set(1.1, 0.75, 1.3);
    bush.position.set(0, 0.44, z - 9);
    scene.add(bush);
  }

  // DOUBLE-ARM DHAKA STREETLAMP POLES + WET ASPHALT LIGHT-POOLS!
  for (let z = 2; z >= -102; z -= 21) {
    const lp = new THREE.Group();
    lp.position.set(0, 0.24, z);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 6.2, 8), darkMetal);
    pole.position.y = 3.1;
    lp.add(pole);
    [-1, 1].forEach((dirX) => {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.08, 0.08), darkMetal);
      arm.position.set(dirX * 0.86, 6.12, 0);
      arm.rotation.z = dirX * 0.12;
      lp.add(arm);
      const fixture = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.22), bulbWarmMat);
      fixture.position.set(dirX * 1.66, 6.16, 0);
      lp.add(fixture);
      addGroundLightPool(dirX * 2.6, z, 6.8, false, 0.022);
    });
    scene.add(lp);
  }

  // ICONIC WAVING BANGLADESH FLAG
  const flagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 7.6, 8), darkMetal);
  flagPole.position.set(0, 3.8, -10.5);
  scene.add(flagPole);
  const flagGeo = new THREE.PlaneGeometry(2.6, 1.6, 10, 4);
  const flagMesh = new THREE.Mesh(
    flagGeo,
    new THREE.MeshBasicMaterial({ map: createBangladeshFlagTexture(), side: THREE.DoubleSide })
  );
  flagMesh.position.set(1.32, 6.7, -10.5);
  scene.add(flagMesh);

  // Chawkbazar Mosque Minaret Silhouette
  const minaret = new THREE.Group();
  const mCol = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.45, 28, 12), new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.7 }));
  mCol.position.y = 14;
  minaret.add(mCol);
  const mBalcony = new THREE.Mesh(new THREE.CylinderGeometry(1.85, 1.6, 1.1, 12), new THREE.MeshBasicMaterial({ color: '#334155' }));
  mBalcony.position.y = 22.5;
  minaret.add(mBalcony);
  const mDome = new THREE.Mesh(new THREE.SphereGeometry(1.3, 12, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#475569' }));
  mDome.position.y = 28;
  minaret.add(mDome);
  const mLight = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 8), bulbTealMat);
  mLight.position.y = 29.8;
  minaret.add(mLight);
  minaret.position.set(-14, 0, -108);
  scene.add(minaret);

  // Festive overhead fairy-light garlands ("মরিচ বাতি")
  const garlandCols = ['#fde047', '#34d399', '#fb7185', '#38bdf8'];
  for (let z = 0; z >= -96; z -= 16) {
    for (let i = 0; i <= 8; i++) {
      const u = i / 8;
      const gx = -8.0 + u * 16.0;
      const gy = 6.3 - Math.sin(u * Math.PI) * 1.05;
      const gb = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 5, 5),
        new THREE.MeshBasicMaterial({ color: garlandCols[i % garlandCols.length] })
      );
      gb.position.set(gx, gy, z);
      scene.add(gb);
    }
  }

  // Player Phone Flashlight + First-Person 3D Hand holding Smartphone!
  const flashlight = new THREE.SpotLight('#fff5e0', 0, 34, Math.PI / 5.4, 0.52, 1.25);
  flashlight.position.set(0.28, -0.22, -0.25);
  camera.add(flashlight);
  camera.add(flashlight.target);
  flashlight.target.position.set(0, -0.32, -8);

  const fpPhoneHand = new THREE.Group();
  const fpSleeve = new THREE.Mesh(
    new THREE.CylinderGeometry(0.048, 0.062, 0.36, 10),
    new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.65 })
  );
  fpSleeve.rotation.x = Math.PI / 2.2;
  fpSleeve.position.set(0.0, -0.05, 0.14);
  fpPhoneHand.add(fpSleeve);
  const fpHand = new THREE.Mesh(
    new THREE.SphereGeometry(0.048, 8, 8),
    new THREE.MeshStandardMaterial({ color: '#8f5f42', roughness: 0.55 })
  );
  fpHand.position.set(0, -0.02, -0.02);
  fpPhoneHand.add(fpHand);
  const fpPhoneBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.075, 0.14, 0.012),
    new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.25, metalness: 0.7 })
  );
  fpPhoneBody.position.set(0, 0.03, -0.05);
  fpPhoneHand.add(fpPhoneBody);
  const fpTorchLens = new THREE.Mesh(
    new THREE.CircleGeometry(0.016, 10),
    new THREE.MeshBasicMaterial({ color: '#fff7cc' })
  );
  fpTorchLens.position.set(0, 0.075, -0.057);
  fpTorchLens.rotation.y = Math.PI;
  fpPhoneHand.add(fpTorchLens);
  fpPhoneHand.position.set(0.32, -0.28, -0.45);
  fpPhoneHand.visible = false;
  camera.add(fpPhoneHand);

  scene.add(camera);
  let flashlightOn = false;
  let playerBaseY = 1.72;
  let onBalcony = false;
  let lastStealthHidden = false;

  // Classic Dhaka plastic tea-stall stools + Seated Tea Customer + Spinning Ceiling Fan!
  const stoolColors = ['#dc2626', '#2563eb', '#16a34a'];
  [-8.6, -8.2, -8.7].forEach((sx, i) => {
    const stool = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.28, 0.46, 10),
      new THREE.MeshStandardMaterial({ color: stoolColors[i], roughness: 0.48 })
    );
    stool.position.set(sx, 0.47, 1.8 + i * 1.25);
    scene.add(stool);
  });

  // Seated local customer sipping hot cha on the middle plastic stool
  const teaPatron = new THREE.Group();
  teaPatron.position.set(-8.2, 0.72, 3.05);
  const pBody = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.62, 8), new THREE.MeshStandardMaterial({ color: '#334155' }));
  pBody.position.y = 0.34;
  teaPatron.add(pBody);
  const pHead = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), new THREE.MeshStandardMaterial({ color: '#865336' }));
  pHead.position.y = 0.78;
  teaPatron.add(pHead);
  const teaCup = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.1, 8), new THREE.MeshBasicMaterial({ color: '#fef3c7' }));
  teaCup.position.set(0.22, 0.48, 0.16);
  teaPatron.add(teaCup);
  scene.add(teaPatron);

  // Spinning ceiling fan inside Ali Chacha's tea stall
  const teaFan = new THREE.Group();
  teaFan.position.set(-10.8, 2.85, 3.0);
  teaFan.add(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.08, 8), darkMetal));
  for (let b = 0; b < 3; b++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.02, 0.12), darkMetal);
    blade.rotation.y = (b * Math.PI * 2) / 3;
    blade.position.set(Math.cos(blade.rotation.y) * 0.48, 0, -Math.sin(blade.rotation.y) * 0.48);
    teaFan.add(blade);
  }
  scene.add(teaFan);

  // OLD DHAKA CARROM BOARD ADDA CORNER (x = 9.3, z = -29.5)
  const carromGroup = new THREE.Group();
  carromGroup.position.set(9.35, 0.24, -29.5);
  const cStand = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.72, 0.95), woodMat);
  cStand.position.y = 0.36;
  carromGroup.add(cStand);
  const cBoard = new THREE.Mesh(
    new THREE.BoxGeometry(1.12, 0.06, 1.12),
    [woodMat, woodMat, new THREE.MeshBasicMaterial({ map: createCarromBoardTexture() }), woodMat, woodMat, woodMat]
  );
  cBoard.position.y = 0.75;
  carromGroup.add(cBoard);
  scene.add(carromGroup);
  interactables.push({
    id: 'carrom',
    label: 'ক্যারাম বোর্ডের আড্ডায় গলির খবর শোনো',
    obj: carromGroup,
    pos: new THREE.Vector3(8.4, 1.1, -29.5),
    radius: 5.2,
  });

  // 2 ANIMATED OLD DHAKA STREET DOGS ("পথকুকুর" sheltering from rain under shop awnings!)
  function addStreetDog(x, z, rotY, furColor = '#92400e', interactId = null) {
    const dg = new THREE.Group();
    const fur = new THREE.MeshStandardMaterial({ color: furColor, roughness: 0.8 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.3, 0.68), fur);
    body.position.set(0, 0.36, 0);
    dg.add(body);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.28), fur);
    head.position.set(0, 0.5, 0.38);
    dg.add(head);
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.18), new THREE.MeshStandardMaterial({ color: '#1f2937' }));
    snout.position.set(0, 0.45, 0.54);
    dg.add(snout);
    [-0.1, 0.1].forEach((lx) => {
      [-0.24, 0.24].forEach((lz) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.032, 0.26, 6), fur);
        leg.position.set(lx, 0.13, lz);
        dg.add(leg);
      });
    });
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.018, 0.28, 6), fur);
    tail.position.set(0, 0.48, -0.36);
    tail.rotation.x = -0.7;
    dg.add(tail);

    dg.position.set(x, 0.24, z);
    dg.rotation.y = rotY;
    scene.add(dg);
    dogs.push({ group: dg, tail, phase: Math.random() * 6 });
    if (interactId) {
      interactables.push({
        id: interactId,
        label: 'পুরান ঢাকার পথকুকুর (কাছে ডাকো)',
        obj: dg,
        pos: new THREE.Vector3(x, 0.8, z),
        radius: 4.6,
      });
    }
  }
  addStreetDog(-9.4, -5.5, 0.4, '#a16207', 'street_dog');
  addStreetDog(9.5, -47.0, -2.5, '#57534e', null);

  // Overhead Tangled Dhaka Electrical Wires
  const wireMat = new THREE.LineBasicMaterial({ color: '#0d1117' });
  for (let z = 8; z >= -102; z -= 11) {
    for (let s = 0; s < 2; s++) {
      const pts = [];
      const h = 6.3 + s * 0.55;
      for (let t = 0; t <= 10; t++) {
        const u = t / 10;
        const x = -8.4 + u * 16.8;
        const y = h - Math.sin(u * Math.PI) * 0.85;
        pts.push(new THREE.Vector3(x, y, z + s * 0.3));
      }
      scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), wireMat));
    }
  }

  // Multi-Story Dhaka Apartment Blocks with balconies & lit windows
  function addApartmentBlock(x, z, w, h, d, mat) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    b.position.set(x, h / 2, z);
    scene.add(b);

    const winOff = new THREE.MeshBasicMaterial({ color: '#1b2434' });
    const winWarm = new THREE.MeshBasicMaterial({ color: '#fde68a' });
    const faceX = x < 0 ? x + w / 2 + 0.05 : x - w / 2 - 0.05;
    for (let fl = 1; fl <= Math.floor(h / 3.4) - 1; fl++) {
      const cnt = Math.max(2, Math.floor(d / 3.8));
      for (let i = 0; i < cnt; i++) {
        const wz = z - d / 2 + 2.0 + i * 3.6;
        const wm = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.5), (fl + i) % 3 === 0 ? winWarm : winOff);
        wm.position.set(faceX, fl * 3.3 + 2.2, wz);
        wm.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2;
        scene.add(wm);
      }
    }
  }

  [
    [-15.2, 6, 6.2, 13.5, 22, brickWarm],
    [-15.2, -18, 6.2, 16.2, 24, brickCream],
    [-15.2, -43, 6.2, 15.0, 24, brickRose],
    [-15.2, -68, 6.2, 12.6, 24, brickTeal],
    [-15.2, -94, 6.2, 14.0, 24, brickWarm],
    [15.2, 6, 6.2, 14.8, 22, brickCream],
    [15.2, -18, 6.2, 13.0, 24, brickRose],
    [15.2, -43, 6.2, 17.2, 24, brickTeal],
    [15.2, -68, 6.2, 14.2, 24, brickWarm],
    [15.2, -94, 6.2, 15.5, 24, brickCream],
  ].forEach((args) => addApartmentBlock(...args));

  // REAL DHAKA SHOPFRONTS WITH STRIPED AWNINGS, GLASS DISPLAYS, 3D PRODUCTS & WET SIDEWALK LIGHT-POOLS!
  function addRealShopfront({ side, z, title, subtitle, bg, border, titleColor, awningColor, productType, id, label }) {
    const g = new THREE.Group();
    const xFace = side === 'left' ? -11.9 : 11.9;
    g.position.set(xFace, 0, z);
    g.rotation.y = side === 'left' ? Math.PI / 2 : -Math.PI / 2;

    const interiorColor =
      productType === 'electronics'
        ? '#172d48'
        : productType === 'fashion'
        ? '#4a1b34'
        : productType === 'sweets'
        ? '#4a2b10'
        : productType === 'pharmacy'
        ? '#0e353b'
        : '#2a2118';
    const back = new THREE.Mesh(new THREE.BoxGeometry(7.2, 3.2, 0.2), new THREE.MeshBasicMaterial({ color: interiorColor }));
    back.position.set(0, 1.7, 0.1);
    g.add(back);

    const counter = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.95, 0.9), new THREE.MeshStandardMaterial({ color: '#3b2c23', roughness: 0.7 }));
    counter.position.set(0, 0.65, 1.15);
    g.add(counter);

    if (productType === 'electronics') {
      [-2.1, -0.7, 0.7, 2.1].forEach((px, idx) => {
        const tv = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.7, 0.08), new THREE.MeshBasicMaterial({ color: idx % 2 === 0 ? '#38bdf8' : '#a78bfa' }));
        tv.position.set(px, 2.0, 0.28);
        g.add(tv);
        const box = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.55, 0.5), new THREE.MeshStandardMaterial({ color: idx % 2 === 0 ? '#0284c7' : '#e2e8f0' }));
        box.position.set(px, 1.4, 1.15);
        g.add(box);
      });
    } else if (productType === 'fashion') {
      const cols = ['#f43f5e', '#facc15', '#38bdf8', '#a855f7', '#22c55e', '#fb923c'];
      cols.forEach((col, i) => {
        const shirt = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.2, 0.16), new THREE.MeshBasicMaterial({ color: col }));
        shirt.position.set(-2.5 + i * 1.0, 1.9, 0.45);
        g.add(shirt);
      });
    } else if (productType === 'sweets') {
      const cols = ['#fef08a', '#fb923c', '#f472b6', '#fde68a', '#fed7aa'];
      cols.forEach((col, i) => {
        const tray = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.26, 0.65), new THREE.MeshBasicMaterial({ color: col }));
        tray.position.set(-2.2 + i * 1.1, 1.25, 1.15);
        g.add(tray);
      });
      // Glass bakery showcase cover
      const glassCase = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.58, 0.84), clearGlassMat);
      glassCase.position.set(0, 1.42, 1.15);
      g.add(glassCase);
    } else if (productType === 'pharmacy') {
      for (let row = 0; row < 3; row++) {
        for (let col = -2.4; col <= 2.4; col += 0.8) {
          const med = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.28, 0.25), new THREE.MeshBasicMaterial({ color: row % 2 === 0 ? '#99f6e4' : '#f8fafc' }));
          med.position.set(col, 1.45 + row * 0.48, 0.3);
          g.add(med);
        }
      }
      const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.8, 0.1), new THREE.MeshBasicMaterial({ color: '#2dd4bf' }));
      crossV.position.set(3.2, 2.5, 1.4);
      g.add(crossV);
      const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.24, 0.1), new THREE.MeshBasicMaterial({ color: '#2dd4bf' }));
      crossH.position.set(3.2, 2.5, 1.4);
      g.add(crossH);
    } else {
      const cols = ['#fde047', '#cbd5e1', '#fb923c', '#34d399', '#60a5fa'];
      cols.forEach((col, i) => {
        const item = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.65, 0.35), new THREE.MeshBasicMaterial({ color: col }));
        item.position.set(-2.2 + i * 1.1, 1.7, 0.45);
        g.add(item);
      });
    }

    // Striped Dhaka Awning Canopy!
    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(7.6, 0.14, 2.2),
      new THREE.MeshStandardMaterial({ map: createStripedAwningTexture(awningColor, '#f8fafc'), roughness: 0.62 })
    );
    awning.position.set(0, 3.15, 1.35);
    awning.rotation.x = 0.2;
    g.add(awning);

    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(7.6, 1.45, 0.16),
      new THREE.MeshBasicMaterial({
        map: createBengaliSignTexture({ title, subtitle, bg, border, titleColor, subColor: '#f8fafc', fontSize: 66, subFontSize: 30, glow: true }),
      })
    );
    sign.position.set(0, 4.15, 1.38);
    g.add(sign);

    [-2.4, 0, 2.4].forEach((bx) => {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 6), productType === 'pharmacy' ? bulbTealMat : bulbWarmMat);
      b.position.set(bx, 2.95, 2.1);
      g.add(b);
    });

    scene.add(g);
    addGroundLightPool(side === 'left' ? -9.5 : 9.5, z, 5.4, productType === 'pharmacy', 0.255);

    if (id && label) {
      const wx = side === 'left' ? -8.5 : 8.5;
      interactables.push({ id, label, obj: g, pos: new THREE.Vector3(wx, 1.4, z), radius: 7.2 });
    }
  }

  function addSidewalkVendor({ id, label, side, z, umbrellaColor, title, subtitle, bg, border, titleColor }) {
    const g = new THREE.Group();
    const x = side === 'left' ? -9.3 : 9.3;
    g.position.set(x, 0.24, z);
    g.rotation.y = side === 'left' ? Math.PI / 2 : -Math.PI / 2;

    const table = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.9, 1.2), woodMat);
    table.position.y = 0.45;
    g.add(table);
    ['#facc15', '#fb7185', '#4ade80', '#fed7aa'].forEach((col, i) => {
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.16, 8), new THREE.MeshBasicMaterial({ color: col }));
      bowl.position.set(-0.95 + i * 0.63, 0.98, 0);
      g.add(bowl);
    });
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.6, 6), darkMetal);
    pole.position.y = 1.3;
    g.add(pole);
    const umbrella = new THREE.Mesh(new THREE.ConeGeometry(1.65, 0.65, 10), new THREE.MeshBasicMaterial({ color: umbrellaColor }));
    umbrella.position.y = 2.65;
    g.add(umbrella);
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.85, 0.08),
      new THREE.MeshBasicMaterial({
        map: createBengaliSignTexture({ title, subtitle, bg, border, titleColor, fontSize: 60, subFontSize: 28, glow: true }),
      })
    );
    sign.position.set(0, 3.25, 0);
    g.add(sign);

    scene.add(g);
    addGroundLightPool(x, z, 3.8, false, 0.255);
    if (id && label) {
      interactables.push({ id, label, obj: g, pos: new THREE.Vector3(side === 'left' ? -7.8 : 7.8, 1.2, z), radius: 6.5 });
    }
  }

  addRealShopfront({ side: 'left', z: 3, title: 'আলী ভাইয়ের চা স্টল', subtitle: 'গরম দুধ চা ও বাখরখানি', bg: '#2b190c', border: '#f59e0b', titleColor: '#fde047', awningColor: '#92400e', productType: 'tea' });
  addRealShopfront({ side: 'right', z: 2, title: 'নূর ইলেকট্রনিক্স', subtitle: 'টিভি, ফ্যান, লাইট ও সিসিটিভি ক্যামেরা', bg: '#0c2340', border: '#38bdf8', titleColor: '#e0f2fe', awningColor: '#1d4ed8', productType: 'electronics', id: 'noor_elec', label: 'নূর ইলেকট্রনিক্সের ক্যামেরা লগ দেখো' });

  addSidewalkVendor({ id: 'fuchka', label: 'রহিমের ফুচকা স্টলে খবর নাও', side: 'right', z: -9, umbrellaColor: '#16a34a', title: 'রহিমের ফুচকা ও চটপটি', subtitle: 'টক-ঝাল স্পেশাল', bg: '#2b1322', border: '#fb7185', titleColor: '#ffe4e6' });
  addRealShopfront({ side: 'right', z: -22, title: 'নিউ ফ্যাশন হাউস', subtitle: 'পাঞ্জাবি, শাড়ি ও রেডিমেড পোশাক', bg: '#3b0764', border: '#f472b6', titleColor: '#fce7f3', awningColor: '#9d174d', productType: 'fashion', id: 'fashion_house', label: 'নিউ ফ্যাশন হাউসের জ্যাকেট বিল দেখো' });
  addRealShopfront({ side: 'left', z: -22, title: 'ঢাকা ফটো স্টুডিও', subtitle: 'ফিল্ম ডেভেলপ ও পাসপোর্ট ছবি', bg: '#172554', border: '#60a5fa', titleColor: '#dbeafe', awningColor: '#1e3a8a', productType: 'general' });

  addRealShopfront({ side: 'right', z: -36, title: 'মামা সুইটস ও বেকারি', subtitle: 'রসগোল্লা, দই ও খাঁটি ঘিয়ের মিষ্টি', bg: '#451a03', border: '#f59e0b', titleColor: '#fef08a', awningColor: '#b91c1c', productType: 'sweets', id: 'mama_sweets', label: 'মামা সুইটসের রাতের খাতা দেখো' });
  addSidewalkVendor({ id: 'jilapi', label: 'হাজী চাচার জিলাপির ঠোঙা দেখো', side: 'left', z: -33, umbrellaColor: '#d97706', title: 'হাজী গরম জিলাপি ও সিঙ্গারা', subtitle: 'খাঁটি ঘিয়ে ভাজা', bg: '#2d1c06', border: '#facc15', titleColor: '#fef08a' });

  const balcony = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.28, 7.2), brickCream);
  balcony.position.set(-10.5, 4.2, -43);
  scene.add(balcony);
  const rail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.1, 7.2), darkMetal);
  rail.position.set(-8.95, 4.82, -43);
  scene.add(rail);

  // Climbable 3D Iron Drainpipe leading onto Neela's 2nd-floor balcony!
  const ironPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 4.45, 8), darkMetal);
  ironPipe.position.set(-9.05, 2.22, -40.0);
  scene.add(ironPipe);
  interactables.push({
    id: 'iron_pipe',
    label: 'লোহার পাইপ দিয়ে দোতলার বারান্দায় ওঠো',
    obj: ironPipe,
    pos: new THREE.Vector3(-8.4, 1.25, -40.0),
    radius: 4.8,
  });

  // Real 3rd-Floor / Balcony-Side Red-Lit Photography Darkroom Alcove!
  const drBack = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.7, 3.6), new THREE.MeshBasicMaterial({ color: '#3b0910' }));
  drBack.position.set(-11.85, 5.65, -45.2);
  scene.add(drBack);
  const drTable = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.85, 2.8), woodMat);
  drTable.position.set(-11.15, 4.78, -45.2);
  scene.add(drTable);
  const drRedBulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), new THREE.MeshBasicMaterial({ color: '#ff2b4a' }));
  drRedBulb.position.set(-10.5, 6.75, -45.2);
  scene.add(drRedBulb);
  const drSign = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 0.68, 0.1),
    new THREE.MeshBasicMaterial({ map: createBengaliSignTexture({ title: 'লাল আলোর ডার্করুম', subtitle: 'ফিল্ম ডেভেলপ রুম', bg: '#2b090e', border: '#ef4444', titleColor: '#fecaca', glow: true, fontSize: 58 }) })
  );
  drSign.rotation.y = Math.PI / 2;
  drSign.position.set(-10.2, 7.1, -45.2);
  scene.add(drSign);

  addRealShopfront({ side: 'left', z: -58, title: 'মায়া ফার্মেসি', subtitle: 'রাত ১০টার পর জরুরি ওষুধের জন্য বেল বাজান', bg: '#083344', border: '#2dd4bf', titleColor: '#ccfbf1', awningColor: '#0f766e', productType: 'pharmacy', id: 'pharmacy', label: 'মায়া ফার্মেসি তালা খোলো' });
  addSidewalkVendor({ id: 'kebab', label: 'কাবাব কর্নারে ৪০১ গলির গুজব শোনো', side: 'right', z: -56, umbrellaColor: '#b91c1c', title: 'কাবাব ও চা কর্নার', subtitle: 'শিক কাবাব ও নান', bg: '#0c261d', border: '#34d399', titleColor: '#bbf7d0' });

  addRealShopfront({ side: 'left', z: -74, title: 'সাবধান! উচ্চ ভোল্টেজ', subtitle: 'মেইন সুইচ ও সিসিটিভি কন্ট্রোল রুম', bg: '#3b2004', border: '#eab308', titleColor: '#fef08a', awningColor: '#713f12', productType: 'general', id: 'control_room', label: 'ব্রেকার সুইচ ও সিসিটিভি ডিভিআর' });
  addRealShopfront({ side: 'right', z: -74, title: 'বিসমিল্লাহ হার্ডওয়্যার', subtitle: 'ইলেকট্রিক তার, তালা ও চাবি', bg: '#2c1914', border: '#fb923c', titleColor: '#ffedd5', awningColor: '#9a3412', productType: 'general' });

  // Satirical Bangladeshi Billboards
  function addBillboard({ x, y, z, rotY, headline, subline, fineprint, bg, accent }) {
    const g = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, y - 1.2, 8), darkMetal);
    pole.position.y = (y - 1.2) / 2;
    g.add(pole);
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(8.8, 4.4, 0.24),
      new THREE.MeshBasicMaterial({ map: createBillboardTexture({ headline, subline, fineprint, bg, accent }) })
    );
    board.position.y = y;
    g.add(board);
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    scene.add(g);
  }
  addBillboard({
    x: -10.2, y: 7.4, z: -8, rotY: 0.32,
    headline: 'দুঃস্বপ্ন নিবাস',
    subline: 'লেকভিউ ফ্ল্যাট, মাত্র ৯৯ লাখে',
    fineprint: '*বর্ষায় লেক নিজেই ঘরে আসবে',
    bg: '#0c2d52', accent: '#facc15',
  });
  addBillboard({
    x: 10.2, y: 8.0, z: -44, rotY: -0.35,
    headline: 'রকেট ট্রাফিক অ্যাপ',
    subline: 'জ্যামে বসেই আরামে ঘুমান!',
    fineprint: 'ঢাকা থেকে বাড়ি মাত্র ৪ ঘণ্টায়',
    bg: '#3f1232', accent: '#fde047',
  });

  // Red Graffiti "১০:৪৪" (Raycast DSLR Photo Target!)
  const graffiti = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.5), new THREE.MeshBasicMaterial({ map: createGraffitiTexture('১০:৪৪'), transparent: true }));
  graffiti.position.set(11.75, 2.5, -14);
  graffiti.rotation.y = -Math.PI / 2;
  graffiti.userData.photoClue = { id: 'photo_graffiti', label: 'দেয়ালের লাল “১০:৪৪” গ্রাফিতি' };
  photoTargets.push(graffiti);
  scene.add(graffiti);

  // Chemical Warehouse cleanly placed on the LEFT SIDEWALK BAY (NO LONGER blocking L1/L2 traffic lanes!)
  const warehouse = new THREE.Mesh(new THREE.BoxGeometry(8.2, 4.4, 0.8), shutterRust);
  warehouse.rotation.y = Math.PI / 2;
  warehouse.position.set(-11.8, 2.2, -87.5);
  warehouse.userData.photoClue = { id: 'photo_warehouse', label: 'পুরোনো কেমিক্যাল গোডাউন' };
  photoTargets.push(warehouse);
  scene.add(warehouse);
  const wSign = new THREE.Mesh(
    new THREE.BoxGeometry(7.8, 1.35, 0.16),
    new THREE.MeshBasicMaterial({ map: createBengaliSignTexture({ title: 'পুরোনো কেমিক্যাল গোডাউন', subtitle: 'অনধিকার প্রবেশ নিষেধ', bg: '#2b1111', border: '#dc2626', titleColor: '#fecaca', fontSize: 60 }) })
  );
  wSign.rotation.y = Math.PI / 2;
  wSign.position.set(-11.3, 4.95, -87.5);
  wSign.userData.photoClue = { id: 'photo_warehouse', label: 'পুরোনো কেমিক্যাল গোডাউন সাইনবোর্ড' };
  photoTargets.push(wSign);
  scene.add(wSign);
  // Chemical hazard drums on paved warehouse apron
  const drumMat = new THREE.MeshStandardMaterial({ color: '#991b1b', roughness: 0.48, metalness: 0.4 });
  [[-10.6, -84.8], [-10.5, -85.7], [-10.7, -90.4]].forEach(([dx, dz]) => {
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.92, 10), drumMat);
    drum.position.set(dx, 0.7, dz);
    scene.add(drum);
  });

  // ZONE 7: CHAWKBAZAR NEWSSTAND
  const newsStall = new THREE.Group();
  const nBox = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.2, 1.3), woodMat);
  nBox.position.y = 0.6;
  newsStall.add(nBox);
  newsStall.position.set(-9.2, 0.24, -100);
  newsStall.rotation.y = Math.PI / 2;
  scene.add(newsStall);
  const nSign = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 1.1, 0.12),
    new THREE.MeshBasicMaterial({ map: createBengaliSignTexture({ title: 'আজকের পত্রিকা স্টল', subtitle: 'চকবাজার প্রেস • সকালের শিরোনাম', bg: '#1e1b2e', border: '#34d399', titleColor: '#bbf7d0', glow: true, fontSize: 58 }) })
  );
  nSign.position.set(-9.0, 2.8, -100);
  nSign.rotation.y = Math.PI / 2;
  scene.add(nSign);
  interactables.push({ id: 'newspaper', label: 'চকবাজার পত্রিকা স্টলে খবর দেখো / ছাপাও', obj: newsStall, pos: new THREE.Vector3(-7.6, 1.2, -100), radius: 7.0 });

  // ZONE 8: BURIGANGA RIVER GHAT
  const river = new THREE.Mesh(
    new THREE.PlaneGeometry(56, 36),
    new THREE.MeshStandardMaterial({ color: '#0c3556', roughness: 0.14, metalness: 0.76, emissive: '#071d30', emissiveIntensity: 0.55 })
  );
  river.rotation.x = -Math.PI / 2;
  river.position.set(0, -0.15, -130);
  scene.add(river);
  const ghatSign = new THREE.Mesh(
    new THREE.BoxGeometry(10.5, 1.5, 0.18),
    new THREE.MeshBasicMaterial({ map: createBengaliSignTexture({ title: 'বুড়িগঙ্গা নদীর ঘাট', subtitle: 'রাত ১১টার পর শেষ নৌকা ছাড়ে', bg: '#0c2033', border: '#38bdf8', titleColor: '#bae6fd', glow: true, fontSize: 70 }) })
  );
  ghatSign.position.set(0, 5.2, -112.5);
  scene.add(ghatSign);

  const boat = new THREE.Group();
  const hull = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 0.78, 6.0, 8), woodMat);
  hull.rotation.z = Math.PI / 2;
  hull.scale.set(0.45, 1, 1);
  boat.add(hull);
  // Wooden boat canopy ("ছই")
  const boatHood = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 2.4, 10, 1, false, 0, Math.PI), new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.85 }));
  boatHood.rotation.y = Math.PI / 2;
  boatHood.rotation.z = Math.PI / 2;
  boatHood.position.set(0, 0.38, -0.2);
  boat.add(boatHood);
  const boatLantern = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), bulbWarmMat);
  boatLantern.position.set(0, 1.05, 1.4);
  boat.add(boatLantern);
  boat.position.set(0, 0.08, -119);
  boat.userData.photoClue = { id: 'majhi_testimony', label: 'বুড়িগঙ্গার কাঠের নৌকা ও লণ্ঠন' };
  photoTargets.push(boat);
  // Living 3D Rahmat Majhi seated inside his wooden boat holding the lantern!
  const majhiRig = createAnimatedCharacter3D('majhi');
  majhiRig.root.position.set(0, 0.06, -1.0);
  majhiRig.root.scale.multiplyScalar(0.88);
  boat.add(majhiRig.root);
  npcRigs.push(majhiRig);
  scene.add(boat);
  interactables.push({ id: 'majhi', label: 'রহমত মাঝির নৌকা ও সাক্ষ্য', obj: boat, pos: new THREE.Vector3(0, 1.0, -116), radius: 8.5 });

  // Living 3D Shopkeepers inside ALL shops & food carts (zero empty counters!)
  function addStaticShopkeeper(role, x, y, z, rotY) {
    const npc = createAnimatedCharacter3D(role);
    npc.root.position.set(x, y, z);
    npc.root.rotation.y = rotY;
    scene.add(npc.root);
    npcRigs.push(npc);
    return npc;
  }
  addStaticShopkeeper('vendor', 10.6, 0.24, 2.0, -Math.PI / 2);     // Noor Electronics owner
  addStaticShopkeeper('vendor', 10.1, 0.24, -9.0, -Math.PI / 2);    // Rahim Mama Fuchka vendor
  addStaticShopkeeper('vendor', 10.6, 0.24, -22.0, -Math.PI / 2);   // New Fashion House owner
  addStaticShopkeeper('vendor', -10.1, 0.24, -33.0, Math.PI / 2);   // Haji Garom Jilapi vendor
  addStaticShopkeeper('vendor', 10.6, 0.24, -36.0, -Math.PI / 2);   // Mama Sweets vendor
  addStaticShopkeeper('vendor', 10.1, 0.24, -56.0, -Math.PI / 2);   // Kebab & Cha Corner vendor
  addStaticShopkeeper('vendor', -10.35, 0.24, -100.0, Math.PI / 2); // Chawkbazar Newsstand seller

  // Map Location #0: Old Dhaka Alley Entrance Overhead Sign & Locked Side Grill Gate (z = 13.5)
  const gatePostL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 4.8, 0.32), darkMetal);
  gatePostL.position.set(-10.8, 2.4, 13.2);
  const gatePostR = new THREE.Mesh(new THREE.BoxGeometry(0.32, 4.8, 0.32), darkMetal);
  gatePostR.position.set(-7.6, 2.4, 13.2);
  const gateArch = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 1.05, 0.16),
    new THREE.MeshBasicMaterial({ map: createBengaliSignTexture({ title: '৪০০ নম্বর গলি', subtitle: 'রাত ১০টার পর প্রবেশ নিষেধ', bg: '#1e1b18', border: '#f59e0b', titleColor: '#fde047', glow: true, fontSize: 66 }) })
  );
  gateArch.position.set(-9.2, 4.9, 13.2);
  gateArch.rotation.y = Math.PI;
  scene.add(gatePostL, gatePostR, gateArch);

  // Ali Chacha Tea Stall Signature Details: Bakharkhani glass jar + vintage wall calendar
  const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.42, 10), clearGlassMat);
  jar.position.set(-10.15, 1.42, 2.2);
  const jarLid = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.05, 10), new THREE.MeshStandardMaterial({ color: '#b91c1c' }));
  jarLid.position.set(-10.15, 1.65, 2.2);
  const cal = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.72), new THREE.MeshBasicMaterial({ color: '#fef3c7' }));
  cal.position.set(-11.72, 2.35, 3.8);
  cal.rotation.y = Math.PI / 2;
  scene.add(jar, jarLid, cal);

  // 3 Real PointLights for silky FPS
  const streetLights = [];
  [
    [-4.8, 3.2, 3.0, '#ffe0a3', 32, 22],
    [0, 6.5, -42, '#ffd08a', 34, 32],
    [0, 5.8, -96, '#ffae42', 30, 28],
  ].forEach(([lx, ly, lz, col, inten, dist], idx) => {
    const l = new THREE.PointLight(col, inten, dist, 1.4);
    l.position.set(lx, ly, lz);
    scene.add(l);
    streetLights.push({ light: l, baseIntensity: inten, idx });
  });

  // === HIGH-DETAIL 3D DHAKA VEHICLES & ZERO-COLLISION 4-LANE TRAFFIC + RIDEABLE RICKSHAW ===
  const traffic = createDhakaTrafficSystem(scene, {
    onHorn: (vType) => {
      if (vType === 'rickshaw') soundEngine.playRickshawBell(true);
      else if (vType === 'bus') soundEngine.playBusHorn();
      else soundEngine.playDhakaHorn();
    },
  });

  // Mark the Black SUV vehicle as a Smart Raycast DSLR Photo Clue target!
  traffic.vehicles.forEach((v) => {
    if (v.type === 'suv') {
      v.group.userData.photoClue = { id: 'photo_suv', label: 'কালো SUV (ঢাকা মেট্রো-ঘ ১৮-৯৯০১)' };
      photoTargets.push(v.group);
    }
  });

  const rickshawInteractItem = {
    id: 'rickshaw_ride',
    label: 'কাদের মিয়ার রিকশায় ওঠো (R)',
    obj: traffic.rideRickshawGroup,
    pos: traffic.getRideInteractPos(),
    radius: 5.5,
  };
  interactables.push(rickshawInteractItem);

  // Walking Sidewalk Pedestrians (kept safely on the outer brick sidewalks x = ±10.4!)
  const pedColors = ['#f8fafc', '#0284c7', '#be123c', '#15803d', '#eab308', '#9333ea'];
  pedColors.forEach((col, i) => {
    const p = new THREE.Group();
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.9, 8), new THREE.MeshStandardMaterial({ color: col }));
    torso.position.y = 1.0;
    p.add(torso);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), new THREE.MeshStandardMaterial({ color: '#8d5b3e' }));
    head.position.y = 1.62;
    p.add(head);
    const sx = i % 2 === 0 ? -10.5 : 10.5;
    p.position.set(sx, 0.24, -8 - i * 16);
    scene.add(p);
    pedestrians.push({ group: p, dir: i % 2 === 0 ? -1 : 1, speed: 1.2 + (i % 3) * 0.35 });
  });

  // === STORY CHARACTERS ===
  function addAnimatedCharacter({ id, label, x, y, z, glowColor = '#f5ae48', patrol = null, speed = 1.0 }) {
    const rig = createAnimatedCharacter3D(id);
    rig.root.position.set(x, y, z);
    if (patrol) rig.setPatrol(patrol, speed);
    scene.add(rig.root);
    characterRigs[id] = rig;
    tryLoadRealisticGLB(id, scene, rig);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.5, 0.6, 20),
      new THREE.MeshBasicMaterial({ color: glowColor, side: THREE.DoubleSide, transparent: true, opacity: 0.72 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.04;
    rig.root.add(ring);

    interactables.push({ id, label, obj: rig.root, rig, ring, pos: new THREE.Vector3(x, y + 1.2, z), radius: 6.8 });
    return rig;
  }

  addAnimatedCharacter({ id: 'ali', label: 'আলী চাচার সাথে কথা বলো', x: -8.3, y: 0.24, z: 3.5, glowColor: '#f5ae48' });

  // Real 3D Vintage Wooden Radio on Ali Chacha's Tea Stall Counter!
  const radioGroup = new THREE.Group();
  const rBody = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.28, 0.22), new THREE.MeshStandardMaterial({ color: '#5c2d16', roughness: 0.65 }));
  radioGroup.add(rBody);
  const rDial = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.1), new THREE.MeshBasicMaterial({ color: '#fde68a' }));
  rDial.position.set(0, 0.04, 0.116);
  radioGroup.add(rDial);
  const rAntenna = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.48, 6), darkMetal);
  rAntenna.position.set(0.16, 0.34, -0.04);
  rAntenna.rotation.z = -0.25;
  radioGroup.add(rAntenna);
  radioGroup.position.set(-10.15, 1.32, 5.2);
  radioGroup.rotation.y = Math.PI / 2;
  scene.add(radioGroup);
  interactables.push({ id: 'radio', label: 'আলী চাচার রেডিও ও ফার্মেসি কোড', obj: radioGroup, pos: new THREE.Vector3(-8.4, 1.3, 5.2), radius: 5.5 });

  // Jabbar positioned on sidewalk edge (x = -8.1) with Stealth Patrol Torch Cone!
  const jabbarRig = addAnimatedCharacter({
    id: 'jabbar', label: 'জব্বার ভাইকে থামাও', x: -8.1, y: 0.24, z: -14,
    glowColor: '#fb923c', patrol: [{ x: -8.1, z: -10.5 }, { x: -8.1, z: -21.5 }], speed: 0.92,
  });

  // Volumetric-look Stealth Patrol Torch Cone attached to Jabbar!
  const stealthConeMat = new THREE.MeshBasicMaterial({
    color: '#fb923c',
    transparent: true,
    opacity: 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const jabbarCone = new THREE.Mesh(new THREE.ConeGeometry(1.65, 5.2, 14, 1, true), stealthConeMat);
  jabbarCone.rotation.x = -Math.PI / 2;
  jabbarCone.position.set(0, 1.15, 2.7);
  jabbarRig.root.add(jabbarCone);

  // Real 3D Charred Open Diary under the 3-story house stairwell!
  const diaryGroup = new THREE.Group();
  const dPage = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 0.3), new THREE.MeshBasicMaterial({ color: '#fef3c7' }));
  diaryGroup.add(dPage);
  diaryGroup.position.set(-9.1, 0.30, -37.2);
  diaryGroup.rotation.y = 0.4;
  scene.add(diaryGroup);
  interactables.push({ id: 'diary', label: 'সিঁড়ির নিচে পোড়া ডায়েরি দেখো', obj: diaryGroup, pos: new THREE.Vector3(-8.4, 0.85, -37.2), radius: 5.5 });

  addAnimatedCharacter({
    id: 'neela', label: 'দোতলার বারান্দায় নীলার সাথে কথা বলো', x: -9.5, y: 4.35, z: -42.5,
    glowColor: '#3ec4b6', patrol: [{ x: -9.5, z: -40.8 }, { x: -9.5, z: -43.8 }], speed: 0.6,
  });
  interactables.push({ id: 'darkroom', label: 'তিনতলার লাল ডার্করুম (ফিল্ম ডেভেলপ)', obj: drTable, pos: new THREE.Vector3(-9.5, 4.9, -45.2), radius: 6.8 });

  // Sohel stands on the paved warehouse apron (x = -8.6, NOT in traffic!) on his full textured hooded rig with glowing lighter!
  const sohelRig = addAnimatedCharacter({
    id: 'sohel', label: 'সোহেলের মুখোমুখি হও (গোডাউন)', x: -8.6, y: 0.24, z: -87.5,
    glowColor: '#ef4444', patrol: [{ x: -8.6, z: -85.2 }, { x: -8.6, z: -89.8 }], speed: 0.65,
  });
  sohelRig.root.userData.photoClue = { id: 'photo_sohel', label: 'হুডি পরা সন্দেহভাজন (সোহেল)' };
  photoTargets.push(sohelRig.root);

  // Flat Painted Road Guidance Arrows on Left Carriageway
  const arrowMat = new THREE.MeshBasicMaterial({ color: '#facc15', transparent: true, opacity: 0.68, side: THREE.DoubleSide, depthWrite: false });
  [-4, -20, -38, -56, -74, -92, -108].forEach((az) => {
    const chv = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.66, 3), arrowMat);
    chv.rotation.x = -Math.PI / 2;
    chv.rotation.z = Math.PI;
    chv.scale.z = 0.04;
    chv.position.set(-3.5, 0.028, az);
    scene.add(chv);
  });

  // Dynamic Rain Streaks (320 streaks, speed & opacity intensify as 10:44 approaches!)
  const rainCount = 320;
  const rainGeo = new THREE.BufferGeometry();
  const rainPos = new Float32Array(rainCount * 6);
  for (let i = 0; i < rainCount; i++) {
    const x = (Math.random() - 0.5) * 26;
    const y = Math.random() * 16;
    const z = 14 - Math.random() * 130;
    rainPos[i * 6 + 0] = x;
    rainPos[i * 6 + 1] = y;
    rainPos[i * 6 + 2] = z;
    rainPos[i * 6 + 3] = x + 0.05;
    rainPos[i * 6 + 4] = y + 0.52;
    rainPos[i * 6 + 5] = z;
  }
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rainMat = new THREE.LineBasicMaterial({ color: '#b7d5fb', transparent: true, opacity: 0.28 });
  scene.add(new THREE.LineSegments(rainGeo, rainMat));

  // Soft Radial Tea Kettle Steam
  const sc = document.createElement('canvas');
  sc.width = sc.height = 64;
  const sctx = sc.getContext('2d');
  const sg = sctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  sg.addColorStop(0, 'rgba(241,245,249,0.52)');
  sg.addColorStop(1, 'rgba(241,245,249,0)');
  sctx.fillStyle = sg;
  sctx.fillRect(0, 0, 64, 64);
  const steamGeo = new THREE.BufferGeometry();
  const steamPos = new Float32Array(24 * 3);
  for (let i = 0; i < 24; i++) {
    steamPos[i * 3] = -9.1 + (Math.random() - 0.5) * 0.4;
    steamPos[i * 3 + 1] = 1.4 + Math.random() * 1.4;
    steamPos[i * 3 + 2] = 3.0 + (Math.random() - 0.5) * 0.4;
  }
  steamGeo.setAttribute('position', new THREE.BufferAttribute(steamPos, 3));
  scene.add(new THREE.Points(steamGeo, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(sc), size: 0.45, transparent: true, opacity: 0.42, depthWrite: false })));

  // Controls & Runtime State
  const keys = {};
  const mobileMove = { forward: false, backward: false, left: false, right: false };
  const joyVec = { x: 0, y: 0 };
  let yaw = 0.72;
  let pitch = -0.02;
  let dragging = false;
  let lastX = 0;
  let lastY = 0;
  let lightsOff = false;
  let currentHover = null;
  let activeUI = false;
  let paused = false;
  let frameCount = 0;
  let fpsTimer = 0;
  let currentFps = 60;
  let stepTimer = 0;

  let loopMinutes = 0;
  let loopNum = 1;
  let jabbarAlly = false;
  let lightningTimer = 18;
  let lightningFlash = 0;
  let stealthCooldown = 0;

  let activeLookPointerId = null;
  window.addEventListener('keydown', (e) => { keys[e.code] = true; });
  window.addEventListener('keyup', (e) => { keys[e.code] = false; });
  canvas.addEventListener('pointerdown', (e) => {
    if (e.target !== canvas || activeLookPointerId !== null) return;
    activeLookPointerId = e.pointerId;
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    canvas.setPointerCapture?.(e.pointerId);
  });
  const endLook = (e) => {
    if (e.pointerId === activeLookPointerId) {
      activeLookPointerId = null;
      dragging = false;
    }
  };
  canvas.addEventListener('pointerup', endLook);
  canvas.addEventListener('pointercancel', endLook);
  canvas.addEventListener('lostpointercapture', endLook);
  canvas.addEventListener('pointermove', (e) => {
    if (!dragging || activeUI || e.pointerId !== activeLookPointerId) return;
    yaw -= (e.clientX - lastX) * 0.0052;
    pitch = Math.max(-0.52, Math.min(0.6, pitch - (e.clientY - lastY) * 0.0044));
    lastX = e.clientX;
    lastY = e.clientY;
  });
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  const euler = new THREE.Euler(0, 0, 0, 'YXZ');
  const forward = new THREE.Vector3();
  const right = new THREE.Vector3();
  const jabbarForward = new THREE.Vector3();
  const toPlayer = new THREE.Vector3();
  const clock = new THREE.Clock();

  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    if (paused) return;
    const t = clock.elapsedTime;

    frameCount++;
    fpsTimer += dt;
    if (fpsTimer >= 1.0) {
      currentFps = Math.round(frameCount / fpsTimer);
      frameCount = 0;
      fpsTimer = 0;
    }

    const riding = traffic.isRiding();
    let rideInput = 0;

    if (!activeUI) {
      if (riding) {
        if (keys['KeyW'] || keys['ArrowUp'] || mobileMove.forward || joyVec.y < -0.25) rideInput = 1;
        else if (keys['KeyS'] || keys['ArrowDown'] || mobileMove.backward || joyVec.y > 0.25) rideInput = -1;
      } else {
        const speed = 7.5;
        forward.set(-Math.sin(yaw), 0, -Math.cos(yaw));
        right.set(Math.cos(yaw), 0, -Math.sin(yaw));

        let mvF = 0;
        let mvR = 0;
        if (keys['KeyW'] || keys['ArrowUp'] || mobileMove.forward) mvF += 1;
        if (keys['KeyS'] || keys['ArrowDown'] || mobileMove.backward) mvF -= 1;
        if (keys['KeyD'] || keys['ArrowRight'] || mobileMove.right) mvR += 1;
        if (keys['KeyA'] || keys['ArrowLeft'] || mobileMove.left) mvR -= 1;
        mvF += -joyVec.y;
        mvR += joyVec.x;

        const mag = Math.hypot(mvF, mvR);
        if (mag > 0.08) {
          const scale = Math.min(1, mag) * speed * dt;
          camera.position.addScaledVector(forward, (mvF / mag) * scale);
          camera.position.addScaledVector(right, (mvR / mag) * scale);
          stepTimer -= dt;
          if (stepTimer <= 0) {
            soundEngine.playFootstep();
            stepTimer = 0.42;
          }
        }
      }
    }

    // Update 4-Lane Zero-Collision Traffic & Rideable Rickshaw
    const isUrgentNight = loopMinutes >= 34;
    traffic.update(dt, t, camera.position, { isUrgentNight, rideInput });
    rickshawInteractItem.pos.copy(traffic.getRideInteractPos());
    rickshawInteractItem.label = riding ? 'রিকশা থেকে নামো (R / E)' : 'কাদের মিয়ার রিকশায় ওঠো (R)';

    if (!riding) {
      // Player AABB collision against outer walls, 2nd-floor balcony bounds & center median divider!
      if (onBalcony) {
        camera.position.x = Math.max(-10.1, Math.min(-8.6, camera.position.x));
        camera.position.z = Math.max(-46.6, Math.min(-39.6, camera.position.z));
      } else {
        camera.position.x = Math.max(-9.5, Math.min(9.5, camera.position.x));
        camera.position.z = Math.max(-114, Math.min(13, camera.position.z));
        // Keep player from walking straight through the center median divider curb & trees!
        if (camera.position.z > -106 && camera.position.z < 11 && Math.abs(camera.position.x) < 0.72) {
          camera.position.x = camera.position.x < 0 ? -0.72 : 0.72;
        }
      }
      camera.position.y = playerBaseY + Math.sin(t * 2.1) * 0.012;
    }

    // First-person phone hand subtle bob when flashlight is ON
    fpPhoneHand.visible = flashlightOn && !riding;
    if (fpPhoneHand.visible) {
      fpPhoneHand.position.y = -0.28 + Math.sin(t * 2.6) * 0.008;
    }

    // Cinematic Dialogue Camera Auto-Frame & Smooth FOV Zoom!
    const speakingRig = Object.values(characterRigs).find((r) => r.speaking);
    const targetFov = speakingRig ? 51 : riding ? 66 : 62;
    if (Math.abs(camera.fov - targetFov) > 0.06) {
      camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 5.0);
      camera.updateProjectionMatrix();
    }

    if (speakingRig) {
      const lp = speakingRig.root.position;
      const dx = lp.x - camera.position.x;
      const dz = lp.z - camera.position.z;
      let dYaw = Math.atan2(-dx, -dz) - yaw;
      while (dYaw > Math.PI) dYaw -= Math.PI * 2;
      while (dYaw < -Math.PI) dYaw += Math.PI * 2;
      yaw += dYaw * Math.min(1, dt * 3.5);
      pitch += (Math.atan2(lp.y + 1.05 - camera.position.y, Math.hypot(dx, dz)) - 0.12 - pitch) * Math.min(1, dt * 3.5);
    }
    euler.set(pitch, yaw, 0, 'YXZ');
    camera.quaternion.setFromEuler(euler);

    // Waving Bangladesh Flag
    const fPos = flagGeo.attributes.position;
    for (let i = 0; i < fPos.count; i++) {
      const fx = fPos.getX(i);
      fPos.setZ(i, Math.sin(fx * 2.2 + t * 4.5) * 0.14 * ((fx + 1.3) / 2.6));
    }
    fPos.needsUpdate = true;

    // Flying airplane + spinning tea-stall ceiling fan + wagging street dogs
    airplane.position.x -= dt * 3.2;
    if (airplane.position.x < -55) airplane.position.x = 55;
    const blink = Math.floor(t * 2.5) % 2 === 0;
    planeRed.visible = blink;
    planeGreen.visible = !blink;

    teaFan.rotation.y += dt * 7.5;
    dogs.forEach((d) => {
      d.tail.rotation.z = Math.sin(t * 6.5 + d.phase) * 0.35;
    });

    // Walking sidewalk pedestrians
    pedestrians.forEach((p) => {
      p.group.position.z += p.dir * p.speed * dt;
      if (p.group.position.z < -104) p.group.position.z = 12;
      if (p.group.position.z > 12) p.group.position.z = -104;
      p.group.position.y = 0.24 + Math.abs(Math.sin(t * 5.2 + p.speed)) * 0.04;
    });

    // River boat bobbing
    boat.position.y = 0.08 + Math.sin(t * 1.6) * 0.08;
    boat.rotation.z = Math.sin(t * 1.1) * 0.03;

    // Dynamic Storm Escalation, Lightning & True Ending LIVE 3D DAWN SUNRISE!
    const stormRatio = Math.min(1, loopMinutes / 44);
    if (sunriseActive) {
      sunriseProgress = Math.min(1, sunriseProgress + dt * 0.36);
      const dawnColor = new THREE.Color('#111e36').lerp(new THREE.Color('#f59e0b'), Math.min(1, sunriseProgress * 1.4));
      if (sunriseProgress > 0.5) dawnColor.lerp(new THREE.Color('#60a5fa'), (sunriseProgress - 0.5) * 1.6);
      scene.background.copy(dawnColor);
      scene.fog.color.copy(dawnColor);
      moonLight.color.set('#fde68a');
      moonLight.intensity = 1.08 + sunriseProgress * 2.1;
      hemiLight.intensity = 1.38 + sunriseProgress * 0.9;
      rainMat.opacity = Math.max(0, 0.25 * (1 - sunriseProgress * 1.8));
      moonDisc.position.y = Math.max(18, 48 - sunriseProgress * 18);
      moonDisc.material.color.set('#fef08a');
    } else {
      const rainSpeed = 19 + stormRatio * 14;
      rainMat.opacity = 0.25 + stormRatio * 0.22;
      const rArr = rainGeo.attributes.position.array;
      for (let i = 0; i < rainCount; i++) {
        const dy = rainSpeed * dt;
        rArr[i * 6 + 1] -= dy;
        rArr[i * 6 + 4] -= dy;
        if (rArr[i * 6 + 4] < 0) {
          rArr[i * 6 + 1] = 15.5;
          rArr[i * 6 + 4] = 16.05;
        }
      }
      rainGeo.attributes.position.needsUpdate = true;

      if (!lightsOff && loopMinutes >= 10) {
        lightningTimer -= dt;
        if (lightningTimer <= 0) {
          lightningFlash = 1.0;
          lightningTimer = 19 + Math.random() * 14 - stormRatio * 7;
          onLightning?.();
        }
      }
      if (lightningFlash > 0) {
        lightningFlash = Math.max(0, lightningFlash - dt * 4.5);
        scene.background.setHex(lightningFlash > 0.45 ? flashSkyHex : baseSkyHex);
        moonLight.intensity = 1.08 + lightningFlash * 2.4;
      } else {
        moonLight.intensity = 1.08;
      }
    }

    // Tea kettle steam
    const sArr = steamGeo.attributes.position.array;
    for (let i = 0; i < 24; i++) {
      sArr[i * 3 + 1] += 0.65 * dt;
      if (sArr[i * 3 + 1] > 3.1) sArr[i * 3 + 1] = 1.4;
    }
    steamGeo.attributes.position.needsUpdate = true;

    // Streetlight flicker (off during blackout or peaceful morning sunrise!)
    streetLights.forEach((sl) => {
      if (lightsOff || sunriseActive) {
        sl.light.intensity = 0;
      } else if (loopMinutes >= 36) {
        const surge = Math.sin(t * 17 + sl.idx * 3.1) > 0.72 ? 0.35 : 1.0;
        sl.light.intensity = sl.baseIntensity * surge;
      } else {
        sl.light.intensity = sl.baseIntensity * (0.94 + Math.sin(t * 3 + sl.idx) * 0.06);
      }
    });

    // Jabbar Stealth Patrol Cone Detection (fixed: hiding under wider awnings works + no instant 180° back-spin!)
    const stealthActive = (loopNum >= 2 || loopMinutes >= 14) && !jabbarAlly && !lightsOff && !sunriseActive;
    const hiddenUnderAwning = Math.abs(camera.position.x) > 8.35 && !flashlightOn && !onBalcony;
    if (hiddenUnderAwning !== lastStealthHidden) {
      lastStealthHidden = hiddenUnderAwning;
      onStealthStateChange?.(hiddenUnderAwning && stealthActive);
    }
    jabbarCone.visible = stealthActive;
    stealthCooldown = Math.max(0, stealthCooldown - dt);
    if (stealthActive && !activeUI && !riding && !onBalcony && stealthCooldown <= 0) {
      const jp = jabbarRig.root.position;
      toPlayer.set(camera.position.x - jp.x, 0, camera.position.z - jp.z);
      const dist = toPlayer.length();
      if (dist > 0.6 && dist < 5.2 && !hiddenUnderAwning) {
        jabbarForward.set(Math.sin(jabbarRig.root.rotation.y), 0, Math.cos(jabbarRig.root.rotation.y));
        toPlayer.normalize();
        if (jabbarForward.dot(toPlayer) > 0.62) {
          stealthCooldown = 9.0;
          onStealthSpotted?.();
        }
      }
    }

    // Update living 3D shopkeepers & boatman NPCs
    npcRigs.forEach((npc) => npc.update(dt, t, null));

    // Update characters & nearest interactable
    const liveAmp = soundEngine.getVoiceAmplitude();
    let closest = null;
    let bestDist = Infinity;
    interactables.forEach((it) => {
      if (it.rig) {
        it.rig.talkIntensity = it.rig.speaking ? liveAmp : 0;
        it.rig.update(dt, t, camera.position);
        it.pos.set(it.rig.root.position.x, it.rig.root.position.y + 1.2, it.rig.root.position.z);
      }
      const d = camera.position.distanceTo(it.pos);
      if (d < it.radius && d < bestDist) {
        bestDist = d;
        closest = it;
      }
    });
    if ((closest?.id || null) !== (currentHover?.id || null)) {
      currentHover = closest;
      onHoverChange?.(closest);
    }

    renderer.render(scene, camera);
  }
  animate();

  return {
    teleportTo(zoneId) {
      const z = ZONE_TARGETS[zoneId];
      if (!z) return;
      if (traffic.isRiding()) {
        traffic.toggleRide(camera.position);
      }
      onBalcony = zoneId === 'balcony';
      playerBaseY = z.y || 1.72;
      camera.position.set(z.x, playerBaseY, z.z);
      yaw = z.yaw;
      pitch = z.pitch;
    },
    setCameraPose(x, y, z, nextYaw, nextPitch) {
      if (traffic.isRiding()) traffic.toggleRide(camera.position);
      onBalcony = false;
      playerBaseY = y;
      camera.position.set(x, y, z);
      yaw = nextYaw;
      pitch = nextPitch;
    },
    startSunrise() {
      sunriseActive = true;
      sunriseProgress = 0;
      paused = false;
      activeUI = true;
      onBalcony = false;
      camera.position.set(-1.5, 2.2, -16);
      yaw = 0.08;
      pitch = 0.08;
      soundEngine.playDawnBirds();
    },
    detectCameraTarget() {
      const raycaster = new THREE.Raycaster();
      raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
      const hits = raycaster.intersectObjects(photoTargets, true);
      if (!hits.length) return null;
      let obj = hits[0].object;
      while (obj && !obj.userData?.photoClue) obj = obj.parent;
      return obj?.userData?.photoClue || null;
    },
    toggleRickshawRide() {
      return traffic.toggleRide(camera.position, (ny, np) => {
        yaw = ny;
        pitch = np;
      });
    },
    isRidingRickshaw() {
      return traffic.isRiding();
    },
    setLoopState({ minutes = 0, loop = 1, ally = false }) {
      loopMinutes = minutes;
      loopNum = loop;
      jabbarAlly = ally;
    },
    setJoystick(nx, ny) {
      joyVec.x = nx;
      joyVec.y = ny;
    },
    setLightsOff(off) { lightsOff = off; },
    setUIBlocked(blocked) { activeUI = blocked; },
    setPaused(flag) { paused = flag; },
    setCharacterSpeaking(charId, flag) {
      Object.entries(characterRigs).forEach(([k, rig]) => rig.setSpeaking(k === charId ? flag : false));
    },
    triggerCharacterReaction(charId, reaction, duration = 2.4) {
      characterRigs[charId]?.setReaction(reaction, duration);
    },
    setMobileMove(dir, active) { if (dir in mobileMove) mobileMove[dir] = active; },
    triggerNearest() { if (currentHover) onInteract?.(currentHover.id); },
    toggleFlashlight() {
      flashlightOn = !flashlightOn;
      flashlight.intensity = flashlightOn ? 40 : 0;
      return flashlightOn;
    },
    captureSnapshot() {
      renderer.render(scene, camera);
      return canvas.toDataURL('image/jpeg', 0.78);
    },
    cycleQuality() {
      qualityMode = qualityMode === 'smooth' ? 'balanced' : qualityMode === 'balanced' ? 'high' : 'smooth';
      renderer.setPixelRatio(getPixelRatioForMode(qualityMode));
      renderer.setSize(window.innerWidth, window.innerHeight);
      return qualityMode;
    },
    getQualityInfo() { return { mode: qualityMode, fps: currentFps }; },
    getRadarData() {
      return {
        playerX: camera.position.x,
        playerZ: camera.position.z,
        playerYaw: yaw,
        ridingRickshaw: traffic.isRiding(),
        targets: interactables.map((it) => ({
          id: it.id,
          x: it.pos.x,
          z: it.pos.z,
          label: it.label,
          color: it.id === 'rickshaw_ride' ? '#4ade80' : it.rig ? '#facc15' : '#38bdf8',
        })),
        vehicles: traffic.vehicles.map((v) => ({ x: v.x, z: v.z, type: v.type })),
      };
    },
  };
}
