// Shared 3D isometric helper — clean translucent X-ray workshop style
function createIso(vw, vh, W, H, D, padX = 28, padTop = 20, padBtm = 28) {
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

  const box = (x, y, z, w, h, d, fillFront, fillSide, fillTop, stroke = "#292524", sw = 0.85, opacity = 0.55) => {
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

  // Crisp small oval marker placed directly on mating joint lines
  const mark = (x, y, z, rx = 1.6, ry = 2.9, color = "#ea580c") => {
    const [px, py] = p(x, y, z);
    return `<ellipse cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" rx="${rx}" ry="${ry}" fill="${color}" stroke="#7c2d12" stroke-width="0.5"/>`;
  };

  // Subtle leader line + label
  const callout = (tx, ty, x, y, z, label, align = "start") => {
    const [px, py] = p(x, y, z);
    const lx = align === "end" ? tx + 4 : tx - 4;
    return `
      <line x1="${lx}" y1="${ty - 3}" x2="${px.toFixed(1)}" y2="${py.toFixed(1)}" stroke="#44403c" stroke-width="0.75"/>
      <circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="1.5" fill="#292524"/>
      <text x="${tx}" y="${ty}" font-size="9.5" font-weight="500" fill="#1c1917" text-anchor="${align}">${label}</text>
    `;
  };

  return { p, ptStr, box, mark, callout };
}

// Automatically pick safe Domino size & asymmetric face/end plunge depths
function getDominoSpec(availableSizes, boardThickness, idealOrder) {
  const list = availableSizes || [];
  let chosen = list.find(id => idealOrder.includes(id)) || idealOrder.find(id => list.includes(id)) || list[0] || "6x40";
  const [thick, len] = chosen.split("x").map(Number);

  // Keep face mortise well clear of outer face (prevents blow-through on 18mm ply)
  const maxSafeFace = Math.max(10, boardThickness - 4);
  const faceDepth = len <= 30 ? Math.min(12, maxSafeFace) : Math.min(15, maxSafeFace);
  const endDepth = Math.max(12, len - faceDepth);
  const fenceH = Math.round(boardThickness / 2);

  return {
    label: `${thick} × ${len}mm`,
    faceDepth,
    endDepth,
    fenceH
  };
}

// Translucent birch-ply palette
const PLY = {
  front: "#e6d8c6",
  side: "#d5c3ae",
  top: "#f5ebe0",
  inner: "#ede0d4",
  back: "#d6ccc2",
  stroke: "#292524"
};

// --- Step 1: Carcass Box Assembly (Translucent X-Ray) ---

function svgCarcassAssemblyCard(state) {
  const tC = state.materials.carcass.thickness;
  const hasDomino = state.tools.includes("domino_joiner");
  const hasPocket = state.tools.includes("pocket_hole_jig");
  const dom = getDominoSpec(state.dominoSizes, tC, tC >= 20 ? ["8x40", "6x40", "8x50"] : ["6x40", "5x30", "8x40"]);

  const iso = createIso(440, 255, 220, 175, 130, 108, 22, 22);
  const markerColor = hasDomino ? "#ea580c" : hasPocket ? "#dc2626" : "#57534e";

  const instructionHtml = hasDomino
    ? `Set Domino depth to <strong>${dom.faceDepth}mm</strong> into panel face and <strong>${dom.endDepth}mm</strong> into end grain (${dom.label} tenon, fence <strong>${dom.fenceH}mm</strong>). Join sides to bottom &amp; top stretchers, then slide in the back panel.`
    : hasPocket
      ? `Set pocket-hole jig for <strong>${tC}mm ply</strong>. Drill pocket holes on the hidden underside of the bottom and top faces of stretchers. Assemble square with appropriate pocket screws.`
      : `Pre-drill and countersink outer carcass faces (3 screws per joint). Glue &amp; clamp dead square before fixing the back panel.`;

  return `
    <div class="diagram-card" style="padding:12px;">
      <h4 style="margin:0 0 8px;font-size:13px;color:#1c1917;">Carcass Box Assembly</h4>
      <svg viewBox="0 0 440 255" style="width:100%;background:#ffffff;border:1px solid #e7e5e4;border-radius:4px;">
        <!-- Back Panel (set forward) -->
        ${iso.box(10, 10, 106, 200, 155, 6, PLY.back, "#c8bdb2", "#e3d5ca", "#57534e", 0.7, 0.55)}
        <!-- Bottom Panel -->
        ${iso.box(10, 0, 0, 200, 12, 106, PLY.back, "#c8bdb2", PLY.inner, "#44403c", 0.8, 0.65)}
        <!-- Rear & Front Top Stretchers -->
        ${iso.box(10, 158, 76, 200, 12, 30, PLY.inner, PLY.back, PLY.top, "#44403c", 0.8, 0.72)}
        ${iso.box(10, 158, 0, 200, 12, 30, PLY.inner, PLY.back, PLY.top, "#44403c", 0.8, 0.72)}
        <!-- Left & Right Sides (translucent X-ray) -->
        ${iso.box(0, 0, 0, 10, 170, 122, PLY.front, PLY.side, PLY.top, PLY.stroke, 0.9, 0.42)}
        ${iso.box(210, 0, 0, 10, 170, 122, PLY.front, PLY.side, PLY.top, PLY.stroke, 0.9, 0.42)}

        <!-- Subtle joinery marks right on the mating lines -->
        ${[16, 88].map(z => `
          ${iso.mark(10, 6, z, 1.5, 2.8, markerColor)}
          ${iso.mark(210, 6, z, 1.5, 2.8, markerColor)}
        `).join("")}
        ${[14, 92].map(z => `
          ${iso.mark(10, 164, z, 1.5, 2.8, markerColor)}
          ${iso.mark(210, 164, z, 1.5, 2.8, markerColor)}
        `).join("")}

        <!-- Leader Callouts -->
        ${iso.callout(342, 44, 175, 166, 15, "Top Stretchers", "start")}
        ${iso.callout(342, 92, 160, 108, 106, "Back Panel (set forward)", "start")}
        ${iso.callout(342, 150, 170, 8, 35, "Bottom Panel", "start")}
        ${iso.callout(86, 102, 5, 92, 40, "Side Panel", "end")}
      </svg>
      <p style="margin:8px 0 0;font-size:11.5px;color:#44403c;line-height:1.45;">${instructionHtml}</p>
    </div>
  `;
}

// --- Belfast Sink Load-Bearing Frame (Translucent X-Ray) ---

function svgBelfastAssemblyCard(state) {
  const tC = state.materials.carcass.thickness;
  const iso = createIso(440, 255, 230, 185, 130, 108, 20, 22);
  return `
    <div class="diagram-card" style="padding:12px;">
      <h4 style="margin:0 0 8px;font-size:13px;color:#1c1917;">Belfast Sink — Load-Bearing Frame</h4>
      <svg viewBox="0 0 440 255" style="width:100%;background:#ffffff;border:1px solid #e7e5e4;border-radius:4px;">
        <!-- Full-width bottom -->
        ${iso.box(0, 0, 0, 220, 12, 118, PLY.back, "#c8bdb2", PLY.inner, "#292524", 0.9, 0.72)}
        <!-- Sides sitting ON bottom (translucent) -->
        ${iso.box(0, 12, 0, 10, 92, 118, PLY.front, PLY.side, PLY.top, PLY.stroke, 0.9, 0.45)}
        ${iso.box(210, 12, 0, 10, 92, 118, PLY.front, PLY.side, PLY.top, PLY.stroke, 0.9, 0.45)}
        <!-- Solid support deck resting ON TOP of sides -->
        ${iso.box(0, 104, 0, 220, 14, 118, PLY.inner, PLY.back, PLY.top, "#1c1917", 1.0, 0.78)}
        <!-- Ceramic basin -->
        ${iso.box(8, 118, -14, 204, 56, 132, "#ffffff", "#f5f5f4", "#fafaf9", "#0284c7", 1.0, 0.7)}

        ${iso.callout(340, 48, 206, 152, 24, "Ceramic Basin", "start")}
        ${iso.callout(340, 98, 202, 111, 20, `${tC}mm Support Deck`, "start")}
        ${iso.callout(340, 162, 198, 6, 28, "Full-Width Bottom", "start")}
      </svg>
      <p style="margin:8px 0 0;font-size:11.5px;color:#44403c;line-height:1.45;">Rest the solid support deck directly on top of both sides so basin weight transfers straight down into the bottom panel and adjustable legs. Open back allows waste plumbing.</p>
    </div>
  `;
}

// --- Step 2: Drawer Runner Installation (Translucent X-Ray) ---

function svgRunnerInstallCard() {
  const iso = createIso(440, 240, 220, 165, 165, 96, 20, 22);
  return `
    <div class="diagram-card" style="padding:12px;">
      <h4 style="margin:0 0 8px;font-size:13px;color:#1c1917;">Drawer Runner Installation</h4>
      <svg viewBox="0 0 440 240" style="width:100%;background:#ffffff;border:1px solid #e7e5e4;border-radius:4px;">
        <!-- Interior carcass side & bottom (translucent) -->
        ${iso.box(0, 0, 0, 12, 155, 155, PLY.front, PLY.side, PLY.top, PLY.stroke, 0.9, 0.48)}
        ${iso.box(12, 0, 0, 195, 12, 155, PLY.back, "#c8bdb2", PLY.inner, "#44403c", 0.85, 0.65)}
        <!-- 37mm setback vertical dashed line -->
        ${(() => {
          const [x1, y1] = iso.p(13, 12, 24);
          const [x2, y2] = iso.p(13, 152, 24);
          return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#dc2626" stroke-width="1.1" stroke-dasharray="4,3"/>`;
        })()}
        <!-- Two drawer runners mounted level -->
        ${iso.box(12, 44, 24, 8, 12, 122, "#cbd5e1", "#94a3b8", "#e2e8f0", "#334155", 0.85, 0.9)}
        ${iso.box(12, 102, 24, 8, 12, 122, "#cbd5e1", "#94a3b8", "#e2e8f0", "#334155", 0.85, 0.9)}
        ${iso.mark(20, 50, 42, 1.4, 1.4, "#1e293b")}
        ${iso.mark(20, 50, 126, 1.4, 1.4, "#1e293b")}
        ${iso.mark(20, 108, 42, 1.4, 1.4, "#1e293b")}
        ${iso.mark(20, 108, 126, 1.4, 1.4, "#1e293b")}

        ${iso.callout(332, 62, 19, 108, 88, "Drawer Runner", "start")}
        ${iso.callout(332, 108, 13, 138, 24, "37mm Setback Line", "start")}
        ${iso.callout(332, 148, 20, 50, 126, "Mounting Holes", "start")}
        ${iso.callout(76, 118, 6, 80, 12, "Carcass Side", "end")}
      </svg>
      <p style="margin:8px 0 0;font-size:11.5px;color:#44403c;line-height:1.45;">Measure <strong>37mm setback</strong> from the front edge of the carcass side. Align runners dead level on drawer centerlines and fasten with Euro screws or 16mm pan-head wood screws into pre-drilled holes.</p>
    </div>
  `;
}

// --- Step 3: Drawer Box Assembly (Translucent X-Ray) ---

function svgDrawerBoxCard(state) {
  const tD = state.materials.drawerBox.thickness;
  const hasDomino = state.tools.includes("domino_joiner");
  const hasPocket = state.tools.includes("pocket_hole_jig");
  const dom = getDominoSpec(state.dominoSizes, tD, ["5x30", "4x20", "6x40"]);
  const iso = createIso(440, 230, 250, 95, 165, 96, 24, 24);
  const markerColor = hasDomino ? "#ea580c" : hasPocket ? "#dc2626" : "#57534e";

  return `
    <div class="diagram-card" style="padding:12px;">
      <h4 style="margin:0 0 8px;font-size:13px;color:#1c1917;">Drawer Box Assembly</h4>
      <svg viewBox="0 0 440 230" style="width:100%;background:#ffffff;border:1px solid #e7e5e4;border-radius:4px;">
        <!-- Back Panel -->
        ${iso.box(10, 0, 144, 230, 68, 10, PLY.back, "#c8bdb2", PLY.inner, "#44403c", 0.8, 0.6)}
        <!-- Bottom Panel -->
        ${iso.box(10, 8, 10, 230, 6, 134, PLY.inner, PLY.back, PLY.top, "#57534e", 0.75, 0.7)}
        <!-- Left & Right Sides (translucent) -->
        ${iso.box(0, 0, 0, 10, 68, 154, PLY.front, PLY.side, PLY.top, PLY.stroke, 0.9, 0.44)}
        ${iso.box(240, 0, 0, 10, 68, 154, PLY.front, PLY.side, PLY.top, PLY.stroke, 0.9, 0.44)}
        <!-- Front Panel (translucent) -->
        ${iso.box(10, 0, 0, 230, 68, 10, PLY.front, PLY.side, PLY.top, PLY.stroke, 0.85, 0.5)}

        <!-- Subtle corner joinery marks -->
        ${[18, 52].map(y => `
          ${iso.mark(10, y, 5, 1.4, 2.4, markerColor)}
          ${iso.mark(240, y, 5, 1.4, 2.4, markerColor)}
          ${iso.mark(10, y, 148, 1.4, 2.4, markerColor)}
          ${iso.mark(240, y, 148, 1.4, 2.4, markerColor)}
        `).join("")}

        ${iso.callout(348, 46, 224, 56, 148, "Drawer Back", "start")}
        ${iso.callout(348, 96, 210, 11, 88, "Plywood Bottom", "start")}
        ${iso.callout(78, 52, 5, 56, 75, "Drawer Sides", "end")}
        ${iso.callout(78, 166, 28, 16, 4, "Drawer Front", "end")}
      </svg>
      <p style="margin:8px 0 0;font-size:11.5px;color:#44403c;line-height:1.45;">${hasDomino
        ? `Drill Domino mortises (<strong>${dom.label}</strong> tenons, <strong>${dom.faceDepth}mm</strong> face / <strong>${dom.endDepth}mm</strong> end depth on ${tD}mm ply).`
        : hasPocket
          ? `Drill pocket holes on the outer faces of the drawer front &amp; back (${tD}mm setting).`
          : `Pre-drill and screw sides into drawer front/back.`
      } Slide the plywood bottom into place, glue, and clamp the box dead square.</p>
    </div>
  `;
}

// --- Step 4: Shaker Door & 35mm Cup Hinge Installation (Translucent X-Ray) ---

function svgDoorAndHingeCard(state) {
  const { rules } = state;
  const iso = createIso(440, 245, 250, 185, 130, 88, 18, 22);
  return `
    <div class="diagram-card" style="padding:12px;">
      <h4 style="margin:0 0 8px;font-size:13px;color:#1c1917;">Shaker Door &amp; Hinge Installation</h4>
      <svg viewBox="0 0 440 245" style="width:100%;background:#ffffff;border:1px solid #e7e5e4;border-radius:4px;">
        <!-- Assembled Carcass shell (translucent) -->
        ${iso.box(0, 0, 0, 10, 168, 118, PLY.front, PLY.side, PLY.top, PLY.stroke, 0.85, 0.42)}
        ${iso.box(10, 0, 0, 136, 10, 118, PLY.back, "#c8bdb2", PLY.inner, "#44403c", 0.8, 0.6)}
        ${iso.box(10, 158, 0, 136, 10, 118, PLY.inner, PLY.back, PLY.top, "#44403c", 0.8, 0.6)}
        ${iso.box(146, 0, 0, 10, 168, 118, PLY.front, PLY.side, PLY.top, PLY.stroke, 0.85, 0.45)}
        <!-- Hinged Shaker Door (swung open) -->
        ${iso.box(164, 2, -16, 20, 164, 12, PLY.top, PLY.side, "#faf5ef", "#0284c7", 0.9, 0.72)}
        ${iso.box(218, 2, -16, 20, 164, 12, PLY.top, PLY.side, "#faf5ef", "#0284c7", 0.9, 0.72)}
        ${iso.box(184, 2, -16, 34, 20, 12, PLY.top, PLY.side, "#faf5ef", "#0284c7", 0.9, 0.72)}
        ${iso.box(184, 146, -16, 34, 20, 12, PLY.top, PLY.side, "#faf5ef", "#0284c7", 0.9, 0.72)}
        ${iso.box(184, 22, -12, 34, 124, 6, "#e0f2fe", "#bae6fd", "#f0f9ff", "#0369a1", 0.75, 0.55)}
        <!-- 35mm Cup Hinge indicators -->
        ${iso.mark(160, 30, -8, 3.0, 3.0, "#475569")}
        ${iso.mark(160, 138, -8, 3.0, 3.0, "#475569")}

        ${iso.callout(332, 52, 174, 152, -16, "Stile", "start")}
        ${iso.callout(332, 86, 202, 158, -16, "Rail", "start")}
        ${iso.callout(332, 128, 160, 138, -8, "35mm Cup Hinge", "start")}
        ${iso.callout(332, 168, 150, 120, 24, "Mounting Plate (37mm)", "start")}
      </svg>
      <p style="margin:8px 0 0;font-size:11.5px;color:#44403c;line-height:1.45;">Cut <strong>${rules.grooveDepth}mm</strong> grooves in stiles/rails and dry-fit the centre panel with <strong>${rules.expansionGap}mm</strong> expansion gap/side. Drill 35mm hinge cups in door stiles (typically 100mm from ends, 21.5mm setback) and mount plates inside the carcass at <strong>37mm setback</strong>.</p>
    </div>
  `;
}

// --- Proportional 3D Isometric Unit Schematic (Translucent X-Ray) ---

function svgUnitSchematic(u) {
  const isSink = u.unitType === "sink_base";
  const isBelfast = u.unitType === "belfast_sink";
  const W = Math.max(100, Number(u.width) || 600);
  const H = Math.max(100, Number(u.height) || 720);
  const D = Math.max(100, Number(u.depth) || 560);

  const iso = createIso(210, 190, W, H, D, 24, 14, 26);
  const belfastSinkH = isBelfast ? Math.min(250, H * 0.4) : 0;
  const carcassH = isBelfast ? H - belfastSinkH : H;

  const parts = [];
  parts.push(iso.box(0, 0, 0, W, carcassH, D, PLY.front, PLY.side, PLY.top, PLY.stroke, 0.9, 0.52));

  if (isBelfast) {
    parts.push(iso.box(10, carcassH, -18, W - 20, belfastSinkH, D + 18, "#ffffff", "#f1f5f9", "#fafaf9", "#0284c7", 0.95, 0.72));
  }

  const pad = Math.min(28, W * 0.05);
  if (u.doorCount === 2) {
    const mid = W / 2;
    parts.push(iso.box(pad, pad, -10, mid - pad - 4, carcassH - pad * 2, 10, "#e0f2fe", "#bae6fd", "#f0f9ff", "#0284c7", 0.85, 0.68));
    parts.push(iso.box(mid + 4, pad, -10, mid - pad - 4, carcassH - pad * 2, 10, "#e0f2fe", "#bae6fd", "#f0f9ff", "#0284c7", 0.85, 0.68));
  } else if (u.doorCount === 1) {
    parts.push(iso.box(pad, pad, -10, W - pad * 2, carcassH - pad * 2, 10, "#e0f2fe", "#bae6fd", "#f0f9ff", "#0284c7", 0.85, 0.68));
  } else if (u.drawerCount > 0) {
    const each = (carcassH - pad * 2) / u.drawerCount;
    for (let i = 0; i < u.drawerCount; i++) {
      parts.push(iso.box(pad, pad + i * each + 4, -10, W - pad * 2, Math.max(8, each - 8), 10, "#fef3c7", "#fde68a", "#fffbeb", "#d97706", 0.85, 0.7));
    }
  }

  return `
    <svg viewBox="0 0 210 190" style="width:190px;flex-shrink:0;background:#ffffff;border:1px solid #e7e5e4;border-radius:4px;">
      ${parts.join("")}
      <text x="105" y="182" font-size="8.5" fill="#44403c" text-anchor="middle">${W}W × ${H}H × ${D}D mm${isSink ? " (Open Back)" : ""}</text>
    </svg>
  `;
}

// --- Main Guide Builder ---

export function buildAssemblyGuide(state, calc) {
  const steps = [];
  let n = 1;

  const hasBelfast = state.units.some(u => u.unitType === "belfast_sink");
  const hasTall = state.units.some(u => u.unitType === "tall_pantry" || u.unitType === "appliance_housing");

  // Step 1: Carcass Box Assembly
  const carcassDiagrams = [svgCarcassAssemblyCard(state)];
  if (hasBelfast) carcassDiagrams.push(svgBelfastAssemblyCard(state));
  steps.push({
    order: n++,
    title: "Carcass Box Assembly",
    detail: `Cut parts per Sheet Nesting (${state.rules.sawKerf}mm kerf) and apply edge banding to exposed front edges. ${hasTall ? "Tall/Larder & Appliance housings use full-width bottom construction so load travels vertically into the plinth/legs; anchor tall units to the wall." : ""}`,
    diagrams: carcassDiagrams
  });

  // Step 2 & 3: Drawer Runner & Drawer Box Assembly (only if job has drawers)
  if (calc.totalDrawers > 0) {
    steps.push({
      order: n++,
      title: "Drawer Runner Installation",
      detail: "Install cabinet-side runners before assembling doors or closing off access.",
      diagrams: [svgRunnerInstallCard()]
    });

    steps.push({
      order: n++,
      title: "Drawer Box Assembly",
      detail: `Assemble ${calc.totalDrawers} drawer box(es) dead square using your selected joinery method.`,
      diagrams: [svgDrawerBoxCard(state)]
    });
  }

  // Step 4: Shaker Door & Hinge Installation (only if job has doors)
  if (calc.totalDoors > 0) {
    steps.push({
      order: n++,
      title: "Shaker Door & Hinge Installation",
      detail: "Assemble Shaker frames, drill 35mm hinge cups, and clip doors onto carcass mounting plates.",
      diagrams: [svgDoorAndHingeCard(state)]
    });
  }

  // Final Step: Per-Unit IKEA-Style Parts List
  const unitSheetsHtml = state.units.map(u => {
    const unitParts = calc.parts.filter(p => p.unitId === u.id);
    return `
      <div class="unit-sheet">
        ${svgUnitSchematic(u)}
        <div style="flex:1;min-width:220px;">
          <h4 style="margin:0 0 6px;font-size:13px;">${u.id} — ${u.label} (Qty: ${u.qty})</h4>
          <table style="font-size:11px;">
            <thead><tr><th>ID</th><th>Part</th><th>Size (mm)</th><th>Qty</th></tr></thead>
            <tbody>
              ${unitParts.map(p => `<tr><td><code>${p.id}</code></td><td>${p.label}</td><td>${p.length} × ${p.width}</td><td>${p.qty}</td></tr>`).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }).join("");

  steps.push({
    order: n++,
    title: "Per-Unit Parts List & Assembly Sheets",
    detail: "Verify each unit's grouped cut list before dry-fitting and gluing.",
    diagrams: [unitSheetsHtml]
  });

  return steps;
}
