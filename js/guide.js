// --- SVG Helpers for IKEA-style exploded diagrams ---

function svgDoorJig(cupOffset, cupSetback) {
  return `
    <div class="diagram-card">
      <h4>JIG-DOOR — L-Shape Corner Fence</h4>
      <svg viewBox="0 0 260 150">
        <rect x="30" y="30" width="200" height="90" fill="#e0f2fe" stroke="#0284c7" stroke-width="2"/>
        <rect x="30" y="20" width="200" height="10" fill="#cbd5e1" stroke="#334155" stroke-width="1.5"/>
        <rect x="20" y="20" width="10" height="100" fill="#cbd5e1" stroke="#334155" stroke-width="1.5"/>
        <circle cx="130" cy="62" r="14" fill="#ffffff" stroke="#0f172a" stroke-width="2" stroke-dasharray="3,2"/>
        <line x1="30" y1="62" x2="130" y2="62" stroke="#0369a1" stroke-width="1" stroke-dasharray="3,2"/>
        <line x1="130" y1="30" x2="130" y2="62" stroke="#0369a1" stroke-width="1" stroke-dasharray="3,2"/>
        <text x="80" y="57" font-size="9" fill="#0369a1" text-anchor="middle">${cupOffset}mm</text>
        <text x="135" y="48" font-size="9" fill="#0369a1">${cupSetback}mm</text>
        <text x="130" y="138" font-size="9" fill="#475569" text-anchor="middle">Hooks over door corner for exact mirror</text>
      </svg>
    </div>
  `;
}

function svgCarcassJig(frontSetback, insideStopOffset) {
  return `
    <div class="diagram-card">
      <h4>JIG-CARCASS — Front Fence + Inside Stop</h4>
      <svg viewBox="0 0 260 150">
        <rect x="30" y="30" width="200" height="90" fill="#f1f5f9" stroke="#334155" stroke-width="2"/>
        <rect x="30" y="20" width="200" height="10" fill="#cbd5e1" stroke="#334155" stroke-width="1.5"/>
        <rect x="20" y="30" width="10" height="90" fill="#94a3b8" stroke="#334155" stroke-width="1.5"/>
        <circle cx="115" cy="70" r="4" fill="#0284c7"/>
        <circle cx="115" cy="102" r="4" fill="#0284c7"/>
        <line x1="30" y1="86" x2="115" y2="86" stroke="#b45309" stroke-width="1" stroke-dasharray="3,2"/>
        <line x1="115" y1="30" x2="115" y2="70" stroke="#b45309" stroke-width="1" stroke-dasharray="3,2"/>
        <text x="72" y="81" font-size="9" fill="#b45309" text-anchor="middle">${insideStopOffset}mm stop</text>
        <text x="122" y="54" font-size="9" fill="#b45309">${frontSetback}mm</text>
        <text x="130" y="138" font-size="9" fill="#475569" text-anchor="middle">Butts against inside top/bottom &amp; front edge</text>
      </svg>
    </div>
  `;
}

