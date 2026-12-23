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
  grad.addColorStop(0, 'rgba(255,255,255,0.08)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(0,0,0,0.42)');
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
  tex.anisotropy = 2;
  return tex;
}

// Satirical Old Dhaka Rooftop Billboard (inspired by classic Dhaka city humor!)
export function createBillboardTexture({ headline, subline, fineprint, bg = '#0f3052', accent = '#facc15', wave = true }) {
  const c = makeCanvas(1024, 512);
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 512);

  // Graphic bars + wave decoration on right (like apartment/traffic billboard!)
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
  tex.anisotropy = 2;
  return tex;
}

// Dhaka Multi-Lane Cracked Asphalt Road Texture with dashed white lane lines!
export function createDhakaAsphaltTexture() {
  const c = makeCanvas(512, 1024);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#373c44';
  ctx.fillRect(0, 0, 512, 1024);

  // Subtle weathered patches & tyre wear
  for (let i = 0; i < 480; i++) {
    const shade = 44 + Math.floor(Math.random() * 24);
    ctx.fillStyle = `rgba(${shade}, ${shade + 2}, ${shade + 5}, 0.26)`;
    ctx.fillRect(Math.random() * 512, Math.random() * 1024, 10 + Math.random() * 44, 10 + Math.random() * 44);
  }

  // Cracks in Old Dhaka road
  ctx.strokeStyle = 'rgba(18, 20, 24, 0.55)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 24; i++) {
    let x = Math.random() * 512;
    let y = Math.random() * 1024;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < 5; s++) {
      x += (Math.random() - 0.5) * 32;
      y += Math.random() * 26;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Crisp dashed white lane divider lines on left & right carriageways
  ctx.fillStyle = 'rgba(236, 240, 245, 0.85)';
  for (let y = 24; y < 1024; y += 160) {
    ctx.fillRect(126, y, 10, 74);
    ctx.fillRect(376, y, 10, 74);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 8);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 2;
  return tex;
}

// Red-and-tan interlocking brick Dhaka sidewalk texture
export function createSidewalkBrickTexture() {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#332924';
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
  // Plaster seams & subtle grime
  for (let y = 0; y < 256; y += 24) {
    ctx.fillStyle = 'rgba(0,0,0,0.14)';
    ctx.fillRect(0, y, 256, 2);
  }
  for (let i = 0; i < 160; i++) {
    ctx.fillStyle = `rgba(0,0,0,${Math.random() * 0.14})`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 4, 8);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Colorful Bangladeshi Rickshaw Hood Art ("সুপারহিট! বাপের রাস্তা")
export function createRickshawArtTexture() {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#b91c1c';
  ctx.fillRect(0, 0, 256, 256);
  // Decorative floral yellow-green-teal border
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, 236, 236);
  ctx.fillStyle = '#064e3b';
  ctx.fillRect(28, 170, 200, 62);
  ctx.fillStyle = '#fde047';
  ctx.textAlign = 'center';
  ctx.font = '700 32px "Hind Siliguri", sans-serif';
  ctx.fillText('পুরান ঢাকা এক্সপ্রেস', 128, 212);
  ctx.fillStyle = '#f472b6';
  ctx.beginPath();
  ctx.arc(128, 100, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#facc15';
  ctx.font = '700 26px "Hind Siliguri", sans-serif';
  ctx.fillText('সুপারহিট!', 128, 108);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Bangladesh Flag Texture (dark green + centered slightly-offset red disc)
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

// Shopfront shutter texture with colorful Dhaka street art decals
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
