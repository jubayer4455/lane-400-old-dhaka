import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

// Drop-in realistic .glb loader for BOTH:
// 1. Real rigged humanoid .glb models (with embedded animations)
// 2. Open-source AI Image-to-3D textured .glb meshes (e.g., TencentARC/InstantMesh!)
// Auto-normalizes scale, grounds cleanly, applies rain-damp PBR sheen & live voice-synced animations!

const loader = new GLTFLoader();

export async function tryLoadRealisticGLB(role, targetScene, existingRig) {
  const url = `/models/${role}.glb`;
  try {
    const headRes = await fetch(url, { method: 'HEAD' });
    if (!headRes.ok) return null;
    const ct = headRes.headers.get('content-type') || '';
    if (ct.includes('text/html')) return null;

    return new Promise((resolve) => {
      loader.load(
        url,
        (gltf) => {
          const model = gltf.scene;

          // Measure bounding box to auto-normalize scale & orientation!
          const box = new THREE.Box3().setFromObject(model);
          const size = new THREE.Vector3();
          const center = new THREE.Vector3();
          box.getSize(size);
          box.getCenter(center);

          const isFullBody = size.y > size.x * 1.45;
          const targetHeight = isFullBody ? 1.82 : 0.86;
          const scale = targetHeight / Math.max(size.y, 0.001);
          model.scale.setScalar(scale);

          // InstantMesh outputs facing -Z; rotate 180° so the REAL Bangladeshi face looks straight at the player!
          model.rotation.y = Math.PI;
          model.position.x = center.x * scale;
          model.position.z = center.z * scale;

          const pivot = new THREE.Group();
          pivot.add(model);

          if (isFullBody) {
            model.position.y = -box.min.y * scale;
            existingRig.root.children.forEach((ch) => {
              if (ch.geometry?.type !== 'RingGeometry') ch.visible = false;
            });
            existingRig.root.add(pivot);
          } else {
            // ZERO-GLITCH SEAMLESS CHARACTER ASSEMBLY:
            // Hide ALL mismatched procedural cylinders/arms/gamcha/head that poke out beneath the GLB!
            if (existingRig.head) {
              existingRig.head.children.forEach((c) => { c.visible = false; });
            }
            if (existingRig.torso) {
              existingRig.torso.children.forEach((c) => {
                if (c !== existingRig.head) c.visible = false;
              });
            }
            if (existingRig.leftArm) existingRig.leftArm.shoulder.visible = false;
            if (existingRig.rightArm) existingRig.rightArm.shoulder.visible = false;

            // Mount sculpted GLB bust slightly LOWER so it seats snugly INTO the tailored lower garment with ZERO gap!
            model.position.y = -box.min.y * scale - 0.16;
            pivot.position.set(0, -0.74, 0);
            if (existingRig.head) {
              existingRig.head.add(pivot);
            } else {
              existingRig.root.add(pivot);
            }

            // Hide legacy procedural cylinder so only ONE clean tailored waist-to-floor garment shows!
            if (existingRig.hips) {
              existingRig.hips.children.forEach((c) => {
                if (c.isMesh && c.geometry?.type === 'CylinderGeometry') c.visible = false;
              });
              if (existingRig.leftLeg) existingRig.leftLeg.hip.visible = false;
              if (existingRig.rightLeg) existingRig.rightLeg.hip.visible = false;
            }

            // Rich matching fabric texture/color seamlessly extending UP into the GLB shirt hem!
            const lowerWidth = Math.max(0.27, Math.min(0.34, (size.x * scale) * 0.44));
            const lowerColor = role === 'ali' ? '#1e3a52' : role === 'neela' ? '#521b2b' : role === 'jabbar' ? '#1e2430' : '#131a18';
            const lowerMat = new THREE.MeshStandardMaterial({ color: lowerColor, roughness: 0.78, side: THREE.FrontSide });
            const garment = new THREE.Mesh(
              new THREE.CylinderGeometry(lowerWidth * 0.9, lowerWidth * 1.04, 1.18, 16),
              lowerMat
            );
            garment.position.set(0, 0.59, 0);
            garment.scale.set(1, 1, 0.74);
            existingRig.root.add(garment);

            // Grounded contact shadow disc so the character sits solidly on the wet road!
            const shadowDisc = new THREE.Mesh(
              new THREE.CircleGeometry(0.42, 18),
              new THREE.MeshBasicMaterial({ color: '#030509', transparent: true, opacity: 0.55, depthWrite: false })
            );
            shadowDisc.rotation.x = -Math.PI / 2;
            shadowDisc.position.y = 0.025;
            existingRig.root.add(shadowDisc);

            // Balanced natural skin/cloth response (not washed out!)
            model.traverse((child) => {
              if (child.isMesh && child.material) {
                if (role === 'sohel') {
                  child.material.color = new THREE.Color('#2d3732');
                  child.material.emissive = new THREE.Color('#1f0e07');
                  child.material.emissiveIntensity = 0.28;
                  child.material.roughness = 0.3;
                } else {
                  child.material.emissive = new THREE.Color('#1c140e');
                  child.material.emissiveIntensity = 0.22;
                }
              }
            });
          }

          // Enable performance-friendly FrontSide shading (2x faster on Intel UHD / mobile WebView!)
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

          // If rigged animations exist inside the .glb, wire AnimationMixer!
          let mixer = null;
          if (gltf.animations && gltf.animations.length > 0) {
            mixer = new THREE.AnimationMixer(model);
            const idleClip = gltf.animations.find((c) => c.name.toLowerCase().includes('idle')) || gltf.animations[0];
            mixer.clipAction(idleClip).play();
          }

          const baseUpdate = existingRig.update;
          existingRig.update = (dt, t, playerPos) => {
            if (mixer) mixer.update(dt);
            baseUpdate(dt, t, playerPos);
            // Expressive live breathing & Bengali voice-synced nod/gesture bob on the real 3D mesh!
            if (existingRig.speaking) {
              const amp = existingRig.talkIntensity > 0 ? existingRig.talkIntensity : Math.abs(Math.sin(t * 14)) * 0.4;
              pivot.rotation.x = Math.sin(t * 4.5) * 0.06 + amp * 0.09;
              pivot.rotation.z = Math.cos(t * 3.1) * 0.04;
              pivot.position.y = amp * 0.018;
            } else {
              pivot.rotation.x *= 0.88;
              pivot.rotation.z *= 0.88;
              pivot.position.y = Math.sin(t * 2.1) * 0.008;
            }
          };

          console.log(`[Lane400] Loaded open-source 3D GLB (${isFullBody ? 'Full-Body' : 'Real 3D Sculpted Head/Bust'}) for ${role}!`);
          resolve({ model, pivot, mixer, isFullBody });
        },
        undefined,
        () => resolve(null)
      );
    });
  } catch {
    return null;
  }
}
