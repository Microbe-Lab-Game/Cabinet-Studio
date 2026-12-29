// Shared 3D isometric helper for crisp IKEA-style SVG diagrams
function createIso(vw, vh, W, H, D, padX = 24, padTop = 18, padBtm = 28) {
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

  const box = (x, y, z, w, h, d, fillFront, fillSide, fillTop, stroke = "#334155", sw = 1.1) => {
    const front = `${ptStr(x, y, z)} ${ptStr(x + w, y, z)} ${ptStr(x + w, y + h, z)} ${ptStr(x, y + h, z)}`;
    const right = `${ptStr(x + w, y, z)} ${ptStr(x + w, y + h, z)} ${ptStr(x + w, y + h, z + d)} ${ptStr(x + w, y, z + d)}`;
    const top = `${ptStr(x, y + h, z)} ${ptStr(x + w, y + h, z)} ${ptStr(x + w, y + h, z + d)} ${ptStr(x, y + h, z + d)}`;
    return `
      <polygon points="${top}" fill="${fillTop}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>
      <polygon points="${right}" fill="${fillSide}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>
      <polygon points="${front}" fill="${fillFront}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>
    `;
  };

  const dot = (x, y, z, r = 3.2, color = "#0284c7") => {
    const [px, py] = p(x, y, z);
    return `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${r}" fill="${color}" stroke="#ffffff" stroke-width="0.9"/>`;
  };

  return { p, ptStr, box, dot };
}

function pickDominoSize(availableSizes, idealOrder) {
  const list = availableSizes || [];
  for (const id of idealOrder) {
    if (list.includes(id)) return id.replace("x", " × ") + "mm";
  }
  return list.length ? list[0].replace("x", " × ") + "mm" : "6 × 40mm";
}

// --- 3D Jig Diagrams (Standalone + In-Use) ---

function svgDoorJig3D(cupOffset, cupSetback) {
  const isoBuild = createIso(280, 175, 220, 42, 110, 26, 20, 28);
  const [hx, hy] = isoBuild.p(105, 13, 44);

  const isoUse = createIso(280, 175, 260, 160, 120, 24, 16, 28);
  const [ux, uy] = isoUse.p(120, 32, 46);

  return `
    <div class="diagram-card">
      <h4>JIG-DOOR — Standalone Build</h4>
      <svg viewBox="0 0 280 175">
        ${isoBuild.box(0, 0, 0, 12, 26, 105, "#94a3b8", "#64748b", "#cbd5e1", "#334155", 1.1)}
        ${isoBuild.box(0, 0, 93, 210, 26, 12, "#94a3b8", "#64748b", "#cbd5e1", "#334155", 1.1)}
        ${isoBuild.box(12, 14, 0, 198, 12, 93, "#e0f2fe", "#bae6fd", "#f0f9ff", "#0284c7", 1.2)}
        <ellipse cx="${hx.toFixed(1)}" cy="${hy.toFixed(1)}" rx="14" ry="7" fill="#ffffff" stroke="#0f172a" stroke-width="1.8" stroke-dasharray="3,2"/>
        <text x="140" y="164" font-size="9" fill="#475569" text-anchor="middle">Cup ${cupOffset}mm from end &bull; ${cupSetback}mm setback</text>
      </svg>
    </div>
    <div class="diagram-card">
      <h4>JIG-DOOR — In Use on Door Corner</h4>
      <svg viewBox="0 0 280 175">
        <!-- Door stile/rail corner lying flat -->
        ${isoUse.box(14, 0, 0, 230, 18, 108, "#f8fafc", "#e2e8f0", "#ffffff", "#0284c7", 1.2)}
        <!-- Jig hooked over corner -->
        ${isoUse.box(2, 0, 0, 12, 30, 96, "#94a3b8", "#64748b", "#cbd5e1", "#334155", 1.1)}
        ${isoUse.box(2, 0, 96, 190, 30, 12, "#94a3b8", "#64748b", "#cbd5e1", "#334155", 1.1)}
        ${isoUse.box(14, 18, 10, 178, 12, 86, "#e0f2fe", "#bae6fd", "#f0f9ff", "#0369a1", 1.2)}
        <ellipse cx="${ux.toFixed(1)}" cy="${uy.toFixed(1)}" rx="12" ry="6" fill="#ffffff" stroke="#0f172a" stroke-width="1.8"/>
        <text x="140" y="164" font-size="9" fill="#0369a1" text-anchor="middle">Flip jig over for top/bottom mirror</text>
      </svg>
    </div>
  `;
}

