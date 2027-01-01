import { FINISH_PRESETS } from "./config.js";
import { getDrawerHeights, getUnitDoorStyle, isShakerDrawerFront } from "./engine.js";

function shadeHex(hex, factor) {
  const clean = (hex || "#e2e8f0").replace("#", "");
  const num = parseInt(clean, 16);
  const clamp = v => Math.max(0, Math.min(255, Math.round(v)));
  const r = clamp(((num >> 16) & 255) * factor);
  const g = clamp(((num >> 8) & 255) * factor);
  const b = clamp((num & 255) * factor);
  return `rgb(${r}, ${g}, ${b})`;
}

function createPlyEdgePattern(ctx, baseColor) {
  const off = document.createElement("canvas");
  off.width = 16;
  off.height = 16;
  const octx = off.getContext("2d");
  octx.fillStyle = baseColor;
  octx.fillRect(0, 0, 16, 16);
  octx.fillStyle = "rgba(120, 83, 45, 0.25)";
  octx.fillRect(0, 3, 16, 2);
  octx.fillRect(0, 9, 16, 2);
  octx.fillStyle = "rgba(255, 250, 240, 0.35)";
  octx.fillRect(0, 6, 16, 1.5);
  return ctx.createPattern(off, "repeat");
}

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

  const isRendered = (state.viewStyle || "rendered") === "rendered";
  const palette = FINISH_PRESETS[state.finishPreset] || FINISH_PRESETS.birch_mdf;
  const plyPattern = isRendered ? createPlyEdgePattern(ctx, palette.carcassEdge) : null;

  ctx.fillStyle = isRendered ? "#f1f5f9" : "#f8fafc";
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

  const lightDir = { x: 0.45, y: 0.78, z: 0.44 };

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

  function rotateNormal(nx, ny, nz, hingePivot, hingeAngle) {
    if (hingePivot && hingeAngle !== 0) {
      const ca = Math.cos(hingeAngle);
      const sa = Math.sin(hingeAngle);
      const rnx = nx * ca - nz * sa;
      const rnz = nx * sa + nz * ca;
      nx = rnx;
      nz = rnz;
    }
    const rx = nx * cosY - nz * sinY;
    const rz = nx * sinY + nz * cosY;
    const ry = ny * cosX - rz * sinX;
    const fz = ny * sinX + rz * cosX;
    const dot = Math.max(0, rx * lightDir.x + ry * lightDir.y + fz * lightDir.z);
    return 0.62 + dot * 0.42;
  }

  const faces = [];

  function pushFace(pts, normal, fill, stroke, hingePivot = null, hingeAngle = 0, isEdge = false, reedLines = null) {
    const t = pts.map(p => {
      let [px, py, pz] = p;
      if (hingePivot && hingeAngle !== 0) {
        const lx = px - hingePivot.x;
        const lz = pz - hingePivot.z;
        const ca = Math.cos(hingeAngle);
        const sa = Math.sin(hingeAngle);
        px = hingePivot.x + lx * ca - lz * sa;
        pz = hingePivot.z + lx * sa + lz * ca;
      }
      return transformPt(px, py, pz);
    });
    const depth = (t[0].z + t[1].z + t[2].z + t[3].z) / 4;
    const shade = isRendered ? rotateNormal(normal[0], normal[1], normal[2], hingePivot, hingeAngle) : 1;
    const drawFill = !isRendered
      ? fill
      : (isEdge && plyPattern ? plyPattern : shadeHex(fill, shade));
    faces.push({ pts: t, depth, fill: drawFill, stroke, reedLines, hingePivot, hingeAngle });
  }

  function addBox(x, y, z, bw, bh, bd, opts = {}) {
    if (bw <= 0 || bh <= 0 || bd <= 0) return;
    const {
      fill = "#e2e8f0",
      stroke = "#334155",
      hingePivot = null,
      hingeAngle = 0,
      isEdge = false,
      reedFront = false
    } = opts;
    const x1 = x + bw, y1 = y + bh, z1 = z + bd;
    let reedLines = null;
    if (reedFront && bw > 20) {
      reedLines = [];
      const count = Math.max(4, Math.floor(bw / 14));
      for (let i = 1; i < count; i++) {
        const rx = x + (bw * i) / count;
        reedLines.push([[rx, y + 2, z1 + 0.5], [rx, y1 - 2, z1 + 0.5]]);
      }
    }
    pushFace([[x, y, z1], [x1, y, z1], [x1, y1, z1], [x, y1, z1]], [0, 0, 1], fill, stroke, hingePivot, hingeAngle, false, reedLines);
    pushFace([[x, y, z], [x, y1, z], [x1, y1, z], [x1, y, z]], [0, 0, -1], fill, stroke, hingePivot, hingeAngle, false);
    pushFace([[x, y, z], [x, y, z1], [x, y1, z1], [x, y1, z]], [-1, 0, 0], fill, stroke, hingePivot, hingeAngle, isEdge);
    pushFace([[x1, y, z], [x1, y1, z], [x1, y1, z1], [x1, y, z1]], [1, 0, 0], fill, stroke, hingePivot, hingeAngle, isEdge);
    pushFace([[x, y1, z], [x, y1, z1], [x1, y1, z1], [x1, y1, z]], [0, 1, 0], fill, stroke, hingePivot, hingeAngle, isEdge);
    pushFace([[x, y, z], [x1, y, z], [x1, y, z1], [x, y, z1]], [0, -1, 0], fill, stroke, hingePivot, hingeAngle, isEdge);
  }

  function addHandle(x, y, z, width, vertical, hingePivot, hingeAngle) {
    if (!state.handleStyle || state.handleStyle === "none") return;
    const hFill = isRendered ? palette.handle : "#475569";
    if (state.handleStyle === "cup_pull") {
      addBox(x - 28, y - 14, z, 56, 28, 10, { fill: hFill, stroke: "#0f172a", hingePivot, hingeAngle });
    } else if (vertical) {
      addBox(x - 5, y - 64, z, 10, 128, 18, { fill: hFill, stroke: "#0f172a", hingePivot, hingeAngle });
    } else {
      addBox(x - 64, y - 5, z, 128, 10, 18, { fill: hFill, stroke: "#0f172a", hingePivot, hingeAngle });
    }
  }

  let x0 = 0;
  for (const u of units) {
    const isSink = u.unitType === "sink_base";
    const isBelfast = u.unitType === "belfast_sink";
    const doorStyle = getUnitDoorStyle(u);
    const isSolidTop = !isSink && !isBelfast && (u.topStyle === "solid_top" || (!u.topStyle && u.unitType === "wall_cabinet"));
    const belfastSinkH = isBelfast ? 250 : 0;
    const effectiveH = isBelfast ? u.height - belfastSinkH : u.height;
    const usableDepth = Math.max(80, u.depth - rules.serviceVoid - tB);
    const internalW = Math.max(40, u.width - 2 * tC);
    const sideH = u.construction === "full_height_sides" ? effectiveH : effectiveH - tC;
    const bottomW = u.construction === "full_height_sides" ? internalW : u.width;
    const bottomX = u.construction === "full_height_sides" ? x0 + tC : x0;
    const sideY = u.construction === "full_height_sides" ? 0 : tC;

    // Ground contact shadow approximation
    if (isRendered) {
      pushFace(
        [[x0 + 10, -2, 12], [x0 + u.width + 18, -2, 12], [x0 + u.width + 18, -2, u.depth + 22], [x0 + 10, -2, u.depth + 22]],
        [0, 1, 0],
        "rgba(15, 23, 42, 0.14)",
        "rgba(15, 23, 42, 0)"
      );
    }

    const cFill = isRendered ? palette.carcass : "#f1f5f9";
    const cStroke = isRendered ? palette.frontStroke : "#334155";

    addBox(x0, sideY, 0, tC, sideH, u.depth, { fill: cFill, stroke: cStroke, isEdge: true });
    addBox(x0 + u.width - tC, sideY, 0, tC, sideH, u.depth, { fill: cFill, stroke: cStroke, isEdge: true });
    addBox(bottomX, 0, rules.serviceVoid, bottomW, tC, usableDepth + tB, { fill: cFill, stroke: cStroke, isEdge: true });

    if (isBelfast) {
      addBox(x0, effectiveH - tC, rules.serviceVoid, u.width, tC, usableDepth + tB, { fill: cFill, stroke: "#0f172a", isEdge: true });
      addBox(x0 + 8, effectiveH, rules.serviceVoid, u.width - 16, belfastSinkH, u.depth - rules.serviceVoid + 12, { fill: "#ffffff", stroke: "#0284c7" });
    } else if (isSink) {
      addBox(x0 + tC, effectiveH - rules.topStretcherWidth, u.depth - tC, internalW, rules.topStretcherWidth, tC, { fill: cFill, stroke: cStroke });
      addBox(x0 + tC, effectiveH - tC, rules.serviceVoid, internalW, tC, rules.topStretcherWidth, { fill: cFill, stroke: cStroke });
    } else if (isSolidTop) {
      addBox(bottomX, effectiveH - tC, rules.serviceVoid, bottomW, tC, usableDepth + tB, { fill: cFill, stroke: cStroke, isEdge: true });
    } else {
      addBox(x0 + tC, effectiveH - tC, rules.serviceVoid, internalW, tC, rules.topStretcherWidth, { fill: cFill, stroke: cStroke });
      addBox(x0 + tC, effectiveH - tC, u.depth - rules.topStretcherWidth, internalW, tC, rules.topStretcherWidth, { fill: cFill, stroke: cStroke });
    }

    if (!isSink && !isBelfast) {
      addBox(x0 + tC, 0, rules.serviceVoid, internalW, effectiveH, tB, { fill: "#cbd5e1", stroke: "#64748b" });
    }

    if (!isSink && !isBelfast && u.shelfCount > 0) {
      const shelfD = usableDepth - rules.shelfSetback;
      const spacing = (effectiveH - 2 * tC) / (u.shelfCount + 1);
      for (let i = 1; i <= u.shelfCount; i++) {
        addBox(x0 + tC + 1, tC + spacing * i - tC / 2, rules.serviceVoid + tB, internalW - 2, tC, shelfD, { fill: cFill, stroke: "#475569" });
      }
    }

    const hasDrawers = u.drawerCount > 0;
    const hasDoors = u.doorCount > 0;
    const drwHeights = getDrawerHeights(u, effectiveH);
    const drwZoneH = drwHeights.reduce((sum, v) => sum + v, 0);
    const doorZoneH = hasDoors ? Math.max(0, effectiveH - drwZoneH) : 0;

    // Doors
    if (hasDoors && doorZoneH > 0) {
      const doorCount = u.doorCount === 2 ? 2 : 1;
      const isInFrame = doorStyle === "inframe_shaker";
      const ffW = isInFrame ? (rules.inFrameWidth || 25) : 0;
      const ffRev = isInFrame ? (rules.inFrameReveal || 2) : 0;

      if (isInFrame) {
        addBox(x0, 0, u.depth, ffW, doorZoneH, tF, { fill: cFill, stroke: cStroke });
        addBox(x0 + u.width - ffW, 0, u.depth, ffW, doorZoneH, tF, { fill: cFill, stroke: cStroke });
        addBox(x0 + ffW, 0, u.depth, u.width - 2 * ffW, ffW, tF, { fill: cFill, stroke: cStroke });
        addBox(x0 + ffW, doorZoneH - ffW, u.depth, u.width - 2 * ffW, ffW, tF, { fill: cFill, stroke: cStroke });
      }

      const areaX = x0 + ffW;
      const areaW = u.width - 2 * ffW;
      const reveal = isInFrame ? ffRev : rules.doorReveal;
      const doorW = doorCount === 2 ? (areaW - 3 * reveal) / 2 : areaW - 2 * reveal;
      const doorH = doorZoneH - 2 * reveal;
      const stW = Math.min(rules.stileWidth, doorW * 0.35);
      const rlW = Math.min(rules.railWidth, doorH * 0.35);
      const maxSwingRad = 1.45;
      const fFill = isRendered ? palette.front : "#ffffff";
      const rFill = isRendered ? palette.recess : "#e0f2fe";

      for (let d = 0; d < doorCount; d++) {
        const dx = doorCount === 2 ? areaX + reveal + d * (doorW + reveal) : areaX + reveal;
        const dy = reveal;
        const dz = isInFrame ? u.depth - Math.max(8, tF * 0.5) : u.depth + 1.5;

        const isRightHinged = doorCount === 2 ? d === 1 : u.hingeSide === "right";
        const hingePivot = { x: isRightHinged ? dx + doorW : dx, z: dz };
        const hingeAngle = isRightHinged ? -open * maxSwingRad : open * maxSwingRad;

        if (doorStyle === "slab" || doorStyle === "jpull") {
          const jCut = doorStyle === "jpull" ? 18 : 0;
          addBox(dx, dy, dz, doorW, Math.max(20, doorH - jCut), tF, { fill: fFill, stroke: cStroke, hingePivot, hingeAngle });
        } else {
          const isReeded = doorStyle === "reeded_shaker";
          addBox(dx, dy, dz, stW, doorH, tF, { fill: fFill, stroke: cStroke, hingePivot, hingeAngle });
          addBox(dx + doorW - stW, dy, dz, stW, doorH, tF, { fill: fFill, stroke: cStroke, hingePivot, hingeAngle });
          addBox(dx + stW, dy, dz, doorW - 2 * stW, rlW, tF, { fill: fFill, stroke: cStroke, hingePivot, hingeAngle });
          addBox(dx + stW, dy + doorH - rlW, dz, doorW - 2 * stW, rlW, tF, { fill: fFill, stroke: cStroke, hingePivot, hingeAngle });
          addBox(dx + stW, dy + rlW, dz + 2, doorW - 2 * stW, doorH - 2 * rlW, Math.max(4, tF - 6), {
            fill: rFill, stroke: cStroke, hingePivot, hingeAngle, reedFront: isReeded
          });
        }

        const hx = isRightHinged ? dx + 26 : dx + doorW - 26;
        addHandle(hx, dy + doorH * 0.5, dz + tF, doorW, true, hingePivot, hingeAngle);
      }
    }

    // Drawers
    if (hasDrawers) {
      const slideOut = isSink ? 0 : open * Math.min(320, usableDepth * 0.65);
      const boxOuterW = internalW - 2 * rules.slideClearancePerSide;
      const boxD = Math.max(150, usableDepth - 40);
      const fFill = isRendered ? palette.front : "#ffffff";
      const rFill = isRendered ? palette.recess : "#e0f2fe";
      const fStroke = isRendered ? palette.frontStroke : "#0284c7";

      let curTopY = effectiveH;
      for (let i = 0; i < drwHeights.length; i++) {
        const eachH = drwHeights[i];
        const frontH = eachH - 2 * rules.doorReveal;
        const frontW = u.width - 2 * rules.doorReveal;
        const dy = curTopY - eachH + rules.doorReveal;
        const frontZ = u.depth + slideOut + (isSink ? 0 : 1.5);
        const boxH = Math.max(60, frontH - 50);

        if (!isSink) {
          const bx = x0 + tC + rules.slideClearancePerSide;
          const by = dy + 12;
          const bz = frontZ - boxD;
          addBox(bx, by, bz, tD, boxH, boxD, { fill: "#fef3c7", stroke: "#92400e" });
          addBox(bx + boxOuterW - tD, by, bz, tD, boxH, boxD, { fill: "#fef3c7", stroke: "#92400e" });
          addBox(bx + tD, by, bz, boxOuterW - 2 * tD, boxH, tD, { fill: "#fef3c7", stroke: "#92400e" });
          addBox(bx + tD, by, bz + tD, boxOuterW - 2 * tD, tB, boxD - tD, { fill: "#fffbeb", stroke: "#b45309" });
        }

        const fx = x0 + rules.doorReveal;
        if (isShakerDrawerFront(frontH, rules.railWidth, doorStyle)) {
          const stW = rules.stileWidth;
          const rlW = rules.railWidth;
          const isReeded = doorStyle === "reeded_shaker";
          addBox(fx, dy, frontZ, stW, frontH, tF, { fill: fFill, stroke: fStroke });
          addBox(fx + frontW - stW, dy, frontZ, stW, frontH, tF, { fill: fFill, stroke: fStroke });
          addBox(fx + stW, dy, frontZ, frontW - 2 * stW, rlW, tF, { fill: fFill, stroke: fStroke });
          addBox(fx + stW, dy + frontH - rlW, frontZ, frontW - 2 * stW, rlW, tF, { fill: fFill, stroke: fStroke });
          addBox(fx + stW, dy + rlW, frontZ + 2, frontW - 2 * stW, frontH - 2 * rlW, Math.max(4, tF - 6), {
            fill: rFill, stroke: fStroke, reedFront: isReeded
          });
        } else {
          const jCut = doorStyle === "jpull" ? 14 : 0;
          addBox(fx, dy, frontZ, frontW, Math.max(20, frontH - jCut), tF, { fill: fFill, stroke: fStroke });
        }

        addHandle(fx + frontW / 2, dy + frontH * 0.55, frontZ + tF, frontW, false, null, 0);
        curTopY -= eachH;
      }
    }

    x0 += u.width + gap;
  }

  faces.sort((a, b) => a.depth - b.depth);

  ctx.lineJoin = "round";
  ctx.lineWidth = isRendered ? 0.85 : 1;
  for (const f of faces) {
    ctx.beginPath();
    ctx.moveTo(f.pts[0].x, f.pts[0].y);
    ctx.lineTo(f.pts[1].x, f.pts[1].y);
    ctx.lineTo(f.pts[2].x, f.pts[2].y);
    ctx.lineTo(f.pts[3].x, f.pts[3].y);
    ctx.closePath();
    ctx.fillStyle = f.fill;
    ctx.fill();
    if (f.stroke && f.stroke !== "rgba(15, 23, 42, 0)") {
      ctx.strokeStyle = f.stroke;
      ctx.stroke();
    }

    if (f.reedLines && f.reedLines.length) {
      ctx.save();
      ctx.strokeStyle = isRendered ? "rgba(15, 23, 42, 0.28)" : "rgba(3, 105, 161, 0.45)";
      ctx.lineWidth = 0.8;
      for (const line of f.reedLines) {
        const p1 = transformPt(line[0][0], line[0][1], line[0][2]);
        const p2 = transformPt(line[1][0], line[1][1], line[1][2]);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      }
      ctx.restore();
    }
  }
}
