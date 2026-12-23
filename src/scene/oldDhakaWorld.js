import * as THREE from 'three';
import {
  createBengaliSignTexture,
  createBrickTexture,
  createWetRoadTexture,
  createShutterTexture,
  createGraffitiTexture,
} from './bengaliTextures.js';
import { createAnimatedCharacter3D } from './characterRig3D.js';
import { tryLoadRealisticGLB } from './glbCharacterLoader.js';
import { soundEngine } from '../audio/soundEngine.js';

export const ZONE_TARGETS = {
  tea: { x: 0.4, z: 3.1, yaw: 0.78, pitch: -0.02 },
  alley: { x: 0.2, z: -7, yaw: 0.0, pitch: -0.04 },
  house: { x: 0.8, z: -18, yaw: -0.58, pitch: 0.08 },
  pharmacy: { x: -0.6, z: -29, yaw: 0.72, pitch: 0.0 },
  control: { x: 0.5, z: -40, yaw: 0.65, pitch: -0.03 },
  climax: { x: 0, z: -48, yaw: 0.0, pitch: 0.02 },
  chawkbazar: { x: 0.2, z: -63, yaw: 0.12, pitch: 0.0 },
  ghat: { x: 0, z: -76, yaw: 0.0, pitch: -0.05 },
};

