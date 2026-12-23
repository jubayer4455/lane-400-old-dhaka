// Circular GTA-style Minimap Radar showing Old Dhaka avenue, shops, river, traffic blips & active objective!

export function createMinimapRadar(canvas) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  const r = Math.min(w, h) / 2 - 4;
  const cx = w / 2;
  const cy = h / 2;

  return {
    draw({ playerX, playerZ, playerYaw, targets = [], vehicles = [], activeTargetId = null }) {
      ctx.clearRect(0, 0, w, h);

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.clip();

      // Radar background
      ctx.fillStyle = '#0e1623';
      ctx.fillRect(0, 0, w, h);

      const scale = 2.05; // pixels per meter
      const toRadar = (wx, wz) => {
        const dx = wx - playerX;
        const dz = wz - playerZ;
        // North-up rotated to player yaw so forward is ALWAYS UP!
        const cos = Math.cos(playerYaw);
        const sin = Math.sin(playerYaw);
        const rx = dx * cos - dz * sin;
        const ry = dx * sin + dz * cos;
        return [cx + rx * scale, cy + ry * scale];
      };

      // Draw Avenue Road Corridor (world x: -8..8, z: 18..-112)
      const roadCorners = [
        toRadar(-7.5, 18),
        toRadar(7.5, 18),
        toRadar(7.5, -112),
        toRadar(-7.5, -112),
      ];
      ctx.fillStyle = '#2d3748';
      ctx.beginPath();
      ctx.moveTo(...roadCorners[0]);
      roadCorners.slice(1).forEach((p) => ctx.lineTo(...p));
      ctx.closePath();
      ctx.fill();

      // Buriganga river block at far end (z: -112..-140)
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

      // Median dashed yellow line
      const mStart = toRadar(0, 18);
      const mEnd = toRadar(0, -110);
      ctx.strokeStyle = 'rgba(234, 179, 8, 0.65)';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(...mStart);
      ctx.lineTo(...mEnd);
      ctx.stroke();
      ctx.setLineDash([]);

      // Moving traffic blips
      ctx.fillStyle = '#94a3b8';
      vehicles.forEach((v) => {
        const [vx, vy] = toRadar(v.x, v.z);
        ctx.fillRect(vx - 2.5, vy - 2.5, 5, 5);
      });

      // POI / Objective pins
      targets.forEach((t) => {
        const [tx, ty] = toRadar(t.x, t.z);
        const isTarget = t.id === activeTargetId;
        // Clamp active objective arrow to rim of radar so player ALWAYS sees direction!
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
          ctx.arc(px, py, isTarget ? 5.2 : 3.0, 0, Math.PI * 2);
          ctx.fill();
          if (isTarget) {
            ctx.strokeStyle = '#090b10';
            ctx.lineWidth = 1.5;
            ctx.stroke();
          }
        }
      });

      // Player triangle chevron at center (pointing UP)
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.moveTo(cx, cy - 7);
      ctx.lineTo(cx - 5, cy + 5);
      ctx.lineTo(cx, cy + 2.5);
      ctx.lineTo(cx + 5, cy + 5);
      ctx.closePath();
      ctx.fill();

      ctx.restore();

      // Clean solid outer bezel
      ctx.strokeStyle = '#eab308';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    },
  };
}
