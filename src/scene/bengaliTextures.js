import * as THREE from 'three';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

// High-DPI weathered Bengali signboard / banner texture generator
export function createBengaliSignTexture({
  title,
  subtitle = '',
  bg = '#1b1e26',
  border = '#d97706',
  titleColor = '#fde68a',
  subColor = '#e2e8f0',
  width = 1024,
  height = 280,
  grime = true,
  fontSize = 86,
  subFontSize = 36,
  glow = false,
}) {
  const c = makeCanvas(width, height);
  const ctx = c.getContext('2d');

  // Base painted tin/wood board
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle vertical weathered shading
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, 'rgba(255,255,255,0.08)');
  grad.addColorStop(0.5, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(0,0,0,0.45)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Outer retro border
  ctx.strokeStyle = border;
  ctx.lineWidth = 14;
  ctx.strokeRect(14, 14, width - 28, height - 28);
  ctx.lineWidth = 4;
  ctx.strokeRect(30, 30, width - 60, height - 60);

  // Corner bolts
  const bolts = [[46, 46], [width - 46, 46], [46, height - 46], [width - 46, height - 46]];
  ctx.fillStyle = '#3f3f46';
  bolts.forEach(([x, y]) => {
    ctx.beginPath();
    ctx.arc(x, y, 7, 0, Math.PI * 2);
    ctx.fill();
  });

  // Main Bengali title
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 ${fontSize}px "Hind Siliguri", "Noto Serif Bengali", sans-serif`;
  if (glow) {
    ctx.shadowColor = titleColor;
    ctx.shadowBlur = 18;
  } else {
    ctx.shadowColor = 'rgba(0,0,0,0.8)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 4;
  }
  ctx.fillStyle = titleColor;
  ctx.fillText(title, width / 2, subtitle ? height * 0.42 : height * 0.52);

  if (subtitle) {
    ctx.shadowBlur = 4;
    ctx.font = `600 ${subFontSize}px "Hind Siliguri", sans-serif`;
    ctx.fillStyle = subColor;
    ctx.fillText(subtitle, width / 2, height * 0.74);
  }

  // Rain streaks & Old Dhaka rust grime
  if (grime) {
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    for (let i = 0; i < 60; i++) {
      ctx.fillStyle = `rgba(30, 18, 10, ${Math.random() * 0.14})`;
      const x = Math.random() * width;
      const w = 1 + Math.random() * 5;
      const h = 30 + Math.random() * (height * 0.7);
      ctx.fillRect(x, 0, w, h);
    }
    for (let i = 0; i < 260; i++) {
      ctx.fillStyle = `rgba(0,0,0,${Math.random() * 0.14})`;
      ctx.fillRect(Math.random() * width, Math.random() * height, 4, 4);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 2;
  tex.generateMipmaps = true;
  return tex;
}

// Old Dhaka aged brick wall texture
export function createBrickTexture(tint = '#5a3629') {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#231b18'; // mortar
  ctx.fillRect(0, 0, 512, 512);

  const rows = 16;
  const cols = 6;
  const bw = 512 / cols;
  const bh = 512 / rows;

  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 0 ? 0 : bw / 2;
    for (let col = -1; col <= cols; col++) {
      const shade = 0.78 + Math.random() * 0.36;
      ctx.fillStyle = tint;
      ctx.globalAlpha = shade;
      ctx.fillRect(col * bw + offset + 3, r * bh + 3, bw - 6, bh - 6);
    }
  }
  ctx.globalAlpha = 1;

  // Damp moss & rain grime at bottom
  const damp = ctx.createLinearGradient(0, 260, 0, 512);
  damp.addColorStop(0, 'rgba(10,18,12,0)');
  damp.addColorStop(1, 'rgba(10,16,12,0.58)');
  ctx.fillStyle = damp;
  ctx.fillRect(0, 260, 512, 252);

  for (let i = 0; i < 400; i++) {
    ctx.fillStyle = `rgba(0,0,0,${Math.random() * 0.16})`;
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 3, 6);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1.5);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Wet rain-slick brick/asphalt road texture
export function createWetRoadTexture() {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#14171d';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle wet cobblestones/bricks
  for (let r = 0; r < 24; r++) {
    for (let col = 0; col < 12; col++) {
      const ox = r % 2 === 0 ? 0 : 21;
      const v = 18 + Math.floor(Math.random() * 20);
      ctx.fillStyle = `rgb(${v}, ${v + 2}, ${v + 6})`;
      ctx.fillRect(col * 43 + ox + 1, r * 22 + 1, 40, 19);
    }
  }

  // Dark puddles
  for (let i = 0; i < 14; i++) {
    const px = Math.random() * 512;
    const py = Math.random() * 512;
    const rx = 30 + Math.random() * 80;
    const ry = 20 + Math.random() * 60;
    const g = ctx.createRadialGradient(px, py, 4, px, py, rx);
    g.addColorStop(0, 'rgba(60, 80, 110, 0.25)');
    g.addColorStop(1, 'rgba(10, 14, 20, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 16);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Corrugated tin roof / pharmacy shutter texture
export function createShutterTexture(color = '#2b3948') {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 16) {
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(0, y, 512, 4);
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.fillRect(0, y + 12, 512, 4);
  }
  // Rust streaks
  for (let i = 0; i < 25; i++) {
    ctx.fillStyle = `rgba(92, 42, 20, ${0.08 + Math.random() * 0.22})`;
    ctx.fillRect(Math.random() * 512, 0, 6 + Math.random() * 14, 200 + Math.random() * 312);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Red painted "১০:৪৪" graffiti decal
export function createGraffitiTexture(text = '১০:৪৪') {
  const c = makeCanvas(512, 256);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 512, 256);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 132px "Noto Serif Bengali", "Hind Siliguri", sans-serif';
  ctx.fillStyle = 'rgba(185, 22, 22, 0.92)';
  ctx.shadowColor = 'rgba(120,0,0,0.75)';
  ctx.shadowBlur = 12;
  ctx.fillText(text, 256, 118);

  // Blood/paint drips
  for (let i = 0; i < 14; i++) {
    const x = 90 + Math.random() * 330;
    const y = 148 + Math.random() * 18;
    const h = 16 + Math.random() * 68;
    ctx.fillStyle = 'rgba(165, 16, 16, 0.85)';
    ctx.fillRect(x, y, 4 + Math.random() * 5, h);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