function svgCarcassJig3D(frontSetback, insideStopOffset) {
  const isoBuild = createIso(280, 175, 220, 42, 110, 26, 20, 28);
  const isoUse = createIso(280, 175, 240, 180, 140, 24, 16, 28);

  return `
    <div class="diagram-card">
      <h4>JIG-CARCASS — Standalone Build</h4>
      <svg viewBox="0 0 280 175">
        ${isoBuild.box(0, 0, 0, 12, 26, 105, "#94a3b8", "#64748b", "#cbd5e1", "#334155", 1.1)}
        ${isoBuild.box(12, 0, 93, 198, 26, 12, "#94a3b8", "#64748b", "#cbd5e1", "#334155", 1.1)}
        ${isoBuild.box(12, 14, 0, 198, 12, 93, "#f1f5f9", "#cbd5e1", "#f8fafc", "#334155", 1.2)}
        ${isoBuild.dot(95, 27, 32, 3.6, "#0284c7")}
        ${isoBuild.dot(95, 27, 64, 3.6, "#0284c7")}
        <text x="140" y="164" font-size="9" fill="#475569" text-anchor="middle">${frontSetback}mm front setback &bull; ${insideStopOffset}mm stop</text>
      </svg>
    </div>
    <div class="diagram-card">
      <h4>JIG-CARCASS — In Use Inside Carcass</h4>
      <svg viewBox="0 0 280 175">
        <!-- Carcass side + bottom panel -->
        ${isoUse.box(12, 0, 0, 18, 155, 130, "#f8fafc", "#e2e8f0", "#cbd5e1", "#334155", 1.2)}
        ${isoUse.box(30, 0, 0, 180, 18, 130, "#e2e8f0", "#cbd5e1", "#f1f5f9", "#334155", 1.2)}
        <!-- Jig seated flush on front edge & inside bottom -->
        ${isoUse.box(0, 18, 0, 12, 115, 76, "#94a3b8", "#64748b", "#cbd5e1", "#334155", 1.1)}
        ${isoUse.box(30, 18, 0, 12, 115, 76, "#e0f2fe", "#bae6fd", "#f0f9ff", "#0284c7", 1.2)}
        ${isoUse.dot(42, 76, 32, 3.4, "#0284c7")}
        ${isoUse.dot(42, 102, 32, 3.4, "#0284c7")}
        <text x="140" y="164" font-size="9" fill="#0369a1" text-anchor="middle">Front fence flush to carcass front &amp; bottom</text>
      </svg>
    </div>
  `;
}

function svgSlideJig3D() {
  const isoBuild = createIso(280, 175, 320, 40, 100, 24, 20, 28);
  const isoUse = createIso(280, 175, 260, 165, 160, 24, 16, 28);

  return `
    <div class="diagram-card">
      <h4>JIG-SLIDE — Standalone Build</h4>
      <svg viewBox="0 0 280 175">
        ${isoBuild.box(0, 0, 0, 12, 26, 88, "#94a3b8", "#64748b", "#cbd5e1", "#334155", 1.1)}
        ${isoBuild.box(12, 14, 0, 298, 12, 88, "#fef3c7", "#fde68a", "#fffbeb", "#d97706", 1.2)}
        ${isoBuild.dot(52, 27, 44, 3.2, "#b45309")}
        ${isoBuild.dot(162, 27, 44, 3.2, "#b45309")}
        ${isoBuild.dot(268, 27, 44, 3.2, "#b45309")}
        <text x="140" y="164" font-size="9" fill="#475569" text-anchor="middle">Front fence flush on carcass front edge</text>
      </svg>
    </div>
    <div class="diagram-card">
      <h4>JIG-SLIDE — In Use Inside Carcass</h4>
      <svg viewBox="0 0 280 175">
        <!-- Carcass side + bottom -->
        ${isoUse.box(12, 0, 0, 18, 145, 150, "#f8fafc", "#e2e8f0", "#cbd5e1", "#334155", 1.2)}
        ${isoUse.box(30, 0, 0, 190, 18, 150, "#e2e8f0", "#cbd5e1", "#f1f5f9", "#334155", 1.2)}
        <!-- Jig resting on inside bottom against front edge -->
        ${isoUse.box(0, 18, 0, 12, 52, 130, "#94a3b8", "#64748b", "#cbd5e1", "#334155", 1.1)}
        ${isoUse.box(30, 18, 0, 12, 52, 130, "#fef3c7", "#fde68a", "#fffbeb", "#d97706", 1.2)}
        ${isoUse.dot(42, 44, 24, 3.2, "#b45309")}
        ${isoUse.dot(42, 44, 72, 3.2, "#b45309")}
        ${isoUse.dot(42, 44, 114, 3.2, "#b45309")}
        <text x="140" y="164" font-size="9" fill="#b45309" text-anchor="middle">Sits square on inside bottom face for runner holes</text>
      </svg>
    </div>
  `;
}