function svgStandardCarcassPlaybook(state) {
  const tC = state.materials.carcass.thickness;
  const hasDomino = state.tools.includes("domino_joiner");
  const hasPocket = state.tools.includes("pocket_hole_jig");
  const domSize = tC >= 20 ? "8 × 40mm" : "6 × 40mm";
  const fenceH = Math.round(tC / 2);

  return `
    <div class="diagram-card">
      <h4>Standard Carcass — Joinery &amp; Exploded View</h4>
      <svg viewBox="0 0 320 200">
        <rect x="25" y="30" width="18" height="130" fill="#f8fafc" stroke="#334155" stroke-width="1.8"/>
        <rect x="277" y="30" width="18" height="130" fill="#f8fafc" stroke="#334155" stroke-width="1.8"/>
        <rect x="65" y="142" width="190" height="18" fill="#e2e8f0" stroke="#334155" stroke-width="1.8"/>
        <rect x="65" y="30" width="190" height="14" fill="#e2e8f0" stroke="#334155" stroke-width="1.8"/>
        <rect x="65" y="50" width="190" height="12" fill="#f1f5f9" stroke="#64748b" stroke-width="1.2" stroke-dasharray="4,2"/>
        <rect x="75" y="68" width="170" height="68" fill="#f8fafc" stroke="#94a3b8" stroke-width="1.2" stroke-dasharray="4,2"/>
        <text x="160" y="106" font-size="9" fill="#64748b" text-anchor="middle">Back set forward ${state.rules.serviceVoid}mm</text>

        ${[36, 56, 151].map(y => `
          <line x1="43" y1="${y}" x2="65" y2="${y}" stroke="#0284c7" stroke-width="1.5" stroke-dasharray="2,2"/>
          <circle cx="43" cy="${y}" r="3" fill="#0284c7"/>
          <circle cx="65" cy="${y}" r="3" fill="#0284c7"/>
          <line x1="255" y1="${y}" x2="277" y2="${y}" stroke="#0284c7" stroke-width="1.5" stroke-dasharray="2,2"/>
          <circle cx="255" cy="${y}" r="3" fill="#0284c7"/>
          <circle cx="277" cy="${y}" r="3" fill="#0284c7"/>
        `).join("")}

        <text x="160" y="182" font-size="9" fill="#334155" text-anchor="middle">
          ${hasDomino
            ? `Domino ${domSize}: Fence ${fenceH}mm, depth 20mm both faces, tight/loose mortice`
            : hasPocket
              ? `Pocket Holes: Set jig for ${tC}mm ply, drill underside of bottom &amp; top of stretchers`
              : `Carcass Screws: Pre-drill &amp; countersink outer faces, 3 per joint`}
        </text>
      </svg>
    </div>
  `;
}

function svgBelfastPlaybook(state) {
  const tC = state.materials.carcass.thickness;
  return `
    <div class="diagram-card">
      <h4>Belfast / Apron-Front Sink — Load-Bearing Frame</h4>
      <svg viewBox="0 0 320 200">
        <rect x="40" y="148" width="240" height="18" fill="#cbd5e1" stroke="#0f172a" stroke-width="2"/>
        <rect x="40" y="68" width="18" height="80" fill="#f8fafc" stroke="#334155" stroke-width="1.8"/>
        <rect x="262" y="68" width="18" height="80" fill="#f8fafc" stroke="#334155" stroke-width="1.8"/>
        <rect x="40" y="50" width="240" height="18" fill="#cbd5e1" stroke="#0f172a" stroke-width="2"/>
        <rect x="46" y="16" width="228" height="34" fill="#ffffff" stroke="#0284c7" stroke-width="2" rx="3"/>
        <text x="160" y="36" font-size="9" fill="#0284c7" text-anchor="middle">Ceramic Basin (~250mm height)</text>
        <text x="160" y="62" font-size="8.5" fill="#0f172a" text-anchor="middle">Solid Support Deck (${tC}mm full width)</text>
        <text x="160" y="112" font-size="9" fill="#475569" text-anchor="middle">Shorter doors below &bull; Open back</text>
        <text x="160" y="182" font-size="9" fill="#b45309" text-anchor="middle">Load transfers straight through sides into bottom/legs</text>
      </svg>
    </div>
  `;
}

