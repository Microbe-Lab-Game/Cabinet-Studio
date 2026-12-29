export function renderWireframe(canvas, state, rotY, rotX) {
  const ctx = canvas.getContext("2d");
  const W = canvas.width = canvas.clientWidth;
  const H = canvas.height = canvas.clientHeight;
  ctx.clearRect(0, 0, W, H);

  const units = state.viewMode === "single"
    ? state.units.filter(u => u.id === state.selectedUnitId)
    : state.units;

  const boxes = [];
  const tC = state.materials.carcass.thickness;
  const tF = state.materials.frame.thickness;
  const open = state.openAmount;
  const gap = 80;
  let offsetX = 0;

  for (const u of units) {
    for (let q = 0; q < (state.viewMode === "single" ? 1 : u.qty); q++) {
      const x0 = offsetX;
      // Carcass sides, bottom, top
      boxes.push({ x: x0, y: 0, z: 0, w: tC, h: u.height, d: u.depth, color: "#64748b" });
      boxes.push({ x: x0 + u.width - tC, y: 0, z: 0, w: tC, h: u.height, d: u.depth, color: "#64748b" });
      boxes.push({ x: x0 + tC, y: 0, z: state.rules.serviceVoid, w: u.width - 2 * tC, h: tC, d: u.depth - state.rules.serviceVoid, color: "#475569" });
      boxes.push({ x: x0 + tC, y: u.height - tC, z: u.depth - state.rules.topStretcherWidth, w: u.width - 2 * tC, h: tC, d: state.rules.topStretcherWidth, color: "#475569" });

      const hasDrawers = u.drawerCount > 0;
      const hasDoors = u.doorCount > 0;
      const drwZoneH = hasDrawers ? (hasDoors ? Math.round(u.height * 0.25) : u.height) : 0;
      const doorZoneH = hasDoors ? u.height - drwZoneH : 0;

      // Doors with OUTWARD (+Z) Y-axis hinge pivot
      if (hasDoors) {
        const count = u.doorCount === 2 ? 2 : 1;
        const dw = count === 2 ? (u.width - 3 * state.rules.doorReveal) / 2 : u.width - 2 * state.rules.doorReveal;
        const dh = doorZoneH - 2 * state.rules.doorReveal;
        const angle = open * (Math.PI * 0.52);

        for (let i = 0; i < count; i++) {
          const isLeft = count === 2 ? i === 0 : u.hingeSide !== "right";
          const dx = count === 2 ? x0 + state.rules.doorReveal + i * (dw + state.rules.doorReveal) : x0 + state.rules.doorReveal;
          const pivotX = isLeft ? dx : dx + dw;
          boxes.push({
            x: dx, y: state.rules.doorReveal, z: u.depth, w: dw, h: dh, d: tF,
            color: "#38bdf8",
            pivot: { x: pivotX, z: u.depth, angle: isLeft ? angle : -angle }
          });
        }
      }

      // Drawers slide straight forward (+Z)
      if (hasDrawers) {
        const eachH = drwZoneH / u.drawerCount;
        const slideOut = open * 280;
        for (let i = 0; i < u.drawerCount; i++) {
          const dy = doorZoneH + i * eachH + state.rules.doorReveal;
          boxes.push({
            x: x0 + state.rules.doorReveal, y: dy, z: u.depth + slideOut,
            w: u.width - 2 * state.rules.doorReveal, h: eachH - 2 * state.rules.doorReveal, d: tF,
            color: "#f59e0b"
          });
        }
      }
      offsetX += u.width + gap;
    }
  }

  const centerX = (offsetX - gap) / 2;
  const centerY = 360;
  const centerZ = 280;
  const scale = Math.min(W, H) / Math.max(950, offsetX + 200);

  function project(px, py, pz, pivot) {
    let x = px, y = py, z = pz;
    if (pivot) {
      const lx = x - pivot.x, lz = z - pivot.z;
      const c = Math.cos(pivot.angle), s = Math.sin(pivot.angle);
      x = pivot.x + lx * c - lz * s;
      z = pivot.z + lx * s + lz * c;
    }
    x -= centerX; y -= centerY; z -= centerZ;
    const cy = Math.cos(rotY), sy = Math.sin(rotY);
    const x1 = x * cy - z * sy;
    const z1 = x * sy + z * cy;
    const cx = Math.cos(rotX), sx = Math.sin(rotX);
    const y2 = y * cx - z1 * sx;
    const z2 = y * sx + z1 * cx;
    const persp = 1800 / (1800 - z2);
    return [W / 2 + x1 * scale * persp, H / 2 - y2 * scale * persp];
  }

  const edges = [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]];
  for (const b of boxes) {
    const pts = [
      [b.x, b.y, b.z], [b.x + b.w, b.y, b.z], [b.x + b.w, b.y + b.h, b.z], [b.x, b.y + b.h, b.z],
      [b.x, b.y, b.z + b.d], [b.x + b.w, b.y, b.z + b.d], [b.x + b.w, b.y + b.h, b.z + b.d], [b.x, b.y + b.h, b.z + b.d]
    ].map(p => project(p[0], p[1], p[2], b.pivot));

    ctx.strokeStyle = b.color;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (const [i, j] of edges) {
      ctx.moveTo(pts[i][0], pts[i][1]);
      ctx.lineTo(pts[j][0], pts[j][1]);
    }
    ctx.stroke();
  }
}