// --- 3D Construction Playbooks ---

function svgStandardCarcassPlaybook3D(state) {
  const tC = state.materials.carcass.thickness;
  const hasDomino = state.tools.includes("domino_joiner");
  const hasPocket = state.tools.includes("pocket_hole_jig");
  const domSize = pickDominoSize(state.dominoSizes, tC >= 20 ? ["8x40", "8x50", "6x40"] : ["6x40", "5x30", "8x40"]);
  const fenceH = Math.round(tC / 2);

  // Exploded 3D coordinates
  const iso = createIso(340, 225, 290, 180, 120, 26, 16, 30);
  const markerColor = hasDomino ? "#0284c7" : hasPocket ? "#d97706" : "#475569";

  return `
    <div class="diagram-card">
      <h4>Standard Carcass — 3D Exploded Joinery</h4>
      <svg viewBox="0 0 340 225">
        <!-- Back panel (subtle behind) -->
        ${iso.box(62, 10, 96, 166, 145, 5, "#f1f5f9", "#e2e8f0", "#f8fafc", "#94a3b8", 0.9)}
        <!-- Left side (exploded out) -->
        ${iso.box(0, 0, 0, 16, 155, 110, "#f8fafc", "#e2e8f0", "#cbd5e1", "#334155", 1.2)}
        <!-- Bottom panel -->
        ${iso.box(46, 0, 0, 198, 16, 92, "#e2e8f0", "#cbd5e1", "#f1f5f9", "#334155", 1.2)}
        <!-- Rear & Front Top Stretchers -->
        ${iso.box(46, 139, 68, 198, 16, 24, "#e2e8f0", "#cbd5e1", "#f1f5f9", "#334155", 1.2)}
        ${iso.box(46, 139, 0, 198, 16, 24, "#e2e8f0", "#cbd5e1", "#f1f5f9", "#334155", 1.2)}
        <!-- Right side (exploded out) -->
        ${iso.box(274, 0, 0, 16, 155, 110, "#f8fafc", "#e2e8f0", "#cbd5e1", "#334155", 1.2)}

        <!-- Joinery Markers (Domino mortises / Pocket holes) -->
        ${[16, 75].map(z => `
          ${iso.dot(16, 8, z, 3.0, markerColor)}
          ${iso.dot(46, 8, z, 3.0, markerColor)}
          ${iso.dot(244, 8, z, 3.0, markerColor)}
          ${iso.dot(274, 8, z, 3.0, markerColor)}
        `).join("")}
        ${[12, 80].map(z => `
          ${iso.dot(16, 147, z, 3.0, markerColor)}
          ${iso.dot(46, 147, z, 3.0, markerColor)}
          ${iso.dot(244, 147, z, 3.0, markerColor)}
          ${iso.dot(274, 147, z, 3.0, markerColor)}
        `).join("")}

        <text x="170" y="212" font-size="9" fill="#334155" text-anchor="middle">
          ${hasDomino
            ? `Domino ${domSize}: Fence ${fenceH}mm &bull; Depth 20mm both faces`
            : hasPocket
              ? `Pocket Holes: Set jig for ${tC}mm ply &bull; Drill outer/top hidden faces`
              : `Carcass Screws: Pre-drill &amp; countersink outer faces, 3 per joint`}
        </text>
      </svg>
    </div>
  `;
}

