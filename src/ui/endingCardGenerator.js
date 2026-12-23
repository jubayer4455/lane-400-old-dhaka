// Social-Shareable 1200x630 Bengali Ending Poster Card Generator (downloads crisp JPG!)

export async function downloadEndingShareCard({ ending, state, totalClues, totalDeductions = 7, toBn }) {
  const c = document.createElement('canvas');
  c.width = 1200;
  c.height = 630;
  const ctx = c.getContext('2d');

  // Background base
  ctx.fillStyle = '#090e17';
  ctx.fillRect(0, 0, 1200, 630);

  // Load keyart background if available
  try {
    const img = await new Promise((resolve, reject) => {
      const im = new Image();
      im.crossOrigin = 'anonymous';
      im.onload = () => resolve(im);
      im.onerror = reject;
      im.src = './portraits/keyart.jpg';
    });
    ctx.globalAlpha = 0.34;
    ctx.drawImage(img, 0, 0, 1200, 630);
    ctx.globalAlpha = 1;
  } catch {
    // fallback solid gradient
  }

  const grad = ctx.createLinearGradient(0, 0, 1200, 630);
  grad.addColorStop(0, 'rgba(8, 12, 20, 0.94)');
  grad.addColorStop(0.6, 'rgba(13, 21, 36, 0.84)');
  grad.addColorStop(1, 'rgba(245, 174, 72, 0.22)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1200, 630);

  // Outer amber frame
  ctx.strokeStyle = '#f5ae48';
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 24, 1152, 582);

  // Kicker & Game Title
  ctx.fillStyle = '#3ec4b6';
  ctx.font = '700 24px "Hind Siliguri", sans-serif';
  ctx.fillText('পুরান ঢাকার ৪০০ নম্বর গলি | LANE 400: OLD DHAKA (v5.0)', 64, 86);

  // Ending Badge pill
  ctx.fillStyle = '#f5ae48';
  ctx.fillRect(64, 114, 250, 42);
  ctx.fillStyle = '#0c1017';
  ctx.font = '700 22px "JetBrains Mono", "Hind Siliguri", sans-serif';
  ctx.fillText(ending.badge.toUpperCase(), 82, 142);

  // Ending Title & Location
  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 64px "Noto Serif Bengali", "Hind Siliguri", sans-serif';
  ctx.fillText(ending.title, 64, 232);

  ctx.fillStyle = '#fde68a';
  ctx.font = '600 26px "Hind Siliguri", sans-serif';
  ctx.fillText(`স্থান: ${ending.location}`, 64, 278);

  // Wrapped summary text
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '500 24px "Hind Siliguri", sans-serif';
  const words = ending.text.split(' ');
  let line = '';
  let y = 334;
  const maxW = state.userPhotos?.length ? 720 : 1060;
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, 64, y);
      line = w;
      y += 36;
      if (y > 465) break;
    } else {
      line = test;
    }
  }
  if (line && y <= 465) ctx.fillText(line, 64, y);

  // Optional player's latest DSLR snapshot polaroid on right!
  if (state.userPhotos?.length) {
    try {
      const snapImg = await new Promise((resolve, reject) => {
        const im = new Image();
        im.onload = () => resolve(im);
        im.onerror = reject;
        im.src = state.userPhotos[0].dataUrl;
      });
      ctx.save();
      ctx.translate(825, 130);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 0, 310, 250);
      ctx.drawImage(snapImg, 12, 12, 286, 194);
      ctx.fillStyle = '#0f172a';
      ctx.font = '700 18px "Hind Siliguri", sans-serif';
      ctx.fillText(`রাফসানের DSLR স্ন্যাপ - ${state.userPhotos[0].time}`, 16, 232);
      ctx.restore();
    } catch {
      // ignore snapshot embed failure
    }
  }

  // Stats Footer Bar
  ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
  ctx.fillRect(64, 504, 1072, 68);
  ctx.strokeStyle = 'rgba(245, 174, 72, 0.5)';
  ctx.lineWidth = 2;
  ctx.strokeRect(64, 504, 1072, 68);

  const stats = [
    `এন্ডিং ট্রফি: ${toBn(state.discoveredEndings.length)}/৬`,
    `লুপ সংখ্যা: ${toBn(state.loop)}`,
    `সংগৃহীত ক্লু: ${toBn(state.clues.length)}/${toBn(totalClues)}`,
    `প্রমাণিত সত্য: ${toBn(state.deductions.length)}/${toBn(totalDeductions)}`,
  ];
  ctx.fillStyle = '#fde68a';
  ctx.font = '700 24px "Hind Siliguri", sans-serif';
  stats.forEach((st, idx) => {
    ctx.fillText(st, 92 + idx * 265, 546);
  });

  const url = c.toDataURL('image/jpeg', 0.92);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Lane400_${ending.badge.replace(/\s+/g, '_')}.jpg`;
  document.body.appendChild(a);
  a.click();
  a.remove();
}