function svgShakerDoorPlaybook(rules) {
  return `
    <div class="diagram-card">
      <h4>Shaker Door — Exploded Frame &amp; Groove</h4>
      <svg viewBox="0 0 320 200">
        <rect x="40" y="25" width="24" height="140" fill="#ffffff" stroke="#0284c7" stroke-width="1.8"/>
        <rect x="256" y="25" width="24" height="140" fill="#ffffff" stroke="#0284c7" stroke-width="1.8"/>
        <line x1="60" y1="25" x2="60" y2="165" stroke="#0369a1" stroke-width="1" stroke-dasharray="2,2"/>
        <line x1="260" y1="25" x2="260" y2="165" stroke="#0369a1" stroke-width="1" stroke-dasharray="2,2"/>
        <rect x="85" y="25" width="150" height="24" fill="#ffffff" stroke="#0284c7" stroke-width="1.8"/>
        <rect x="85" y="141" width="150" height="24" fill="#ffffff" stroke="#0284c7" stroke-width="1.8"/>
        <rect x="92" y="56" width="136" height="78" fill="#e0f2fe" stroke="#0369a1" stroke-width="1.5"/>
        <text x="160" y="92" font-size="9" fill="#0369a1" text-anchor="middle">Centre Panel</text>
        <text x="160" y="105" font-size="8" fill="#0369a1" text-anchor="middle">${rules.expansionGap}mm gap/side</text>
        <text x="160" y="182" font-size="9" fill="#334155" text-anchor="middle">Stile ${rules.stileWidth}mm &bull; Rail ${rules.railWidth}mm &bull; Groove ${rules.grooveDepth}mm deep</text>
      </svg>
    </div>
  `;
}

