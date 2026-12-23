import * as THREE from 'three';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

// High-DPI weathered Bengali signboard / banner / satirical billboard generator
export function createBengaliSignTexture({
  title,
  subtitle = '',
  footnote = '',
  bg = '#1b1e26',
  border = '#d97706',
  titleColor = '#fde68a',
  subColor = '#e2e8f0',
  width = 1024,
  height = 280,
  grime = true,
  fontSize = 82,
  subFontSize = 34,
  glow = false,
}) {
  const c = makeCanvas(width, height);
  const ctx = c.getContext('2d');

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, 'rgba(255,255,255,0.1)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(0,0,0,0.45)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = border;
  ctx.lineWidth = 14;
  ctx.strokeRect(12, 12, width - 24, height - 24);
  ctx.lineWidth = 3;
  ctx.strokeRect(28, 28, width - 56, height - 56);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 ${fontSize}px "Hind Siliguri", "Noto Serif Bengali", sans-serif`;
  ctx.shadowColor = glow ? titleColor : 'rgba(0,0,0,0.85)';
  ctx.shadowBlur = glow ? 14 : 8;
  ctx.fillStyle = titleColor;
  ctx.fillText(title, width / 2, subtitle ? (footnote ? height * 0.32 : height * 0.42) : height * 0.52);

  if (subtitle) {
    ctx.shadowBlur = 4;
    ctx.font = `600 ${subFontSize}px "Hind Siliguri", sans-serif`;
    ctx.fillStyle = subColor;
    ctx.fillText(subtitle, width / 2, footnote ? height * 0.62 : height * 0.74);
  }
  if (footnote) {
    ctx.shadowBlur = 2;
    ctx.font = `500 ${Math.round(subFontSize * 0.76)}px "Hind Siliguri", sans-serif`;
    ctx.fillStyle = '#fca5a5';
    ctx.fillText(footnote, width / 2, height * 0.82);
  }

  if (grime) {
    ctx.shadowBlur = 0;
    for (let i = 0; i < 36; i++) {
      ctx.fillStyle = `rgba(24,14,8,${Math.random() * 0.12})`;
      ctx.fillRect(Math.random() * width, 0, 1 + Math.random() * 4, 24 + Math.random() * (height * 0.6));
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// Satirical Old Dhaka Rooftop Billboard
export function createBillboardTexture({ headline, subline, fineprint, bg = '#0f3052', accent = '#facc15', wave = true }) {
  const c = makeCanvas(1024, 512);
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 512);

  if (wave) {
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    [310, 270, 230, 180].forEach((top, i) => {
      ctx.fillRect(720 + i * 56, top, 40, 440 - top);
    });
    ctx.fillStyle = '#2563eb';
    ctx.beginPath();
    ctx.moveTo(680, 410);
    for (let x = 680; x <= 1024; x += 40) {
      ctx.lineTo(x, 400 + Math.sin(x * 0.04) * 16);
    }
    ctx.lineTo(1024, 512);
    ctx.lineTo(680, 512);
    ctx.closePath();
    ctx.fill();
  }

  ctx.strokeStyle = '#1f2937';
  ctx.lineWidth = 22;
  ctx.strokeRect(11, 11, 1002, 490);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = '700 84px "Noto Serif Bengali", "Hind Siliguri", sans-serif';
  ctx.fillStyle = accent;
  ctx.fillText(headline, 58, 170);

  ctx.font = '600 44px "Hind Siliguri", sans-serif';
  ctx.fillStyle = '#f8fafc';
  ctx.fillText(subline, 58, 290);

  ctx.font = '600 32px "Hind Siliguri", sans-serif';
  ctx.fillStyle = '#cbd5e1';
  ctx.fillText(fineprint, 58, 390);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// High-Res Rain-Soaked Dhaka Multi-Lane Asphalt Texture (with wet puddles & crisp 4-lane markings!)
export function createDhakaAsphaltTexture() {
  const c = makeCanvas(1024, 2048);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#2c313a';
  ctx.fillRect(0, 0, 1024, 2048);

  // Fine asphalt aggregate & tire tracks
  for (let i = 0; i < 1400; i++) {
    const shade = 36 + Math.floor(Math.random() * 28);
    ctx.fillStyle = `rgba(${shade}, ${shade + 3}, ${shade + 7}, 0.25)`;
    ctx.fillRect(Math.random() * 1024, Math.random() * 2048, 8 + Math.random() * 48, 12 + Math.random() * 68);
  }

  // Dark glossy wet rain puddles along wheel ruts
  for (let i = 0; i < 38; i++) {
    const px = 110 + Math.random() * 804;
    const py = Math.random() * 2048;
    const rx = 28 + Math.random() * 65;
    const ry = 45 + Math.random() * 120;
    const pg = ctx.createRadialGradient(px, py, 4, px, py, Math.max(rx, ry));
    pg.addColorStop(0, 'rgba(14, 19, 28, 0.62)');
    pg.addColorStop(0.7, 'rgba(20, 26, 36, 0.32)');
    pg.addColorStop(1, 'rgba(28, 34, 44, 0)');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Old Dhaka road cracks & manhole covers
  ctx.strokeStyle = 'rgba(12, 14, 18, 0.62)';
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 36; i++) {
    let x = Math.random() * 1024;
    let y = Math.random() * 2048;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < 6; s++) {
      x += (Math.random() - 0.5) * 42;
      y += Math.random() * 38;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Crisp edge yellow lines + dashed white lane dividers separating L1/L2 and R1/R2
  ctx.fillStyle = 'rgba(234, 179, 8, 0.55)';
  ctx.fillRect(24, 0, 8, 2048);
  ctx.fillRect(992, 0, 8, 2048);

  ctx.fillStyle = 'rgba(241, 245, 249, 0.88)';
  for (let y = 36; y < 2048; y += 220) {
    ctx.fillRect(250, y, 14, 110);
    ctx.fillRect(760, y, 14, 110);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 7);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// Wet Puddle Specular/Roughness Map (dark pixels = mirror-wet puddles, bright pixels = rough asphalt!)
export function createAsphaltRoughnessTexture() {
  const c = makeCanvas(512, 1024);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#b8b8b8'; // ~0.72 base roughness
  ctx.fillRect(0, 0, 512, 1024);

  for (let i = 0; i < 42; i++) {
    const px = 40 + Math.random() * 432;
    const py = Math.random() * 1024;
    const r = 30 + Math.random() * 75;
    const g = ctx.createRadialGradient(px, py, 4, px, py, r);
    g.addColorStop(0, '#181818'); // ~0.09 mirror-wet puddle!
    g.addColorStop(0.65, '#3a3a3a');
    g.addColorStop(1, 'rgba(184,184,184,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 7);
  return tex;
}

// Soft Additive Wet Road / Sidewalk Light-Pool Decal (zero PointLight GPU cost!)
export function createLightPoolTexture(inner = 'rgba(253, 224, 115, 0.44)', mid = 'rgba(245, 158, 11, 0.16)') {
  const c = makeCanvas(128, 128);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  g.addColorStop(0, inner);
  g.addColorStop(0.5, mid);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Striped Dhaka Shop Awning Canopy Texture
export function createStripedAwningTexture(mainColor = '#92400e', stripeColor = '#fef3c7') {
  const c = makeCanvas(256, 128);
  const ctx = c.getContext('2d');
  for (let x = 0; x < 256; x += 32) {
    ctx.fillStyle = (x / 32) % 2 === 0 ? mainColor : stripeColor;
    ctx.fillRect(x, 0, 32, 128);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fillRect(0, 108, 256, 20);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Classic Old Dhaka Wooden Carrom Board Texture
export function createCarromBoardTexture() {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#5c3317';
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = '#eab676';
  ctx.fillRect(18, 18, 220, 220);
  ctx.strokeStyle = '#7f1d1d';
  ctx.lineWidth = 3;
  ctx.strokeRect(36, 36, 184, 184);
  ctx.beginPath();
  ctx.arc(128, 128, 28, 0, Math.PI * 2);
  ctx.stroke();
  // 4 corner pockets
  ctx.fillStyle = '#111418';
  [[26, 26], [230, 26], [26, 230], [230, 230]].forEach(([px, py]) => {
    ctx.beginPath();
    ctx.arc(px, py, 10, 0, Math.PI * 2);
    ctx.fill();
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Red-and-tan interlocking brick Dhaka sidewalk texture
export function createSidewalkBrickTexture() {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#2d241f';
  ctx.fillRect(0, 0, 256, 256);
  const tones = ['#7b3f33', '#8c5342', '#9c7863', '#6b3830', '#8f6b56'];
  for (let r = 0; r < 16; r++) {
    const ox = r % 2 === 0 ? 0 : 16;
    for (let col = -1; col <= 8; col++) {
      ctx.fillStyle = tones[(r * 7 + col * 3 + 100) % tones.length];
      ctx.fillRect(col * 32 + ox + 2, r * 16 + 2, 28, 12);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1.5, 42);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Black-and-yellow striped Dhaka curb / median divider texture
export function createCurbStripeTexture() {
  const c = makeCanvas(256, 64);
  const ctx = c.getContext('2d');
  for (let x = 0; x < 256; x += 32) {
    ctx.fillStyle = (x / 32) % 2 === 0 ? '#eab308' : '#111418';
    ctx.fillRect(x, 0, 32, 64);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(28, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Old Dhaka aged apartment facade brick texture
export function createBrickTexture(tint = '#5a3629') {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = tint;
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 24) {
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.fillRect(0, y, 256, 2);
  }
  for (let i = 0; i < 180; i++) {
    ctx.fillStyle = `rgba(0,0,0,${Math.random() * 0.15})`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 4, 8);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Colorful Bangladeshi Rickshaw Hood Art
export function createRickshawArtTexture() {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#b91c1c';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, 236, 236);
  ctx.fillStyle = '#064e3b';
  ctx.fillRect(24, 170, 208, 62);
  ctx.fillStyle = '#fde047';
  ctx.textAlign = 'center';
  ctx.font = '700 28px "Hind Siliguri", sans-serif';
  ctx.fillText('পুরান ঢাকা এক্সপ্রেস', 128, 210);
  ctx.fillStyle = '#ec4899';
  ctx.beginPath();
  ctx.arc(128, 98, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fef08a';
  ctx.font = '700 26px "Hind Siliguri", sans-serif';
  ctx.fillText('সুপারহিট!', 128, 106);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Bangladesh Flag Texture
export function createBangladeshFlagTexture() {
  const c = makeCanvas(256, 160);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#006a4e';
  ctx.fillRect(0, 0, 256, 160);
  ctx.fillStyle = '#f42a41';
  ctx.beginPath();
  ctx.arc(116, 80, 46, 0, Math.PI * 2);
  ctx.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Shopfront shutter texture
export function createShutterTexture(color = '#2b3948') {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 12) {
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(0, y, 256, 3);
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.fillRect(0, y + 9, 256, 3);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createGraffitiTexture(text = '১০:৪৪') {
  const c = makeCanvas(512, 256);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 512, 256);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 132px "Noto Serif Bengali", "Hind Siliguri", sans-serif';
  ctx.fillStyle = 'rgba(185, 22, 22, 0.92)';
  ctx.fillText(text, 256, 118);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
