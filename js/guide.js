function createIso(vw, vh, W, H, D, padX = 36, padTop = 22, padBtm = 22) {
  const cos = 0.866, sin = 0.42;
  const proj = (x, y, z) => [x * cos + z * cos * 0.55, -y - z * sin * 0.55];
  const corners = [
    [0, 0, 0], [W, 0, 0], [0, H, 0], [W, H, 0],
    [0, 0, D], [W, 0, D], [0, H, D], [W, H, D]
  ].map(c => proj(c[0], c[1], c[2]));

  const minX = Math.min(...corners.map(c => c[0]));
  const maxX = Math.max(...corners.map(c => c[0]));
  const minY = Math.min(...corners.map(c => c[1]));
  const maxY = Math.max(...corners.map(c => c[1]));

  const scale = Math.min((vw - padX * 2) / Math.max(1, maxX - minX), (vh - padTop - padBtm) / Math.max(1, maxY - minY));
  const ox = (vw - (maxX - minX) * scale) / 2 - minX * scale;
  const oy = padTop + (vh - padTop - padBtm - (maxY - minY) * scale) / 2 - minY * scale;

  const p = (x, y, z) => {
    const [px, py] = proj(x, y, z);
    return [ox + px * scale, oy + py * scale];
  };
  const ptStr = (x, y, z) => p(x, y, z).map(v => v.toFixed(1)).join(",");

  const box = (x, y, z, w, h, d, fillFront, fillSide, fillTop, stroke = "#292524", sw = 0.9, opacity = 0.92) => {
    const front = `${ptStr(x, y, z)} ${ptStr(x + w, y, z)} ${ptStr(x + w, y + h, z)} ${ptStr(x, y + h, z)}`;
    const right = `${ptStr(x + w, y, z)} ${ptStr(x + w, y + h, z)} ${ptStr(x + w, y + h, z + d)} ${ptStr(x + w, y, z + d)}`;
    const top = `${ptStr(x, y + h, z)} ${ptStr(x + w, y + h, z)} ${ptStr(x + w, y + h, z + d)} ${ptStr(x, y + h, z + d)}`;
    return `
      <g opacity="${opacity}">
        <polygon points="${top}" fill="${fillTop}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>
        <polygon points="${right}" fill="${fillSide}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>
        <polygon points="${front}" fill="${fillFront}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>
      </g>
    `;
  };

  const callout = (tx, ty, x, y, z, label, align = "start") => {
    const [px, py] = p(x, y, z);
    const lx = align === "end" ? tx + 4 : tx - 4;
    return `
      <line x1="${lx}" y1="${ty - 3}" x2="${px.toFixed(1)}" y2="${py.toFixed(1)}" stroke="#334155" stroke-width="0.85"/>
      <circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="1.8" fill="#0f172a"/>
      <text x="${tx}" y="${ty}" font-size="9.5" font-weight="600" font-family="ui-monospace, monospace" fill="#0f172a" text-anchor="${align}">${label}</text>
    `;
  };

  return { p, ptStr, box, callout };
}

const PLY = {
  front: "#ede1d1",
  side: "#dcc9b2",
  top: "#f5ede2",
  inner: "#e6d8c6",
  back: "#d6ccc2",
  stroke: "#292524"
};

function findPartId(unitParts, suffix, fallback) {
  const match = unitParts.find(p => p.id.endsWith(suffix));
  return match ? match.id : fallback;
}