function svgBelfastPlaybook3D(state) {
  const tC = state.materials.carcass.thickness;
  const iso = createIso(340, 225, 250, 195, 120, 26, 16, 30);
  return `
    <div class="diagram-card">
      <h4>Belfast Sink — 3D Load-Bearing Deck</h4>
      <svg viewBox="0 0 340 225">
        <!-- Full-width bottom -->
        ${iso.box(0, 0, 0, 240, 16, 110, "#cbd5e1", "#94a3b8", "#e2e8f0", "#0f172a", 1.3)}
        <!-- Sides sitting ON bottom -->
        ${iso.box(0, 16, 0, 16, 90, 110, "#f8fafc", "#e2e8f0", "#cbd5e1", "#334155", 1.2)}
        ${iso.box(224, 16, 0, 16, 90, 110, "#f8fafc", "#e2e8f0", "#cbd5e1", "#334155", 1.2)}
        <!-- Solid load-bearing deck ON TOP of sides -->
        ${iso.box(0, 106, 0, 240, 18, 110, "#cbd5e1", "#94a3b8", "#e2e8f0", "#0f172a", 1.4)}
        <!-- Ceramic basin -->
        ${iso.box(8, 124, -14, 224, 58, 124, "#ffffff", "#f1f5f9", "#f8fafc", "#0284c7", 1.4)}
        <text x="170" y="212" font-size="9" fill="#b45309" text-anchor="middle">Solid ${tC}mm deck transfers load straight down through sides</text>
      </svg>
    </div>
  `;
}

