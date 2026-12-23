import * as THREE from 'three';
import { createRickshawArtTexture } from './bengaliTextures.js';

// === HIGH-DETAIL 3D BANGLADESHI VEHICLES + ZERO-COLLISION 4-LANE TRAFFIC AI + RIDEABLE RICKSHAW ===

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function makeAlloyWheelTex() {
  const c = makeCanvas(128, 128);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#111317';
  ctx.beginPath();
  ctx.arc(64, 64, 63, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#272b33';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(64, 64, 52, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#94a3b8';
  ctx.beginPath();
  ctx.arc(64, 64, 38, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(64, 64, 31, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 6;
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    ctx.beginPath();
    ctx.moveTo(64, 64);
    ctx.lineTo(64 + Math.cos(a) * 35, 64 + Math.sin(a) * 35);
    ctx.stroke();
  }
  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.arc(64, 64, 9, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSpokeWheelTex() {
  const c = makeCanvas(128, 128);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 128, 128);

  // Outer rubber bicycle tire + chrome rim
  ctx.strokeStyle = '#14171c';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(64, 64, 58, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(64, 64, 51, 0, Math.PI * 2);
  ctx.stroke();

  // Wire spokes
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.78)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8;
    ctx.beginPath();
    ctx.moveTo(64, 64);
    ctx.lineTo(64 + Math.cos(a) * 50, 64 + Math.sin(a) * 50);
    ctx.stroke();
  }

  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.arc(64, 64, 7, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeHeadlightBeamTex() {
  const c = makeCanvas(128, 256);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 18, 6, 64, 128, 130);
  g.addColorStop(0, 'rgba(254, 243, 199, 0.52)');
  g.addColorStop(0.45, 'rgba(253, 224, 71, 0.22)');
  g.addColorStop(1, 'rgba(253, 224, 71, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(42, 8);
  ctx.lineTo(86, 8);
  ctx.lineTo(126, 250);
  ctx.lineTo(2, 250);
  ctx.closePath();
  ctx.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makePlateTex(text = 'ঢাকা মেট্রো-গ ১২-৪৪০০', bg = '#f8fafc', fg = '#0f172a') {
  const c = makeCanvas(256, 72);
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 72);
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 5;
  ctx.strokeRect(3, 3, 250, 66);
  ctx.fillStyle = fg;
  ctx.font = '700 22px "Hind Siliguri", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 37);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeBusSideTex() {
  const c = makeCanvas(1024, 340);
  const ctx = c.getContext('2d');
  // Classic Dhaka City Bus two-tone teal + cream + maroon livery
  ctx.fillStyle = '#0f5156';
  ctx.fillRect(0, 0, 1024, 340);
  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(0, 42, 1024, 138);
  ctx.fillStyle = '#9f1239';
  ctx.fillRect(0, 180, 1024, 48);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 228, 1024, 10);

  // Illuminated warm passenger windows with silhouettes
  for (let i = 0; i < 7; i++) {
    const wx = 44 + i * 134;
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(wx - 4, 54, 110, 106);
    const wg = ctx.createLinearGradient(wx, 58, wx, 156);
    wg.addColorStop(0, '#fef08a');
    wg.addColorStop(1, '#f59e0b');
    ctx.fillStyle = wg;
    ctx.fillRect(wx, 58, 102, 96);
    // Seated passenger silhouette
    if (i % 2 === 0 || i === 3) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
      ctx.beginPath();
      ctx.arc(wx + 52, 104, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(wx + 32, 120, 40, 34);
    }
  }

  // Bengali Route Banner along side
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 32px "Hind Siliguri", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('সদরঘাট এক্সপ্রেস • মিরপুর - গুলিস্তান - চকবাজার - সদরঘাট', 512, 206);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeBusRouteBoardTex() {
  const c = makeCanvas(512, 96);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#090d14';
  ctx.fillRect(0, 0, 512, 96);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 504, 88);
  ctx.fillStyle = '#fde047';
  ctx.shadowColor = '#f59e0b';
  ctx.shadowBlur = 10;
  ctx.font = '700 40px "Hind Siliguri", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('৪০০ গলি • চকবাজার • সদরঘাট', 256, 50);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeCngGrillTex() {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 14;
  ctx.strokeRect(6, 6, 244, 244);
  ctx.strokeStyle = 'rgba(203, 213, 225, 0.72)';
  ctx.lineWidth = 3;
  for (let i = -256; i < 512; i += 28) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 256, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(i + 256, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makePoliceSideTex() {
  const c = makeCanvas(512, 160);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1e3a8a';
  ctx.fillRect(0, 0, 512, 160);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 52, 512, 54);
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(0, 106, 512, 10);
  ctx.fillStyle = '#1e3a8a';
  ctx.font = '700 34px "Hind Siliguri", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('পুলিশ • ঢাকা মেট্রোপলিটন', 256, 80);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createDhakaTrafficSystem(scene, { onHorn }) {
  const alloyTex = makeAlloyWheelTex();
  const spokeTex = makeSpokeWheelTex();
  const beamTex = makeHeadlightBeamTex();
  const busSideTex = makeBusSideTex();
  const busBoardTex = makeBusRouteBoardTex();
  const cngGrillTex = makeCngGrillTex();
  const policeTex = makePoliceSideTex();
  const rickshawArtTex = createRickshawArtTexture();

  const rubberMat = new THREE.MeshStandardMaterial({ color: '#121418', roughness: 0.85 });
  const alloyCapMat = new THREE.MeshStandardMaterial({ map: alloyTex, roughness: 0.35, metalness: 0.65 });
  const spokeSideMat = new THREE.MeshBasicMaterial({ map: spokeTex, transparent: true, side: THREE.DoubleSide });
  const chromeMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.22, metalness: 0.85 });
  const darkGlassMat = new THREE.MeshStandardMaterial({ color: '#0f1d2e', roughness: 0.14, metalness: 0.78 });
  const clearGlassMat = new THREE.MeshStandardMaterial({ color: '#93c5fd', roughness: 0.15, metalness: 0.35, transparent: true, opacity: 0.46 });
  const headlampMat = new THREE.MeshBasicMaterial({ color: '#fef9c3' });
  const amberMat = new THREE.MeshBasicMaterial({ color: '#f59e0b' });
  const beamMat = new THREE.MeshBasicMaterial({
    map: beamTex,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  function makeWheel(radius, width, spoked = false) {
    const wg = new THREE.Group();
    if (spoked) {
      const disc = new THREE.Mesh(new THREE.CircleGeometry(radius, 20), spokeSideMat);
      disc.rotation.y = Math.PI / 2;
      wg.add(disc);
      const tireRing = new THREE.Mesh(new THREE.TorusGeometry(radius - 0.025, 0.032, 8, 22), rubberMat);
      tireRing.rotation.y = Math.PI / 2;
      wg.add(tireRing);
    } else {
      const cyl = new THREE.Mesh(
        new THREE.CylinderGeometry(radius, radius, width, 18),
        [rubberMat, alloyCapMat, alloyCapMat]
      );
      cyl.rotation.z = Math.PI / 2;
      wg.add(cyl);
    }
    return wg;
  }

  function addGroundBeam(g, width, length, zFront) {
    const beam = new THREE.Mesh(new THREE.PlaneGeometry(width, length), beamMat);
    beam.rotation.x = -Math.PI / 2;
    beam.position.set(0, 0.035, zFront + length * 0.48);
    g.add(beam);
  }

  function buildVehicleMesh(type) {
    const g = new THREE.Group();
    const wheels = [];
    const brakeMats = [];
    let pedaler = null;
    let policeLights = null;
    let halfLen = 2.0;
    let halfWidth = 0.9;
    let wheelRadius = 0.36;

    const makeBrakeMat = () => {
      const m = new THREE.MeshBasicMaterial({ color: '#b91c1c' });
      brakeMats.push(m);
      return m;
    };

    if (type === 'rickshaw') {
      halfLen = 1.48;
      halfWidth = 0.7;
      wheelRadius = 0.41;

      // Rear passenger carriage & footboard
      const floor = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.1, 1.15), new THREE.MeshStandardMaterial({ color: '#451a03' }));
      floor.position.set(0, 0.46, -0.45);
      g.add(floor);

      // Colorful decorated rear art panel
      const backArt = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.86, 0.1), new THREE.MeshBasicMaterial({ map: rickshawArtTex }));
      backArt.position.set(0, 0.98, -1.02);
      g.add(backArt);

      // Side panels & maroon passenger seat cushion
      const seatMat = new THREE.MeshStandardMaterial({ color: '#7f1d1d', roughness: 0.55 });
      const seat = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.24, 0.62), seatMat);
      seat.position.set(0, 0.68, -0.62);
      g.add(seat);
      const backrest = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.52, 0.14), seatMat);
      backrest.position.set(0, 1.02, -0.9);
      g.add(backrest);

      // Iconic curved red-and-gold Dhaka Rickshaw Folding Hood
      const hoodMat = new THREE.MeshStandardMaterial({ color: '#b91c1c', roughness: 0.6 });
      const goldTrimMat = new THREE.MeshBasicMaterial({ color: '#facc15' });
      const hoodTop = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 1.2, 12, 1, false, 0, Math.PI), hoodMat);
      hoodTop.rotation.z = Math.PI / 2;
      hoodTop.scale.set(1, 1, 0.95);
      hoodTop.position.set(0, 1.48, -0.56);
      g.add(hoodTop);
      const fringe = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.09, 0.06), goldTrimMat);
      fringe.position.set(0, 1.56, -0.02);
      g.add(fringe);

      // Rear wheels + curved fenders
      [-0.64, 0.64].forEach((wx) => {
        const w = makeWheel(wheelRadius, 0.06, true);
        w.position.set(wx, wheelRadius, -0.56);
        g.add(w);
        wheels.push(w);
        const fender = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.035, 6, 14, Math.PI), goldTrimMat);
        fender.rotation.y = Math.PI / 2;
        fender.position.set(wx, wheelRadius, -0.56);
        g.add(fender);
      });

      // Front cycle frame, fork, front wheel & handlebars
      const fw = makeWheel(0.39, 0.06, true);
      fw.position.set(0, 0.39, 1.02);
      g.add(fw);
      wheels.push(fw);

      const frameBar = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 1.55, 6), chromeMat);
      frameBar.rotation.x = Math.PI / 2.3;
      frameBar.position.set(0, 0.62, 0.25);
      g.add(frameBar);

      const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.85, 6), chromeMat);
      fork.rotation.x = -0.22;
      fork.position.set(0, 0.78, 0.94);
      g.add(fork);

      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.68, 6), chromeMat);
      handle.rotation.z = Math.PI / 2;
      handle.position.set(0, 1.16, 0.82);
      g.add(handle);

      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), headlampMat);
      lamp.position.set(0, 1.05, 0.96);
      g.add(lamp);
      addGroundBeam(g, 1.5, 3.6, 1.1);

      const refl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 0.04), makeBrakeMat());
      refl.position.set(0, 0.52, -1.08);
      g.add(refl);

      // Animated 3D Bangladeshi Rickshaw Puller (Lungi + Shirt + Red Gamcha!)
      const puller = new THREE.Group();
      puller.position.set(0, 0, 0.35);
      const skin = new THREE.MeshStandardMaterial({ color: '#7c4d32', roughness: 0.6 });
      const shirt = new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.75 });
      const lungi = new THREE.MeshStandardMaterial({ color: '#1e3a5f', roughness: 0.8 });
      const gamcha = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.7 });

      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.54, 8), shirt);
      torso.position.set(0, 1.24, 0);
      torso.rotation.x = 0.22;
      puller.add(torso);

      const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.038, 6, 12), gamcha);
      scarf.rotation.x = Math.PI / 2;
      scarf.position.set(0, 1.48, 0.05);
      puller.add(scarf);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.125, 10, 10), skin);
      head.position.set(0, 1.63, 0.08);
      puller.add(head);
      const hair = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), new THREE.MeshStandardMaterial({ color: '#111318' }));
      hair.position.copy(head.position);
      puller.add(hair);

      // Arms reaching handlebars
      [-0.19, 0.19].forEach((ax) => {
        const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.034, 0.52, 6), skin);
        arm.position.set(ax, 1.28, 0.25);
        arm.rotation.x = Math.PI / 2.4;
        puller.add(arm);
      });

      const hipWrap = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.18, 0.34, 8), lungi);
      hipWrap.position.set(0, 0.92, -0.04);
      puller.add(hipWrap);

      const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.038, 0.52, 6), skin);
      const legR = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.038, 0.52, 6), skin);
      legL.position.set(-0.1, 0.62, 0.04);
      legR.position.set(0.1, 0.62, -0.04);
      puller.add(legL, legR);
      g.add(puller);
      pedaler = { legL, legR, torso };
    } else if (type === 'cng') {
      // === ICONIC GREEN DHAKA CNG AUTO-RICKSHAW WITH WIRE-MESH SECURITY CAGE ===
      halfLen = 1.52;
      halfWidth = 0.76;
      wheelRadius = 0.28;

      const greenMat = new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.42, metalness: 0.18 });
      const hoodCanvasMat = new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.68 });
      const grillMat = new THREE.MeshBasicMaterial({ map: cngGrillTex, transparent: true, side: THREE.DoubleSide });

      // Lower rear & cabin tub
      const rearTub = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.68, 1.68), greenMat);
      rearTub.position.set(0, 0.56, -0.36);
      g.add(rearTub);

      // Tapered curved front nose cowl
      const nose = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.54, 0.72, 10), greenMat);
      nose.position.set(0, 0.56, 0.76);
      g.add(nose);

      // Sloped front glass windshield
      const shield = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.66, 0.06), clearGlassMat);
      shield.position.set(0, 1.18, 0.58);
      shield.rotation.x = -0.26;
      g.add(shield);

      // Yellow curved canvas roof + rear hood
      const roof = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.14, 1.92), hoodCanvasMat);
      roof.position.set(0, 1.62, -0.22);
      g.add(roof);
      const backWall = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.76, 0.12), greenMat);
      backWall.position.set(0, 1.24, -1.14);
      g.add(backWall);

      // Dhaka signature wire-mesh side cage doors ("খাঁচা")!
      [-0.68, 0.68].forEach((sx) => {
        const cage = new THREE.Mesh(new THREE.PlaneGeometry(1.58, 0.74), grillMat);
        cage.rotation.y = Math.PI / 2;
        cage.position.set(sx, 1.24, -0.24);
        g.add(cage);
      });

      // Driver & passenger bench inside
      const driver = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.58, 8), new THREE.MeshStandardMaterial({ color: '#1e293b' }));
      driver.position.set(0, 1.05, 0.18);
      g.add(driver);
      const dHead = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), new THREE.MeshStandardMaterial({ color: '#7c4d32' }));
      dHead.position.set(0, 1.42, 0.18);
      g.add(dHead);

      // 1 Front wheel + green mudguard, 2 Rear wheels
      const fw = makeWheel(wheelRadius, 0.16);
      fw.position.set(0, wheelRadius, 1.08);
      g.add(fw);
      wheels.push(fw);
      const mud = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.48), greenMat);
      mud.position.set(0, 0.56, 1.08);
      g.add(mud);

      [-0.62, 0.62].forEach((wx) => {
        const rw = makeWheel(wheelRadius, 0.18);
        rw.position.set(wx, wheelRadius, -0.78);
        g.add(rw);
        wheels.push(rw);
      });

      // Single round central CNG headlight + twin amber blinkers
      const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 12), headlampMat);
      hl.rotation.x = Math.PI / 2;
      hl.position.set(0, 0.64, 1.13);
      g.add(hl);
      [-0.44, 0.44].forEach((ix) => {
        const ind = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), amberMat);
        ind.position.set(ix, 0.66, 0.92);
        g.add(ind);
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.06), makeBrakeMat());
        tl.position.set(ix, 0.68, -1.21);
        g.add(tl);
      });
      const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.16), new THREE.MeshBasicMaterial({ map: makePlateTex('ঢাকা মেট্রো-থ ১১-৪০০', '#22c55e', '#052e16') }));
      plate.rotation.y = Math.PI;
      plate.position.set(0, 0.5, -1.22);
      g.add(plate);

      addGroundBeam(g, 1.8, 4.5, 1.18);
    } else if (type === 'bus') {
      // === DHAKA LOCAL CITY BUS ("সদরঘাট এক্সপ্রেস") ===
      halfLen = 3.95;
      halfWidth = 1.22;
      wheelRadius = 0.52;

      const tealBodyMat = new THREE.MeshStandardMaterial({ color: '#0f5156', roughness: 0.48, metalness: 0.2 });
      const sideMat = new THREE.MeshStandardMaterial({ map: busSideTex, roughness: 0.42 });

      // Main multi-material bus body (textured sides, painted front/back/roof)
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(2.38, 2.35, 7.6),
        [sideMat, sideMat, new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.7 }), rubberMat, tealBodyMat, tealBodyMat]
      );
      body.position.set(0, 1.62, 0);
      g.add(body);

      // Large front panoramic glass windshield + illuminated Bengali LED route board!
      const windshield = new THREE.Mesh(new THREE.PlaneGeometry(2.14, 1.05), darkGlassMat);
      windshield.position.set(0, 1.92, 3.82);
      g.add(windshield);

      const routeBoard = new THREE.Mesh(new THREE.PlaneGeometry(1.96, 0.36), new THREE.MeshBasicMaterial({ map: busBoardTex }));
      routeBoard.position.set(0, 2.58, 3.83);
      g.add(routeBoard);

      // Chrome front grille, heavy steel bumper & license plate
      const grille = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.38, 0.08), chromeMat);
      grille.position.set(0, 0.96, 3.82);
      g.add(grille);
      const bumperF = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.26, 0.18), chromeMat);
      bumperF.position.set(0, 0.56, 3.84);
      g.add(bumperF);
      const bumperR = bumperF.clone();
      bumperR.position.z = -3.84;
      g.add(bumperR);

      const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.2), new THREE.MeshBasicMaterial({ map: makePlateTex('ঢাকা মেট্রো-ব ১৫-৭৮৪২') }));
      plate.position.set(0, 0.56, 3.94);
      g.add(plate);

      // Roof AC / luggage carrier rails
      const roofUnit = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.22, 3.4), new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.6 }));
      roofUnit.position.set(0, 2.9, -0.3);
      g.add(roofUnit);

      // Side wing mirrors
      [-1.28, 1.28].forEach((mx) => {
        const mir = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 0.1), darkGlassMat);
        mir.position.set(mx, 1.95, 3.65);
        g.add(mir);
      });

      // 6 Heavy Bus Wheels (front + dual rear axles)
      [2.45, -1.85, -2.95].forEach((wz) => {
        [-1.16, 1.16].forEach((wx) => {
          const w = makeWheel(wheelRadius, 0.32);
          w.position.set(wx, wheelRadius, wz);
          g.add(w);
          wheels.push(w);
        });
      });

      // Dual bright headlights + 4 rear brake lights
      [-0.86, 0.86].forEach((lx) => {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.08), headlampMat);
        hl.position.set(lx, 0.96, 3.83);
        g.add(hl);
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.26, 0.08), makeBrakeMat());
        tl.position.set(lx, 1.05, -3.83);
        g.add(tl);
      });
      addGroundBeam(g, 3.0, 6.8, 3.9);
    } else if (type === 'suv' || type === 'sedan' || type === 'police') {
      const isSuv = type === 'suv';
      const isPolice = type === 'police';
      halfLen = isSuv || isPolice ? 2.38 : 2.22;
      halfWidth = 0.98;
      wheelRadius = isSuv || isPolice ? 0.39 : 0.33;

      const bodyColor = isPolice ? '#1e3a8a' : isSuv ? '#11151c' : '#cbd5e1';
      const paintMat = new THREE.MeshStandardMaterial({
        color: bodyColor,
        roughness: isSuv ? 0.24 : 0.28,
        metalness: isPolice ? 0.35 : 0.68,
      });

      // Lower sculpted chassis + bumpers
      const lowerH = isSuv || isPolice ? 0.64 : 0.52;
      const lower = new THREE.Mesh(
        new THREE.BoxGeometry(1.88, lowerH, halfLen * 1.92),
        isPolice ? [new THREE.MeshStandardMaterial({ map: policeTex }), new THREE.MeshStandardMaterial({ map: policeTex }), paintMat, rubberMat, paintMat, paintMat] : paintMat
      );
      lower.position.set(0, wheelRadius + lowerH * 0.38, 0);
      g.add(lower);

      // Upper cabin greenhouse (tapered look with dark glass windows + painted roof!)
      const cabLen = isPolice ? 1.85 : isSuv ? 2.75 : 2.15;
      const cabZ = isPolice ? 0.35 : isSuv ? -0.35 : -0.15;
      const cabH = isSuv || isPolice ? 0.64 : 0.52;
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.66, cabH, cabLen), darkGlassMat);
      cabin.position.set(0, lower.position.y + lowerH * 0.5 + cabH * 0.46, cabZ);
      g.add(cabin);

      const roofCap = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.08, cabLen - 0.24), isPolice ? new THREE.MeshStandardMaterial({ color: '#f8fafc' }) : paintMat);
      roofCap.position.set(0, cabin.position.y + cabH * 0.5, cabZ);
      g.add(roofCap);

      // Police open pickup bed & flashing red/blue roof lightbar!
      if (isPolice) {
        const bedRailL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.32, 1.65), chromeMat);
        bedRailL.position.set(-0.84, lower.position.y + 0.45, -1.35);
        const bedRailR = bedRailL.clone();
        bedRailR.position.x = 0.84;
        g.add(bedRailL, bedRailR);

        const barRed = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 0.22), new THREE.MeshBasicMaterial({ color: '#ef4444' }));
        barRed.position.set(-0.3, roofCap.position.y + 0.12, cabZ);
        const barBlue = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 0.22), new THREE.MeshBasicMaterial({ color: '#3b82f6' }));
        barBlue.position.set(0.3, roofCap.position.y + 0.12, cabZ);
        g.add(barRed, barBlue);
        policeLights = { barRed, barBlue };
      }

      // SUV rear spare tire mount + roof rails
      if (isSuv) {
        const spare = makeWheel(0.36, 0.22);
        spare.rotation.y = Math.PI / 2;
        spare.position.set(0, 1.02, -halfLen * 0.98);
        g.add(spare);
        [-0.72, 0.72].forEach((rx) => {
          const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.07, 2.3), chromeMat);
          rail.position.set(rx, roofCap.position.y + 0.07, cabZ);
          g.add(rail);
        });
      }

      // Chrome front grille, side mirrors & Bengali license plates
      const grille = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.26, 0.06), chromeMat);
      grille.position.set(0, lower.position.y + 0.06, halfLen * 0.97);
      g.add(grille);

      const plateText = isPolice ? 'পুলিশ ১১-০৪০০' : isSuv ? 'ঢাকা মেট্রো-ঘ ১৮-৯৯০১' : 'ঢাকা মেট্রো-গ ৩২-৪৫১২';
      const pFront = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.15), new THREE.MeshBasicMaterial({ map: makePlateTex(plateText) }));
      pFront.position.set(0, lower.position.y - 0.15, halfLen * 0.98);
      g.add(pFront);
      const pBack = pFront.clone();
      pBack.rotation.y = Math.PI;
      pBack.position.z = -halfLen * 0.98;
      g.add(pBack);

      [-0.96, 0.96].forEach((mx) => {
        const mir = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.11, 0.16), paintMat);
        mir.position.set(mx, cabin.position.y - 0.12, cabZ + cabLen * 0.38);
        g.add(mir);
      });

      // 4 Alloy Wheels
      [halfLen * 0.62, -halfLen * 0.62].forEach((wz) => {
        [-0.92, 0.92].forEach((wx) => {
          const w = makeWheel(wheelRadius, 0.24);
          w.position.set(wx, wheelRadius, wz);
          g.add(w);
          wheels.push(w);
        });
      });

      // Twin LED Headlights & Taillights
      [-0.68, 0.68].forEach((lx) => {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.15, 0.07), headlampMat);
        hl.position.set(lx, lower.position.y + 0.1, halfLen * 0.97);
        g.add(hl);
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.07), makeBrakeMat());
        tl.position.set(lx, lower.position.y + 0.12, -halfLen * 0.97);
        g.add(tl);
      });
      addGroundBeam(g, 2.4, 5.8, halfLen);
    } else {
      // === DHAKA MOTORBIKE WITH HELMETED RIDER ===
      halfLen = 1.05;
      halfWidth = 0.44;
      wheelRadius = 0.33;

      const bikeRed = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.32, metalness: 0.55 });
      const darkFrame = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.5, metalness: 0.6 });

      [0.68, -0.66].forEach((wz) => {
        const w = makeWheel(wheelRadius, 0.12);
        w.position.set(0, wheelRadius, wz);
        g.add(w);
        wheels.push(w);
      });

      const engine = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.34, 0.52), darkFrame);
      engine.position.set(0, 0.48, 0.05);
      g.add(engine);

      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.56, 10), bikeRed);
      tank.rotation.x = Math.PI / 2.2;
      tank.position.set(0, 0.78, 0.22);
      g.add(tank);

      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.14, 0.68), rubberMat);
      seat.position.set(0, 0.72, -0.32);
      g.add(seat);

      const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.86, 8), chromeMat);
      exhaust.rotation.x = Math.PI / 2.15;
      exhaust.position.set(0.19, 0.36, -0.35);
      g.add(exhaust);

      const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.76, 6), chromeMat);
      fork.rotation.x = -0.26;
      fork.position.set(0, 0.68, 0.58);
      g.add(fork);

      const bars = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.64, 6), chromeMat);
      bars.rotation.z = Math.PI / 2;
      bars.position.set(0, 1.02, 0.46);
      g.add(bars);

      const hl = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), headlampMat);
      hl.position.set(0, 0.9, 0.68);
      g.add(hl);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.05), makeBrakeMat());
      tl.position.set(0, 0.74, -0.74);
      g.add(tl);
      addGroundBeam(g, 1.4, 4.2, 0.85);

      // Helmeted Rider
      const jacket = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.45 });
      const rTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.56, 8), jacket);
      rTorso.position.set(0, 1.12, -0.08);
      rTorso.rotation.x = 0.28;
      g.add(rTorso);
      const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.145, 12, 10), new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.2 }));
      helmet.position.set(0, 1.48, 0.04);
      g.add(helmet);
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.09, 0.08), darkGlassMat);
      visor.position.set(0, 1.48, 0.15);
      g.add(visor);
    }

    return { group: g, wheels, brakeMats, pedaler, policeLights, halfLen, halfWidth, wheelRadius };
  }

  // === 4 STRICT NON-OVERLAPPING BANGLADESHI LEFT-HAND TRAFFIC LANES ===
  // Left carriageway (dir = -1, forward toward Chawkbazar): L1 (outer slow x=-4.95), L2 (inner fast x=-2.05)
  // Right carriageway (dir = +1, oncoming toward Tea Stall): R1 (inner fast x=+2.05), R2 (outer heavy x=+5.15)
  const Z_MIN = -114;
  const Z_MAX = 18;
  const SPAN = Z_MAX - Z_MIN; // 132m continuous loop

  const vehicles = [];

  function spawnLaneVehicle({ type, laneId, laneX, startZ, desiredSpeed, dir }) {
    const built = buildVehicleMesh(type);
    built.group.position.set(laneX, 0, startZ);
    built.group.rotation.y = dir > 0 ? 0 : Math.PI;
    scene.add(built.group);
    vehicles.push({
      type,
      laneId,
      x: laneX,
      z: startZ,
      dir,
      desiredSpeed,
      curSpeed: desiredSpeed,
      isBraking: false,
      hornCooldown: 2 + Math.random() * 6,
      pedalPhase: Math.random() * Math.PI * 2,
      ...built,
    });
  }

  // Well-spaced initial traffic across all 4 lanes (40m+ initial separation per lane!)
  // Lane L1 (Outer Slow Forward, x = -4.95, dir = -1)
  spawnLaneVehicle({ type: 'rickshaw', laneId: 'L1', laneX: -4.95, startZ: -8, desiredSpeed: 3.8, dir: -1 });
  spawnLaneVehicle({ type: 'cng', laneId: 'L1', laneX: -4.95, startZ: -52, desiredSpeed: 4.5, dir: -1 });
  spawnLaneVehicle({ type: 'rickshaw', laneId: 'L1', laneX: -4.95, startZ: -96, desiredSpeed: 3.7, dir: -1 });

  // Lane L2 (Inner Fast Forward, x = -2.05, dir = -1)
  spawnLaneVehicle({ type: 'sedan', laneId: 'L2', laneX: -2.05, startZ: -16, desiredSpeed: 7.4, dir: -1 });
  spawnLaneVehicle({ type: 'cng', laneId: 'L2', laneX: -2.05, startZ: -62, desiredSpeed: 6.8, dir: -1 });
  spawnLaneVehicle({ type: 'bike', laneId: 'L2', laneX: -2.05, startZ: -102, desiredSpeed: 8.2, dir: -1 });

  // Lane R1 (Inner Fast Oncoming, x = +2.05, dir = +1)
  spawnLaneVehicle({ type: 'suv', laneId: 'R1', laneX: 2.05, startZ: -26, desiredSpeed: 7.6, dir: 1 });
  spawnLaneVehicle({ type: 'police', laneId: 'R1', laneX: 2.05, startZ: -74, desiredSpeed: 7.2, dir: 1 });
  spawnLaneVehicle({ type: 'bike', laneId: 'R1', laneX: 2.05, startZ: -108, desiredSpeed: 8.4, dir: 1 });

  // Lane R2 (Outer Heavy Oncoming, x = +5.15, dir = +1)
  spawnLaneVehicle({ type: 'bus', laneId: 'R2', laneX: 5.15, startZ: -44, desiredSpeed: 5.5, dir: 1 });
  spawnLaneVehicle({ type: 'cng', laneId: 'R2', laneX: 5.15, startZ: -98, desiredSpeed: 5.8, dir: 1 });

  // === DEDICATED INTERACTIVE RIDEABLE CYCLE RICKSHAW ("কাদের মিয়ার রিকশা") ===
  const rideMesh = buildVehicleMesh('rickshaw');
  const PARK_X = -7.05; // Safely beside the -7.95 left curb, clear of Lane L1 (-4.95)!
  rideMesh.group.position.set(PARK_X, 0, 0.4);
  rideMesh.group.rotation.y = Math.PI; // Facing forward down the avenue (-Z)
  scene.add(rideMesh.group);

  let riding = false;
  let rideSpeed = 0;

  function update(dt, elapsed, playerPos, { isUrgentNight = false, rideInput = 0 } = {}) {
    // 1. Update Rideable Rickshaw if mounted
    if (riding) {
      // Smoothly steer into outer slow lane (-6.2) and cruise along avenue
      const targetX = -6.35;
      rideMesh.group.position.x += (targetX - rideMesh.group.position.x) * Math.min(1, dt * 4.5);
      const targetSpd = rideInput < 0 ? -3.2 : rideInput > 0 ? 9.6 : 6.8; // Auto-cruises smoothly or boosts with W!
      rideSpeed += (targetSpd - rideSpeed) * Math.min(1, dt * 4.0);
      const dz = -rideSpeed * dt;
      rideMesh.group.position.z = Math.max(-111.5, Math.min(11.5, rideMesh.group.position.z + dz));

      const moved = Math.abs(dz);
      rideMesh.wheels.forEach((w) => { w.rotation.x += (rideSpeed >= 0 ? 1 : -1) * (moved / rideMesh.wheelRadius); });
      if (rideMesh.pedaler && moved > 0.0005) {
        const ph = elapsed * 8.5;
        rideMesh.pedaler.legL.position.y = 0.62 + Math.sin(ph) * 0.11;
        rideMesh.pedaler.legR.position.y = 0.62 - Math.sin(ph) * 0.11;
        rideMesh.pedaler.torso.rotation.z = Math.sin(ph) * 0.06;
      }
      // Lock player camera comfortably onto passenger seat!
      playerPos.set(rideMesh.group.position.x, 2.08, rideMesh.group.position.z + 0.58);
    } else {
      // Park smoothly back by the left curb so Lane L1 stays 100% clear
      rideMesh.group.position.x += (PARK_X - rideMesh.group.position.x) * Math.min(1, dt * 5.0);
      rideSpeed = 0;
    }

    // 2. Zero-Collision Car-Following Update for All 11 AI Vehicles
    for (let i = 0; i < vehicles.length; i++) {
      const v = vehicles[i];
      v.hornCooldown = Math.max(0, v.hornCooldown - dt);

      // Find closest vehicle ahead in the EXACT same lane (with wrap-around)
      let bestGap = Infinity;
      let leader = null;
      for (let j = 0; j < vehicles.length; j++) {
        if (i === j) continue;
        const other = vehicles[j];
        if (other.laneId !== v.laneId) continue;
        let raw = (other.z - v.z) * v.dir;
        if (raw <= 0) raw += SPAN;
        if (raw < bestGap) {
          bestGap = raw;
          leader = other;
        }
      }

      let targetSpeed = v.desiredSpeed;
      let braking = false;

      if (leader) {
        const minSafeCenter = v.halfLen + leader.halfLen + 4.4;
        const slowDist = minSafeCenter + 8.0;
        if (bestGap < slowDist) {
          const factor = Math.max(0, (bestGap - minSafeCenter) / 8.0);
          targetSpeed = Math.min(targetSpeed, leader.curSpeed * factor);
          if (bestGap <= minSafeCenter + 0.3) targetSpeed = 0;
          braking = targetSpeed < v.curSpeed - 0.3 || bestGap < minSafeCenter + 2.0;
        }
      }

      // Pedestrian yield: brake & honk instead of running through the player!
      if (!riding && Math.abs(playerPos.x - v.x) < v.halfWidth + 0.95) {
        const pAhead = (playerPos.z - v.z) * v.dir;
        const stopDist = v.halfLen + 2.2;
        if (pAhead > -0.5 && pAhead < stopDist + 6.5) {
          const f = Math.max(0, (pAhead - stopDist) / 6.5);
          targetSpeed = Math.min(targetSpeed, v.desiredSpeed * f);
          if (pAhead <= stopDist + 0.4) targetSpeed = 0;
          braking = true;
          if (v.hornCooldown <= 0) {
            onHorn?.(v.type);
            v.hornCooldown = 4.2;
          }
        }
      }

      const accelRate = targetSpeed < v.curSpeed ? 9.5 : 2.8;
      v.curSpeed += (targetSpeed - v.curSpeed) * Math.min(1, dt * accelRate);
      if (v.curSpeed < 0.03 && targetSpeed === 0) v.curSpeed = 0;

      const step = v.curSpeed * dt;
      v.z += v.dir * step;

      // Hard non-overlap guard before wrap
      if (leader && bestGap < SPAN * 0.5) {
        const minSafeCenter = v.halfLen + leader.halfLen + 4.2;
        const nowGap = (leader.z - v.z) * v.dir;
        if (nowGap > -6 && nowGap < minSafeCenter) {
          v.z = leader.z - v.dir * minSafeCenter;
          v.curSpeed = Math.min(v.curSpeed, leader.curSpeed);
        }
      }

      if (v.z < Z_MIN) v.z += SPAN;
      if (v.z > Z_MAX) v.z -= SPAN;
      v.group.position.z = v.z;
      v.isBraking = braking;

      // Spin 3D wheels proportionally to real travel distance!
      v.wheels.forEach((w) => {
        w.rotation.x += step / v.wheelRadius;
      });

      // Animate Rickshaw puller pedaling
      if (v.pedaler && step > 0.0005) {
        v.pedalPhase += step * 3.4;
        v.pedaler.legL.position.y = 0.62 + Math.sin(v.pedalPhase) * 0.1;
        v.pedaler.legR.position.y = 0.62 - Math.sin(v.pedalPhase) * 0.1;
        v.pedaler.torso.rotation.z = Math.sin(v.pedalPhase) * 0.05;
      }

      // Dynamic Red Brake Lights
      const brakeHex = braking ? 0xff2a2a : 0x881313;
      v.brakeMats.forEach((bm) => bm.color.setHex(brakeHex));

      // Police roof strobe lightbar (flashes faster late in the loop!)
      if (v.policeLights) {
        const rate = isUrgentNight ? 9.0 : 4.5;
        const side = Math.floor(elapsed * rate) % 2 === 0;
        v.policeLights.barRed.material.color.setHex(side ? 0xff1e1e : 0x450a0a);
        v.policeLights.barBlue.material.color.setHex(!side ? 0x38bdf8 : 0x0c2448);
      }
    }
  }

  return {
    vehicles,
    rideRickshawGroup: rideMesh.group,
    isRiding: () => riding,
    toggleRide(playerPos, setYawPitch) {
      riding = !riding;
      if (riding) {
        // Bring Kader Mia's rickshaw right next to player's current Z if far away!
        const clampedZ = Math.max(-108, Math.min(10, playerPos.z));
        if (Math.abs(rideMesh.group.position.z - clampedZ) > 8) {
          rideMesh.group.position.z = clampedZ;
        }
        setYawPitch?.(0.0, -0.04); // Face straight down the bustling avenue!
      } else {
        // Step safely onto the left brick sidewalk
        playerPos.x = -8.4;
        playerPos.y = 1.72;
      }
      return riding;
    },
    getRideInteractPos() {
      return new THREE.Vector3(rideMesh.group.position.x, 1.25, rideMesh.group.position.z);
    },
    update,
  };
}
