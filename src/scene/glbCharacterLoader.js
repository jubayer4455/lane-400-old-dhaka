import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

// Hybrid Realistic 3D Character Loader (v4.0):
// - Removes redundant HEAD probe (faster startup, zero aborted probe requests!)
// - Uses full articulated procedural PBR rig for 'sohel' so his face, burn scar, hood, hands & glowing lighter are clearly visible
// - Enhances InstantMesh .glb busts ('ali', 'neela', 'jabbar') with patterned Bengali lower garments, articulated arms & signature props!

const loader = new GLTFLoader();

function makeGarmentTexture(role) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');

  if (role === 'ali') {
    // Classic Old Dhaka checkered lungi
    ctx.fillStyle = '#1b3b5a';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = 'rgba(226, 232, 240, 0.52)';
    for (let i = 0; i < 256; i += 32) {
      ctx.fillRect(i, 0, 7, 256);
      ctx.fillRect(0, i, 256, 5);
    }
    ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
    for (let i = 16; i < 256; i += 32) {
      ctx.fillRect(i, 0, 3, 256);
      ctx.fillRect(0, i, 256, 3);
    }
  } else if (role === 'neela') {
    // Deep maroon embroidered salwar kameez skirt
    ctx.fillStyle = '#5b1d30';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = 'rgba(245, 174, 72, 0.25)';
    for (let x = 16; x < 256; x += 28) {
      ctx.beginPath();
      ctx.arc(x, 224, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillRect(0, 236, 256, 6);
  } else {
    // Dark rain-dampened tailored trousers with subtle seam
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
    ctx.fillRect(124, 0, 8, 256);
  }

  // Subtle fabric grain
  ctx.fillStyle = 'rgba(255,255,255,0.04)';
  for (let i = 0; i < 320; i++) {
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export async function tryLoadRealisticGLB(role, targetScene, existingRig) {
  // 'sohel.glb' from frogleo is an untextured white mesh that reads as a faceless dark statue.
  // Keep Sohel on the full textured, articulated hooded rig with real face, burn scar & glowing lighter!
  if (role === 'sohel') {
    return null;
  }

  const url = `./models/${role}.glb`;
  return new Promise((resolve) => {
    loader.load(
      url,
      (gltf) => {
        const model = gltf.scene;
        const box = new THREE.Box3().setFromObject(model);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);

        const isFullBody = size.y > size.x * 1.45;
        const targetHeight = isFullBody ? 1.80 : 0.88;
        const scale = targetHeight / Math.max(size.y, 0.001);
        model.scale.setScalar(scale);
        model.rotation.y = Math.PI;

        // Hide procedural head/torso cylinders, BUT keep grounded ring + attach visible arms/props below!
        existingRig.root.children.forEach((ch) => {
          if (ch.geometry?.type !== 'RingGeometry') ch.visible = false;
        });

        const pivot = new THREE.Group();
        pivot.add(model);

        if (isFullBody) {
          model.position.set(center.x * scale, -box.min.y * scale, center.z * scale);
        } else {
          model.position.set(center.x * scale, 0.96 - box.min.y * scale, center.z * scale);

          // Patterned Bengali lower garment (lungi / salwar / trousers)
          const lowerWidth = Math.max(0.25, Math.min(0.30, size.x * scale * 0.40));
          const lowerMat = new THREE.MeshStandardMaterial({
            map: makeGarmentTexture(role),
            roughness: 0.72,
            side: THREE.FrontSide,
          });
          const garment = new THREE.Mesh(
            new THREE.CylinderGeometry(lowerWidth * 0.88, lowerWidth * 1.02, 1.06, 18),
            lowerMat
          );
          garment.position.set(0, 0.54, 0);
          garment.scale.set(1, 1, 0.74);
          pivot.add(garment);

          // Articulated swinging side arms + signature props so characters don't look like armless statues!
          const skinTone = role === 'neela' ? '#a97758' : role === 'jabbar' ? '#865336' : '#946244';
          const sleeveTone = role === 'neela' ? '#1e4d52' : role === 'jabbar' ? '#2f2a2b' : '#dcd7c9';
          const skinMat = new THREE.MeshStandardMaterial({ color: skinTone, roughness: 0.48 });
          const sleeveMat = new THREE.MeshStandardMaterial({ color: sleeveTone, roughness: 0.6 });

          const makeSideArm = (side) => {
            const shoulder = new THREE.Group();
            shoulder.position.set(side * (lowerWidth + 0.055), 1.38, 0.02);
            const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.04, 0.28, 10), sleeveMat);
            upper.position.y = -0.14;
            shoulder.add(upper);
            const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.032, 0.25, 10), role === 'jabbar' ? skinMat : sleeveMat);
            fore.position.set(0, -0.36, 0.05);
            fore.rotation.x = -0.38;
            shoulder.add(fore);
            const hand = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 8), skinMat);
            hand.position.set(0, -0.47, 0.10);
            shoulder.add(hand);
            pivot.add(shoulder);
            return { shoulder, hand };
          };

          const glbLeftArm = makeSideArm(-1);
          const glbRightArm = makeSideArm(1);

          // Keep signature story props clearly visible on GLB characters!
          if (role === 'jabbar') {
            const rod = new THREE.Mesh(
              new THREE.CylinderGeometry(0.016, 0.016, 0.78, 8),
              new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.85, roughness: 0.25 })
            );
            rod.rotation.x = Math.PI / 2.6;
            rod.position.set(0, -0.02, 0.24);
            glbRightArm.hand.add(rod);
          } else if (role === 'neela') {
            const watch = new THREE.Mesh(
              new THREE.CylinderGeometry(0.042, 0.042, 0.018, 14),
              new THREE.MeshStandardMaterial({ color: '#f59e0b', metalness: 0.9, roughness: 0.22, emissive: '#92400e', emissiveIntensity: 0.7 })
            );
            watch.rotation.x = Math.PI / 2;
            watch.position.set(0, 0.0, 0.06);
            glbRightArm.hand.add(watch);
          } else if (role === 'ali') {
            const cup = new THREE.Mesh(
              new THREE.CylinderGeometry(0.048, 0.036, 0.095, 10),
              new THREE.MeshBasicMaterial({ color: '#fef3c7' })
            );
            cup.position.set(0, -0.01, 0.06);
            glbRightArm.hand.add(cup);
          }

          // Dark shoes + contact shadow disc
          const shoeMat = new THREE.MeshStandardMaterial({ color: '#111418', roughness: 0.58 });
          [-0.095, 0.095].forEach((sx) => {
            const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.075, 0.22), shoeMat);
            shoe.position.set(sx, 0.037, 0.05);
            pivot.add(shoe);
          });

          const shadowDisc = new THREE.Mesh(
            new THREE.CircleGeometry(0.42, 18),
            new THREE.MeshBasicMaterial({ color: '#030509', transparent: true, opacity: 0.52, depthWrite: false })
          );
          shadowDisc.rotation.x = -Math.PI / 2;
          shadowDisc.position.y = 0.025;
          pivot.add(shadowDisc);

          model.traverse((child) => {
            if (child.isMesh && child.material) {
              child.material.emissive = new THREE.Color('#221810');
              child.material.emissiveIntensity = 0.24;
            }
          });

          const baseUpdate = existingRig.update;
          existingRig.update = (dt, t, playerPos) => {
            baseUpdate(dt, t, playerPos);
            const walking = Boolean(existingRig.isPatrolMoving);
            if (existingRig.speaking) {
              const amp = existingRig.talkIntensity > 0 ? existingRig.talkIntensity : Math.abs(Math.sin(t * 14)) * 0.4;
              pivot.rotation.x = Math.sin(t * 4.2) * 0.05 + amp * 0.07;
              pivot.rotation.z = Math.cos(t * 3.0) * 0.035;
              pivot.position.y = amp * 0.014;
              glbLeftArm.shoulder.rotation.x = -0.35 + Math.sin(t * 5.2) * 0.18;
              glbRightArm.shoulder.rotation.x = -0.52 + Math.cos(t * 4.6) * 0.22;
            } else if (walking) {
              const ph = t * 6.2;
              pivot.position.y = Math.abs(Math.sin(ph)) * 0.03;
              pivot.rotation.x = 0.04;
              pivot.rotation.z = Math.sin(ph) * 0.025;
              glbLeftArm.shoulder.rotation.x = -Math.sin(ph) * 0.34;
              glbRightArm.shoulder.rotation.x = Math.sin(ph) * 0.28;
            } else {
              pivot.rotation.x *= 0.88;
              pivot.rotation.z *= 0.88;
              pivot.position.y = Math.sin(t * 2.1) * 0.008;
              glbLeftArm.shoulder.rotation.x *= 0.88;
              glbRightArm.shoulder.rotation.x = role === 'jabbar' ? -0.36 : role === 'neela' ? -0.45 : -0.25 + Math.sin(t * 2.4) * 0.08;
            }
          };
        }

        existingRig.root.add(pivot);

        model.traverse((child) => {
          if (child.isMesh) {
            child.castShadow = false;
            child.receiveShadow = false;
            if (child.material) {
              child.material.side = THREE.FrontSide;
              if (child.material.isMeshStandardMaterial) {
                child.material.roughness = Math.max(0.32, (child.material.roughness || 0.7) * 0.88);
                child.material.needsUpdate = true;
              }
            }
          }
        });

        let mixer = null;
        if (gltf.animations && gltf.animations.length > 0) {
          mixer = new THREE.AnimationMixer(model);
          const idleClip = gltf.animations.find((c) => c.name.toLowerCase().includes('idle')) || gltf.animations[0];
          mixer.clipAction(idleClip).play();
        }

        resolve({ model, pivot, mixer, isFullBody });
      },
      undefined,
      () => resolve(null)
    );
  });
}
