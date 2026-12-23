import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

// Drop-in realistic .glb loader for BOTH:
// 1. Real rigged humanoid .glb models (with embedded animations)
// 2. Open-source AI Image-to-3D textured .glb meshes (e.g., TencentARC/InstantMesh!)
// Auto-normalizes scale, grounds cleanly, applies rain-damp PBR sheen & live voice-synced animations!

const loader = new GLTFLoader();

export async function tryLoadRealisticGLB(role, targetScene, existingRig) {
  const url = `./models/${role}.glb`;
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

          // Measure raw bounding box cleanly
          const box = new THREE.Box3().setFromObject(model);
          const size = new THREE.Vector3();
          const center = new THREE.Vector3();
          box.getSize(size);
          box.getCenter(center);

          const isFullBody = size.y > size.x * 1.45;
          const targetHeight = isFullBody ? 1.80 : 0.86;
          const scale = targetHeight / Math.max(size.y, 0.001);
          model.scale.setScalar(scale);

          // Rotate 180° around Y so the REAL sculpted Bangladeshi face looks directly at the player!
          model.rotation.y = Math.PI;

          // Hide ALL legacy procedural head/torso/arm cylinders so ZERO old limbs ever poke through!
          existingRig.root.children.forEach((ch) => {
            if (ch.geometry?.type !== 'RingGeometry') ch.visible = false;
          });

          const pivot = new THREE.Group();
          pivot.add(model);

          if (isFullBody) {
            model.position.set(center.x * scale, -box.min.y * scale, center.z * scale);
          } else {
            // MATHEMATICALLY ZERO-GAP ALIGNMENT:
            // Seat exact bottom edge of GLB shirt/bust at y = 0.96m
            model.position.set(center.x * scale, 0.96 - box.min.y * scale, center.z * scale);

            // Tailored lower garment spans y = 0.00m -> y = 1.08m (12cm overlap INSIDE shirt hem!)
            const lowerWidth = Math.max(0.26, Math.min(0.32, (size.x * scale) * 0.42));
            const lowerColor = role === 'ali' ? '#1c3a57' : role === 'neela' ? '#581c2e' : role === 'jabbar' ? '#1f2937' : '#141c19';
            const lowerMat = new THREE.MeshStandardMaterial({ color: lowerColor, roughness: 0.72, side: THREE.FrontSide });
            const garment = new THREE.Mesh(
              new THREE.CylinderGeometry(lowerWidth * 0.9, lowerWidth * 1.04, 1.08, 16),
              lowerMat
            );
            garment.position.set(0, 0.54, 0);
            garment.scale.set(1, 1, 0.72);
            pivot.add(garment);

            // Dark crisp shoes anchored at ground y = 0.02m
            const shoeMat = new THREE.MeshStandardMaterial({ color: '#111418', roughness: 0.6 });
            [-0.1, 0.1].forEach((sx) => {
              const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.07, 0.22), shoeMat);
              shoe.position.set(sx, 0.035, 0.05);
              pivot.add(shoe);
            });

            // Grounded contact shadow disc
            const shadowDisc = new THREE.Mesh(
              new THREE.CircleGeometry(0.42, 18),
              new THREE.MeshBasicMaterial({ color: '#030509', transparent: true, opacity: 0.55, depthWrite: false })
            );
            shadowDisc.rotation.x = -Math.PI / 2;
            shadowDisc.position.y = 0.025;
            pivot.add(shadowDisc);

            // Natural balanced night shading on sculpted Bangladeshi skin/clothes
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

          existingRig.root.add(pivot);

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