function svgCarcassExploded(u, unitParts) {
  const isSink = u.unitType === "sink_base";
  const isBelfast = u.unitType === "belfast_sink";
  const isSolidTop = !isSink && !isBelfast && (u.topStyle === "solid_top" || (!u.topStyle && u.unitType === "wall_cabinet"));
  const hasShelf = !isSink && !isBelfast && u.shelfCount > 0;
  const hasFaceFrame = unitParts.some(p => p.id.endsWith("-FF-ST"));

  const sideId = findPartId(unitParts, "-SIDE", `${u.id}-SIDE`);
  const btmId = findPartId(unitParts, "-BTM", `${u.id}-BTM`);
  const topId = findPartId(unitParts, "-TOP", `${u.id}-TOP`);
  const backId = findPartId(unitParts, "-BACK", `${u.id}-BACK`);
  const shelfId = findPartId(unitParts, "-SHLF", `${u.id}-SHLF`);
  const strId = findPartId(unitParts, "-STR", `${u.id}-STR`);
  const strRId = findPartId(unitParts, "-STR-R", `${u.id}-STR-R`);
  const apronId = findPartId(unitParts, "-APRON", `${u.id}-APRON`);
  const deckId = findPartId(unitParts, "-DECK", `${u.id}-DECK`);
  const ffStId = findPartId(unitParts, "-FF-ST", `${u.id}-FF-ST`);
  const ffRlId = findPartId(unitParts, "-FF-RL", `${u.id}-FF-RL`);

  const iso = createIso(440, 250, 300, 195, 130, 96, 20, 20);

  return `
    <div class="diagram-card" style="padding:12px;">
      <h4 style="margin:0 0 8px;font-size:13px;color:#0f172a;">Carcass — Exploded Part IDs</h4>
      <svg viewBox="0 0 440 250" style="width:100%;background:#ffffff;border:1px solid #e7e5e4;border-radius:4px;">
        ${(!isSink && !isBelfast) ? iso.box(64, 10, 114, 172, 152, 6, PLY.back, "#c8bdb2", "#e3d5ca", "#44403c", 0.85, 0.9) : ""}
        ${iso.box(0, 0, 0, 14, 166, 110, PLY.front, PLY.side, PLY.top, PLY.stroke, 0.95, 0.94)}
        ${iso.box(46, 0, 0, 208, 14, 96, PLY.side, PLY.side, PLY.inner, PLY.stroke, 0.95, 0.96)}
        ${hasShelf ? iso.box(48, 78, 8, 204, 12, 82, PLY.inner, PLY.side, PLY.top, PLY.stroke, 0.9, 0.95) : ""}

        ${isBelfast
          ? iso.box(42, 152, 0, 216, 16, 98, PLY.side, PLY.side, PLY.top, "#0f172a", 1.1, 0.98)
          : isSink
            ? `
              ${iso.box(46, 138, 0, 208, 28, 12, PLY.front, PLY.side, PLY.top, PLY.stroke, 0.95, 0.96)}
              ${iso.box(46, 152, 72, 208, 14, 24, PLY.front, PLY.side, PLY.top, PLY.stroke, 0.95, 0.96)}
            `
            : isSolidTop
              ? iso.box(46, 152, 0, 208, 14, 96, PLY.side, PLY.side, PLY.top, PLY.stroke, 0.95, 0.96)
              : `
                ${iso.box(46, 152, 72, 208, 14, 24, PLY.front, PLY.side, PLY.top, PLY.stroke, 0.95, 0.96)}
                ${iso.box(46, 152, 0, 208, 14, 24, PLY.front, PLY.side, PLY.top, PLY.stroke, 0.95, 0.96)}
              `}

        ${hasFaceFrame ? `
          ${iso.box(46, 0, -14, 16, 166, 10, "#f5ede2", PLY.side, "#faf5ef", "#0284c7", 0.9, 0.9)}
          ${iso.box(238, 0, -14, 16, 166, 10, "#f5ede2", PLY.side, "#faf5ef", "#0284c7", 0.9, 0.9)}
          ${iso.box(62, 150, -14, 176, 16, 10, "#f5ede2", PLY.side, "#faf5ef", "#0284c7", 0.9, 0.9)}
          ${iso.callout(76, 36, 54, 120, -14, ffStId, "end")}
          ${iso.callout(350, 22, 180, 158, -14, ffRlId, "start")}
        ` : ""}

        ${iso.box(286, 0, 0, 14, 166, 110, PLY.front, PLY.side, PLY.top, PLY.stroke, 0.95, 0.94)}

        ${iso.callout(76, 86, 7, 100, 10, sideId, "end")}
        ${iso.callout(76, 162, 60, 7, 24, btmId, "end")}
        ${hasShelf ? iso.callout(76, 126, 62, 84, 30, shelfId, "end") : ""}

        ${isBelfast
          ? iso.callout(350, 44, 232, 160, 30, deckId, "start")
          : isSink
            ? `
              ${iso.callout(350, 44, 224, 152, 6, apronId, "start")}
              ${iso.callout(350, 76, 220, 160, 82, strRId, "start")}
            `
            : isSolidTop
              ? iso.callout(350, 44, 224, 160, 30, topId, "start")
              : iso.callout(350, 44, 224, 160, 14, strId, "start")}

        ${(!isSink && !isBelfast) ? iso.callout(350, 92, 210, 112, 116, backId, "start") : ""}
        ${iso.callout(350, 140, 293, 98, 22, sideId, "start")}
      </svg>
    </div>
  `;
}