export function createOldDhakaWorld(canvas, { onInteract, onHoverChange }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'default', stencil: false });
  // Auto-detect low-end GPU (Intel UHD / <=4 cores) and default to silky-smooth resolution!
  const isLowEnd = (navigator.hardwareConcurrency || 4) <= 4 || /intel|uhd|hd graphics|swiftshader|llvmpipe/i.test(renderer.capabilities.isWebGL2 ? (renderer.getContext().getParameter(renderer.getContext().RENDERER) || '') : '');
  let qualityMode = isLowEnd ? 'smooth' : 'balanced'; // smooth | balanced | high
  const getPixelRatioForMode = (m) => m === 'smooth' ? Math.min(window.devicePixelRatio, 0.8) : m === 'balanced' ? 1.0 : Math.min(window.devicePixelRatio, 1.5);
  renderer.setPixelRatio(getPixelRatioForMode(qualityMode));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = false; // Disabled for silky 60 FPS on low-end PCs & mobile WebView!
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.62; // Bright cinematic night visibility — clearly see the whole road & shops!

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#131d2e');
  scene.fog = new THREE.FogExp2('#162236', 0.019); // Soft atmospheric mist — NO pitch-black road!
  const interactables = [];

  const camera = new THREE.PerspectiveCamera(64, window.innerWidth / window.innerHeight, 0.1, 140);
  camera.position.set(0.4, 1.72, 3.1);

  // Richer night sky hemisphere + moonlight fill so every building, food stall & character pops clearly!
  const hemi = new THREE.HemisphereLight('#9ec2f2', '#4d3a28', 1.45);
  scene.add(hemi);

  const moon = new THREE.DirectionalLight('#bfd8ff', 1.15);
  moon.position.set(8, 28, 12);
  scene.add(moon);

  // Soft warm bounce light down the center of the wet road for clear forward path visibility
  const alleyFill = new THREE.DirectionalLight('#ffd299', 0.65);
  alleyFill.position.set(-4, 14, -24);
  scene.add(alleyFill);

  // Shared materials
  const wetRoadTex = createWetRoadTexture();
  const roadMat = new THREE.MeshStandardMaterial({
    map: wetRoadTex,
    roughness: 0.22,
    metalness: 0.35,
  });
  const brickWarm = new THREE.MeshStandardMaterial({ map: createBrickTexture('#5e3729'), roughness: 0.85 });
  const brickAged = new THREE.MeshStandardMaterial({ map: createBrickTexture('#46423d'), roughness: 0.88 });
  const brickTeal = new THREE.MeshStandardMaterial({ map: createBrickTexture('#2a4a4e'), roughness: 0.86 });
  const shutterMat = new THREE.MeshStandardMaterial({ map: createShutterTexture('#243447'), roughness: 0.65, metalness: 0.45 });
  const shutterRust = new THREE.MeshStandardMaterial({ map: createShutterTexture('#422e25'), roughness: 0.72, metalness: 0.38 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: '#1b1f27', roughness: 0.45, metalness: 0.78 });
  const woodMat = new THREE.MeshStandardMaterial({ color: '#4f3523', roughness: 0.85 });
  const tinMat = new THREE.MeshStandardMaterial({ color: '#39414a', roughness: 0.55, metalness: 0.65 });

  // Subtle glowing amber overhead fairy-light strips down the whole alley (zero GPU light cost!)
  const bulbMatWarm = new THREE.MeshBasicMaterial({ color: '#ffd97d' });
  const bulbMatTeal = new THREE.MeshBasicMaterial({ color: '#5eead4' });
  for (let z = 6; z >= -52; z -= 4.5) {
    const strip = new THREE.Mesh(
      new THREE.PlaneGeometry(0.18, 0.18),
      z % 9 === 0 ? bulbMatTeal : bulbMatWarm
    );
    strip.position.set(0, 4.9, z);
    scene.add(strip);
    // Matching warm road reflection pool beneath each fairy light (crystal-clear path guidance!)
    const pool = new THREE.Mesh(
      new THREE.CircleGeometry(1.55, 16),
      new THREE.MeshBasicMaterial({
        color: z % 9 === 0 ? '#2dd4bf' : '#ffb84d',
        transparent: true,
        opacity: 0.14,
        depthWrite: false,
      })
    );
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(0, 0.02, z);
    scene.add(pool);
  }

  // Glowing golden waypoint arrows on road leading player naturally through Lane 400!
  const arrowMat = new THREE.MeshBasicMaterial({ color: '#fde047', transparent: true, opacity: 0.68, side: THREE.DoubleSide, depthWrite: false });
  [-1.5, -10.5, -21.5, -34.5, -45.5].forEach((az) => {
    const chevron = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.55, 3), arrowMat);
    chevron.rotation.x = -Math.PI / 2;
    chevron.rotation.z = Math.PI;
    chevron.position.set(0, 0.05, az);
    scene.add(chevron);
  });

  // 3 GLOWING INTERACTIVE BENGALI STREET FOOD COURTS / CARTS LIGHTING UP THE ROAD!
  function addFoodCourt({ id, label, x, z, rotY, title, subtitle, bg, border, titleColor, awningColor }) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;

    // Cart body + wooden counter
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.96, 1.25), new THREE.MeshStandardMaterial({ color: '#3b2416', roughness: 0.72 }));
    base.position.y = 0.48;
    g.add(base);

    // Bright glass food display box (glowing warm inside!)
    const display = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 0.62, 0.95),
      new THREE.MeshBasicMaterial({ color: '#fff3c4', transparent: true, opacity: 0.34 })
    );
    display.position.y = 1.28;
    g.add(display);

    // Canopy roof & poles
    const roof = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.14, 1.8), new THREE.MeshStandardMaterial({ color: awningColor, roughness: 0.6 }));
    roof.position.y = 2.65;
    g.add(roof);
    [-1.35, 1.35].forEach((px) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.65, 6), darkMetal);
      pole.position.set(px, 1.32, 0.55);
      g.add(pole);
    });

    // Hanging glowing bulbs under food court canopy
    [-0.95, 0, 0.95].forEach((bx) => {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), bulbMatWarm);
      b.position.set(bx, 2.45, 0.65);
      g.add(b);
    });

    // Bright Bengali Food Court Signboard
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.9, 0.1),
      new THREE.MeshBasicMaterial({
        map: createBengaliSignTexture({ title, subtitle, bg, border, titleColor, subColor: '#fef9c3', fontSize: 64, subFontSize: 32, glow: true }),
      })
    );
    sign.position.set(0, 3.12, 0.72);
    g.add(sign);

    // Warm ground glow spill in front of food stall
    const spill = new THREE.Mesh(
      new THREE.CircleGeometry(3.2, 18),
      new THREE.MeshBasicMaterial({ color: '#ffbb55', transparent: true, opacity: 0.18, depthWrite: false })
    );
    spill.rotation.x = -Math.PI / 2;
    spill.position.set(0, 0.025, 1.45);
    g.add(spill);

    scene.add(g);
    if (id && label) {
      interactables.push({ id, label, obj: g, pos: new THREE.Vector3(x, 1.3, z), radius: 5.2 });
    }
  }

  addFoodCourt({
    id: 'fuchka',
    label: 'রহিমের ফুচকা স্টলে খবর নাও',
    x: 3.1, z: -4.2, rotY: -Math.PI / 2,
    title: 'রহিমের ফুচকা ও চটপটি',
    subtitle: 'টক-ঝাল স্পেশাল • গরম চটপটি',
    bg: '#2b1322', border: '#fb7185', titleColor: '#ffe4e6', awningColor: '#7f1d1d',
  });
  addFoodCourt({
    id: 'jilapi',
    label: 'হাজী চাচার জিলাপির ঠোঙা দেখো',
    x: 3.1, z: -20.5, rotY: -Math.PI / 2,
    title: 'হাজী গরম জিলাপি ও সিঙ্গারা',
    subtitle: 'পুরান ঢাকার খাঁটি ঘিয়ে ভাজা',
    bg: '#2d1c06', border: '#f59e0b', titleColor: '#fef08a', awningColor: '#92400e',
  });
  addFoodCourt({
    id: 'kebab',
    label: 'কাবাব কর্নারে ৪০১ গলির গুজব শোনো',
    x: 3.1, z: -34.5, rotY: -Math.PI / 2,
    title: 'কাবাব ও চা কর্নার',
    subtitle: 'গরম শিক কাবাব • দুধ চা ও নান',
    bg: '#0c261d', border: '#10b981', titleColor: '#a7f3d0', awningColor: '#14532d',
  });

  // Ground road EXPANDED (12m wide, 118m long: Tea Stall -> Chawkbazar -> Buriganga Ghat!)
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(14, 118), roadMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, 0, -45);
  ground.receiveShadow = true;
  scene.add(ground);

  // Side drains / curbs
  [-4.35, 4.35].forEach((x) => {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.22, 76), new THREE.MeshStandardMaterial({ color: '#272a30', roughness: 0.6 }));
    curb.position.set(x, 0.11, -26);
    scene.add(curb);
  });

  // Locked Iron Grill Gate at entrance (behind player, z = 10.5)
  const gateGroup = new THREE.Group();
  for (let i = -4; i <= 4; i++) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 4.4, 8), darkMetal);
    bar.position.set(i * 0.9, 2.2, 10.5);
    gateGroup.add(bar);
  }
  const cross = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.18, 0.14), darkMetal);
  cross.position.set(0, 3.8, 10.5);
  gateGroup.add(cross);
  scene.add(gateGroup);

  // Entrance Overhead Arch Banner in Bengali: "৪০০ নম্বর গলি — পুরান ঢাকা"
  const archSign = new THREE.Mesh(
    new THREE.BoxGeometry(7.2, 1.55, 0.18),
    new THREE.MeshStandardMaterial({
      map: createBengaliSignTexture({
        title: '৪০০ নম্বর গলি',
        subtitle: 'পুরান ঢাকা • সাবধান: রাত ১০টার পর প্রবেশ নিষেধ',
        bg: '#1c120d',
        border: '#d97706',
        titleColor: '#fde68a',
        subColor: '#fca5a5',
        glow: true,
      }),
      emissive: '#3d2208',
      emissiveIntensity: 0.55,
      roughness: 0.5,
    })
  );
  archSign.position.set(0, 5.2, 10.4);
  scene.add(archSign);

  // Helper to build Old Dhaka multi-story buildings with balconies & Bengali shop signs
  function addBuilding(x, z, w, h, d, mat) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    b.position.set(x, h / 2, z);
    b.castShadow = true;
    b.receiveShadow = true;
    scene.add(b);

    // Subtle dimly lit windows
    const winMat = new THREE.MeshStandardMaterial({ color: '#1b2636', emissive: '#f59e0b', emissiveIntensity: 0.18, roughness: 0.3 });
    const faceX = x < 0 ? x + w / 2 + 0.04 : x - w / 2 - 0.04;
    for (let floor = 1; floor <= Math.floor(h / 3.8) - 1; floor++) {
      const winCount = Math.max(1, Math.floor(d / 4.2));
      for (let i = 0; i < winCount; i++) {
        if (Math.random() > 0.65) continue;
        const wz = z - d / 2 + 2.1 + i * 4.0;
        const wm = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.45), winMat);
        wm.position.set(faceX, floor * 3.7 + 1.2, wz);
        wm.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2;
        scene.add(wm);
      }
    }
    return b;
  }

  function addSignboard({ x, y, z, w, h, rotY, opts }) {
    const mat = new THREE.MeshStandardMaterial({
      map: createBengaliSignTexture(opts),
      emissive: opts.glow ? '#3a260a' : '#111111',
      emissiveIntensity: opts.glow ? 0.6 : 0.18,
      roughness: 0.55,
    });
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.12), mat);
    m.position.set(x, y, z);
    m.rotation.y = rotY;
    scene.add(m);
    return m;
  }

  // Left & Right Old Dhaka buildings lining the entire 400 Number Alley
  addBuilding(-7.2, 2.0, 5.2, 11.5, 16, brickWarm);
  addBuilding(-7.2, -16.5, 5.2, 14.2, 18, brickAged); // 3-story Old House (Neela's Balcony + Darkroom)
  addBuilding(-7.2, -35.0, 5.2, 10.5, 18, brickTeal); // Maya Pharmacy & Control Room
  addBuilding(-7.2, -52.0, 5.2, 12.0, 14, brickAged);

  addBuilding(7.2, 2.5, 5.2, 12.0, 17, brickAged);
  addBuilding(7.2, -15.5, 5.2, 10.8, 17, brickWarm);
  addBuilding(7.2, -34.5, 5.2, 12.8, 19, brickWarm);
  addBuilding(7.2, -52.0, 5.2, 11.2, 14, brickTeal);

  // Side arch passing from Dead-end Warehouse (now open on right!) to Chawkbazar & Buriganga Ghat
  const endWall = new THREE.Mesh(new THREE.BoxGeometry(5.6, 12, 1.5), brickAged);
  endWall.position.set(-2.9, 6, -58.5);
  scene.add(endWall);

  // Warehouse iron door at left side of dead-end, leaving clear passage on right to Chawkbazar & Ghat!
  const wareDoor = new THREE.Mesh(new THREE.BoxGeometry(3.8, 3.6, 0.2), shutterRust);
  wareDoor.position.set(-2.6, 1.8, -57.6);
  scene.add(wareDoor);
  addSignboard({
    x: -2.6, y: 4.6, z: -57.5, w: 4.6, h: 1.2, rotY: 0,
    opts: {
      title: 'পুরোনো কেমিক্যাল গোডাউন',
      subtitle: 'অনধিকার প্রবেশ নিষেধ • মালিকানা সংরক্ষিত',
      bg: '#2a1212', border: '#991b1b', titleColor: '#fecaca', subColor: '#fca5a5', fontSize: 60,
    },
  });

  // === ZONE 7: CHAWKBAZAR JUNCTION (z = -60 to -75) ===
  addBuilding(-7.8, -68, 5.2, 11.0, 16, brickWarm);
  addBuilding(7.8, -68, 5.2, 11.8, 16, brickTeal);

  addSignboard({
    x: 0, y: 5.5, z: -60.2, w: 6.4, h: 1.35, rotY: 0,
    opts: {
      title: 'চকবাজার মোড় → বুড়িগঙ্গা ঘাট',
      subtitle: 'পুরান ঢাকার ঐতিহ্যবাহী বাজার • সামনে নদীর ঘাট',
      bg: '#10241e', border: '#34d399', titleColor: '#bbf7d0', subColor: '#fde68a', glow: true, fontSize: 62,
    },
  });

  // Parked Bengali Green-and-Yellow CNG Auto-Rickshaw at Chawkbazar!
  const cng = new THREE.Group();
  const cngBody = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.85, 2.3), new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.5 }));
  cngBody.position.y = 0.72;
  cng.add(cngBody);
  const cngTop = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.72, 1.8), new THREE.MeshStandardMaterial({ color: '#166534', roughness: 0.55 }));
  cngTop.position.set(0, 1.48, -0.1);
  cng.add(cngTop);
  const cngHead = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), new THREE.MeshBasicMaterial({ color: '#fef08a' }));
  cngHead.position.set(0, 0.78, 1.2);
  cng.add(cngHead);
  cng.position.set(2.85, 0, -65.5);
  cng.rotation.y = -0.25;
  scene.add(cng);

  // Interactive Newspaper Stand ("আজকের পত্রিকা স্টল") at Chawkbazar
  const newsStall = new THREE.Group();
  const newsBox = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.1, 1.1), woodMat);
  newsBox.position.y = 0.55;
  newsStall.add(newsBox);
  newsStall.position.set(-2.9, 0, -66.5);
  newsStall.rotation.y = Math.PI / 2;
  scene.add(newsStall);
  addSignboard({
    x: -2.85, y: 2.35, z: -66.5, w: 3.1, h: 0.85, rotY: Math.PI / 2,
    opts: {
      title: 'আজকের পত্রিকা স্টল',
      subtitle: 'পুরোনো সংখ্যা: ১৪ নভেম্বর সংরক্ষিত',
      bg: '#1c1d24', border: '#f59e0b', titleColor: '#fde68a', subColor: '#cbd5e1', glow: true, fontSize: 58,
    },
  });
  interactables.push({ id: 'newspaper', label: '১৪ নভেম্বরের পুরোনো পত্রিকা পড়ো', obj: newsStall, pos: new THREE.Vector3(-2.5, 1.2, -66.5), radius: 5.5 });

  // Waypoint chevrons extending into Chawkbazar & Ghat!
  [-56, -69, -74].forEach((az) => {
    const chv = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.55, 3), arrowMat);
    chv.rotation.x = -Math.PI / 2;
    chv.rotation.z = Math.PI;
    chv.position.set(0, 0.05, az);
    scene.add(chv);
  });

  // === ZONE 8: BURIGANGA RIVER GHAT (z = -76 to -96) ===
  addSignboard({
    x: 0, y: 4.8, z: -75.8, w: 5.8, h: 1.25, rotY: 0,
    opts: {
      title: 'বুড়িগঙ্গা নদীর ঘাট',
      subtitle: 'সাবধান • রাত ১১টার পর শেষ নৌকা ছাড়ে',
      bg: '#0c2033', border: '#38bdf8', titleColor: '#bae6fd', subColor: '#fde68a', glow: true, fontSize: 66,
    },
  });

  // Shimmering River Water Plane
  const river = new THREE.Mesh(
    new THREE.PlaneGeometry(36, 28),
    new THREE.MeshStandardMaterial({ color: '#0d2b45', roughness: 0.14, metalness: 0.72, emissive: '#071929', emissiveIntensity: 0.5 })
  );
  river.rotation.x = -Math.PI / 2;
  river.position.set(0, -0.18, -92);
  scene.add(river);

  // Wooden Ghat Steps
  for (let s = 0; s < 3; s++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(10, 0.16, 1.4), new THREE.MeshStandardMaterial({ color: '#3b332d', roughness: 0.88 }));
    step.position.set(0, -0.05 * s, -77.5 - s * 1.15);
    scene.add(step);
  }

  // Iconic Old Dhaka Wooden Boat ("নৌকা") with glowing amber lantern!
  const boat = new THREE.Group();
  const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.65, 5.2, 8), new THREE.MeshStandardMaterial({ color: '#472c1b', roughness: 0.85 }));
  hull.rotation.z = Math.PI / 2;
  hull.scale.set(0.45, 1, 1);
  boat.add(hull);
  const boatLantern = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), new THREE.MeshBasicMaterial({ color: '#ffcf66' }));
  boatLantern.position.set(0, 0.85, 0);
  boat.add(boatLantern);
  const boatLight = new THREE.PointLight('#ffbd55', 14, 14, 1.5);
  boatLight.position.set(0, 1.0, 0);
  boat.add(boatLight);
  boat.position.set(0, 0.05, -83.5);
  scene.add(boat);
  interactables.push({ id: 'majhi', label: 'ঘাটের মাঝির সাথে কথা বলো', obj: boat, pos: new THREE.Vector3(0, 1.0, -81.0), radius: 7.5 });

  // Hanging vintage wall clock stuck at "১০:১৫" inside the alley
  addSignboard({
    x: 4.46, y: 5.2, z: -18.5, w: 1.9, h: 0.9, rotY: -Math.PI / 2,
    opts: {
      title: '১০:১৫',
      subtitle: 'বন্ধ ঘড়ি',
      bg: '#1c120d', border: '#eab308', titleColor: '#fde047', subColor: '#fca5a5', glow: true, fontSize: 82, subFontSize: 30,
    },
  });

  // 1. ALI BHAI'S TEA STALL (Left side, z = 0.5 to 5.5)
  const teaRoof = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.14, 5.6), tinMat);
  teaRoof.position.set(-3.3, 3.1, 2.4);
  teaRoof.rotation.z = -0.14;
  scene.add(teaRoof);

  // Wooden counter + poles
  const counter = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.05, 4.2), woodMat);
  counter.position.set(-2.9, 0.52, 2.4);
  scene.add(counter);
  [-1.95, -4.55].forEach((px) => {
    [0.0, 4.8].forEach((pz) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.1, 8), darkMetal);
      pole.position.set(px, 1.55, pz);
      scene.add(pole);
    });
  });
  // Bench
  const bench = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.48, 3.2), woodMat);
  bench.position.set(-1.35, 0.24, 2.8);
  scene.add(bench);

  // Tea kettle + glowing amber bulb
  const kettle = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.34, 14), new THREE.MeshStandardMaterial({ color: '#a8b0ba', metalness: 0.85, roughness: 0.25 }));
  kettle.position.set(-2.75, 1.24, 2.1);
  scene.add(kettle);

  // Radio box on counter
  const radioMesh = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.26, 0.22), new THREE.MeshStandardMaterial({ color: '#3b2416', roughness: 0.5 }));
  radioMesh.position.set(-2.65, 1.19, 3.45);
  scene.add(radioMesh);

  // Main Bengali Tea Stall Signboard
  addSignboard({
    x: -2.05, y: 3.65, z: 2.4, w: 4.8, h: 1.35, rotY: Math.PI / 2,
    opts: {
      title: 'আলী ভাইয়ের চা স্টল',
      subtitle: 'গরম দুধ চা • বাখরখানি • রাত ১১টা পর্যন্ত খোলা',
      bg: '#2b190c', border: '#f59e0b', titleColor: '#fde047', subColor: '#fed7aa', glow: true, fontSize: 78,
    },
  });

  // 2. SURROUNDING BENGALI SHOP SIGNBOARDS & BANNERS (Every sign in pure Bengali!)
  addSignboard({
    x: 4.5, y: 3.5, z: 2.0, w: 4.8, h: 1.3, rotY: -Math.PI / 2,
    opts: {
      title: 'আল-মদিনা বিরিয়ানি হাউস',
      subtitle: 'কাচ্চি • তেহারি • পুরান ঢাকার ঐতিহ্যবাহী স্বাদ',
      bg: '#0c2419', border: '#10b981', titleColor: '#bbf7d0', subColor: '#fde68a', fontSize: 66, glow: true,
    },
  });
  const rightShutter1 = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.8, 4.4), shutterMat);
  rightShutter1.position.set(4.55, 1.4, 2.0);
  scene.add(rightShutter1);

  addSignboard({
    x: 4.5, y: 3.5, z: -13.0, w: 4.8, h: 1.3, rotY: -Math.PI / 2,
    opts: {
      title: 'ঢাকা ফটো স্টুডিও',
      subtitle: 'সদরঘাট শাখা • সাদা-কালো ফিল্ম ও পাসপোর্ট ছবি',
      bg: '#161b29', border: '#60a5fa', titleColor: '#bfdbfe', subColor: '#e2e8f0', fontSize: 70,
    },
  });

  addSignboard({
    x: 4.5, y: 3.5, z: -26.5, w: 5.0, h: 1.3, rotY: -Math.PI / 2,
    opts: {
      title: 'বিসমিল্লাহ হার্ডওয়্যার',
      subtitle: 'ইলেকট্রিক তার • তালা-চাবি • রঙ ও প্লাম্বিং সামগ্রী',
      bg: '#2c1914', border: '#fb923c', titleColor: '#ffedd5', subColor: '#fdba74', fontSize: 68,
    },
  });

  addSignboard({
    x: 4.5, y: 3.5, z: -38.5, w: 4.8, h: 1.25, rotY: -Math.PI / 2,
    opts: {
      title: 'হাজী স্টোর ও কনফেকশনারি',
      subtitle: 'বিকাশ ও ফ্লেক্সিলোড • এখানে পান-সুপারি পাওয়া যায়',
      bg: '#1f162e', border: '#c084fc', titleColor: '#f3e8ff', subColor: '#e9d5ff', fontSize: 62,
    },
  });

  // Wall Poster / Banner in Bengali hanging across alley
  addSignboard({
    x: 0, y: 6.4, z: -11.5, w: 7.4, h: 1.15, rotY: 0,
    opts: {
      title: 'সতর্কবাণী: এই গলির লাইট নিভলে বাইরে বের হবেন না',
      subtitle: '— এলাকাবাসীর পক্ষে',
      bg: '#310d12', border: '#dc2626', titleColor: '#fecaca', subColor: '#fda4af', fontSize: 48, subFontSize: 28,
    },
  });

  // 3. OLD 3-STORY HOUSE BALCONY (Neela's Balcony at z = -17, x = -3.8, y = 4.2)
  const balcony = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.25, 5.4), brickAged);
  balcony.position.set(-3.7, 4.15, -17.0);
  scene.add(balcony);
  const rail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.05, 5.4), darkMetal);
  rail.position.set(-2.72, 4.78, -17.0);
  scene.add(rail);
  addSignboard({
    x: -4.5, y: 3.25, z: -17.0, w: 4.2, h: 1.05, rotY: Math.PI / 2,
    opts: {
      title: 'বসতবাড়ি — নং ৪০০/ক',
      subtitle: 'দোতলা: ঘড়ি মেরামত • তিনতলা: ডার্করুম',
      bg: '#1a222b', border: '#3ec4b6', titleColor: '#99f6e4', subColor: '#cbd5e1', fontSize: 62,
    },
  });

  // Iron Pipe Shortcut beside Old House
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 4.5, 10), darkMetal);
  pipe.position.set(-4.3, 2.25, -14.2);
  scene.add(pipe);

  // 4. MAYA PHARMACY (Closed shutter + Bengali Banner at x = -4.5, z = -30)
  const pharmShutter = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.0, 5.2), shutterMat);
  pharmShutter.position.set(-4.52, 1.5, -30.5);
  scene.add(pharmShutter);
  addSignboard({
    x: -4.38, y: 3.65, z: -30.5, w: 5.4, h: 1.4, rotY: Math.PI / 2,
    opts: {
      title: 'মায়া ফার্মেসি',
      subtitle: 'রাত ১০টার পর জরুরি ওষুধের জন্য বেল বাজান',
      bg: '#0d262b', border: '#2dd4bf', titleColor: '#ccfbf1', subColor: '#fde047', glow: true, fontSize: 80,
    },
  });

  // 5. ELECTRIC CONTROL ROOM (x = -4.5, z = -41.5)
  const ctrlDoor = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.8, 2.5), shutterRust);
  ctrlDoor.position.set(-4.52, 1.4, -41.5);
  scene.add(ctrlDoor);
  addSignboard({
    x: -4.38, y: 3.35, z: -41.5, w: 4.0, h: 1.15, rotY: Math.PI / 2,
    opts: {
      title: 'সাবধান! উচ্চ ভোল্টেজ',
      subtitle: 'মেইন সুইচ ও সিসিটিভি কন্ট্রোল রুম',
      bg: '#2b1c05', border: '#eab308', titleColor: '#fef08a', subColor: '#fca5a5', fontSize: 60,
    },
  });

  // Red Graffiti "১০:৪৪" on right brick wall in alley
  const graffiti = new THREE.Mesh(
    new THREE.PlaneGeometry(3.1, 1.55),
    new THREE.MeshBasicMaterial({ map: createGraffitiTexture('১০:৪৪'), transparent: true })
  );
  graffiti.position.set(4.52, 2.25, -8.5);
  graffiti.rotation.y = -Math.PI / 2;
  scene.add(graffiti);

  // Tangled overhead Old Dhaka electrical wires
  const wireMat = new THREE.LineBasicMaterial({ color: '#0e1116' });
  for (let z = 6; z >= -52; z -= 5.5) {
    for (let strand = 0; strand < 3; strand++) {
      const pts = [];
      const h = 5.4 + strand * 0.48 + (Math.random() - 0.5) * 0.4;
      const sag = 0.65 + Math.random() * 0.55;
      for (let t = 0; t <= 12; t++) {
        const u = t / 12;
        const x = -4.6 + u * 9.2;
        const y = h - Math.sin(u * Math.PI) * sag;
        pts.push(new THREE.Vector3(x, y, z + (Math.random() - 0.5) * 0.35));
      }
      scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), wireMat));
    }
  }

  // Optimized Flickering Streetlamps — only 3 real PointLights for ultra-smooth 60 FPS on Intel UHD & phones!
  const streetLights = [];
  const lampPositions = [
    [-0.9, 2.55, 2.75, '#ffe0a3', 32, 18, true],  // Real light: Tea stall + Ali Chacha bright face fill
    [3.8, 5.2, -7.5, '#ffbb55', 22, 16, false],
    [-3.2, 5.0, -17.0, '#ffd08a', 28, 22, true],  // Real light: Middle alley + food courts + Neela balcony
    [3.6, 5.2, -29.5, '#3ec4b6', 18, 14, false],
    [-3.6, 5.0, -41.5, '#fde047', 18, 14, false],
    [0, 5.0, -52.0, '#ff9c42', 32, 22, true],     // Real light: Climax dead-end + Sohel
  ];
  lampPositions.forEach(([lx, ly, lz, color, intensity, dist, hasRealLight], idx) => {
    // Grounded iron pole for visual realism
    if (idx > 0 && idx < 5) {
      const poleX = lx < 0 ? -4.35 : 4.35;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.085, ly, 6), darkMetal);
      pole.position.set(poleX, ly / 2, lz);
      scene.add(pole);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(lx - poleX) + 0.1, 0.08, 0.08), darkMetal);
      arm.position.set((lx + poleX) / 2, ly + 0.05, lz);
      scene.add(arm);
    }

    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 8, 8),
      new THREE.MeshBasicMaterial({ color })
    );
    bulb.position.set(lx, ly, lz);
    scene.add(bulb);

    if (hasRealLight) {
      const light = new THREE.PointLight(color, intensity, dist, 1.5);
      light.position.set(lx, ly - 0.25, lz);
      scene.add(light);
      streetLights.push({ light, bulb, baseIntensity: intensity, idx });
    }
  });

  // Subtle parked Old Dhaka Rickshaw outside the locked gate for iconic silhouette
  const rickshaw = new THREE.Group();
  const rSeat = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.55, 0.8), new THREE.MeshStandardMaterial({ color: '#7c1d26', roughness: 0.7 }));
  rSeat.position.set(0, 0.9, 0);
  rickshaw.add(rSeat);
  const rHood = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.85, 0.9), new THREE.MeshStandardMaterial({ color: '#14532d', roughness: 0.7 }));
  rHood.position.set(0, 1.45, -0.15);
  rickshaw.add(rHood);
  [-0.65, 0.65].forEach((wx) => {
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.045, 8, 20), darkMetal);
    wheel.rotation.y = Math.PI / 2;
    wheel.position.set(wx, 0.45, 0);
    rickshaw.add(wheel);
  });
  rickshaw.position.set(2.2, 0, -2.2);
  rickshaw.rotation.y = -0.35;
  scene.add(rickshaw);

  // Subtle Old Dhaka wooden street crates & rusted oil drums near warehouse
  [
    [-3.1, 0.42, -47.5, '#1e293b'],
    [-2.5, 0.42, -48.1, '#4a2511'],
    [2.8, 0.42, -46.2, '#334155'],
  ].forEach(([dx, dy, dz, col]) => {
    const drum = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.28, 0.84, 14),
      new THREE.MeshStandardMaterial({ color: col, metalness: 0.6, roughness: 0.55 })
    );
    drum.position.set(dx, dy, dz);
    scene.add(drum);
  });

  // Articulated 3D Animated Characters (NO flat images! Walking, talking, blinking & reacting!)
  const characterRigs = {};

  function addAnimatedCharacter({ id, label, x, y, z, glowColor = '#f5ae48', patrol = null, speed = 1.0 }) {
    const rig = createAnimatedCharacter3D(id);
    rig.root.position.set(x, y, z);
    if (patrol) rig.setPatrol(patrol, speed);
    scene.add(rig.root);
    characterRigs[id] = rig;

    // Auto-load real rigged .glb model from public/models/<id>.glb if present!
    tryLoadRealisticGLB(id, scene, rig);

    // Subtle glowing ring under feet
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.45, 0.54, 32),
      new THREE.MeshBasicMaterial({ color: glowColor, side: THREE.DoubleSide, transparent: true, opacity: 0.72 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.04;
    rig.root.add(ring);

    interactables.push({ id, label, obj: rig.root, rig, ring, pos: new THREE.Vector3(x, y + 1.2, z), radius: 6.2 });
    return rig;
  }

  function addPropHotspot({ id, label, x, y, z, color = '#3ec4b6' }) {
    const marker = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.22, 0),
      new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.2, roughness: 0.2 })
    );
    marker.position.set(x, y, z);
    scene.add(marker);
    interactables.push({ id, label, obj: marker, pos: new THREE.Vector3(x, y, z), radius: 5.0, spin: true });
    return marker;
  }

  // Place Ali Chacha cleanly right beside the tea stall counter so full body is visible with ZERO counter clipping!
  addAnimatedCharacter({ id: 'ali', label: 'আলী চাচার সাথে কথা বলো', x: -1.85, y: 0, z: 2.0, glowColor: '#f5ae48' });
  addPropHotspot({ id: 'radio', label: 'আলী চাচার রেডিও ও ফার্মেসি কোড', x: -2.55, y: 1.55, z: 4.15, color: '#f5ae48' });

  addAnimatedCharacter({
    id: 'jabbar',
    label: 'জব্বার ভাইকে থামাও',
    x: 1.85, y: 0, z: -7.5,
    glowColor: '#fb923c',
    patrol: [{ x: 1.85, z: -5.2 }, { x: 1.85, z: -13.5 }, { x: -0.6, z: -10.5 }],
    speed: 1.05,
  });
  addPropHotspot({ id: 'diary', label: 'সিঁড়ির নিচে পোড়া ডায়েরি দেখো', x: -3.1, y: 0.9, z: -14.2, color: '#f87171' });

  addAnimatedCharacter({
    id: 'neela',
    label: 'দোতলার বারান্দায় নীলার সাথে কথা বলো',
    x: -3.25, y: 4.25, z: -17.0,
    glowColor: '#3ec4b6',
    patrol: [{ x: -3.25, z: -15.4 }, { x: -3.25, z: -18.8 }],
    speed: 0.65,
  });
  addPropHotspot({ id: 'darkroom', label: 'তিনতলার লাল ডার্করুম (ফিল্ম ডেভেলপ)', x: -3.3, y: 1.45, z: -19.2, color: '#ef4444' });

  addPropHotspot({ id: 'pharmacy', label: 'মায়া ফার্মেসি তালা খোলো', x: -3.85, y: 1.5, z: -30.5, color: '#2dd4bf' });
  addPropHotspot({ id: 'control_room', label: 'ব্রেকার সুইচ ও সিসিটিভি ডিভিআর', x: -3.85, y: 1.5, z: -41.5, color: '#eab308' });

  addAnimatedCharacter({
    id: 'sohel',
    label: 'ছায়া মানব (সোহেল)-এর মুখোমুখি হও!',
    x: 0, y: 0, z: -53.2,
    glowColor: '#ef4444',
    patrol: [{ x: -1.6, z: -53.0 }, { x: 1.6, z: -53.0 }],
    speed: 0.72,
  });

  // Dramatic Lightning Flash Light
  const lightningLight = new THREE.AmbientLight('#b8d4ff', 0);
  scene.add(lightningLight);
  let nextLightning = 14;
  let lightningFlash = 0;

  // Glossy Wet Rain Puddles + Animated Expanding Splash Ripples on Road
  const puddleMat = new THREE.MeshStandardMaterial({
    color: '#0e1726',
    roughness: 0.04,
    metalness: 0.88,
    transparent: true,
    opacity: 0.72,
  });
  const rippleRings = [];
  const puddleSpots = [
    [-0.6, 1.4, 1.45, 0.95],
    [1.1, -6.2, 1.8, 1.2],
    [-1.1, -15.2, 1.5, 1.05],
    [0.8, -26.5, 2.0, 1.3],
    [-0.4, -38.8, 1.65, 1.1],
    [0.2, -50.2, 2.1, 1.4],
  ];
  puddleSpots.forEach(([px, pz, sx, sz]) => {
    const p = new THREE.Mesh(new THREE.CircleGeometry(1, 24), puddleMat);
    p.rotation.x = -Math.PI / 2;
    p.scale.set(sx, sz, 1);
    p.position.set(px, 0.015, pz);
    scene.add(p);

    const rip = new THREE.Mesh(
      new THREE.RingGeometry(0.18, 0.22, 24),
      new THREE.MeshBasicMaterial({ color: '#9cc2f5', transparent: true, opacity: 0.35, side: THREE.DoubleSide })
    );
    rip.rotation.x = -Math.PI / 2;
    rip.position.set(px + (Math.random() - 0.5) * 0.6, 0.025, pz + (Math.random() - 0.5) * 0.5);
    scene.add(rip);
    rippleRings.push({ mesh: rip, phase: Math.random() * 2.2 });
  });

  // Zero-GPU-cost translucent headlight sweep beam (replaces heavy SpotLight!)
  const beamGeo = new THREE.PlaneGeometry(5.5, 9.0);
  const beamMat = new THREE.MeshBasicMaterial({ color: '#ffe2ad', transparent: true, opacity: 0.07, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
  const carBeam = new THREE.Mesh(beamGeo, beamMat);
  carBeam.rotation.x = -Math.PI / 2;
  carBeam.position.set(-10, 0.05, 8.5);
  scene.add(carBeam);
  let carSweepX = -10;

  // Optimized Sleek Cinematic Rain Streak System (320 streaks = crisp & ultra-fast!)
  const rainCount = 320;
  const rainGeo = new THREE.BufferGeometry();
  const rainPos = new Float32Array(rainCount * 6);
  const rainVel = new Float32Array(rainCount);
  for (let i = 0; i < rainCount; i++) {
    const x = (Math.random() - 0.5) * 14;
    const y = Math.random() * 14;
    const z = 10 - Math.random() * 70;
    const len = 0.42 + Math.random() * 0.25;
    rainPos[i * 6 + 0] = x;
    rainPos[i * 6 + 1] = y;
    rainPos[i * 6 + 2] = z;
    rainPos[i * 6 + 3] = x + 0.04;
    rainPos[i * 6 + 4] = y + len;
    rainPos[i * 6 + 5] = z;
    rainVel[i] = 18 + Math.random() * 6;
  }
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rainMat = new THREE.LineBasicMaterial({ color: '#a8cdf7', transparent: true, opacity: 0.36 });
  const rain = new THREE.LineSegments(rainGeo, rainMat);
  scene.add(rain);

  // Soft radial smoke texture for realistic kettle steam (no square pixels!)
  const smokeCanvas = document.createElement('canvas');
  smokeCanvas.width = 64;
  smokeCanvas.height = 64;
  const sctx = smokeCanvas.getContext('2d');
  const sgrad = sctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  sgrad.addColorStop(0, 'rgba(241, 245, 249, 0.55)');
  sgrad.addColorStop(0.5, 'rgba(226, 232, 240, 0.22)');
  sgrad.addColorStop(1, 'rgba(226, 232, 240, 0)');
  sctx.fillStyle = sgrad;
  sctx.fillRect(0, 0, 64, 64);
  const smokeTex = new THREE.CanvasTexture(smokeCanvas);

  // Steam rising from Ali's Tea Kettle
  const steamCount = 34;
  const steamGeo = new THREE.BufferGeometry();
  const steamPos = new Float32Array(steamCount * 3);
  for (let i = 0; i < steamCount; i++) {
    steamPos[i * 3] = -2.75 + (Math.random() - 0.5) * 0.35;
    steamPos[i * 3 + 1] = 1.4 + Math.random() * 1.4;
    steamPos[i * 3 + 2] = 2.1 + (Math.random() - 0.5) * 0.35;
  }
  steamGeo.setAttribute('position', new THREE.BufferAttribute(steamPos, 3));
  const steam = new THREE.Points(steamGeo, new THREE.PointsMaterial({ map: smokeTex, size: 0.42, transparent: true, opacity: 0.42, depthWrite: false }));
  scene.add(steam);

  // First-person controls (WASD + drag-look + mobile buttons)
  const keys = {};
  const mobileMove = { forward: false, backward: false, left: false, right: false };
  let yaw = 0.78;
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

  const onKeyDown = (e) => { keys[e.code] = true; };
  const onKeyUp = (e) => { keys[e.code] = false; };
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  canvas.addEventListener('pointerdown', (e) => {
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
  });
  window.addEventListener('pointerup', () => { dragging = false; });
  window.addEventListener('pointermove', (e) => {
    if (!dragging || activeUI) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    yaw -= dx * 0.0052;
    pitch = Math.max(-0.55, Math.min(0.65, pitch - dy * 0.0045));
  });

  // Raycast click on 3D characters directly
  const raycaster = new THREE.Raycaster();
  canvas.addEventListener('dblclick', (e) => {
    if (activeUI) return;
    const mouse = new THREE.Vector2((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
    raycaster.setFromCamera(mouse, camera);
    for (const item of interactables) {
      if (raycaster.intersectObject(item.obj, true).length > 0) {
        onInteract?.(item.id);
        return;
      }
    }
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
    if (paused) return; // Zero GPU burn while on Title/Ending screens!
    const t = clock.elapsedTime;
    frameCount++;
    fpsTimer += dt;
    if (fpsTimer >= 1.0) {
      currentFps = Math.round(frameCount / fpsTimer);
      frameCount = 0;
      fpsTimer = 0;
    }

    // Movement
    if (!activeUI) {
      const speed = 6.2;
      forward.set(-Math.sin(yaw), 0, -Math.cos(yaw));
      right.set(Math.cos(yaw), 0, -Math.sin(yaw));
      if (keys['KeyW'] || keys['ArrowUp'] || mobileMove.forward) camera.position.addScaledVector(forward, speed * dt);
      if (keys['KeyS'] || keys['ArrowDown'] || mobileMove.backward) camera.position.addScaledVector(forward, -speed * dt);
      if (keys['KeyA'] || keys['ArrowLeft'] || mobileMove.left) camera.position.addScaledVector(right, -speed * dt);
      if (keys['KeyD'] || keys['ArrowRight'] || mobileMove.right) camera.position.addScaledVector(right, speed * dt);
    }

    // Clamp to EXPANDED walkable Lane 400 -> Chawkbazar -> Buriganga Ghat!
    camera.position.x = Math.max(-2.6, Math.min(3.1, camera.position.x));
    camera.position.z = Math.max(-80.0, Math.min(7.8, camera.position.z));
    camera.position.y = 1.72 + Math.sin(t * 2.1) * 0.015;
    // Gentle river boat bobbing!
    boat.position.y = 0.06 + Math.sin(t * 1.6) * 0.07;
    boat.rotation.z = Math.sin(t * 1.1) * 0.03;

    // Cinematic gentle camera tilt up while a character speaks so they frame nicely ABOVE the dialogue box!
    const speakingRig = Object.values(characterRigs).find((r) => r.speaking);
    if (speakingRig) {
      const lookPos = speakingRig.root.position;
      const dx = lookPos.x - camera.position.x;
      const dz = lookPos.z - camera.position.z;
      const desiredYaw = Math.atan2(-dx, -dz);
      let dYaw = desiredYaw - yaw;
      while (dYaw > Math.PI) dYaw -= Math.PI * 2;
      while (dYaw < -Math.PI) dYaw += Math.PI * 2;
      yaw += dYaw * Math.min(1, dt * 3.5);
      const targetPitch = Math.atan2(lookPos.y + 1.1 - camera.position.y, Math.hypot(dx, dz)) - 0.14;
      pitch += (targetPitch - pitch) * Math.min(1, dt * 3.5);
    }

    euler.set(pitch, yaw, 0, 'YXZ');
    camera.quaternion.setFromEuler(euler);

    // Rain streaks falling smoothly
    const rArr = rainGeo.attributes.position.array;
    for (let i = 0; i < rainCount; i++) {
      const dy = rainVel[i] * dt;
      rArr[i * 6 + 1] -= dy;
      rArr[i * 6 + 4] -= dy;
      if (rArr[i * 6 + 4] < 0) {
        const yReset = 13.5 + Math.random() * 2;
        const len = 0.42;
        rArr[i * 6 + 1] = yReset;
        rArr[i * 6 + 4] = yReset + len;
      }
    }
    rainGeo.attributes.position.needsUpdate = true;

    // Kettle steam rising
    const sArr = steamGeo.attributes.position.array;
    for (let i = 0; i < steamCount; i++) {
      sArr[i * 3 + 1] += 0.65 * dt;
      if (sArr[i * 3 + 1] > 3.1) sArr[i * 3 + 1] = 1.38;
    }
    steamGeo.attributes.position.needsUpdate = true;

    // Streetlight flicker
    streetLights.forEach((sl) => {
      if (lightsOff) {
        sl.light.intensity = 0;
        sl.bulb.visible = false;
      } else {
        sl.bulb.visible = true;
        const flick = sl.idx === 1 || sl.idx === 5 ? (Math.sin(t * 17 + sl.idx) > 0.86 ? 0.35 : 1) : 0.94 + Math.sin(t * 3 + sl.idx) * 0.06;
        sl.light.intensity = sl.baseIntensity * flick;
      }
    });

    // Ambient distant lightning flash
    nextLightning -= dt;
    if (nextLightning <= 0) {
      lightningFlash = 1.8;
      nextLightning = 18 + Math.random() * 14;
    }
    if (lightningFlash > 0) {
      lightningFlash = Math.max(0, lightningFlash - dt * 5.2);
      lightningLight.intensity = lightningFlash;
    }

    // Passing vehicle headlight sweep beyond locked entrance gate (zero-cost additive beam!)
    carSweepX += dt * 3.8;
    if (carSweepX > 14) carSweepX = -14;
    carBeam.position.x = carSweepX;
    carBeam.material.opacity = Math.abs(carSweepX) < 6 ? 0.08 : 0;

    // Animated rain splash ripples on wet puddles
    rippleRings.forEach((rr) => {
      rr.phase = (rr.phase + dt * 1.45) % 1.0;
      rr.mesh.scale.setScalar(0.35 + rr.phase * 2.1);
      rr.mesh.material.opacity = (1 - rr.phase) * 0.42;
    });

    // Live audio-driven lip-sync amplitude from real Bengali MP3 voice!
    const liveAmp = soundEngine.getVoiceAmplitude();

    // Update articulated 3D characters (walk cycles, talking gestures, blinking, lip-sync!)
    let closest = null;
    let bestDist = Infinity;
    interactables.forEach((it) => {
      if (it.rig) {
        it.rig.talkIntensity = it.rig.speaking ? liveAmp : 0;
        it.rig.update(dt, t, camera.position);
        it.pos.set(it.rig.root.position.x, it.rig.root.position.y + 1.2, it.rig.root.position.z);
      }
      if (it.ring) it.ring.scale.setScalar(0.95 + Math.sin(t * 3.5) * 0.08);
      if (it.spin) {
        it.obj.rotation.y += dt * 1.4;
        it.obj.position.y = it.pos.y + Math.sin(t * 2.8) * 0.08;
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
    setLightsOff(off) {
      lightsOff = off;
    },
    setUIBlocked(blocked) {
      activeUI = blocked;
    },
    setPaused(flag) {
      paused = flag;
    },
    cycleQuality() {
      qualityMode = qualityMode === 'smooth' ? 'balanced' : qualityMode === 'balanced' ? 'high' : 'smooth';
      renderer.setPixelRatio(getPixelRatioForMode(qualityMode));
      renderer.setSize(window.innerWidth, window.innerHeight);
      return qualityMode;
    },
    getQualityInfo() {
      return { mode: qualityMode, fps: currentFps };
    },
    setMobileMove(dir, active) {
      if (dir in mobileMove) mobileMove[dir] = active;
    },
    setCharacterSpeaking(charId, flag) {
      Object.entries(characterRigs).forEach(([k, rig]) => {
        rig.setSpeaking(k === charId ? flag : false);
      });
    },
    triggerCharacterReaction(charId, reaction, duration = 2.4) {
      characterRigs[charId]?.setReaction(reaction, duration);
    },
    getNearestInteractable() {
      return currentHover;
    },
    triggerNearest() {
      if (currentHover) onInteract?.(currentHover.id);
    },
  };
}
