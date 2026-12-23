// Circular GTA-style Minimap Radar (v3.0: Color-coded Dhaka vehicles, stealth cone indicator, shops, river & compass!)

const VEHICLE_COLORS = {
  bus: '#f472b6',
  police: '#60a5fa',
  cng: '#4ade80',
  rickshaw: '#fbbf24',
  suv: '#cbd5e1',
  sedan: '#94a3b8',
  bike: '#fb7185',
};

export function createMinimapRadar(canvas) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  const r = Math.min(w, h) / 2 - 4;
  const cx = w / 2;
  const cy = h / 2;

  return {
    draw({ playerX, playerZ, playerYaw, targets = [], vehicles = [], activeTargetId = null, ridingRickshaw = false }) {
      ctx.clearRect(0, 0, w, h);

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.clip();

      ctx.fillStyle = '#0c1422';
      ctx.fillRect(0, 0, w, h);

      const scale = 2.05;
      const toRadar = (wx, wz) => {
        const dx = wx - playerX;
        const dz = wz - playerZ;
        const cos = Math.cos(playerYaw);
        const sin = Math.sin(playerYaw);
        const rx = dx * cos - dz * sin;
        const ry = dx * sin + dz * cos;
        return [cx + rx * scale, cy + ry * scale];
      };

      // Sidewalk strips
      const swCorners = [
        toRadar(-10.5, 18),
        toRadar(10.5, 18),
        toRadar(10.5, -112),
        toRadar(-10.5, -112),
      ];
      ctx.fillStyle = '#3b2822';
      ctx.beginPath();
      ctx.moveTo(...swCorners[0]);
      swCorners.slice(1).forEach((p) => ctx.lineTo(...p));
      ctx.closePath();
      ctx.fill();

      // 4-Lane Asphalt Avenue Corridor
      const roadCorners = [
        toRadar(-7.8, 18),
        toRadar(7.8, 18),
        toRadar(7.8, -112),
        toRadar(-7.8, -112),
      ];
      ctx.fillStyle = '#283244';
      ctx.beginPath();
      ctx.moveTo(...roadCorners[0]);
      roadCorners.slice(1).forEach((p) => ctx.lineTo(...p));
      ctx.closePath();
      ctx.fill();

      // Buriganga river block at far end
      const rivCorners = [
        toRadar(-26, -110),
        toRadar(26, -110),
        toRadar(26, -148),
        toRadar(-26, -148),
      ];
      ctx.fillStyle = '#0c4a6e';
      ctx.beginPath();
      ctx.moveTo(...rivCorners[0]);
      rivCorners.slice(1).forEach((p) => ctx.lineTo(...p));
      ctx.closePath();
      ctx.fill();

      // Median yellow line
      const mStart = toRadar(0, 18);
      const mEnd = toRadar(0, -110);
      ctx.strokeStyle = 'rgba(234, 179, 8, 0.72)';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(...mStart);
      ctx.lineTo(...mEnd);
      ctx.stroke();
      ctx.setLineDash([]);

      // Color-coded Moving Dhaka Traffic Blips
      vehicles.forEach((v) => {
        const [vx, vy] = toRadar(v.x, v.z);
        ctx.fillStyle = VEHICLE_COLORS[v.type] || '#94a3b8';
        const sz = v.type === 'bus' ? 6.5 : 4.6;
        ctx.fillRect(vx - sz / 2, vy - sz / 2, sz, sz);
      });

      // POI / Objective pins
      targets.forEach((t) => {
        const [tx, ty] = toRadar(t.x, t.z);
        const isTarget = t.id === activeTargetId;
        let px = tx;
        let py = ty;
        const d = Math.hypot(tx - cx, ty - cy);
        if (isTarget && d > r - 8) {
          px = cx + ((tx - cx) / d) * (r - 8);
          py = cy + ((ty - cy) / d) * (r - 8);
        }
        if (d <= r - 4 || isTarget) {
          ctx.fillStyle = isTarget ? '#facc15' : t.color || '#38bdf8';
          ctx.beginPath();
          ctx.arc(px, py, isTarget ? 5.5 : 3.1, 0, Math.PI * 2);
          ctx.fill();
          if (isTarget) {
            ctx.strokeStyle = '#090b10';
            ctx.lineWidth = 1.6;
            ctx.stroke();
          }
        }
      });

      // Player triangle chevron at center (turns green when riding rickshaw!)
      ctx.fillStyle = ridingRickshaw ? '#4ade80' : '#f8fafc';
      ctx.beginPath();
      ctx.moveTo(cx, cy - 7.5);
      ctx.lineTo(cx - 5.2, cy + 5.2);
      ctx.lineTo(cx, cy + 2.5);
      ctx.lineTo(cx + 5.2, cy + 5.2);
      ctx.closePath();
      ctx.fill();

      ctx.restore();

      // Outer bezel + Ghat/North marker
      ctx.strokeStyle = ridingRickshaw ? '#4ade80' : '#eab308';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();

      const nAngle = -Math.PI / 2 + playerYaw;
      const nx = cx + Math.cos(nAngle) * (r - 1);
      const ny = cy + Math.sin(nAngle) * (r - 1);
      ctx.fillStyle = '#0c1017';
      ctx.beginPath();
      ctx.arc(nx, ny, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.font = '700 9px "Hind Siliguri", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('ঘাট', nx, ny + 0.5);
    },
  };
}