function svgDrawerExploded(u, unitParts, dNum = 1) {
  const isSink = u.unitType === "sink_base";
  const prefix = `-DRW${dNum}`;
  const isShaker = unitParts.some(p => p.id.endsWith(`${prefix}-ST`));
  const isJpull = unitParts.some(p => p.id.endsWith(`${prefix}-JPULL`));

  const frId = findPartId(unitParts, `${prefix}-${isJpull ? "JPULL" : "SLAB"}`, `${u.id}${prefix}-SLAB`);
  const stId = findPartId(unitParts, `${prefix}-ST`, `${u.id}${prefix}-ST`);
  const rlId = findPartId(unitParts, `${prefix}-RL`, `${u.id}${prefix}-RL`);
  const pnId = findPartId(unitParts, `${prefix}-PN`, `${u.id}${prefix}-PN`);
  const sdId = findPartId(unitParts, `${prefix}-SD`, `${u.id}${prefix}-SD`);
  const fbId = findPartId(unitParts, `${prefix}-FB`, `${u.id}${prefix}-FB`);
  const btId = findPartId(unitParts, `${prefix}-BT`, `${u.id}${prefix}-BT`);

  const iso = createIso(440, 225, 290, 120, 185, 96, 20, 20);

  return `
    <div class="diagram-card" style="padding:12px;">
      <h4 style="margin:0 0 8px;font-size:13px;color:#0f172a;">Drawer ${dNum} — ${isShaker ? "Shaker Front" : (isJpull ? "J-Pull Front" : "Slab Front")} &amp; Box IDs</h4>
      <svg viewBox="0 0 440 225" style="width:100%;background:#ffffff;border:1px solid #e7e5e4;border-radius:4px;">
        ${!isSink ? `
          ${iso.box(24, 14, 28, 242, 6, 124, PLY.inner, PLY.back, PLY.top, "#57534e", 0.8, 0.92)}
          ${iso.box(24, 8, 152, 242, 58, 12, PLY.front, PLY.side, PLY.top, PLY.stroke, 0.9, 0.95)}
          ${iso.box(0, 8, 24, 12, 58, 128, PLY.front, PLY.side, PLY.top, PLY.stroke, 0.9, 0.94)}
          ${iso.box(278, 8, 24, 12, 58, 128, PLY.front, PLY.side, PLY.top, PLY.stroke, 0.9, 0.94)}
          ${iso.box(24, 8, 12, 242, 58, 12, PLY.front, PLY.side, PLY.top, PLY.stroke, 0.9, 0.95)}
        ` : ""}

        ${isShaker ? `
          ${iso.box(14, -4, -22, 22, 92, 12, "#f5ede2", PLY.side, "#faf5ef", "#0284c7", 0.95, 0.96)}
          ${iso.box(254, -4, -22, 22, 92, 12, "#f5ede2", PLY.side, "#faf5ef", "#0284c7", 0.95, 0.96)}
          ${iso.box(36, -4, -22, 218, 20, 12, "#f5ede2", PLY.side, "#faf5ef", "#0284c7", 0.95, 0.96)}
          ${iso.box(36, 68, -22, 218, 20, 12, "#f5ede2", PLY.side, "#faf5ef", "#0284c7", 0.95, 0.96)}
          ${iso.box(36, 16, -18, 218, 52, 6, "#e0f2fe", "#bae6fd", "#f0f9ff", "#0369a1", 0.85, 0.92)}
          ${iso.callout(76, 160, 22, 28, -22, stId, "end")}
          ${iso.callout(76, 122, 120, 78, -22, rlId, "end")}
          ${iso.callout(350, 182, 160, 40, -18, pnId, "start")}
        ` : `
          ${iso.box(14, -4, -22, 262, 84, 12, "#f5ede2", PLY.side, "#faf5ef", "#d97706", 1.0, 0.96)}
          ${iso.callout(76, 164, 36, 26, -18, frId, "end")}
        `}

        ${!isSink ? `
          ${iso.callout(76, 52, 6, 48, 76, sdId, "end")}
          ${iso.callout(350, 46, 224, 52, 158, fbId, "start")}
          ${iso.callout(350, 96, 220, 17, 86, btId, "start")}
          ${iso.callout(350, 140, 284, 38, 60, sdId, "start")}
        ` : ""}
      </svg>
    </div>
  `;
}

