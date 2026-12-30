// Shared 3D isometric helper styled like clean warm-plywood workshop instructions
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

  const box = (x, y, z, w, h, d, fillFront, fillSide, fillTop, stroke = "#44403c", sw = 1.0, opacity = 0.92) => {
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

  // Warm orange-red oval marker for Domino mortises / pocket holes
  const mark = (x, y, z, rx = 2.6, ry = 5.2, color = "#ea580c") => {
    const [px, py] = p(x, y, z);
    return `<ellipse cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" rx="${rx}" ry="${ry}" fill="${color}" stroke="#9a3412" stroke-width="0.6"/>`;
  };

  // Leader line + text callout
  const callout = (tx, ty, x, y, z, label, align = "start") => {
    const [px, py] = p(x, y, z);
    const lx = align === "end" ? tx + 4 : tx - 4;
    return `
      <line x1="${lx}" y1="${ty - 3}" x2="${px.toFixed(1)}" y2="${py.toFixed(1)}" stroke="#292524" stroke-width="0.9"/>
      <circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="1.8" fill="#292524"/>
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

  // Keep face mortise well clear of the outer face (never blow through 18mm ply!)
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

// Warm birch-ply palette
const PLY = {
  front: "#ede1d1",
  side: "#dcc9b2",
  top: "#f5ede2",
  inner: "#e6d8c6",
  stroke: "#44403c"
};

// --- Step 1: Carcass Box Assembly (Workshop Style) ---

function svgCarcassAssemblyCard(state) {
  const tC = state.materials.carcass.thickness;
  const hasDomino = state.tools.includes("domino_joiner");
  const hasPocket = state.tools.includes("pocket_hole_jig");
  const dom = getDominoSpec(state.dominoSizes, tC, tC >= 20 ? ["8x40", "6x40", "8x50"] : ["6x40", "5x30", "8x40"]);

  const iso = createIso(420, 235, 310, 195, 130, 88, 20, 24);
  const markerColor = hasDomino ? "#ea580c" : hasPocket ? "#dc2626" : "#57534e";

  const instructionHtml = hasDomino
    ? `Set Domino depth to <strong>${dom.faceDepth}mm</strong> into panel face and <strong>${dom.endDepth}mm</strong> into end grain (${dom.label} tenon, fence <strong>${dom.fenceH}mm</strong>). Join sides to bottom &amp; top stretchers, then secure the back panel.`
    : hasPocket
      ? `Set pocket-hole jig for <strong>${tC}mm ply</strong>. Drill pocket holes on the hidden underside of the bottom and top faces of stretchers. Assemble square with appropriate pocket screws.`
      : `Pre-drill and countersink outer carcass faces (3 screws per joint). Glue &amp; clamp dead square before fixing the back panel.`;

  return `
    <div class="diagram-card" style="padding:12px;">
      <h4 style="margin:0 0 8px;font-size:13px;color:#1c1917;">Carcass Box Assembly</h4>
      <svg viewBox="0 0 420 235" style="width:100%;background:#ffffff;border:1px solid #e7e5e4;border-radius:4px;">
        <!-- Back Panel (set forward) -->
        ${iso.box(64, 14, 102, 182, 152, 6, "#f5f5f4", "#e7e5e4", "#fafaf9", "#78716c", 0.9, 0.85)}
        <!-- Left Side (slightly exploded) -->
        ${iso.box(0, 0, 0, 16, 168, 118, PLY.front, PLY.side, PLY.top, PLY.stroke, 1.0, 0.82)}
        <!-- Bottom Panel -->
        ${iso.box(46, 0, 0, 218, 16, 98, PLY.side, PLY.side, PLY.inner, PLY.stroke, 1.0, 0.95)}
        <!-- Rear & Front Top Stretchers -->
        ${iso.box(46, 152, 72, 218, 16, 26, PLY.front, PLY.side, PLY.top, PLY.stroke, 1.0, 0.95)}
        ${iso.box(46, 152, 0, 218, 16, 26, PLY.front, PLY.side, PLY.top, PLY.stroke, 1.0, 0.95)}
        <!-- Right Side (slightly exploded) -->
        ${iso.box(294, 0, 0, 16, 168, 118, PLY.front, PLY.side, PLY.top, PLY.stroke, 1.0, 0.82)}

        <!-- Joinery Markers -->
        ${[18, 82].map(z => `
          ${iso.mark(16, 8, z, 2.3, 4.6, markerColor)}
          ${iso.mark(46, 8, z, 2.3, 4.6, markerColor)}
          ${iso.mark(264, 8, z, 2.3, 4.6, markerColor)}
          ${iso.mark(294, 8, z, 2.3, 4.6, markerColor)}
        `).join("")}
        ${[13, 85].map(z => `
          ${iso.mark(16, 160, z, 2.3, 4.6, markerColor)}
          ${iso.mark(46, 160, z, 2.3, 4.6, markerColor)}
          ${iso.mark(264, 160, z, 2.3, 4.6, markerColor)}
          ${iso.mark(294, 160, z, 2.3, 4.6, markerColor)}
        `).join("")}

        <!-- Leader Callouts -->
        ${iso.callout(346, 38, 240, 168, 18, "Top Stretchers", "start")}
        ${iso.callout(346, 78, 246, 108, 105, "Back Panel", "start")}
        ${iso.callout(346, 130, 230, 12, 40, "Bottom Panel", "start")}
        ${iso.callout(72, 106, 8, 92, 0, "Side Panel", "end")}
      </svg>
      <p style="margin:8px 0 0;font-size:11.5px;color:#44403c;line-height:1.45;">${instructionHtml}</p>
    </div>
  `;
}

// --- Optional Belfast Sink Load-Bearing Deck Card ---

function svgBelfastAssemblyCard(state) {
  const tC = state.materials.carcass.thickness;
  const iso = createIso(420, 235, 280, 195, 130, 88, 20, 24);
  return `
    <div class="diagram-card" style="padding:12px;">
      <h4 style="margin:0 0 8px;font-size:13px;color:#1c1917;">Belfast Sink — Load-Bearing Frame</h4>
      <svg viewBox="0 0 420 235" style="width:100%;background:#ffffff;border:1px solid #e7e5e4;border-radius:4px;">
        ${iso.box(0, 0, 0, 260, 16, 118, PLY.side, PLY.side, PLY.inner, PLY.stroke, 1.1, 0.96)}
        ${iso.box(0, 16, 0, 16, 88, 118, PLY.front, PLY.side, PLY.top, PLY.stroke, 1.0, 0.92)}
        ${iso.box(244, 16, 0, 16, 88, 118, PLY.front, PLY.side, PLY.top, PLY.stroke, 1.0, 0.92)}
        ${iso.box(0, 104, 0, 260, 18, 118, PLY.side, PLY.side, PLY.top, "#1c1917", 1.2, 0.98)}
        ${iso.box(8, 122, -16, 244, 56, 134, "#ffffff", "#f5f5f4", "#fafaf9", "#0284c7", 1.2, 0.9)}
        ${iso.callout(344, 48, 246, 156, 30, "Ceramic Basin", "start")}
        ${iso.callout(344, 96, 240, 114, 15, `${tC}mm Support Deck`, "start")}
        ${iso.callout(344, 162, 230, 8, 25, "Full-Width Bottom", "start")}
      </svg>
      <p style="margin:8px 0 0;font-size:11.5px;color:#44403c;line-height:1.45;">Rest the solid support deck directly on top of both sides so basin weight transfers straight down into the bottom panel and adjustable legs. Open back allows waste plumbing.</p>
    </div>
  `;
}

// --- Step 2: Drawer Runner Installation ---

function svgRunnerInstallCard() {
  const iso = createIso(420, 220, 240, 165, 175, 70, 18, 22);
  return `
    <div class="diagram-card" style="padding:12px;">
      <h4 style="margin:0 0 8px;font-size:13px;color:#1c1917;">Drawer Runner Installation</h4>
      <svg viewBox="0 0 420 220" style="width:100%;background:#ffffff;border:1px solid #e7e5e4;border-radius:4px;">
        <!-- Interior carcass side & bottom -->
        ${iso.box(0, 0, 0, 16, 155, 165, PLY.front, PLY.side, PLY.top, PLY.stroke, 1.0, 0.92)}
        ${iso.box(16, 0, 0, 195, 16, 165, PLY.side, PLY.side, PLY.inner, PLY.stroke, 1.0, 0.95)}
        <!-- 37mm setback vertical dashed line -->
        ${(() => {
          const [x1, y1] = iso.p(17, 16, 24);
          const [x2, y2] = iso.p(17, 152, 24);
          return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#dc2626" stroke-width="1.2" stroke-dasharray="4,3"/>`;
        })()}
        <!-- Two drawer runners mounted level -->
        ${iso.box(16, 44, 24, 9, 13, 132, "#cbd5e1", "#94a3b8", "#e2e8f0", "#334155", 0.9, 1)}
        ${iso.box(16, 102, 24, 9, 13, 132, "#cbd5e1", "#94a3b8", "#e2e8f0", "#334155", 0.9, 1)}
        ${iso.mark(25, 50, 42, 1.9, 1.9, "#334155")}
        ${iso.mark(25, 50, 132, 1.9, 1.9, "#334155")}
        ${iso.mark(25, 108, 42, 1.9, 1.9, "#334155")}
        ${iso.mark(25, 108, 132, 1.9, 1.9, "#334155")}

        ${iso.callout(326, 62, 24, 108, 92, "Drawer Runner", "start")}
        ${iso.callout(326, 108, 17, 138, 24, "37mm Setback Line", "start")}
        ${iso.callout(326, 148, 25, 50, 132, "Mounting Holes", "start")}
        ${iso.callout(64, 118, 8, 80, 0, "Carcass Side", "end")}
      </svg>
      <p style="margin:8px 0 0;font-size:11.5px;color:#44403c;line-height:1.45;">Measure <strong>37mm setback</strong> from the front edge of the carcass side. Align runners dead level on drawer centerlines and fasten with Euro screws or 16mm pan-head wood screws into pre-drilled holes.</p>
    </div>
  `;
}

// --- Step 3: Drawer Box Assembly ---

function svgDrawerBoxCard(state) {
  const tD = state.materials.drawerBox.thickness;
  const hasDomino = state.tools.includes("domino_joiner");
  const hasPocket = state.tools.includes("pocket_hole_jig");
  const dom = getDominoSpec(state.dominoSizes, tD, ["5x30", "4x20", "6x40"]);
  const iso = createIso(420, 220, 290, 110, 175, 76, 22, 24);
  const markerColor = hasDomino ? "#ea580c" : hasPocket ? "#dc2626" : "#57534e";

  return `
    <div class="diagram-card" style="padding:12px;">
      <h4 style="margin:0 0 8px;font-size:13px;color:#1c1917;">Drawer Box Assembly</h4>
      <svg viewBox="0 0 420 220" style="width:100%;background:#ffffff;border:1px solid #e7e5e4;border-radius:4px;">
        <!-- Bottom Panel -->
        ${iso.box(22, 10, 22, 246, 6, 132, PLY.inner, PLY.side, PLY.top, "#78716c", 0.9, 0.95)}
        <!-- Back Panel -->
        ${iso.box(22, 0, 152, 246, 68, 12, PLY.front, PLY.side, PLY.top, PLY.stroke, 1.0, 0.92)}
        <!-- Left & Right Sides (slightly exploded) -->
        ${iso.box(0, 0, 18, 12, 68, 136, PLY.front, PLY.side, PLY.top, PLY.stroke, 1.0, 0.9)}
        ${iso.box(278, 0, 18, 12, 68, 136, PLY.front, PLY.side, PLY.top, PLY.stroke, 1.0, 0.9)}
        <!-- Front Panel (exploded slightly forward) -->
        ${iso.box(22, 0, 0, 246, 68, 12, PLY.front, PLY.side, PLY.top, PLY.stroke, 1.0, 0.94)}

        <!-- Corner joinery markers -->
        ${[18, 52].map(y => `
          ${iso.mark(12, y, 22, 2.1, 3.6, markerColor)}
          ${iso.mark(278, y, 22, 2.1, 3.6, markerColor)}
          ${iso.mark(12, y, 148, 2.1, 3.6, markerColor)}
          ${iso.mark(278, y, 148, 2.1, 3.6, markerColor)}
        `).join("")}

        ${iso.callout(340, 46, 250, 56, 158, "Drawer Back", "start")}
        ${iso.callout(340, 96, 246, 13, 88, "Plywood Bottom", "start")}
        ${iso.callout(66, 48, 6, 60, 80, "Drawer Sides", "end")}
        ${iso.callout(66, 166, 30, 12, 4, "Drawer Front", "end")}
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

// --- Step 4: Shaker Door & 35mm Cup Hinge Installation ---

function svgDoorAndHingeCard(state) {
  const { rules } = state;
  const iso = createIso(420, 230, 260, 190, 130, 76, 18, 24);
  return `
    <div class="diagram-card" style="padding:12px;">
      <h4 style="margin:0 0 8px;font-size:13px;color:#1c1917;">Shaker Door &amp; Hinge Installation</h4>
      <svg viewBox="0 0 420 230" style="width:100%;background:#ffffff;border:1px solid #e7e5e4;border-radius:4px;">
        <!-- Assembled Carcass shell -->
        ${iso.box(0, 0, 0, 14, 168, 118, PLY.front, PLY.side, PLY.top, PLY.stroke, 1.0, 0.9)}
        ${iso.box(14, 0, 0, 142, 14, 118, PLY.side, PLY.side, PLY.inner, PLY.stroke, 1.0, 0.92)}
        ${iso.box(14, 154, 0, 142, 14, 118, PLY.front, PLY.side, PLY.top, PLY.stroke, 1.0, 0.92)}
        ${iso.box(156, 0, 0, 14, 168, 118, PLY.front, PLY.side, PLY.top, PLY.stroke, 1.0, 0.9)}
        <!-- Hinged Shaker Door (swung open) -->
        ${iso.box(176, 2, -16, 22, 164, 14, "#f5ede2", "#dcc9b2", "#faf5ef", "#0284c7", 1.1, 0.95)}
        ${iso.box(228, 2, -16, 22, 164, 14, "#f5ede2", "#dcc9b2", "#faf5ef", "#0284c7", 1.1, 0.95)}
        ${iso.box(198, 2, -16, 30, 22, 14, "#f5ede2", "#dcc9b2", "#faf5ef", "#0284c7", 1.1, 0.95)}
        ${iso.box(198, 144, -16, 30, 22, 14, "#f5ede2", "#dcc9b2", "#faf5ef", "#0284c7", 1.1, 0.95)}
        ${iso.box(198, 24, -12, 30, 120, 8, "#e0f2fe", "#bae6fd", "#f0f9ff", "#0369a1", 0.9, 0.9)}
        <!-- 35mm Cup Hinge indicators -->
        ${iso.mark(173, 30, -8, 4.2, 4.2, "#64748b")}
        ${iso.mark(173, 138, -8, 4.2, 4.2, "#64748b")}

        ${iso.callout(328, 52, 186, 152, -16, "Stile", "start")}
        ${iso.callout(328, 86, 214, 156, -16, "Rail", "start")}
        ${iso.callout(328, 128, 173, 138, -8, "35mm Cup Hinge", "start")}
        ${iso.callout(328, 168, 156, 120, 24, "Mounting Plate (37mm)", "start")}
      </svg>
      <p style="margin:8px 0 0;font-size:11.5px;color:#44403c;line-height:1.45;">Cut <strong>${rules.grooveDepth}mm</strong> grooves in stiles/rails and dry-fit the centre panel with <strong>${rules.expansionGap}mm</strong> expansion gap/side. Drill 35mm hinge cups in door stiles (typically 100mm from ends, 21.5mm setback) and mount plates inside the carcass at <strong>37mm setback</strong>.</p>
    </div>
  `;
}

// --- Proportional 3D Isometric Unit Schematic ---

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
  parts.push(iso.box(0, 0, 0, W, carcassH, D, PLY.front, PLY.side, PLY.top, PLY.stroke, 1.2, 0.96));

  if (isBelfast) {
    parts.push(iso.box(10, carcassH, -18, W - 20, belfastSinkH, D + 18, "#ffffff", "#f1f5f9", "#fafaf9", "#0284c7", 1.2, 0.95));
  }

  const pad = Math.min(28, W * 0.05);
  if (u.doorCount === 2) {
    const mid = W / 2;
    parts.push(iso.box(pad, pad, -10, mid - pad - 4, carcassH - pad * 2, 10, "#e0f2fe", "#bae6fd", "#f0f9ff", "#0284c7", 1.0, 0.95));
    parts.push(iso.box(mid + 4, pad, -10, mid - pad - 4, carcassH - pad * 2, 10, "#e0f2fe", "#bae6fd", "#f0f9ff", "#0284c7", 1.0, 0.95));
  } else if (u.doorCount === 1) {
    parts.push(iso.box(pad, pad, -10, W - pad * 2, carcassH - pad * 2, 10, "#e0f2fe", "#bae6fd", "#f0f9ff", "#0284c7", 1.0, 0.95));
  } else if (u.drawerCount > 0) {
    const each = (carcassH - pad * 2) / u.drawerCount;
    for (let i = 0; i < u.drawerCount; i++) {
      parts.push(iso.box(pad, pad + i * each + 4, -10, W - pad * 2, Math.max(8, each - 8), 10, "#fef3c7", "#fde68a", "#fffbeb", "#d97706", 1.0, 0.95));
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

  // Step 2: Drawer Runner Installation (only if job has drawers)
  if (calc.totalDrawers > 0) {
    steps.push({
      order: n++,
      title: "Drawer Runner Installation",
      detail: "Install cabinet-side runners before assembling doors or closing off access.",
      diagrams: [svgRunnerInstallCard()]
    });

    // Step 3: Drawer Box Assembly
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
