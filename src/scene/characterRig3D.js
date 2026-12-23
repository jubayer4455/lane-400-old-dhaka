import * as THREE from 'three';

// Procedural Articulated Realistic 3D Human Character Rig (Non-cartoon PBR proportions!)
// Supports: walk cycle, idle breathing, head-tracking, lip-sync mouth movement, arm gesturing & reactions!

function makeClothTexture(baseColor, patternColor = null, type = 'plain') {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 256, 256);

  if (type === 'gamcha' || type === 'lungi') {
    ctx.fillStyle = patternColor || '#f1f5f9';
    for (let i = 0; i < 256; i += 32) {
      ctx.globalAlpha = 0.72;
      ctx.fillRect(i, 0, 8, 256);
      ctx.fillRect(0, i, 256, 6);
    }
    ctx.globalAlpha = 0.35;
    for (let i = 16; i < 256; i += 32) {
      ctx.fillRect(i, 0, 3, 256);
      ctx.fillRect(0, i, 256, 3);
    }
  } else if (type === 'kameez') {
    ctx.fillStyle = patternColor || '#7f1d1d';
    ctx.globalAlpha = 0.25;
    for (let y = 16; y < 256; y += 32) {
      for (let x = 16; x < 256; x += 32) {
        ctx.beginPath();
        ctx.arc(x, y, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (type === 'shirt') {
    ctx.fillStyle = patternColor || '#334155';
    ctx.globalAlpha = 0.22;
    for (let x = 0; x < 256; x += 24) {
      ctx.fillRect(x, 0, 4, 256);
    }
  }

  // Subtle fabric weave noise & wet rain sheen
  ctx.globalAlpha = 0.08;
  for (let i = 0; i < 650; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? '#ffffff' : '#000000';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function makeSkinTexture(tone = '#8f5f42', hasBurnScar = false) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = tone;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle warm subsurface variation
  for (let i = 0; i < 400; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(180,105,70,0.06)' : 'rgba(40,20,10,0.07)';
    ctx.beginPath();
    ctx.arc(Math.random() * 256, Math.random() * 256, 6 + Math.random() * 14, 0, Math.PI * 2);
    ctx.fill();
  }

  if (hasBurnScar) {
    ctx.strokeStyle = 'rgba(110, 42, 34, 0.72)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(148, 128);
    ctx.lineTo(164, 152);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createAnimatedCharacter3D(role) {
  const root = new THREE.Group();
  const rig = {
    root,
    role,
    state: 'idle', // idle | walk | talk | shock | angry | nod | wave
    stateTimer: 0,
    speaking: false,
    talkIntensity: 0,
    blinkTimer: 2 + Math.random() * 3,
    walkSpeed: 0,
    patrolPoints: null,
    patrolIndex: 0,
    pauseTimer: 0,
    lookAtPos: null,
  };

  // Character-specific realistic Bangladeshi look specs
  const specs = {
    ali: {
      heightScale: 0.96,
      skin: '#946244',
      topColor: '#dcd7c9', // faded off-white panjabi
      topTex: makeClothTexture('#dcd7c9', null, 'plain'),
      bottomTex: makeClothTexture('#273a4e', '#cbd5e1', 'lungi'), // checkered lungi
      hairColor: '#767a80',
      beard: 'saltPepper',
      hasGamcha: true,
      isSkirt: true,
      roughness: 0.62,
    },
    neela: {
      heightScale: 0.91,
      skin: '#a97758',
      topTex: makeClothTexture('#1e4d52', '#7f1d1d', 'kameez'), // dark teal salwar kameez
      bottomTex: makeClothTexture('#4a1c24', null, 'plain'),
      hairColor: '#121316',
      longHair: true,
      hasShawl: true,
      isFemale: true,
      hasPocketWatch: true,
      roughness: 0.56,
    },
    jabbar: {
      heightScale: 1.03,
      skin: '#865336',
      topTex: makeClothTexture('#2f2a2b', '#57534e', 'shirt'), // dark patterned open-collar shirt
      bottomTex: makeClothTexture('#1f2937', null, 'plain'),
      hairColor: '#111214',
      mustache: true,
      broad: true,
      hasRod: true,
      roughness: 0.42, // rain-dampened sheen
    },
    sohel: {
      heightScale: 1.03,
      skin: '#9c6848',
      topTex: makeClothTexture('#222e28', '#141a17', 'shirt'), // textured rain-dampened olive/charcoal raincoat
      bottomTex: makeClothTexture('#161b22', null, 'plain'),
      hairColor: '#0e0f11',
      hooded: true,
      hasBurnScar: true,
      hasBracelet: true,
      hasLighter: true,
      isCoat: true,
      roughness: 0.34,
    },
    vendor: {
      heightScale: 0.97,
      skin: '#926042',
      topTex: makeClothTexture('#7c2d12', '#fde68a', 'shirt'),
      bottomTex: makeClothTexture('#1e3a5f', '#e2e8f0', 'lungi'),
      hairColor: '#18181b',
      mustache: true,
      hasTupi: true,
      isSkirt: true,
      roughness: 0.65,
    },
    majhi: {
      heightScale: 0.94,
      skin: '#7e4e34',
      topTex: makeClothTexture('#5c3d28', '#78350f', 'plain'),
      bottomTex: makeClothTexture('#1e293b', '#94a3b8', 'lungi'),
      hairColor: '#cbd5e1',
      beard: 'saltPepper',
      hasGamcha: true,
      isSkirt: true,
      roughness: 0.72,
    },
  };

  const s = specs[role] || specs.ali;

  const skinMat = new THREE.MeshStandardMaterial({
    map: makeSkinTexture(s.skin, s.hasBurnScar),
    roughness: 0.46,
    metalness: 0.04,
  });
  const topMat = new THREE.MeshStandardMaterial({
    map: s.topTex,
    roughness: s.roughness,
    metalness: 0.08,
  });
  const bottomMat = new THREE.MeshStandardMaterial({
    map: s.bottomTex,
    roughness: 0.58,
    metalness: 0.05,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: s.hairColor,
    roughness: 0.72,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: '#1b1d22',
    roughness: 0.5,
  });

  // Hip anchor for natural breathing & gait bob
  const hips = new THREE.Group();
  hips.position.y = 0.96;
  root.add(hips);
  rig.hips = hips;

  // Pelvis
  const pelvis = new THREE.Mesh(
    new THREE.CylinderGeometry(s.isFemale ? 0.165 : 0.155, s.isFemale ? 0.18 : 0.16, 0.18, 16),
    bottomMat
  );
  hips.add(pelvis);

  // Spine / Torso
  const torsoPivot = new THREE.Group();
  torsoPivot.position.y = 0.09;
  hips.add(torsoPivot);
  rig.torso = torsoPivot;

  const shoulderW = s.broad ? 0.225 : s.isFemale ? 0.165 : 0.195;
  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(shoulderW, s.isFemale ? 0.135 : 0.165, 0.48, 18),
    topMat
  );
  torso.position.y = 0.24;
  torso.scale.set(1, 1, 0.72);
  torso.castShadow = true;
  torsoPivot.add(torso);

  // Long coat / panjabi / kameez skirt flap over upper legs
  if (s.isCoat || s.isFemale || role === 'ali') {
    const skirtH = s.isCoat ? 0.48 : 0.36;
    const skirt = new THREE.Mesh(
      new THREE.CylinderGeometry(shoulderW * 0.84, shoulderW * 0.98, skirtH, 16),
      topMat
    );
    skirt.position.y = -skirtH / 2 + 0.06;
    skirt.scale.set(1, 1, 0.74);
    torsoPivot.add(skirt);
  }

  // Ali Chacha's traditional red-and-white checkered Bengali gamcha
  if (s.hasGamcha) {
    const gamchaMat = new THREE.MeshStandardMaterial({
      map: makeClothTexture('#b91c1c', '#f8fafc', 'gamcha'),
      roughness: 0.7,
    });
    const gamcha = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.56, 0.045), gamchaMat);
    gamcha.position.set(0.145, 0.22, 0.13);
    gamcha.rotation.z = -0.1;
    torsoPivot.add(gamcha);
    const gamchaBack = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.38, 0.045), gamchaMat);
    gamchaBack.position.set(0.145, 0.3, -0.13);
    torsoPivot.add(gamchaBack);
  }

  // Neela's flowing shawl / orna
  if (s.hasShawl) {
    const shawlMat = new THREE.MeshStandardMaterial({
      color: '#5a2232',
      roughness: 0.72,
    });
    const shawl = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.048, 8, 20), shawlMat);
    shawl.rotation.x = Math.PI / 2.25;
    shawl.position.set(0, 0.44, 0.02);
    torsoPivot.add(shawl);
  }

  // Neck + Head Pivot (rotates to track the player!)
  const headPivot = new THREE.Group();
  headPivot.position.y = 0.5;
  torsoPivot.add(headPivot);
  rig.head = headPivot;

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.068, 0.11, 12), skinMat);
  neck.position.y = 0.04;
  headPivot.add(neck);

  // Sculpted Realistic Cranium + Jaw
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.125, 22, 18), skinMat);
  head.scale.set(0.88, 1.1, 0.94);
  head.position.y = 0.18;
  head.castShadow = true;
  headPivot.add(head);

  // Nose bridge
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.065, 8), skinMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 0.165, 0.12);
  headPivot.add(nose);

  // Ears
  [-0.11, 0.11].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 10), skinMat);
    ear.scale.set(0.45, 1.1, 0.75);
    ear.position.set(ex, 0.175, 0.0);
    headPivot.add(ear);
  });

  // Eyes (with animated eyelids for realistic blinking!)
  const eyeWhiteMat = new THREE.MeshBasicMaterial({ color: '#e8eaed' });
  const pupilMat = new THREE.MeshBasicMaterial({ color: '#17110d' });
  const eyelids = [];
  [-0.042, 0.042].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 10), eyeWhiteMat);
    eye.position.set(ex, 0.2, 0.098);
    headPivot.add(eye);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 8, 8), pupilMat);
    pupil.position.set(ex, 0.2, 0.11);
    headPivot.add(pupil);
    // Eyebrow
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.009, 0.014), hairMat);
    brow.position.set(ex, 0.228, 0.102);
    brow.rotation.z = role === 'jabbar' || role === 'sohel' ? (ex < 0 ? -0.18 : 0.18) : 0;
    headPivot.add(brow);
    // Eyelid for blinking
    const lid = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.004, 0.022), skinMat);
    lid.position.set(ex, 0.214, 0.104);
    headPivot.add(lid);
    eyelids.push(lid);
  });
  rig.eyelids = eyelids;

  // Lip-sync Animated Mouth / Jaw
  const mouth = new THREE.Mesh(
    new THREE.BoxGeometry(0.044, 0.011, 0.02),
    new THREE.MeshBasicMaterial({ color: '#3b1515' })
  );
  mouth.position.set(0, 0.118, 0.106);
  headPivot.add(mouth);
  rig.mouth = mouth;

  // Facial details: warm skin sheen + visible burn scar decal on Sohel's right cheek!
  if (s.hasBurnScar) {
    const scar = new THREE.Mesh(
      new THREE.PlaneGeometry(0.042, 0.016),
      new THREE.MeshBasicMaterial({ color: '#7f1d1d', side: THREE.DoubleSide })
    );
    scar.position.set(0.044, 0.165, 0.114);
    scar.rotation.z = -0.35;
    headPivot.add(scar);
  }
  if (s.hasTupi) {
    const tupi = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.122, 0.075, 16),
      new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.75 })
    );
    tupi.position.set(0, 0.275, -0.004);
    headPivot.add(tupi);
  }

  // Hair / Beard / Mustache / Raincoat Hood
  if (s.hooded) {
    const hood = new THREE.Mesh(
      new THREE.SphereGeometry(0.155, 18, 16, 0, Math.PI * 2, 0, Math.PI * 0.66),
      topMat
    );
    hood.position.set(0, 0.2, -0.015);
    hood.rotation.x = -0.35;
    headPivot.add(hood);
  } else {
    const hairCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.132, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.56),
      hairMat
    );
    hairCap.scale.set(0.92, 1.08, 0.96);
    hairCap.position.set(0, 0.205, -0.008);
    headPivot.add(hairCap);
  }
  if (s.longHair) {
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 12), hairMat);
    bun.position.set(0, 0.15, -0.13);
    headPivot.add(bun);
  }
  if (s.beard === 'saltPepper') {
    const beard = new THREE.Mesh(
      new THREE.SphereGeometry(0.105, 14, 12, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55),
      hairMat
    );
    beard.scale.set(0.9, 0.88, 0.9);
    beard.position.set(0, 0.132, 0.016);
    headPivot.add(beard);
  }
  if (s.mustache) {
    const stache = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.019, 0.024), hairMat);
    stache.position.set(0, 0.136, 0.108);
    headPivot.add(stache);
  }

  // Arms (with elbow & shoulder joints for realistic talking/walking/reacting!)
  function buildArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * (shoulderW + 0.032), 0.42, 0);
    torsoPivot.add(shoulder);

    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.044, 0.29, 12), topMat);
    upper.position.y = -0.145;
    upper.castShadow = true;
    shoulder.add(upper);

    const elbow = new THREE.Group();
    elbow.position.y = -0.29;
    shoulder.add(elbow);

    const fore = new THREE.Mesh(
      new THREE.CylinderGeometry(0.042, 0.036, 0.26, 12),
      role === 'jabbar' ? skinMat : topMat
    );
    fore.position.y = -0.13;
    elbow.add(fore);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 10), skinMat);
    hand.scale.set(0.85, 1.2, 0.65);
    hand.position.y = -0.27;
    elbow.add(hand);

    return { shoulder, elbow, hand };
  }

  rig.leftArm = buildArm(-1);
  rig.rightArm = buildArm(1);

  // Iconic Signature 3D Props attached to hands!
  if (s.hasRod) {
    const rod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.016, 0.016, 0.72, 8),
      new THREE.MeshStandardMaterial({ color: '#64748b', metalness: 0.9, roughness: 0.25 })
    );
    rod.position.set(0, -0.02, 0.22);
    rod.rotation.x = Math.PI / 2;
    rig.rightArm.hand.add(rod);
  }
  if (s.hasPocketWatch) {
    const watch = new THREE.Mesh(
      new THREE.CylinderGeometry(0.038, 0.038, 0.016, 14),
      new THREE.MeshStandardMaterial({ color: '#f59e0b', metalness: 0.9, roughness: 0.25, emissive: '#92400e', emissiveIntensity: 0.6 })
    );
    watch.rotation.x = Math.PI / 2;
    watch.position.set(0, -0.04, 0.04);
    rig.rightArm.hand.add(watch);
  }
  if (s.hasBracelet) {
    const br = new THREE.Mesh(
      new THREE.TorusGeometry(0.042, 0.008, 8, 16),
      new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.95, roughness: 0.15 })
    );
    br.rotation.x = Math.PI / 2;
    br.position.y = -0.23;
    rig.rightArm.elbow.add(br);
  }
  if (s.hasLighter) {
    const lighter = new THREE.Mesh(
      new THREE.BoxGeometry(0.028, 0.055, 0.016),
      new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.9, roughness: 0.2 })
    );
    lighter.position.set(0, -0.04, 0.03);
    rig.rightArm.hand.add(lighter);

    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.024, 0.085, 8),
      new THREE.MeshBasicMaterial({ color: '#ffae34' })
    );
    flame.position.set(0, 0.03, 0.03);
    rig.rightArm.hand.add(flame);

    const flameLight = new THREE.PointLight('#ff8822', 2.8, 4.5, 1.8);
    flameLight.position.set(0, 0.06, 0.05);
    rig.rightArm.hand.add(flameLight);
    rig.lighterFlame = flame;
    rig.lighterLight = flameLight;
  }

  // Legs (for full natural walk cycle!)
  function buildLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.095, -0.05, 0);
    hips.add(hip);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.058, 0.44, 12), bottomMat);
    thigh.position.y = -0.22;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.y = -0.44;
    hip.add(knee);

    const calf = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.042, 0.42, 12), s.isSkirt ? skinMat : bottomMat);
    calf.position.y = -0.21;
    knee.add(calf);

    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.055, 0.21), shoeMat);
    foot.position.set(0, -0.43, 0.055);
    knee.add(foot);

    return { hip, knee };
  }

  if (s.isSkirt) {
    // Traditional Bengali Lungi drape for Ali Chacha + visible feet stepping underneath
    const lungi = new THREE.Mesh(
      new THREE.CylinderGeometry(0.165, 0.215, 0.72, 18),
      bottomMat
    );
    lungi.position.y = -0.41;
    hips.add(lungi);
  }
  rig.leftLeg = buildLeg(-1);
  rig.rightLeg = buildLeg(1);

  root.scale.setScalar(s.heightScale);

  // Public Animation Controller API
  rig.setReaction = (reaction, duration = 2.2) => {
    rig.state = reaction;
    rig.stateTimer = duration;
  };
  rig.setSpeaking = (flag) => {
    rig.speaking = flag;
  };
  rig.setPatrol = (points, speed = 1.05) => {
    rig.patrolPoints = points;
    rig.walkSpeed = speed;
    rig.patrolIndex = 0;
  };

  // Frame update — smooth procedural walk, idle breathing, talk lip-sync & emotional reactions!
  rig.update = (dt, t, playerPos) => {
    // Patrol walking logic (Jabbar walks alley, Neela paces balcony, Sohel paces dead-end!)
    let isMoving = false;
    if (rig.patrolPoints && rig.patrolPoints.length >= 2 && !rig.speaking && rig.state !== 'shock') {
      if (rig.pauseTimer > 0) {
        rig.pauseTimer -= dt;
      } else {
        const target = rig.patrolPoints[rig.patrolIndex];
        const dx = target.x - root.position.x;
        const dz = target.z - root.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.2) {
          rig.patrolIndex = (rig.patrolIndex + 1) % rig.patrolPoints.length;
          rig.pauseTimer = 1.4 + Math.random() * 1.4;
        } else {
          const step = Math.min(dist, rig.walkSpeed * dt);
          root.position.x += (dx / dist) * step;
          root.position.z += (dz / dist) * step;
          const targetYaw = Math.atan2(dx, dz);
          let diff = targetYaw - root.rotation.y;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          root.rotation.y += diff * Math.min(1, dt * 6);
          isMoving = true;
        }
      }
    }

    // Face player ONLY when speaking or when non-stealth character is close!
    // (Jabbar must NOT magically spin 180° when player sneaks up from behind during patrol!)
    rig.isPatrolMoving = isMoving;
    const distToPlayer = playerPos ? root.position.distanceTo(playerPos) : 99;
    const allowCloseAutoFace = role !== 'jabbar' && role !== 'sohel';
    if ((rig.speaking || (allowCloseAutoFace && distToPlayer < 4.4)) && playerPos) {
      const dx = playerPos.x - root.position.x;
      const dz = playerPos.z - root.position.z;
      const targetYaw = Math.atan2(dx, dz);
      let diff = targetYaw - root.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      root.rotation.y += diff * Math.min(1, dt * 5.2);
      if (rig.speaking) isMoving = false;
    }

    // Decay reaction state
    if (rig.stateTimer > 0) {
      rig.stateTimer -= dt;
      if (rig.stateTimer <= 0) rig.state = 'idle';
    }

    // Idle breathing + Walk gait
    if (isMoving) {
      const phase = t * 6.4;
      rig.hips.position.y = 0.96 + Math.abs(Math.sin(phase)) * 0.04;
      rig.leftLeg.hip.rotation.x = Math.sin(phase) * 0.45;
      rig.rightLeg.hip.rotation.x = -Math.sin(phase) * 0.45;
      rig.leftLeg.knee.rotation.x = Math.max(0, -Math.sin(phase)) * 0.45;
      rig.rightLeg.knee.rotation.x = Math.max(0, Math.sin(phase)) * 0.45;
      rig.leftArm.shoulder.rotation.x = -Math.sin(phase) * 0.32;
      rig.rightArm.shoulder.rotation.x = Math.sin(phase) * 0.32;
      rig.leftArm.elbow.rotation.x = -0.25;
      rig.rightArm.elbow.rotation.x = -0.25;
      rig.torso.rotation.y = Math.sin(phase) * 0.06;
    } else {
      const breath = Math.sin(t * 2.1 + (role.length));
      rig.hips.position.y = 0.96 + breath * 0.012;
      rig.leftLeg.hip.rotation.x *= 0.85;
      rig.rightLeg.hip.rotation.x *= 0.85;
      rig.leftLeg.knee.rotation.x *= 0.85;
      rig.rightLeg.knee.rotation.x *= 0.85;
      rig.torso.rotation.x = breath * 0.025;
      rig.torso.rotation.y *= 0.9;

      // Default relaxed pose
      let lSh = -0.05;
      let rSh = role === 'sohel' ? -0.95 : role === 'neela' ? -0.65 : role === 'jabbar' ? -0.35 : -0.15;
      let lEl = -0.15;
      let rEl = role === 'sohel' ? -0.85 : role === 'neela' ? -0.95 : -0.3;

      if (rig.speaking) {
        lSh = -0.35 + Math.sin(t * 5.2) * 0.16;
        rSh = -0.58 + Math.cos(t * 4.5) * 0.2;
        lEl = -0.75 + Math.sin(t * 6.0) * 0.22;
        rEl = -0.82 + Math.sin(t * 5.8) * 0.2;
        rig.head.rotation.x = Math.sin(t * 3.8) * 0.08;
        rig.head.rotation.z = Math.cos(t * 2.4) * 0.05;
      } else if (rig.state === 'shock') {
        lSh = -1.1;
        rSh = -1.15;
        lEl = -0.9;
        rEl = -0.9;
        rig.torso.rotation.x = -0.18;
      } else if (rig.state === 'angry') {
        rSh = -1.35 + Math.sin(t * 10) * 0.12;
        rEl = -0.3;
        rig.torso.rotation.x = 0.14;
      } else if (rig.state === 'nod') {
        rig.head.rotation.x = Math.sin(t * 9) * 0.22;
      } else if (rig.role === 'ali') {
        // Ali Chacha gently stirs / pours tea!
        rSh = -0.55 + Math.sin(t * 2.8) * 0.12;
        rEl = -0.95 + Math.cos(t * 2.8) * 0.18;
        rig.head.rotation.x = breath * 0.03;
      } else if (rig.role === 'neela') {
        // Neela waves subtly when calling Rafsan from the balcony
        lSh = -1.6 + Math.sin(t * 3.5) * 0.22;
        lEl = -0.4;
      }

      rig.leftArm.shoulder.rotation.x += (lSh - rig.leftArm.shoulder.rotation.x) * Math.min(1, dt * 8);
      rig.rightArm.shoulder.rotation.x += (rSh - rig.rightArm.shoulder.rotation.x) * Math.min(1, dt * 8);
      rig.leftArm.elbow.rotation.x += (lEl - rig.leftArm.elbow.rotation.x) * Math.min(1, dt * 8);
      rig.rightArm.elbow.rotation.x += (rEl - rig.rightArm.elbow.rotation.x) * Math.min(1, dt * 8);
    }

    // Lip-sync mouth animation synced directly to REAL Bengali voice MP3 amplitude!
    if (rig.speaking) {
      const liveAmp = rig.talkIntensity > 0 ? rig.talkIntensity : Math.abs(Math.sin(t * 17.5)) * 0.65;
      rig.mouth.scale.y = 1 + liveAmp * 4.4;
      rig.mouth.scale.x = 0.94 + liveAmp * 0.28;
      rig.head.rotation.x = Math.sin(t * 3.8) * 0.05 + liveAmp * 0.07;
    } else {
      rig.mouth.scale.y = 1;
      rig.mouth.scale.x = 1;
    }

    // Realistic eye blinking
    rig.blinkTimer -= dt;
    if (rig.blinkTimer < 0) {
      const closing = rig.blinkTimer > -0.14;
      rig.eyelids.forEach((lid) => { lid.scale.y = closing ? 7.5 : 1; });
      if (rig.blinkTimer < -0.15) rig.blinkTimer = 2.6 + Math.random() * 3.4;
    }

    // Sohel's glowing lighter flame (warm dramatic illumination on his face & burn scar!)
    if (rig.lighterFlame && rig.lighterLight) {
      const flick = 0.85 + Math.sin(t * 28) * 0.18 + Math.random() * 0.12;
      rig.lighterFlame.scale.set(1.15, 1.35 * flick, 1.15);
      rig.lighterLight.intensity = 5.2 * flick;
    }
  };

  return rig;
}
