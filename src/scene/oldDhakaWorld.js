import * as THREE from 'three';
import {
  createBengaliSignTexture,
  createBillboardTexture,
  createDhakaAsphaltTexture,
  createSidewalkBrickTexture,
  createCurbStripeTexture,
  createBrickTexture,
  createRickshawArtTexture,
  createBangladeshFlagTexture,
  createShutterTexture,
  createGraffitiTexture,
} from './bengaliTextures.js';
import { createAnimatedCharacter3D } from './characterRig3D.js';
import { tryLoadRealisticGLB } from './glbCharacterLoader.js';
import { soundEngine } from '../audio/soundEngine.js';

export const ZONE_TARGETS = {
  tea: { x: -4.2, z: 6.5, yaw: 0.72, pitch: -0.02 },
  alley: { x: 0.0, z: -12.0, yaw: 0.0, pitch: -0.03 },
  shops: { x: 4.0, z: -26.0, yaw: -1.15, pitch: -0.02 },
  house: { x: -3.2, z: -42.0, yaw: 0.65, pitch: 0.08 },
  pharmacy: { x: -3.2, z: -58.0, yaw: 0.85, pitch: 0.0 },
  control: { x: -3.2, z: -74.0, yaw: 0.85, pitch: -0.02 },
  climax: { x: 0.0, z: -86.0, yaw: 0.0, pitch: 0.02 },
  chawkbazar: { x: -2.0, z: -98.0, yaw: 0.35, pitch: 0.0 },
  ghat: { x: 0.0, z: -112.0, yaw: 0.0, pitch: -0.05 },
};

