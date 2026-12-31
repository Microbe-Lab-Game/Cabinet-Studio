import { getDrawerHeights, isShakerDrawerFront } from "./engine.js";

export function renderWireframe(canvas, state, rotY = 0.55, rotX = 0.35, zoom = 1, panX = 0, panY = 0) {
  if (!canvas) return;
  const rect = canvas.getBoundingClientRect();
  const w = rect.width || 900;
  const h = rect.height || 540;
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);

  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);

  // Subtle blueprint background
  ctx.fillStyle = "#f8fafc";
  ctx.fillRect(0, 0, w, h);

  const allUnits = state.units || [];
  const units = state.viewMode === "single"
    ? allUnits.filter(u => u.id === state.selectedUnitId)
    : allUnits;

  if (!units.length) return;

  const { rules, materials } = state;
  const tC = materials.carcass.thickness;
  const tB = materials.back.thickness;
  const tF = materials.frame.thickness;
  const tD = materials.drawerBox.thickness;
  const open = state.openAmount || 0;

  // Compute total scene span for automatic centering & scaling
  const gap = 80;
  const totalW = units.reduce((sum, u) => sum + u.width, 0) + gap * Math.max(0, units.length - 1);
  const maxH = Math.max(...units.map(u => u.height), 720);
  const maxD = Math.max(...units.map(u => u.depth), 560);

  const cx = totalW / 2;
  const cy = maxH / 2;
  const cz = maxD / 2;

  const baseScale = Math.min((w * 0.68) / Math.max(totalW, 600), (h * 0.68) / Math.max(maxH, 720));
  const scale = baseScale * zoom;

  const cosY = Math.cos(rotY), sinY = Math.sin(rotY);
  const cosX = Math.cos(rotX), sinX = Math.sin(rotX);

  function transformPt(x, y, z) {
    const dx = x - cx;
    const dy = y - cy;
    const dz = z - cz;
    const rx = dx * cosY - dz * sinY;
    const rz = dx * sinY + dz * cosY;
    const ry = dy * cosX - rz * sinX;
    const fz = dy * sinX + rz * cosX;
    return {
      x: w / 2 + panX + rx * scale,
      y: h / 2 + panY - ry * scale,
      z: fz
    };
  }

  const faces = [];

  function pushFace(pts, fill, stroke, hingePivot = null, hingeAngle = 0) {
    const t = pts.map(p => {
      let [px, py, pz] = p;
      if (hingePivot && hingeAngle !== 0) {
        const lx = px - hingePivot.x;
        const lz = pz - hingePivot.z;
        const ca = Math.cos(hingeAngle);
        const sa = Math.sin(hingeAngle);
        // +angle rotates +X (left-hinged door) outward into +Z
        // -angle rotates -X (right-hinged door) outward into +Z
        px = hingePivot.x + lx * ca - lz * sa;
        pz = hingePivot.z + lx * sa + lz * ca;
      }
      return transformPt(px, py, pz);
    });
    const depth = (t[0].z + t[1].z + t[2].z + t[3].z) / 4;
    faces.push({ pts: t, depth, fill, stroke });
  }

  function addBox(x, y, z, bw, bh, bd, fill = "#e2e8f0", stroke = "#334155", hingePivot = null, hingeAngle = 0) {
    if (bw <= 0 || bh <= 0 || bd <= 0) return;
    const x1 = x + bw, y1 = y + bh, z1 = z + bd;
    // Front (+Z) & Back (-Z)
    pushFace([[x, y, z1], [x1, y, z1], [x1, y1, z1], [x, y1, z1]], fill, stroke, hingePivot, hingeAngle);
    pushFace([[x, y, z], [x, y1, z], [x1, y1, z], [x1, y, z]], fill, stroke, hingePivot, hingeAngle);
    // Left (-X) & Right (+X)
    pushFace([[x, y, z], [x, y, z1], [x, y1, z1], [x, y1, z]], fill, stroke, hingePivot, hingeAngle);
    pushFace([[x1, y, z], [x1, y1, z], [x1, y1, z1], [x1, y, z1]], fill, stroke, hingePivot, hingeAngle);
    // Top (+Y) & Bottom (-Y)
    pushFace([[x, y1, z], [x, y1, z1], [x1, y1, z1], [x1, y1, z]], fill, stroke, hingePivot, hingeAngle);
    pushFace([[x, y, z], [x1, y, z], [x1, y, z1], [x, y, z1]], fill, stroke, hingePivot, hingeAngle);
  }

  let x0 = 0;
  for (const u of units) {
    const isSink = u.unitType === "sink_base";
    const isBelfast = u.unitType === "belfast_sink";
    const belfastSinkH = isBelfast ? 250 : 0;
    const effectiveH = isBelfast ? u.height - belfastSinkH : u.height;
    const usableDepth = Math.max(80, u.depth - rules.serviceVoid - tB);
    const internalW = Math.max(40, u.width - 2 * tC);
    const sideH = u.construction === "full_height_sides" ? effectiveH : effectiveH - tC;
    const bottomW = u.construction === "full_height_sides" ? internalW : u.width;
    const bottomX = u.construction === "full_height_sides" ? x0 + tC : x0;
    const sideY = u.construction === "full_height_sides" ? 0 : tC;

    // Carcass sides
    addBox(x0, sideY, 0, tC, sideH, u.depth, "#f1f5f9", "#334155");
    addBox(x0 + u.width - tC, sideY, 0, tC, sideH, u.depth, "#f1f5f9", "#334155");

    // Bottom panel (set forward by service void)
    addBox(bottomX, 0, rules.serviceVoid, bottomW, tC, usableDepth + tB, "#e2e8f0", "#334155");

    // Top stretchers / Sink apron / Belfast support deck
    if (isBelfast) {
      addBox(x0, effectiveH - tC, rules.serviceVoid, u.width, tC, usableDepth + tB, "#cbd5e1", "#0f172a");
      addBox(x0 + 8, effectiveH, rules.serviceVoid, u.width - 16, belfastSinkH, u.depth - rules.serviceVoid + 12, "#ffffff", "#0284c7");
    } else if (isSink) {
      addBox(x0 + tC, effectiveH - rules.topStretcherWidth, u.depth - tC, internalW, rules.topStretcherWidth, tC, "#e2e8f0", "#334155");
      addBox(x0 + tC, effectiveH - tC, rules.serviceVoid, internalW, tC, rules.topStretcherWidth, "#e2e8f0", "#334155");
    } else {
      addBox(x0 + tC, effectiveH - tC, rules.serviceVoid, internalW, tC, rules.topStretcherWidth, "#e2e8f0", "#334155");
      addBox(x0 + tC, effectiveH - tC, u.depth - rules.topStretcherWidth, internalW, tC, rules.topStretcherWidth, "#e2e8f0", "#334155");
    }

    // Back panel (omitted on sink units)
    if (!isSink && !isBelfast) {
      addBox(x0 + tC, 0, rules.serviceVoid, internalW, effectiveH, tB, "#cbd5e1", "#64748b");
    }

    // Shelves
    if (!isSink && !isBelfast && u.shelfCount > 0) {
      const shelfD = usableDepth - rules.shelfSetback;
      const spacing = (effectiveH - 2 * tC) / (u.shelfCount + 1);
      for (let i = 1; i <= u.shelfCount; i++) {
        addBox(x0 + tC + 1, tC + spacing * i - tC / 2, rules.serviceVoid + tB, internalW - 2, tC, shelfD, "#f8fafc", "#475569");
      }
    }

    // Vertical zones (custom drawerHeights drive top visible front zone; doors fill remainder below)
    const hasDrawers = u.drawerCount > 0;
    const hasDoors = u.doorCount > 0;
    const drwHeights = getDrawerHeights(u, effectiveH);
    const drwZoneH = drwHeights.reduce((sum, v) => sum + v, 0);
    const doorZoneH = hasDoors ? Math.max(0, effectiveH - drwZoneH) : 0;

    // Shaker Doors — hinged outward rotation (left-hinged: +angle, right-hinged: -angle)
    if (hasDoors && doorZoneH > 0) {
      const doorCount = u.doorCount === 2 ? 2 : 1;
      const doorW = doorCount === 2
        ? (u.width - 3 * rules.doorReveal) / 2
        : u.width - 2 * rules.doorReveal;
      const doorH = doorZoneH - 2 * rules.doorReveal;
      const stW = Math.min(rules.stileWidth, doorW * 0.35);
      const rlW = Math.min(rules.railWidth, doorH * 0.35);
      const maxSwingRad = 1.45; // ~83° outward swing

      for (let d = 0; d < doorCount; d++) {
        const dx = doorCount === 2
          ? x0 + rules.doorReveal + d * (doorW + rules.doorReveal)
          : x0 + rules.doorReveal;
        const dy = rules.doorReveal;
        const dz = u.depth;

        const isRightHinged = doorCount === 2 ? d === 1 : u.hingeSide === "right";
        const hingePivot = { x: isRightHinged ? dx + doorW : dx, z: dz };
        const hingeAngle = isRightHinged ? -open * maxSwingRad : open * maxSwingRad;

        addBox(dx, dy, dz, stW, doorH, tF, "#ffffff", "#0284c7", hingePivot, hingeAngle);
        addBox(dx + doorW - stW, dy, dz, stW, doorH, tF, "#ffffff", "#0284c7", hingePivot, hingeAngle);
        addBox(dx + stW, dy, dz, doorW - 2 * stW, rlW, tF, "#ffffff", "#0284c7", hingePivot, hingeAngle);
        addBox(dx + stW, dy + doorH - rlW, dz, doorW - 2 * stW, rlW, tF, "#ffffff", "#0284c7", hingePivot, hingeAngle);
        addBox(dx + stW, dy + rlW, dz + 2, doorW - 2 * stW, doorH - 2 * rlW, Math.max(4, tF - 6), "#e0f2fe", "#0369a1", hingePivot, hingeAngle);
      }
    }

    // Drawers (top-to-bottom custom heights, shorter internal box + Shaker or Slab front)
    if (hasDrawers) {
      const slideOut = isSink ? 0 : open * Math.min(320, usableDepth * 0.65);
      const boxOuterW = internalW - 2 * rules.slideClearancePerSide;
      const boxD = Math.max(150, usableDepth - 40);

      let curTopY = effectiveH;
      for (let i = 0; i < drwHeights.length; i++) {
        const eachH = drwHeights[i];
        const frontH = eachH - 2 * rules.doorReveal;
        const frontW = u.width - 2 * rules.doorReveal;
        const dy = curTopY - eachH + rules.doorReveal;
        const frontZ = u.depth + slideOut;
        const boxH = Math.max(60, frontH - 50);

        if (!isSink) {
          const bx = x0 + tC + rules.slideClearancePerSide;
          const by = dy + 12;
          const bz = frontZ - boxD;
          addBox(bx, by, bz, tD, boxH, boxD, "#fef3c7", "#92400e");
          addBox(bx + boxOuterW - tD, by, bz, tD, boxH, boxD, "#fef3c7", "#92400e");
          addBox(bx + tD, by, bz, boxOuterW - 2 * tD, boxH, tD, "#fef3c7", "#92400e");
          addBox(bx + tD, by, bz + tD, boxOuterW - 2 * tD, tB, boxD - tD, "#fffbeb", "#b45309");
        }

        // Matching Shaker front if tall enough; otherwise flat slab front
        const fx = x0 + rules.doorReveal;
        if (isShakerDrawerFront(frontH, rules.railWidth)) {
          const stW = rules.stileWidth;
          const rlW = rules.railWidth;
          addBox(fx, dy, frontZ, stW, frontH, tF, "#ffffff", "#0284c7");
          addBox(fx + frontW - stW, dy, frontZ, stW, frontH, tF, "#ffffff", "#0284c7");
          addBox(fx + stW, dy, frontZ, frontW - 2 * stW, rlW, tF, "#ffffff", "#0284c7");
          addBox(fx + stW, dy + frontH - rlW, frontZ, frontW - 2 * stW, rlW, tF, "#ffffff", "#0284c7");
          addBox(fx + stW, dy + rlW, frontZ + 2, frontW - 2 * stW, frontH - 2 * rlW, Math.max(4, tF - 6), "#e0f2fe", "#0369a1");
        } else {
          addBox(fx, dy, frontZ, frontW, frontH, tF, "#ffffff", "#0284c7");
        }
        curTopY -= eachH;
      }
    }

    x0 += u.width + gap;
  }

  // Painter's algorithm sort (back to front)
  faces.sort((a, b) => a.depth - b.depth);

  ctx.lineJoin = "round";
  ctx.lineWidth = 1;
  for (const f of faces) {
    ctx.beginPath();
    ctx.moveTo(f.pts[0].x, f.pts[0].y);
    ctx.lineTo(f.pts[1].x, f.pts[1].y);
    ctx.lineTo(f.pts[2].x, f.pts[2].y);
    ctx.lineTo(f.pts[3].x, f.pts[3].y);
    ctx.closePath();
    ctx.fillStyle = f.fill;
    ctx.fill();
    ctx.strokeStyle = f.stroke;
    ctx.stroke();
  }
}