// Proportional 3D isometric SVG render for each unit
function svgUnitSchematic(u) {
  const isSink = u.unitType === "sink_base";
  const isBelfast = u.unitType === "belfast_sink";
  const W = Math.max(100, Number(u.width) || 600);
  const H = Math.max(100, Number(u.height) || 720);
  const D = Math.max(100, Number(u.depth) || 560);

  // Isometric projection vectors (3/4 view showing front, right side, top)
  const cos = 0.866, sin = 0.42;
  const proj = (x, y, z) => [
    x * cos + z * cos * 0.55,
    -y - z * sin * 0.55
  ];

  // Find projected bounding box to scale & center accurately
  const corners = [
    [0, 0, 0], [W, 0, 0], [0, H, 0], [W, H, 0],
    [0, 0, D], [W, 0, D], [0, H, D], [W, H, D]
  ].map(c => proj(c[0], c[1], c[2]));

  const minX = Math.min(...corners.map(c => c[0]));
  const maxX = Math.max(...corners.map(c => c[0]));
  const minY = Math.min(...corners.map(c => c[1]));
  const maxY = Math.max(...corners.map(c => c[1]));

  const padX = 24, padTop = 14, padBtm = 26;
  const vw = 210, vh = 190;
  const scale = Math.min((vw - padX * 2) / (maxX - minX), (vh - padTop - padBtm) / (maxY - minY));
  const ox = (vw - (maxX - minX) * scale) / 2 - minX * scale;
  const oy = padTop + (vh - padTop - padBtm - (maxY - minY) * scale) / 2 - minY * scale;

  const p = (x, y, z) => {
    const [px, py] = proj(x, y, z);
    return `${(ox + px * scale).toFixed(1)},${(oy + py * scale).toFixed(1)}`;
  };
  const poly = (pts, fill, stroke, sw = 1.2) =>
    `<polygon points="${pts.map(pt => p(pt[0], pt[1], pt[2])).join(" ")}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`;

  const belfastSinkH = isBelfast ? Math.min(250, H * 0.4) : 0;
  const carcassH = isBelfast ? H - belfastSinkH : H;

  const parts = [];

  // Carcass top & right side
  parts.push(poly([[0, carcassH, 0], [W, carcassH, 0], [W, carcassH, D], [0, carcassH, D]], "#e2e8f0", "#334155"));
  parts.push(poly([[W, 0, 0], [W, carcassH, 0], [W, carcassH, D], [W, 0, D]], "#cbd5e1", "#334155"));
  // Carcass front face
  parts.push(poly([[0, 0, 0], [W, 0, 0], [W, carcassH, 0], [0, carcassH, 0]], "#f8fafc", "#334155", 1.5));

  // Belfast ceramic basin on top of support deck
  if (isBelfast) {
    parts.push(poly([[10, carcassH, -18], [W - 10, carcassH, -18], [W - 10, H, -18], [10, H, -18]], "#ffffff", "#0284c7", 1.5));
    parts.push(poly([[W - 10, carcassH, -18], [W - 10, H, -18], [W - 10, H, D], [W - 10, carcassH, D]], "#f1f5f9", "#0284c7", 1.2));
    parts.push(poly([[10, H, -18], [W - 10, H, -18], [W - 10, H, D], [10, H, D]], "#ffffff", "#0284c7", 1.2));
  }

  // Front doors or drawers (slightly proud on Z = -12)
  const pad = Math.min(28, W * 0.05);
  if (u.doorCount === 2) {
    const mid = W / 2;
    parts.push(poly([[pad, pad, -10], [mid - 4, pad, -10], [mid - 4, carcassH - pad, -10], [pad, carcassH - pad, -10]], "#e0f2fe", "#0284c7", 1.1));
    parts.push(poly([[mid + 4, pad, -10], [W - pad, pad, -10], [W - pad, carcassH - pad, -10], [mid + 4, carcassH - pad, -10]], "#e0f2fe", "#0284c7", 1.1));
  } else if (u.doorCount === 1) {
    parts.push(poly([[pad, pad, -10], [W - pad, pad, -10], [W - pad, carcassH - pad, -10], [pad, carcassH - pad, -10]], "#e0f2fe", "#0284c7", 1.1));
  } else if (u.drawerCount > 0) {
    const each = (carcassH - pad * 2) / u.drawerCount;
    for (let i = 0; i < u.drawerCount; i++) {
      const y0 = pad + i * each + 4;
      const y1 = pad + (i + 1) * each - 4;
      parts.push(poly([[pad, y0, -10], [W - pad, y0, -10], [W - pad, y1, -10], [pad, y1, -10]], "#fef3c7", "#d97706", 1.1));
    }
  }

  return `
    <svg viewBox="0 0 ${vw} ${vh}" style="width:190px;flex-shrink:0;background:#ffffff;border:1px solid #e2e8f0;border-radius:4px;">
      ${parts.join("")}
      <text x="${vw / 2}" y="${vh - 8}" font-size="8.5" fill="#475569" text-anchor="middle">${W}W × ${H}H × ${D}D mm${isSink ? " (Open Back)" : ""}</text>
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
      diagrams.push(svgDoorJig(calc.jigs.doorJig.cupOffset, calc.jigs.doorJig.cupSetback));
      diagrams.push(svgCarcassJig(37, calc.jigs.carcassJig.insideStopOffset));
    }
    if (calc.jigs.slideJig) {
      lines.push(`Drawer Slide Jig: Front fence flush on carcass front edge; bottom stop references the inside carcass bottom face.`);
    }
    steps.push({ order: n++, title: "Build Job-Specific Sacrificial Jigs", detail: lines.join(" "), diagrams });
  }

  const playbookDiagrams = [svgStandardCarcassPlaybook(state)];
  if (hasBelfast) playbookDiagrams.push(svgBelfastPlaybook(state));

  steps.push({
    order: n++,
    title: "Carcass Construction Playbook (Joinery & Setup)",
    detail: `Cut parts per Sheet Nesting (${state.rules.sawKerf}mm kerf) and apply edge banding to exposed front edges. ${hasTall ? "Tall/Larder & Appliance housings use full-width bottom construction so load travels vertically into the plinth/legs; anchor tall units to the wall." : ""} ${hasBelfast ? "Belfast sink units require a solid load-bearing support deck resting directly on top of the sides—verify adjustable leg load ratings." : ""}`,
    diagrams: playbookDiagrams
  });

  if (calc.totalDoors > 0) {
    steps.push({
      order: n++,
      title: "Shaker Door Construction Playbook",
      detail: `Cut ${state.rules.grooveDepth}mm-deep grooves centered on stiles and rails. Dry-fit the centre panel with ${state.rules.expansionGap}mm expansion gap per side (do not glue the panel inside the groove). Glue rail tenons into stiles, clamp dead square, and drill hinges with JIG-DOOR.`,
      diagrams: [svgShakerDoorPlaybook(state.rules)]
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