export function createOldDhakaWorld(canvas, { onInteract, onHoverChange }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'default', stencil: false, preserveDrawingBuffer: true });
  const isLowEnd = (navigator.hardwareConcurrency || 4) <= 4 || /intel|uhd|hd graphics|swiftshader|llvmpipe/i.test(renderer.capabilities.isWebGL2 ? (renderer.getContext().getParameter(renderer.getContext().RENDERER) || '') : '');
  let qualityMode = isLowEnd ? 'smooth' : 'balanced';
  const getPixelRatioForMode = (m) => m === 'smooth' ? Math.min(window.devicePixelRatio, 0.85) : m === 'balanced' ? 1.0 : Math.min(window.devicePixelRatio, 1.5);
  renderer.setPixelRatio(getPixelRatioForMode(qualityMode));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = false;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.48;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#132038');
  scene.fog = new THREE.FogExp2('#162440', 0.0115);

  const interactables = [];
  const characterRigs = {};
  const vehicles = [];
  const pedestrians = [];

  const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.1, 220);
  camera.position.set(-4.2, 1.72, 6.5);

  // Starry Night Sky + Glowing Moon + Flying Airplane!
  const starsCount = 260;
  const starsGeo = new THREE.BufferGeometry();
  const starsPos = new Float32Array(starsCount * 3);
  for (let i = 0; i < starsCount; i++) {
    starsPos[i * 3] = (Math.random() - 0.5) * 200;
    starsPos[i * 3 + 1] = 28 + Math.random() * 55;
    starsPos[i * 3 + 2] = 20 - Math.random() * 200;
  }
  starsGeo.setAttribute('position', new THREE.BufferAttribute(starsPos, 3));
  scene.add(new THREE.Points(starsGeo, new THREE.PointsMaterial({ color: '#e2e8f0', size: 0.7 })));

  const moonDisc = new THREE.Mesh(new THREE.CircleGeometry(4.2, 20), new THREE.MeshBasicMaterial({ color: '#fef9c3' }));
  moonDisc.position.set(28, 48, -145);
  scene.add(moonDisc);

  // Distant flying airplane with blinking wingtip lights!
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

  // Bright balanced night city lighting (only 3 real PointLights + clean Hemisphere & Directional!)
  scene.add(new THREE.HemisphereLight('#a8cbf7', '#4a3c2f', 1.35));
  const moonLight = new THREE.DirectionalLight('#cbe0ff', 1.05);
  moonLight.position.set(18, 40, 20);
  scene.add(moonLight);
  const cityFill = new THREE.DirectionalLight('#ffd59a', 0.55);
  cityFill.position.set(-12, 18, -45);
  scene.add(cityFill);

  // Shared materials
  const roadMat = new THREE.MeshStandardMaterial({ map: createDhakaAsphaltTexture(), roughness: 0.62, metalness: 0.15 });
  const sidewalkMat = new THREE.MeshStandardMaterial({ map: createSidewalkBrickTexture(), roughness: 0.82 });
  const curbMat = new THREE.MeshStandardMaterial({ map: createCurbStripeTexture(), roughness: 0.7 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: '#1b2029', roughness: 0.45, metalness: 0.75 });
  const woodMat = new THREE.MeshStandardMaterial({ color: '#5c3c24', roughness: 0.82 });
  const treeFoliageMat = new THREE.MeshStandardMaterial({ color: '#155e2c', roughness: 0.85 });
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#4e3524', roughness: 0.9 });
  const brickWarm = new THREE.MeshStandardMaterial({ map: createBrickTexture('#5c3c31'), roughness: 0.86 });
  const brickCream = new THREE.MeshStandardMaterial({ map: createBrickTexture('#6c665d'), roughness: 0.86 });
  const brickTeal = new THREE.MeshStandardMaterial({ map: createBrickTexture('#2e4c52'), roughness: 0.86 });
  const brickRose = new THREE.MeshStandardMaterial({ map: createBrickTexture('#5a4248'), roughness: 0.86 });
  const shutterBlue = new THREE.MeshStandardMaterial({ map: createShutterTexture('#223955'), roughness: 0.6 });
  const shutterRust = new THREE.MeshStandardMaterial({ map: createShutterTexture('#4f3126'), roughness: 0.7 });
  const bulbWarmMat = new THREE.MeshBasicMaterial({ color: '#fde073' });
  const bulbTealMat = new THREE.MeshBasicMaterial({ color: '#5eead4' });

  // WIDE MULTI-LANE DHAKA AVENUE (16m roadway + 4.5m sidewalks each side = 25m wide city corridor, 140m long!)
  const road = new THREE.Mesh(new THREE.PlaneGeometry(16, 134), roadMat);
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0, -49);
  scene.add(road);

  // Interlocking Red/Tan Brick Sidewalks + Black/Yellow Striped Curbs on both sides!
  [-10.2, 10.2].forEach((sx) => {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.24, 134), sidewalkMat);
    sw.position.set(sx, 0.12, -49);
    scene.add(sw);
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.26, 134), curbMat);
    curb.position.set(sx < 0 ? -7.95 : 7.95, 0.13, -49);
    scene.add(curb);
  });

  // Center Median Divider (Black-and-yellow striped!) with trees & bushes!
  const median = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.26, 118), curbMat);
  median.position.set(0, 0.13, -48);
  scene.add(median);

  // Conical Trees & Bushes lining the Center Divider (just like Dhaka city avenue!)
  for (let z = 6; z >= -104; z -= 11) {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 1.8, 6), trunkMat);
    trunk.position.set(0, 1.0, z);
    scene.add(trunk);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.85, 2.5, 8), treeFoliageMat);
    cone.position.set(0, 2.9, z);
    scene.add(cone);
    const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45, 0), treeFoliageMat);
    bush.position.set(0, 0.45, z - 5.2);
    scene.add(bush);
  }

  // ICONIC WAVING BANGLADESH FLAG on the Center Divider!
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

  // Tall iconic Old Dhaka Mosque Minaret silhouette peeking into the starry night sky behind Chawkbazar!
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

  // Festive colorful Dhaka overhead fairy-light garlands ("মরিচ বাতি") strung diagonally!
  const garlandCols = ['#fde047', '#34d399', '#fb7185', '#38bdf8'];
  for (let z = 0; z >= -96; z -= 16) {
    for (let i = 0; i <= 8; i++) {
      const u = i / 8;
      const gx = -8.0 + u * 16.0;
      const gy = 6.2 - Math.sin(u * Math.PI) * 1.1;
      const gb = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 5, 5),
        new THREE.MeshBasicMaterial({ color: garlandCols[i % garlandCols.length] })
      );
      gb.position.set(gx, gy, z);
      scene.add(gb);
    }
  }

  // Player Phone Flashlight (toggleable with 'F' — cuts dramatically through rain & blackout!)
  const flashlight = new THREE.SpotLight('#fff5e0', 0, 32, Math.PI / 5.5, 0.55, 1.3);
  flashlight.position.set(0, 0, 0);
  camera.add(flashlight);
  camera.add(flashlight.target);
  flashlight.target.position.set(0, -0.35, -8);
  scene.add(camera);
  let flashlightOn = false;

  // Classic Dhaka plastic tea-stall stools ("প্লাস্টিকের মোড়া") outside Ali Chacha's stall!
  const stoolColors = ['#dc2626', '#2563eb', '#16a34a'];
  [-7.2, -6.5, -7.1].forEach((sx, i) => {
    const stool = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.28, 0.48, 10),
      new THREE.MeshStandardMaterial({ color: stoolColors[i], roughness: 0.5 })
    );
    stool.position.set(sx, 0.48, 2.2 + i * 1.3);
    scene.add(stool);
  });

  // Overhead Tangled Dhaka Electrical Wires + Streetlamp Poles
  const wireMat = new THREE.LineBasicMaterial({ color: '#0d1117' });
  for (let z = 8; z >= -102; z -= 11) {
    for (let s = 0; s < 2; s++) {
      const pts = [];
      const h = 6.2 + s * 0.55;
      for (let t = 0; t <= 10; t++) {
        const u = t / 10;
        const x = -8.4 + u * 16.8;
        const y = h - Math.sin(u * Math.PI) * 0.85;
        pts.push(new THREE.Vector3(x, y, z + s * 0.3));
      }
      scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), wireMat));
    }
  }

  // Helper: Varied-Height Dhaka Apartment Blocks with glowing windows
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

  // Left & Right Multi-Story Dhaka City Buildings
  const blocks = [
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
  ];
  blocks.forEach((args) => addApartmentBlock(...args));

  // Helper: REAL DHAKA SHOPFRONT WITH VISIBLE 3D PRODUCTS, STRIPED AWNING & BENGALI SIGNBOARD!
  function addRealShopfront({ side, z, title, subtitle, bg, border, titleColor, awningColor, productType, id, label }) {
    const g = new THREE.Group();
    const xFace = side === 'left' ? -11.9 : 11.9;
    g.position.set(xFace, 0, z);
    g.rotation.y = side === 'left' ? Math.PI / 2 : -Math.PI / 2;

    // Bright interior display recess (back wall)
    const interiorColor = productType === 'electronics' ? '#172d48' : productType === 'fashion' ? '#4a1b34' : productType === 'sweets' ? '#4a2b10' : productType === 'pharmacy' ? '#0e353b' : '#2a2118';
    const back = new THREE.Mesh(new THREE.BoxGeometry(7.2, 3.2, 0.2), new THREE.MeshBasicMaterial({ color: interiorColor }));
    back.position.set(0, 1.7, 0.1);
    g.add(back);

    // Side counter table
    const counter = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.95, 0.9), new THREE.MeshStandardMaterial({ color: '#3b2c23', roughness: 0.7 }));
    counter.position.set(0, 0.65, 1.15);
    g.add(counter);

    // VISIBLE 3D PRODUCTS INSIDE EACH SHOP!
    if (productType === 'electronics') {
      // Glowing TV screens & stacked product boxes inside "নূর ইলেকট্রনিক্স"
      [-2.1, -0.7, 0.7, 2.1].forEach((px, idx) => {
        const tv = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.68, 0.08), new THREE.MeshBasicMaterial({ color: idx % 2 === 0 ? '#38bdf8' : '#a78bfa' }));
        tv.position.set(px, 2.0, 0.28);
        g.add(tv);
        const box = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.55, 0.5), new THREE.MeshStandardMaterial({ color: idx % 2 === 0 ? '#0284c7' : '#e2e8f0' }));
        box.position.set(px, 1.4, 1.15);
        g.add(box);
      });
    } else if (productType === 'fashion') {
      // Colorful hanging Punjabi/Saree/Shirt racks inside "নিউ ফ্যাশন হাউস"
      const cols = ['#f43f5e', '#facc15', '#38bdf8', '#a855f7', '#22c55e', '#fb923c'];
      cols.forEach((col, i) => {
        const shirt = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.15, 0.15), new THREE.MeshBasicMaterial({ color: col }));
        shirt.position.set(-2.5 + i * 1.0, 1.9, 0.45);
        g.add(shirt);
      });
    } else if (productType === 'sweets') {
      // Glowing trays of mishti/rosogolla/laddu inside "মামা সুইটস"
      const cols = ['#fef08a', '#fb923c', '#f472b6', '#fde68a', '#fed7aa'];
      cols.forEach((col, i) => {
        const tray = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.26, 0.65), new THREE.MeshBasicMaterial({ color: col }));
        tray.position.set(-2.2 + i * 1.1, 1.25, 1.15);
        g.add(tray);
      });
    } else if (productType === 'pharmacy') {
      // Illuminated teal cross + medicine shelf boxes inside "মায়া ফার্মেসি"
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
      // Tea / Photo / Hardware / General store colorful shelves
      const cols = ['#fde047', '#cbd5e1', '#fb923c', '#34d399', '#60a5fa'];
      cols.forEach((col, i) => {
        const item = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.65, 0.35), new THREE.MeshBasicMaterial({ color: col }));
        item.position.set(-2.2 + i * 1.1, 1.7, 0.45);
        g.add(item);
      });
    }

    // Slanted colorful awning canopy
    const awning = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.14, 2.1), new THREE.MeshStandardMaterial({ color: awningColor, roughness: 0.6 }));
    awning.position.set(0, 3.15, 1.3);
    awning.rotation.x = 0.2;
    g.add(awning);

    // Bright hanging Bengali Signboard above shop!
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(7.6, 1.45, 0.16),
      new THREE.MeshBasicMaterial({
        map: createBengaliSignTexture({ title, subtitle, bg, border, titleColor, subColor: '#f8fafc', fontSize: 66, subFontSize: 30, glow: true }),
      })
    );
    sign.position.set(0, 4.15, 1.38);
    g.add(sign);

    // Under-awning glowing bulbs
    [-2.4, 0, 2.4].forEach((bx) => {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 6), productType === 'pharmacy' ? bulbTealMat : bulbWarmMat);
      b.position.set(bx, 2.95, 2.1);
      g.add(b);
    });

    scene.add(g);
    if (id && label) {
      const wx = side === 'left' ? -8.5 : 8.5;
      interactables.push({ id, label, obj: g, pos: new THREE.Vector3(wx, 1.4, z), radius: 7.2 });
    }
  }

  // Helper: Green/Red Umbrella Sidewalk Food Cart with visible bowls/trays!
  function addSidewalkVendor({ id, label, side, z, umbrellaColor, title, subtitle, bg, border, titleColor }) {
    const g = new THREE.Group();
    const x = side === 'left' ? -9.3 : 9.3;
    g.position.set(x, 0.24, z);
    g.rotation.y = side === 'left' ? Math.PI / 2 : -Math.PI / 2;

    const table = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.9, 1.2), woodMat);
    table.position.y = 0.45;
    g.add(table);
    // Visible colorful food bowls/platters
    ['#facc15', '#fb7185', '#4ade80', '#fed7aa'].forEach((col, i) => {
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.16, 8), new THREE.MeshBasicMaterial({ color: col }));
      bowl.position.set(-0.95 + i * 0.63, 0.98, 0);
      g.add(bowl);
    });
    // Umbrella pole & bright canopy
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.6, 6), darkMetal);
    pole.position.y = 1.3;
    g.add(pole);
    const umbrella = new THREE.Mesh(new THREE.ConeGeometry(1.65, 0.65, 8), new THREE.MeshBasicMaterial({ color: umbrellaColor }));
    umbrella.position.y = 2.65;
    g.add(umbrella);
    // Hanging Bengali banner
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.85, 0.08),
      new THREE.MeshBasicMaterial({
        map: createBengaliSignTexture({ title, subtitle, bg, border, titleColor, fontSize: 60, subFontSize: 28, glow: true }),
      })
    );
    sign.position.set(0, 3.25, 0);
    g.add(sign);

    scene.add(g);
    if (id && label) {
      interactables.push({ id, label, obj: g, pos: new THREE.Vector3(side === 'left' ? -7.8 : 7.8, 1.2, z), radius: 6.5 });
    }
  }

  // PLACE ALL REAL DHAKA SHOPS & SIDEWALK FOOD COURTS ALONG THE AVENUE!
  addRealShopfront({ side: 'left', z: 3, title: 'আলী ভাইয়ের চা স্টল', subtitle: 'গরম দুধ চা ও বাখরখানি', bg: '#2b190c', border: '#f59e0b', titleColor: '#fde047', awningColor: '#92400e', productType: 'tea' });
  addRealShopfront({ side: 'right', z: 2, title: 'নূর ইলেকট্রনিক্স', subtitle: 'টিভি, ফ্যান, লাইট ও সিসিটিভি ক্যামেরা', bg: '#0c2340', border: '#38bdf8', titleColor: '#e0f2fe', awningColor: '#1d4ed8', productType: 'electronics', id: 'noor_elec', label: 'নূর ইলেকট্রনিক্সের ক্যামেরা লগ দেখো' });

  addSidewalkVendor({ id: 'fuchka', label: 'রহিমের ফুচকা স্টলে খবর নাও', side: 'right', z: -9, umbrellaColor: '#16a34a', title: 'রহিমের ফুচকা ও চটপটি', subtitle: 'টক-ঝাল স্পেশাল', bg: '#2b1322', border: '#fb7185', titleColor: '#ffe4e6' });
  addRealShopfront({ side: 'right', z: -22, title: 'নিউ ফ্যাশন হাউস', subtitle: 'পাঞ্জাবি, শাড়ি ও রেডিমেড পোশাক', bg: '#3b0764', border: '#f472b6', titleColor: '#fce7f3', awningColor: '#9d174d', productType: 'fashion', id: 'fashion_house', label: 'নিউ ফ্যাশন হাউসের জ্যাকেট বিল দেখো' });
  addRealShopfront({ side: 'left', z: -22, title: 'ঢাকা ফটো স্টুডিও', subtitle: 'ফিল্ম ডেভেলপ ও পাসপোর্ট ছবি', bg: '#172554', border: '#60a5fa', titleColor: '#dbeafe', awningColor: '#1e3a8a', productType: 'general' });

  addRealShopfront({ side: 'right', z: -36, title: 'মামা সুইটস ও বেকারি', subtitle: 'রসগোল্লা, দই ও খাঁটি ঘিয়ের মিষ্টি', bg: '#451a03', border: '#f59e0b', titleColor: '#fef08a', awningColor: '#b91c1c', productType: 'sweets', id: 'mama_sweets', label: 'মামা সুইটসের রাতের খাতা দেখো' });
  addSidewalkVendor({ id: 'jilapi', label: 'হাজী চাচার জিলাপির ঠোঙা দেখো', side: 'left', z: -33, umbrellaColor: '#d97706', title: 'হাজী গরম জিলাপি ও সিঙ্গারা', subtitle: 'খাঁটি ঘিয়ে ভাজা', bg: '#2d1c06', border: '#facc15', titleColor: '#fef08a' });

  // 3-Story Old House Balcony for Neela (left side, z = -43)
  const balcony = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.28, 7.2), brickCream);
  balcony.position.set(-10.5, 4.2, -43);
  scene.add(balcony);
  const rail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.1, 7.2), darkMetal);
  rail.position.set(-8.95, 4.82, -43);
  scene.add(rail);

  addRealShopfront({ side: 'left', z: -58, title: 'মায়া ফার্মেসি', subtitle: 'রাত ১০টার পর জরুরি ওষুধের জন্য বেল বাজান', bg: '#083344', border: '#2dd4bf', titleColor: '#ccfbf1', awningColor: '#0f766e', productType: 'pharmacy', id: 'pharmacy', label: 'মায়া ফার্মেসি তালা খোলো' });
  addSidewalkVendor({ id: 'kebab', label: 'কাবাব কর্নারে ৪০১ গলির গুজব শোনো', side: 'right', z: -56, umbrellaColor: '#b91c1c', title: 'কাবাব ও চা কর্নার', subtitle: 'শিক কাবাব ও নান', bg: '#0c261d', border: '#34d399', titleColor: '#bbf7d0' });

  addRealShopfront({ side: 'left', z: -74, title: 'সাবধান! উচ্চ ভোল্টেজ', subtitle: 'মেইন সুইচ ও সিসিটিভি কন্ট্রোল রুম', bg: '#3b2004', border: '#eab308', titleColor: '#fef08a', awningColor: '#713f12', productType: 'general', id: 'control_room', label: 'ব্রেকার সুইচ ও সিসিটিভি ডিভিআর' });
  addRealShopfront({ side: 'right', z: -74, title: 'বিসমিল্লাহ হার্ডওয়্যার', subtitle: 'ইলেকট্রিক তার, তালা ও চাবি', bg: '#2c1914', border: '#fb923c', titleColor: '#ffedd5', awningColor: '#9a3412', productType: 'general' });

  // Satirical Viral Bangladeshi Overhead Billboards (inspired by reference screenshot!)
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

  // Red Graffiti "১০:৪৪" & Dead-End Warehouse at z = -88
  const graffiti = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.5), new THREE.MeshBasicMaterial({ map: createGraffitiTexture('১০:৪৪'), transparent: true }));
  graffiti.position.set(11.75, 2.5, -14);
  graffiti.rotation.y = -Math.PI / 2;
  scene.add(graffiti);

  const warehouse = new THREE.Mesh(new THREE.BoxGeometry(8.2, 4.2, 0.6), shutterRust);
  warehouse.position.set(-4.2, 2.1, -90);
  scene.add(warehouse);
  const wSign = new THREE.Mesh(
    new THREE.BoxGeometry(8.2, 1.35, 0.16),
    new THREE.MeshBasicMaterial({ map: createBengaliSignTexture({ title: 'পুরোনো কেমিক্যাল গোডাউন', subtitle: 'অনধিকার প্রবেশ নিষেধ', bg: '#2b1111', border: '#dc2626', titleColor: '#fecaca', fontSize: 60 }) })
  );
  wSign.position.set(-4.2, 4.8, -89.6);
  scene.add(wSign);

  // ZONE 7: CHAWKBAZAR NEWSSTAND (Press Expose Ending Trigger!)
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

  // ZONE 8: BURIGANGA RIVER GHAT (Boat Escape Ending Trigger!)
  const river = new THREE.Mesh(
    new THREE.PlaneGeometry(56, 36),
    new THREE.MeshStandardMaterial({ color: '#0c3556', roughness: 0.16, metalness: 0.72, emissive: '#071d30', emissiveIntensity: 0.55 })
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
  const boatLantern = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), bulbWarmMat);
  boatLantern.position.set(0, 1.0, 0);
  boat.add(boatLantern);
  boat.position.set(0, 0.08, -119);
  scene.add(boat);
  interactables.push({ id: 'majhi', label: 'রহমত মাঝির নৌকা ও সাক্ষ্য', obj: boat, pos: new THREE.Vector3(0, 1.0, -116), radius: 8.5 });

  // Only 3 REAL PointLights for butter-smooth 60 FPS on Intel UHD & Android phones!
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

  // === LIVING MOVING DHAKA TRAFFIC (Painted Rickshaw, Black SUV, Pink Bus, Motorbike!) ===
  function addVehicle(type, laneX, startZ, speed, dir) {
    const g = new THREE.Group();
    if (type === 'rickshaw') {
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.85, 1.8), new THREE.MeshBasicMaterial({ map: createRickshawArtTexture() }));
      body.position.y = 0.85;
      g.add(body);
      const hood = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.82, 1.05), new THREE.MeshStandardMaterial({ color: '#b91c1c' }));
      hood.position.set(0, 1.5, -0.3);
      g.add(hood);
      const hl = new THREE.Mesh(new THREE.SphereGeometry(0.14, 6, 6), bulbWarmMat);
      hl.position.set(0, 0.72, 1.0);
      g.add(hl);
    } else if (type === 'suv') {
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.9, 4.2), new THREE.MeshStandardMaterial({ color: '#14171d', roughness: 0.3, metalness: 0.6 }));
      body.position.y = 0.75;
      g.add(body);
      const cab = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.72, 2.5), new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.25 }));
      cab.position.set(0, 1.45, -0.2);
      g.add(cab);
      [-0.65, 0.65].forEach((tx) => {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.08), bulbWarmMat);
        hl.position.set(tx, 0.78, 2.12);
        g.add(hl);
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.08), new THREE.MeshBasicMaterial({ color: '#ef4444' }));
        tl.position.set(tx, 0.78, -2.12);
        g.add(tl);
      });
    } else if (type === 'bus') {
      const body = new THREE.Mesh(new THREE.BoxGeometry(2.35, 2.5, 6.8), new THREE.MeshStandardMaterial({ color: '#be185d', roughness: 0.5 }));
      body.position.y = 1.55;
      g.add(body);
      const win = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.65, 5.8), new THREE.MeshBasicMaterial({ color: '#fde68a' }));
      win.position.set(0, 2.1, 0);
      g.add(win);
    } else if (type === 'cng') {
      // Iconic Green-and-Yellow Bangladeshi CNG Auto-Rickshaw!
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.88, 2.25), new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.48 }));
      body.position.y = 0.72;
      g.add(body);
      const top = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.72, 1.75), new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.55 }));
      top.position.set(0, 1.48, -0.08);
      g.add(top);
      const hl = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 6), bulbWarmMat);
      hl.position.set(0, 0.76, 1.16);
      g.add(hl);
    } else {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.7, 1.7), new THREE.MeshStandardMaterial({ color: '#dc2626' }));
      body.position.y = 0.65;
      g.add(body);
      const hl = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 6), bulbWarmMat);
      hl.position.set(0, 0.85, 0.88);
      g.add(hl);
    }
    g.position.set(laneX, 0, startZ);
    g.rotation.y = dir > 0 ? 0 : Math.PI;
    scene.add(g);
    vehicles.push({ group: g, speed, dir, x: laneX, z: startZ });
  }
  addVehicle('rickshaw', -3.6, -2, 3.6, -1);
  addVehicle('suv', 3.8, -28, 7.8, -1);
  addVehicle('bus', 4.1, -68, 5.4, 1);
  addVehicle('cng', -3.1, -38, 6.2, -1);
  addVehicle('bike', -3.4, -76, 8.8, 1);

  // Walking Sidewalk Pedestrians (6 everyday Dhaka people!)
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

  // === STORY CHARACTERS (4 real open-source .glb models + zero-gap tailored lower garments!) ===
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

    interactables.push({ id, label, obj: rig.root, rig, ring, pos: new THREE.Vector3(x, y + 1.2, z), radius: 7.0 });
    return rig;
  }

  addAnimatedCharacter({ id: 'ali', label: 'আলী চাচার সাথে কথা বলো', x: -8.3, y: 0.24, z: 3.5, glowColor: '#f5ae48' });
  interactables.push({ id: 'radio', label: 'আলী চাচার রেডিও ও ফার্মেসি কোড', obj: new THREE.Object3D(), pos: new THREE.Vector3(-8.4, 1.3, 6.4), radius: 5.5 });

  addAnimatedCharacter({
    id: 'jabbar', label: 'জব্বার ভাইকে থামাও', x: -6.8, y: 0.24, z: -14,
    glowColor: '#fb923c', patrol: [{ x: -6.8, z: -11 }, { x: -6.8, z: -20 }], speed: 0.9,
  });
  interactables.push({ id: 'diary', label: 'সিঁড়ির নিচে পোড়া ডায়েরি দেখো', obj: new THREE.Object3D(), pos: new THREE.Vector3(-8.2, 1.0, -37), radius: 5.5 });

  addAnimatedCharacter({
    id: 'neela', label: 'দোতলার বারান্দায় নীলার সাথে কথা বলো', x: -9.5, y: 4.35, z: -43,
    glowColor: '#3ec4b6', patrol: [{ x: -9.5, z: -41 }, { x: -9.5, z: -45 }], speed: 0.6,
  });
  interactables.push({ id: 'darkroom', label: 'তিনতলার লাল ডার্করুম (ফিল্ম ডেভেলপ)', obj: new THREE.Object3D(), pos: new THREE.Vector3(-8.4, 1.4, -46.5), radius: 6.2 });

  addAnimatedCharacter({
    id: 'sohel', label: 'সোহেলের মুখোমুখি হও (গোডাউন)', x: -3.2, y: 0, z: -87.5,
    glowColor: '#ef4444', patrol: [{ x: -5.2, z: -87.5 }, { x: -1.8, z: -87.5 }], speed: 0.72,
  });

  // Glowing golden road markers guiding forward along the avenue
  const arrowMat = new THREE.MeshBasicMaterial({ color: '#facc15', transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false });
  [-4, -20, -38, -56, -74, -92, -108].forEach((az) => {
    const chv = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.66, 3), arrowMat);
    chv.rotation.x = -Math.PI / 2;
    chv.rotation.z = Math.PI;
    chv.scale.z = 0.04;
    chv.position.set(-4.0, 0.03, az);
    scene.add(chv);
  });

  // Optimized Sleek Rain Streaks (280 streaks — silky 60 FPS!)
  const rainCount = 280;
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
    rainPos[i * 6 + 4] = y + 0.48;
    rainPos[i * 6 + 5] = z;
  }
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  scene.add(new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: '#b7d5fb', transparent: true, opacity: 0.28 })));

  // Soft Radial Tea Kettle Steam
  const sc = document.createElement('canvas');
  sc.width = sc.height = 64;
  const sctx = sc.getContext('2d');
  const sg = sctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  sg.addColorStop(0, 'rgba(241,245,249,0.5)');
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

  // Controls
  const keys = {};
  const mobileMove = { forward: false, backward: false, left: false, right: false };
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

  window.addEventListener('keydown', (e) => { keys[e.code] = true; });
  window.addEventListener('keyup', (e) => { keys[e.code] = false; });
  canvas.addEventListener('pointerdown', (e) => { dragging = true; lastX = e.clientX; lastY = e.clientY; });
  window.addEventListener('pointerup', () => { dragging = false; });
  window.addEventListener('pointermove', (e) => {
    if (!dragging || activeUI) return;
    yaw -= (e.clientX - lastX) * 0.005;
    pitch = Math.max(-0.52, Math.min(0.6, pitch - (e.clientY - lastY) * 0.0042));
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

    if (!activeUI) {
      const speed = 7.4;
      forward.set(-Math.sin(yaw), 0, -Math.cos(yaw));
      right.set(Math.cos(yaw), 0, -Math.sin(yaw));
      const moving = keys['KeyW'] || keys['ArrowUp'] || keys['KeyS'] || keys['ArrowDown'] || keys['KeyA'] || keys['ArrowLeft'] || keys['KeyD'] || keys['ArrowRight'] || mobileMove.forward || mobileMove.backward || mobileMove.left || mobileMove.right;
      if (keys['KeyW'] || keys['ArrowUp'] || mobileMove.forward) camera.position.addScaledVector(forward, speed * dt);
      if (keys['KeyS'] || keys['ArrowDown'] || mobileMove.backward) camera.position.addScaledVector(forward, -speed * dt);
      if (keys['KeyA'] || keys['ArrowLeft'] || mobileMove.left) camera.position.addScaledVector(right, -speed * dt);
      if (keys['KeyD'] || keys['ArrowRight'] || mobileMove.right) camera.position.addScaledVector(right, speed * dt);
      if (moving) {
        stepTimer -= dt;
        if (stepTimer <= 0) {
          soundEngine.playFootstep();
          stepTimer = 0.42;
        }
      }
    }

    camera.position.x = Math.max(-8.2, Math.min(8.2, camera.position.x));
    camera.position.z = Math.max(-114, Math.min(13, camera.position.z));
    camera.position.y = 1.72 + Math.sin(t * 2.1) * 0.012;

    // Gentle camera auto-frame while speaking
    const speakingRig = Object.values(characterRigs).find((r) => r.speaking);
    if (speakingRig) {
      const lp = speakingRig.root.position;
      const dx = lp.x - camera.position.x;
      const dz = lp.z - camera.position.z;
      let dYaw = Math.atan2(-dx, -dz) - yaw;
      while (dYaw > Math.PI) dYaw -= Math.PI * 2;
      while (dYaw < -Math.PI) dYaw += Math.PI * 2;
      yaw += dYaw * Math.min(1, dt * 3.5);
      pitch += (Math.atan2(lp.y + 1.0 - camera.position.y, Math.hypot(dx, dz)) - 0.14 - pitch) * Math.min(1, dt * 3.5);
    }
    euler.set(pitch, yaw, 0, 'YXZ');
    camera.quaternion.setFromEuler(euler);

    // Animate waving Bangladesh Flag!
    const fPos = flagGeo.attributes.position;
    for (let i = 0; i < fPos.count; i++) {
      const fx = fPos.getX(i);
      fPos.setZ(i, Math.sin(fx * 2.2 + t * 4.5) * 0.14 * ((fx + 1.3) / 2.6));
    }
    fPos.needsUpdate = true;

    // Animate airplane flying slowly across night sky + blinking lights
    airplane.position.x -= dt * 3.2;
    if (airplane.position.x < -55) airplane.position.x = 55;
    const blink = Math.floor(t * 2.5) % 2 === 0;
    planeRed.visible = blink;
    planeGreen.visible = !blink;

    // Animate living Dhaka traffic!
    vehicles.forEach((v) => {
      v.group.position.z += v.dir * v.speed * dt;
      if (v.group.position.z < -108) v.group.position.z = 14;
      if (v.group.position.z > 16) v.group.position.z = -104;
      v.x = v.group.position.x;
      v.z = v.group.position.z;
    });

    // Animate walking sidewalk pedestrians!
    pedestrians.forEach((p) => {
      p.group.position.z += p.dir * p.speed * dt;
      if (p.group.position.z < -104) p.group.position.z = 12;
      if (p.group.position.z > 12) p.group.position.z = -104;
      p.group.position.y = 0.24 + Math.abs(Math.sin(t * 5.2 + p.speed)) * 0.04;
    });

    // Animate river boat bobbing
    boat.position.y = 0.08 + Math.sin(t * 1.6) * 0.08;
    boat.rotation.z = Math.sin(t * 1.1) * 0.03;

    // Rain falling
    const rArr = rainGeo.attributes.position.array;
    for (let i = 0; i < rainCount; i++) {
      const dy = 20 * dt;
      rArr[i * 6 + 1] -= dy;
      rArr[i * 6 + 4] -= dy;
      if (rArr[i * 6 + 4] < 0) {
        rArr[i * 6 + 1] = 15.5;
        rArr[i * 6 + 4] = 16.0;
      }
    }
    rainGeo.attributes.position.needsUpdate = true;

    // Tea kettle steam
    const sArr = steamGeo.attributes.position.array;
    for (let i = 0; i < 24; i++) {
      sArr[i * 3 + 1] += 0.65 * dt;
      if (sArr[i * 3 + 1] > 3.1) sArr[i * 3 + 1] = 1.4;
    }
    steamGeo.attributes.position.needsUpdate = true;

    // Streetlight flicker / blackout
    streetLights.forEach((sl) => {
      sl.light.intensity = lightsOff ? 0 : sl.baseIntensity * (0.94 + Math.sin(t * 3 + sl.idx) * 0.06);
    });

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
      camera.position.set(z.x, 1.72, z.z);
      yaw = z.yaw;
      pitch = z.pitch;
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
      flashlight.intensity = flashlightOn ? 38 : 0;
      return flashlightOn;
    },
    captureSnapshot() {
      renderer.render(scene, camera);
      return canvas.toDataURL('image/jpeg', 0.72);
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
        targets: interactables.map((it) => ({ id: it.id, x: it.pos.x, z: it.pos.z, label: it.label, color: it.rig ? '#facc15' : '#38bdf8' })),
        vehicles: vehicles.map((v) => ({ x: v.x, z: v.z })),
      };
    },
  };
}
