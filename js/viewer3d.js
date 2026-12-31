import { getDrawerHeights, isShakerDrawerFront } from "./engine.js";

export function renderWireframe(canvas, state, rotY, rotX, zoom = 1, panX = 0, panY = 0) {
  const ctx = canvas.getContext("2d");
  const W = canvas.width = canvas.clientWidth;
  const H = canvas.height = canvas.clientHeight;
  ctx.clearRect(0, 0, W, H);

  const units = state.viewMode === "single"
    ? state.units.filter(u => u.id === state.selectedUnitId)
    : state.units;

  const boxes = [];
  const tC = state.materials.carcass.thickness;
  const tB = state.materials.back.thickness;
  const tF = state.materials.frame.thickness;
  const tP = state.materials.panel.thickness;
  const tD = state.materials.drawerBox.thickness;
  const { rules, openAmount: open } = state;
  const gap = 80;
  let offsetX = 0;
  let maxH = 720;
  let maxD = 560;

  // zBias resolves co-planar ties (e.g., Shaker panel vs stiles/rails) without altering 3D geometry
  const addBox = (x, y, z, w, h, d, fill, stroke, pivot = null, zBias = 0) => {
    if (w <= 0 || h <= 0 || d <= 0) return;
    boxes.push({ x, y, z, w, h, d, fill, stroke, pivot, zBias });
  };

  for (const u of units) {
    const repeats = state.viewMode === "single" ? 1 : Math.max(1, u.qty);
    const isSink = u.unitType === "sink_base";
    const isBelfast = u.unitType === "belfast_sink";
    const belfastSinkH = isBelfast ? 250 : 0;
    const effectiveH = isBelfast ? u.height - belfastSinkH : u.height;
    if (u.height > maxH) maxH = u.height;
    if (u.depth > maxD) maxD = u.depth;

    for (let q = 0; q < repeats; q++) {
      const x0 = offsetX;
      const internalW = u.width - 2 * tC;
      const usableDepth = u.depth - rules.serviceVoid - tB;
      const sideH = u.construction === "full_height_sides" ? effectiveH : effectiveH - tC;
      const sideY = u.construction === "full_height_sides" ? 0 : tC;
      const bottomW = u.construction === "full_height_sides" ? internalW : u.width;
      const bottomX = u.construction === "full_height_sides" ? x0 + tC : x0;

      // Carcass outer sides
      addBox(x0, sideY, 0, tC, sideH, u.depth, "#f8fafc", "#334155");
      addBox(x0 + u.width - tC, sideY, 0, tC, sideH, u.depth, "#f8fafc", "#334155");

      // Bottom panel
      addBox(bottomX, 0, rules.serviceVoid + tB, bottomW, tC, usableDepth, "#f1f5f9", "#334155");

      // Back panel (omitted on sink units)
      if (!isSink && !isBelfast) {
        addBox(x0 + tC, 0, rules.serviceVoid, internalW, u.height, tB, "#e2e8f0", "#475569");
      }

      // Top stretchers / Belfast support deck
      if (isBelfast) {
        addBox(x0, effectiveH - tC, rules.serviceVoid + tB, u.width, tC, usableDepth, "#e2e8f0", "#0f172a");
        addBox(x0 + 10, effectiveH, rules.serviceVoid + tB, u.width - 20, belfastSinkH, u.depth - rules.serviceVoid - tB + 35, "#ffffff", "#64748b");
      } else if (isSink) {
        addBox(x0 + tC, u.height - rules.topStretcherWidth, u.depth - tC, internalW, rules.topStretcherWidth, tC, "#f1f5f9", "#334155");
        addBox(x0 + tC, u.height - tC, rules.serviceVoid + tB, internalW, tC, rules.topStretcherWidth, "#f1f5f9", "#334155");
      } else {
        addBox(x0 + tC, u.height - tC, u.depth - rules.topStretcherWidth, internalW, tC, rules.topStretcherWidth, "#f1f5f9", "#334155");
        addBox(x0 + tC, u.height - tC, rules.serviceVoid + tB, internalW, tC, rules.topStretcherWidth, "#f1f5f9", "#334155");
      }

      const hasDrawers = u.drawerCount > 0;
      const hasDoors = u.doorCount > 0;
      const drwHeights = getDrawerHeights(u, effectiveH);
      const drwZoneH = drwHeights.reduce((sum, h) => sum + h, 0);
      const doorZoneH = hasDoors ? Math.max(0, effectiveH - drwZoneH) : 0;

      // Adjustable shelves (flush to back panel, set back at front)
      if (!isSink && !isBelfast && u.shelfCount > 0 && doorZoneH > 0) {
        const shelfW = internalW - 2;
        const shelfD = usableDepth - rules.shelfSetback;
        for (let s = 1; s <= u.shelfCount; s++) {
          const sy = (doorZoneH / (u.shelfCount + 1)) * s;
          addBox(x0 + tC + 1, sy, rules.serviceVoid + tB, shelfW, tC, shelfD, "#f8fafc", "#475569");
        }
      }

            // Drawers (top-to-bottom custom heights)
      if (hasDrawers) {
        const slideOut = isSink ? 0 : open * Math.min(320, usableDepth * 0.65);
        const boxOuterW = internalW - 2 * rules.slideClearancePerSide;
        const boxD = Math.max(150, usableDepth - 40);

        let curTopY = effectiveH;
        for (let i = 0; i < drwHeights.length; i++) {
          const eachH = drwHeights[i];
          const dy = curTopY - eachH + rules.doorReveal;
          const frontZ = u.depth + slideOut;
          const boxH = Math.max(60, eachH - 55);

          if (!isSink) {
            const bx = x0 + tC + rules.slideClearancePerSide;
            const by = dy + 12;
            const bz = frontZ - boxD;
            addBox(bx, by, bz, tD, boxH, boxD, "#fef3c7", "#92400e");
            addBox(bx + boxOuterW - tD, by, bz, tD, boxH, boxD, "#fef3c7", "#92400e");
            addBox(bx + tD, by, bz, boxOuterW - 2 * tD, boxH, tD, "#fef3c7", "#92400e");
            addBox(bx + tD, by, bz + tD, boxOuterW - 2 * tD, tB, boxD - tD, "#fffbeb", "#b45309");
          }
          addBox(x0 + rules.doorReveal, dy, frontZ, u.width - 2 * rules.doorReveal, eachH - 2 * rules.doorReveal, tF, "#ffffff", "#d97706");
          curTopY -= eachH;
        }
      }


      // Shaker Doors (pivoting outward on Y axis)
      if (hasDoors) {
        const count = u.doorCount === 2 ? 2 : 1;
        const dw = count === 2
          ? (u.width - 3 * rules.doorReveal) / 2
          : u.width - 2 * rules.doorReveal;
        const dh = doorZoneH - 2 * rules.doorReveal;
        const stW = Math.min(rules.stileWidth, dw / 2 - 5);
        const rlW = Math.min(rules.railWidth, dh / 2 - 5);
        const angle = open * (Math.PI * 0.52);

        for (let i = 0; i < count; i++) {
          const isLeft = count === 2 ? i === 0 : u.hingeSide !== "right";
          const dx = count === 2
            ? x0 + rules.doorReveal + i * (dw + rules.doorReveal)
            : x0 + rules.doorReveal;
          const dy = rules.doorReveal;
          const pivotX = isLeft ? dx : dx + dw;
          const pivot = { x: pivotX, z: u.depth, angle: isLeft ? angle : -angle };

          // Recessed centre panel gets a small negative zBias so stiles/rails always render cleanly on top
          addBox(dx + stW, dy + rlW, u.depth + (tF - tP) / 2, dw - 2 * stW, dh - 2 * rlW, tP, "#e0f2fe", "#0369a1", pivot, -12);
          addBox(dx, dy, u.depth, stW, dh, tF, "#ffffff", "#0284c7", pivot, 0);
          addBox(dx + dw - stW, dy, u.depth, stW, dh, tF, "#ffffff", "#0284c7", pivot, 0);
          addBox(dx + stW, dy, u.depth, dw - 2 * stW, rlW, tF, "#ffffff", "#0284c7", pivot, 0);
          addBox(dx + stW, dy + dh - rlW, u.depth, dw - 2 * stW, rlW, tF, "#ffffff", "#0284c7", pivot, 0);
        }
      }

      offsetX += u.width + gap;
    }
  }

  const totalW = Math.max(600, offsetX - gap);
  const centerX = totalW / 2;
  const centerY = maxH / 2;
  const centerZ = maxD / 2;
  const sceneSpan = Math.max(totalW, maxH, maxD * 1.4);
  const scale = (Math.min(W, H) / (sceneSpan * 1.45)) * zoom;
  const camDist = Math.max(3200, sceneSpan * 2.8);

  function transform(px, py, pz, pivot) {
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
    const safeDenom = Math.max(400, camDist - z2);
    const persp = camDist / safeDenom;
    return {
      x: x1, y: y2, z: z2,
      sx: W / 2 + panX + x1 * scale * persp,
      sy: H / 2 + panY - y2 * scale * persp
    };
  }

  const faceDefs = [
    [0, 1, 2, 3], // back
    [4, 5, 6, 7], // front
    [0, 1, 5, 4], // bottom
    [2, 3, 7, 6], // top
    [0, 3, 7, 4], // left
    [1, 2, 6, 5]  // right
  ];

  const faces = [];
  for (const b of boxes) {
    const corners = [
      [b.x, b.y, b.z], [b.x + b.w, b.y, b.z], [b.x + b.w, b.y + b.h, b.z], [b.x, b.y + b.h, b.z],
      [b.x, b.y, b.z + b.d], [b.x + b.w, b.y, b.z + b.d], [b.x + b.w, b.y + b.h, b.z + b.d], [b.x, b.y + b.h, b.z + b.d]
    ].map(c => transform(c[0], c[1], c[2], b.pivot));

    // Box center in camera space — guarantees outward normals regardless of winding
    const bCenter = transform(b.x + b.w / 2, b.y + b.h / 2, b.z + b.d / 2, b.pivot);

    for (const idx of faceDefs) {
      const p0 = corners[idx[0]], p1 = corners[idx[1]], p2 = corners[idx[2]], p3 = corners[idx[3]];
      const fcx = (p0.x + p1.x + p2.x + p3.x) / 4;
      const fcy = (p0.y + p1.y + p2.y + p3.y) / 4;
      const fcz = (p0.z + p1.z + p2.z + p3.z) / 4;

      // Cross-product normal
      const ux = p1.x - p0.x, uy = p1.y - p0.y, uz = p1.z - p0.z;
      const vx = p2.x - p0.x, vy = p2.y - p0.y, vz = p2.z - p0.z;
      let nx = uy * vz - uz * vy;
      let ny = uz * vx - ux * vz;
      let nz = ux * vy - uy * vx;

      // Orient normal strictly outward from the box center
      const outX = fcx - bCenter.x, outY = fcy - bCenter.y, outZ = fcz - bCenter.z;
      if (nx * outX + ny * outY + nz * outZ < 0) {
        nx = -nx; ny = -ny; nz = -nz;
      }

      // Cull faces pointing away from camera (0, 0, camDist)
      const camDot = nx * (-fcx) + ny * (-fcy) + nz * (camDist - fcz);
      if (camDot <= 0) continue;

      faces.push({
        pts: [p0, p1, p2, p3],
        sortZ: fcz + b.zBias,
        fill: b.fill,
        stroke: b.stroke
      });
    }
  }

  faces.sort((a, b) => a.sortZ - b.sortZ);

  ctx.lineJoin = "round";
  ctx.lineWidth = 1.1;
  for (const f of faces) {
    ctx.beginPath();
    ctx.moveTo(f.pts[0].sx, f.pts[0].sy);
    ctx.lineTo(f.pts[1].sx, f.pts[1].sy);
    ctx.lineTo(f.pts[2].sx, f.pts[2].sy);
    ctx.lineTo(f.pts[3].sx, f.pts[3].sy);
    ctx.closePath();
    ctx.fillStyle = f.fill;
    ctx.fill();
    ctx.strokeStyle = f.stroke;
    ctx.stroke();
  }
}