function svgDoorExploded(u, unitParts) {
  const slabId = findPartId(unitParts, "-DR-SLAB", null);
  const jpullId = findPartId(unitParts, "-DR-JPULL", null);
  const singleId = slabId || jpullId;
  const iso = createIso(440, 225, 260, 195, 45, 108, 18, 18);

  if (singleId) {
    return `
      <div class="diagram-card" style="padding:12px;">
        <h4 style="margin:0 0 8px;font-size:13px;color:#0f172a;">Door — Single Panel ID</h4>
        <svg viewBox="0 0 440 225" style="width:100%;background:#ffffff;border:1px solid #e7e5e4;border-radius:4px;">
          ${iso.box(24, 0, 0, 212, 178, 16, "#f5ede2", PLY.side, "#faf5ef", "#0284c7", 0.95, 0.96)}
          ${iso.callout(342, 110, 180, 92, 16, singleId, "start")}
        </svg>
      </div>
    `;
  }

  const stId = findPartId(unitParts, "-DR-ST", `${u.id}-DR-ST`);
  const rlId = findPartId(unitParts, "-DR-RL", `${u.id}-DR-RL`);
  const pnId = findPartId(unitParts, "-DR-PN", `${u.id}-DR-PN`);

  return `
    <div class="diagram-card" style="padding:12px;">
      <h4 style="margin:0 0 8px;font-size:13px;color:#0f172a;">Shaker Door — Exploded Part IDs</h4>
      <svg viewBox="0 0 440 225" style="width:100%;background:#ffffff;border:1px solid #e7e5e4;border-radius:4px;">
        ${iso.box(0, 0, 0, 26, 178, 16, "#f5ede2", PLY.side, "#faf5ef", "#0284c7", 0.95, 0.96)}
        ${iso.box(52, 0, 0, 156, 26, 16, "#f5ede2", PLY.side, "#faf5ef", "#0284c7", 0.95, 0.96)}
        ${iso.box(60, 40, 6, 140, 98, 8, "#e0f2fe", "#bae6fd", "#f0f9ff", "#0369a1", 0.9, 0.92)}
        ${iso.box(52, 152, 0, 156, 26, 16, "#f5ede2", PLY.side, "#faf5ef", "#0284c7", 0.95, 0.96)}
        ${iso.box(234, 0, 0, 26, 178, 16, "#f5ede2", PLY.side, "#faf5ef", "#0284c7", 0.95, 0.96)}

        ${iso.callout(86, 108, 13, 104, 0, stId, "end")}
        ${iso.callout(342, 42, 190, 165, 0, rlId, "start")}
        ${iso.callout(342, 92, 247, 108, 0, stId, "start")}
        ${iso.callout(342, 138, 168, 92, 6, pnId, "start")}
        ${iso.callout(342, 182, 186, 12, 0, rlId, "start")}
      </svg>
    </div>
  `;
}

export function buildAssemblyGuide(state, calc) {
  const steps = [];
  let n = 1;

  for (const u of state.units) {
    const unitParts = calc.parts.filter(p => p.unitId === u.id);
    const diagrams = [svgCarcassExploded(u, unitParts)];

    if (u.drawerCount > 0) {
      for (let d = 1; d <= u.drawerCount; d++) {
        diagrams.push(svgDrawerExploded(u, unitParts, d));
      }
    }
    if (u.doorCount > 0) {
      diagrams.push(svgDoorExploded(u, unitParts));
    }

    const partsTable = `
      <div style="grid-column:1 / -1;background:#f8fafc;border:1px solid #e2e8f0;border-radius:6px;padding:10px;">
        <table style="font-size:11px;">
          <thead><tr><th>ID (Sheet Nesting)</th><th>Part</th><th>Size (mm)</th><th>Qty</th></tr></thead>
          <tbody>
            ${unitParts.map(p => `<tr><td><code>${p.id}</code></td><td>${p.label}</td><td>${p.length} × ${p.width}</td><td>${p.qty}</td></tr>`).join("")}
          </tbody>
        </table>
      </div>
    `;
    diagrams.push(partsTable);

    steps.push({
      order: n++,
      title: `${u.id} — ${u.label} (${u.width}W × ${u.height}H × ${u.depth}D mm, Qty: ${u.qty})`,
      detail: "Exploded views grouped by Carcass, Drawers, and Doors. Every callout matches the exact piece ID on the Cut List and Sheet Nesting tabs.",
      diagrams
    });
  }

  return steps;
}
