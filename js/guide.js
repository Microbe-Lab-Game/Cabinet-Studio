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

function svgCarcassSection(rules, materials) {
  return `
    <div class="diagram-card">
      <h4>Carcass Side Section (Depth View)</h4>
      <svg viewBox="0 0 260 150">
        <rect x="30" y="25" width="200" height="100" fill="#f8fafc" stroke="#334155" stroke-width="2"/>
        <rect x="30" y="25" width="30" height="100" fill="#fee2e2" stroke="#b91c1c" stroke-width="1" stroke-dasharray="3,2"/>
        <rect x="60" y="25" width="6" height="100" fill="#cbd5e1" stroke="#334155" stroke-width="1"/>
        <rect x="66" y="113" width="164" height="12" fill="#e2e8f0" stroke="#334155" stroke-width="1"/>
        <rect x="66" y="25" width="38" height="12" fill="#e2e8f0" stroke="#334155" stroke-width="1"/>
        <rect x="192" y="25" width="38" height="12" fill="#e2e8f0" stroke="#334155" stroke-width="1"/>
        <text x="45" y="75" font-size="8" fill="#b91c1c" text-anchor="middle" transform="rotate(-90 45 75)">Void ${rules.serviceVoid}mm</text>
        <text x="148" y="75" font-size="9" fill="#475569" text-anchor="middle">Back ${materials.back.thickness}mm</text>
        <text x="130" y="140" font-size="9" fill="#475569" text-anchor="middle">Service void is included in total carcass depth</text>
      </svg>
    </div>
  `;
}

export function buildAssemblyGuide(state, calc) {
  const steps = [];
  let n = 1;

  if (calc.jigs.doorJig || calc.jigs.slideJig) {
    const lines = [];
    const diagrams = [];
    if (calc.jigs.doorJig) {
      lines.push(`Door Cup Jig (L-fence): Drill 35mm cup guide at ${calc.jigs.doorJig.cupOffset}mm from end edge and ${calc.jigs.doorJig.cupSetback}mm setback.`);
      lines.push(`Carcass Plate Jig (front fence): Drill mounting holes at 37mm setback from front edge and ${calc.jigs.carcassJig.insideStopOffset}mm from inside top/bottom face.`);
      diagrams.push(svgDoorJig(calc.jigs.doorJig.cupOffset, calc.jigs.doorJig.cupSetback));
      diagrams.push(svgCarcassJig(37, calc.jigs.carcassJig.insideStopOffset));
    }
    if (calc.jigs.slideJig) {
      lines.push(`Drawer Slide Jig: Front fence flush on carcass front edge; bottom stop references the inside carcass bottom face.`);
    }
    steps.push({ order: n++, title: "Build Job-Specific Sacrificial Jigs", detail: lines.join(" "), diagrams });
  }

  steps.push({
    order: n++,
    title: "Break Down Sheets & Label Parts",
    detail: `Cut all panels using the Sheet Nesting diagrams (${state.rules.sawKerf}mm saw kerf). Label each piece immediately with its part ID.`,
    diagrams: []
  });

  steps.push({
    order: n++,
    title: "Edge Band Exposed Fronts",
    detail: state.tools.includes("edge_bander")
      ? "Apply edge banding to all carcass front edges and shelves, then trim flush."
      : "Iron-on or trim edge banding on all exposed front edges before joinery.",
    diagrams: []
  });

  const joinery = state.tools.includes("domino_joiner")
    ? "Domino / dowel / biscuit mortises"
    : state.tools.includes("pocket_hole_jig")
      ? "Pocket holes (hidden on outer/top faces)"
      : "Butt joints with countersunk carcass screws";

  steps.push({
    order: n++,
    title: "Machine Carcass Joinery & Assemble Boxes",
    detail: `Use ${joinery} to join sides, bottom, and top stretchers. Confirm diagonals match before fastening back panels ${state.rules.serviceVoid}mm forward of the rear edge.`,
    diagrams: [svgCarcassSection(state.rules, state.materials)]
  });

  if (calc.totalDoors > 0) {
    steps.push({
      order: n++,
      title: "Assemble Shaker Doors & Hang",
      detail: `Cut grooves (${state.rules.grooveDepth}mm deep) in stiles/rails, dry-fit centre panels with ${state.rules.expansionGap}mm expansion gap per side, clamp square, and use your two job jigs to drill hinges.`,
      diagrams: []
    });
  }

  if (calc.totalDrawers > 0) {
    steps.push({
      order: n++,
      title: "Build Drawer Boxes & Install Runners",
      detail: `Assemble drawer boxes, use JIG-SLIDE to mount runners square inside the carcass, and align drawer fronts with ${state.rules.doorReveal}mm reveals.`,
      diagrams: []
    });
  }

  return steps;
}
