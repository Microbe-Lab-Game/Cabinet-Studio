export function buildAssemblyGuide(state, calc) {
  const steps = [];
  let n = 1;

  if (calc.jigs.doorJig || calc.jigs.slideJig) {
    const lines = [];
    if (calc.jigs.doorJig) {
      lines.push(`Door Cup Jig (L-fence): Drill 35mm cup guide at ${calc.jigs.doorJig.cupOffset}mm from end edge and ${calc.jigs.doorJig.cupSetback}mm setback.`);
      lines.push(`Carcass Plate Jig (front fence): Drill mounting holes at 37mm setback from front edge and ${calc.jigs.carcassJig.insideStopOffset}mm from inside top/bottom face.`);
    }
    if (calc.jigs.slideJig) {
      lines.push(`Drawer Slide Jig: Front fence flush on carcass front edge; bottom stop references the inside carcass bottom face.`);
    }
    steps.push({ order: n++, title: "Build Job-Specific Sacrificial Jigs", detail: lines.join(" ") });
  }

  steps.push({
    order: n++,
    title: "Break Down Sheets & Label Parts",
    detail: `Cut all panels using the Sheet Nesting diagrams (${state.rules.sawKerf}mm saw kerf). Label each piece immediately with its part ID.`
  });

  steps.push({
    order: n++,
    title: "Edge Band Exposed Fronts",
    detail: state.tools.includes("edge_bander")
      ? "Apply edge banding to all carcass front edges and shelves, then trim flush."
      : "Iron-on or trim edge banding on all exposed front edges before joinery."
  });

  const joinery = state.tools.includes("domino_joiner")
    ? "Domino / dowel / biscuit mortises"
    : state.tools.includes("pocket_hole_jig")
      ? "Pocket holes (hidden on outer/top faces)"
      : "Butt joints with countersunk carcass screws";

  steps.push({
    order: n++,
    title: "Machine Carcass Joinery & Assemble Boxes",
    detail: `Use ${joinery} to join sides, bottom, and top stretchers. Confirm diagonals match before fastening back panels ${state.rules.serviceVoid}mm forward of the rear edge.`
  });

  if (calc.totalDoors > 0) {
    steps.push({
      order: n++,
      title: "Assemble Shaker Doors & Hang",
      detail: `Cut grooves (${state.rules.grooveDepth}mm deep) in stiles/rails, dry-fit centre panels with ${state.rules.expansionGap}mm expansion gap per side, clamp square, and use your two job jigs to drill hinges.`
    });
  }

  if (calc.totalDrawers > 0) {
    steps.push({
      order: n++,
      title: "Build Drawer Boxes & Install Runners",
      detail: `Assemble drawer boxes, use JIG-SLIDE to mount runners square inside the carcass, and align drawer fronts with ${state.rules.doorReveal}mm reveals.`
    });
  }

  return steps;
}