function svgShakerDoorPlaybook3D(state) {
  const { rules } = state;
  const hasDomino = state.tools.includes("domino_joiner");
  const domSize = pickDominoSize(state.dominoSizes, ["6x40", "8x40", "5x30"]);
  const iso = createIso(340, 225, 270, 195, 45, 30, 16, 30);

  return `
    <div class="diagram-card">
      <h4>Shaker Door — 3D Exploded Frame</h4>
      <svg viewBox="0 0 340 225">
        <!-- Left stile (exploded left) -->
        ${iso.box(0, 0, 0, 28, 175, 18, "#ffffff", "#e2e8f0", "#f8fafc", "#0284c7", 1.2)}
        <!-- Bottom rail -->
        ${iso.box(55, 0, 0, 160, 28, 18, "#ffffff", "#e2e8f0", "#f8fafc", "#0284c7", 1.2)}
        <!-- Recessed centre panel -->
        ${iso.box(64, 42, 4, 142, 91, 9, "#e0f2fe", "#bae6fd", "#f0f9ff", "#0369a1", 1.1)}
        <!-- Top rail -->
        ${iso.box(55, 147, 0, 160, 28, 18, "#ffffff", "#e2e8f0", "#f8fafc", "#0284c7", 1.2)}
        <!-- Right stile (exploded right) -->
        ${iso.box(242, 0, 0, 28, 175, 18, "#ffffff", "#e2e8f0", "#f8fafc", "#0284c7", 1.2)}

        ${hasDomino ? `
          ${iso.dot(28, 14, 9, 3.0, "#0284c7")}
          ${iso.dot(55, 14, 9, 3.0, "#0284c7")}
          ${iso.dot(28, 161, 9, 3.0, "#0284c7")}
          ${iso.dot(55, 161, 9, 3.0, "#0284c7")}
          ${iso.dot(215, 14, 9, 3.0, "#0284c7")}
          ${iso.dot(242, 14, 9, 3.0, "#0284c7")}
          ${iso.dot(215, 161, 9, 3.0, "#0284c7")}
          ${iso.dot(242, 161, 9, 3.0, "#0284c7")}
        ` : ""}

        <text x="170" y="212" font-size="9" fill="#334155" text-anchor="middle">
          ${hasDomino
            ? `Domino ${domSize} in rail/stile corners &bull; Panel ${rules.expansionGap}mm gap/side`
            : `Stile ${rules.stileWidth}mm &bull; Rail ${rules.railWidth}mm &bull; Groove ${rules.grooveDepth}mm deep`}
        </text>
      </svg>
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
  parts.push(iso.box(0, 0, 0, W, carcassH, D, "#f8fafc", "#cbd5e1", "#e2e8f0", "#334155", 1.3));

  if (isBelfast) {
    parts.push(iso.box(10, carcassH, -18, W - 20, belfastSinkH, D + 18, "#ffffff", "#f1f5f9", "#f8fafc", "#0284c7", 1.3));
  }

  const pad = Math.min(28, W * 0.05);
  if (u.doorCount === 2) {
    const mid = W / 2;
    parts.push(iso.box(pad, pad, -10, mid - pad - 4, carcassH - pad * 2, 10, "#e0f2fe", "#bae6fd", "#f0f9ff", "#0284c7", 1.0));
    parts.push(iso.box(mid + 4, pad, -10, mid - pad - 4, carcassH - pad * 2, 10, "#e0f2fe", "#bae6fd", "#f0f9ff", "#0284c7", 1.0));
  } else if (u.doorCount === 1) {
    parts.push(iso.box(pad, pad, -10, W - pad * 2, carcassH - pad * 2, 10, "#e0f2fe", "#bae6fd", "#f0f9ff", "#0284c7", 1.0));
  } else if (u.drawerCount > 0) {
    const each = (carcassH - pad * 2) / u.drawerCount;
    for (let i = 0; i < u.drawerCount; i++) {
      parts.push(iso.box(pad, pad + i * each + 4, -10, W - pad * 2, Math.max(8, each - 8), 10, "#fef3c7", "#fde68a", "#fffbeb", "#d97706", 1.0));
    }
  }

  return `
    <svg viewBox="0 0 210 190" style="width:190px;flex-shrink:0;background:#ffffff;border:1px solid #e2e8f0;border-radius:4px;">
      ${parts.join("")}
      <text x="105" y="182" font-size="8.5" fill="#475569" text-anchor="middle">${W}W × ${H}H × ${D}D mm${isSink ? " (Open Back)" : ""}</text>
    </svg>
  `;
}

// --- Main Guide Builder ---

export function buildAssemblyGuide(state, calc) {
  const steps = [];
  let n = 1;

  const hasBelfast = state.units.some(u => u.unitType === "belfast_sink");
  const hasTall = state.units.some(u => u.unitType === "tall_pantry" || u.unitType === "appliance_housing");

  if (calc.jigs.doorJig || calc.jigs.slideJig) {
    const lines = [];
    const diagrams = [];
    if (calc.jigs.doorJig) {
      lines.push(`Door Cup Jig (L-fence): 35mm cup guide at ${calc.jigs.doorJig.cupOffset}mm from end edge and ${calc.jigs.doorJig.cupSetback}mm setback.`);
      lines.push(`Carcass Plate Jig (front fence): 37mm front setback and ${calc.jigs.carcassJig.insideStopOffset}mm from inside top/bottom face.`);
      diagrams.push(svgDoorJig3D(calc.jigs.doorJig.cupOffset, calc.jigs.doorJig.cupSetback));
      diagrams.push(svgCarcassJig3D(37, calc.jigs.carcassJig.insideStopOffset));
    }
    if (calc.jigs.slideJig) {
      lines.push(`Drawer Slide Jig: Front fence flush on carcass front edge; bottom stop references the inside carcass bottom face.`);
      diagrams.push(svgSlideJig3D());
    }
    steps.push({ order: n++, title: "Build Job-Specific Sacrificial Jigs", detail: lines.join(" "), diagrams });
  }

  const playbookDiagrams = [svgStandardCarcassPlaybook3D(state)];
  if (hasBelfast) playbookDiagrams.push(svgBelfastPlaybook3D(state));

  steps.push({
    order: n++,
    title: "Carcass Construction Playbook (3D Joinery & Setup)",
    detail: `Cut parts per Sheet Nesting (${state.rules.sawKerf}mm kerf) and apply edge banding to exposed front edges. ${hasTall ? "Tall/Larder & Appliance housings use full-width bottom construction so load travels vertically into the plinth/legs; anchor tall units to the wall." : ""} ${hasBelfast ? "Belfast sink units require a solid load-bearing support deck resting directly on top of the sides—verify adjustable leg load ratings." : ""}`,
    diagrams: playbookDiagrams
  });

  if (calc.totalDoors > 0) {
    steps.push({
      order: n++,
      title: "Shaker Door Construction Playbook (3D Exploded)",
      detail: `Cut ${state.rules.grooveDepth}mm-deep grooves centered on stiles and rails. Dry-fit the centre panel with ${state.rules.expansionGap}mm expansion gap per side (do not glue the panel inside the groove). Glue rail tenons/dominos into stiles, clamp dead square, and drill hinges with JIG-DOOR.`,
      diagrams: [svgShakerDoorPlaybook3D(state)]
    });
  }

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
