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

  // layer: 0 = inner carcass (back/bottom/shelf/stretchers), 1 = drawers, 2 = outer sides, 3 = doors
  const addBox = (x, y, z, w, h, d, fill, stroke, layer = 0, pivot = null) => {
    if (w <= 0 || h <= 0 || d <= 0) return;
    boxes.push({ x, y, z, w, h, d, fill, stroke, layer, pivot });
  };

  for (const u of units) {
    const repeats = state.viewMode === "single" ? 1 : Math.max(1, u.qty);
    const isSink = u.unitType === "sink_base";
    const isBelfast = u.unitType === "belfast_sink";
    const belfastSinkH = isBelfast ? 250 : 0;
    const effectiveH = isBelfast ? u.height - belfastSinkH : u.height;

    for (let q = 0; q < repeats; q++) {
      const x0 = offsetX;
      const internalW = u.width - 2 * tC;
      const usableDepth = u.depth - rules.serviceVoid - tB;
      const sideH = u.construction === "full_height_sides" ? effectiveH : effectiveH - tC;
      const sideY = u.construction === "full_height_sides" ? 0 : tC;
      const bottomW = u.construction === "full_height_sides" ? internalW : u.width;
      const bottomX = u.construction === "full_height_sides" ? x0 + tC : x0;

      // Layer 0: Back panel (omitted on sink units)
      if (!isSink && !isBelfast) {
        addBox(x0 + tC, 0, rules.serviceVoid, internalW, u.height, tB, "#e2e8f0", "#475569", 0);
      }

      // Layer 0: Bottom panel
      addBox(bottomX, 0, rules.serviceVoid + tB, bottomW, tC, usableDepth, "#f1f5f9", "#334155", 0);

      // Layer 0: Top stretchers / Belfast support deck
      if (isBelfast) {
        addBox(x0, effectiveH - tC, rules.serviceVoid + tB, u.width, tC, usableDepth, "#e2e8f0", "#0f172a", 0);
        addBox(x0 + 10, effectiveH, rules.serviceVoid + tB, u.width - 20, belfastSinkH, u.depth - rules.serviceVoid - tB + 35, "#ffffff", "#64748b", 2);
      } else if (isSink) {
        addBox(x0 + tC, u.height - rules.topStretcherWidth, u.depth - tC, internalW, rules.topStretcherWidth, tC, "#f1f5f9", "#334155", 0);
        addBox(x0 + tC, u.height - tC, rules.serviceVoid + tB, internalW, tC, rules.topStretcherWidth, "#f1f5f9", "#334155", 0);
      } else {
        addBox(x0 + tC, u.height - tC, u.depth - rules.topStretcherWidth, internalW, tC, rules.topStretcherWidth, "#f1f5f9", "#334155", 0);
        addBox(x0 + tC, u.height - tC, rules.serviceVoid + tB, internalW, tC, rules.topStretcherWidth, "#f1f5f9", "#334155", 0);
      }

      const hasDrawers = u.drawerCount > 0;
      const hasDoors = u.doorCount > 0;
      const drwZoneH = hasDrawers ? (hasDoors ? Math.round(effectiveH * 0.25) : effectiveH) : 0;
      const doorZoneH = hasDoors ? effectiveH - drwZoneH : 0;

      // Layer 0: Adjustable shelves (flush to back panel, set back at front)
      if (!isSink && !isBelfast && u.shelfCount > 0 && doorZoneH > 0) {
        const shelfW = internalW - 2;
        const shelfD = usableDepth - rules.shelfSetback;
        for (let s = 1; s <= u.shelfCount; s++) {
          const sy = (doorZoneH / (u.shelfCount + 1)) * s;
          addBox(x0 + tC + 1, sy, rules.serviceVoid + tB, shelfW, tC, shelfD, "#f8fafc", "#475569", 0);
        }
      }

      // Layer 1: Drawers (inside boxes + sliding fronts)
      if (hasDrawers) {
        const eachH = drwZoneH / u.drawerCount;
        const slideOut = isSink ? 0 : open * Math.min(320, usableDepth * 0.65);
        const boxOuterW = internalW - 2 * rules.slideClearancePerSide;
        const boxD = Math.max(150, usableDepth - 40);
        const boxH = Math.max(70, eachH - 55);

        for (let i = 0; i < u.drawerCount; i++) {
          const dy = doorZoneH + i * eachH + rules.doorReveal;
          const frontZ = u.depth + slideOut;
          if (!isSink) {
            const bx = x0 + tC + rules.slideClearancePerSide;
            const by = dy + 12;
            const bz = frontZ - boxD;
            addBox(bx, by, bz, tD, boxH, boxD, "#fef3c7", "#92400e", 1);
            addBox(bx + boxOuterW - tD, by, bz, tD, boxH, boxD, "#fef3c7", "#92400e", 1);
            addBox(bx + tD, by, bz, boxOuterW - 2 * tD, boxH, tD, "#fef3c7", "#92400e", 1);
            addBox(bx + tD, by, bz + tD, boxOuterW - 2 * tD, tB, boxD - tD, "#fffbeb", "#b45309", 1);
          }
          addBox(x0 + rules.doorReveal, dy, frontZ, u.width - 2 * rules.doorReveal, eachH - 2 * rules.doorReveal, tF, "#ffffff", "#d97706", 3);
        }
      }

      // Layer 2: Carcass outer sides (occludes inner shelves & closed drawer boxes)
      addBox(x0, sideY, 0, tC, sideH, u.depth, "#f8fafc", "#334155", 2);
      addBox(x0 + u.width - tC, sideY, 0, tC, sideH, u.depth, "#f8fafc", "#334155", 2);

      // Layer 3: Shaker Doors (always rendered cleanly outside carcass)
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

          addBox(dx, dy, u.depth, stW, dh, tF, "#ffffff", "#0284c7", 3, pivot);
          addBox(dx + dw - stW, dy, u.depth, stW, dh, tF, "#ffffff", "#0284c7", 3, pivot);
          addBox(dx + stW, dy, u.depth, dw - 2 * stW, rlW, tF, "#ffffff", "#0284c7", 3, pivot);
          addBox(dx + stW, dy + dh - rlW, u.depth, dw - 2 * stW, rlW, tF, "#ffffff", "#0284c7", 3, pivot);
          addBox(dx + stW, dy + rlW, u.depth + (tF - tP) / 2, dw - 2 * stW, dh - 2 * rlW, tP, "#e0f2fe", "#0369a1", 3, pivot);
        }
      }

      offsetX += u.width + gap;
    }
  }

  const centerX = Math.max(0, (offsetX - gap) / 2);
  const centerY = 360;
  const centerZ = 280;
  const scale = (Math.min(W, H) / Math.max(920, offsetX + 260)) * zoom;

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
    const persp = 1800 / (1800 - z2);
    return {
      sx: W / 2 + panX + x1 * scale * persp,
      sy: H / 2 + panY - y2 * scale * persp,
      z: z2
    };
  }

  // Faces ordered with outward winding for back-face culling
  const faceDefs = [
    [0, 3, 2, 1], // back (-Z)
    [4, 5, 6, 7], // front (+Z)
    [0, 1, 5, 4], // bottom (-Y)
    [3, 7, 6, 2], // top (+Y)
    [0, 4, 7, 3], // left (-X)
    [1, 2, 6, 5]  // right (+X)
  ];

  const faces = [];
  for (const b of boxes) {
    const corners = [
      [b.x, b.y, b.z], [b.x + b.w, b.y, b.z], [b.x + b.w, b.y + b.h, b.z], [b.x, b.y + b.h, b.z],
      [b.x, b.y, b.z + b.d], [b.x + b.w, b.y, b.z + b.d], [b.x + b.w, b.y + b.h, b.z + b.d], [b.x, b.y + b.h, b.z + b.d]
    ].map(c => transform(c[0], c[1], c[2], b.pivot));

    for (const idx of faceDefs) {
      const p0 = corners[idx[0]], p1 = corners[idx[1]], p2 = corners[idx[2]];
      // Back-face culling in screen space
      const cross = (p1.sx - p0.sx) * (p2.sy - p0.sy) - (p1.sy - p0.sy) * (p2.sx - p0.sx);
      if (cross >= 0) continue;

      const avgZ = (corners[idx[0]].z + corners[idx[1]].z + corners[idx[2]].z + corners[idx[3]].z) / 4;
      faces.push({ pts: idx.map(i => corners[i]), avgZ, layer: b.layer, fill: b.fill, stroke: b.stroke });
    }
  }

  // Sort by structural layer first, then back-to-front depth within each layer
  faces.sort((a, b) => a.layer - b.layer || a.avgZ - b.avgZ);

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
