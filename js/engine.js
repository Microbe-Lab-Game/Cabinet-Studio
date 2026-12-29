import { STANDARD_RUNNERS } from "./config.js";

function round1(n) { return Math.round(n * 10) / 10; }

function pickRunnerLength(usableDepth) {
  const maxFit = usableDepth - 10;
  for (let i = STANDARD_RUNNERS.length - 1; i >= 0; i--) {
    if (STANDARD_RUNNERS[i] <= maxFit) return STANDARD_RUNNERS[i];
  }
  return STANDARD_RUNNERS[0];
}

export function calculateProject(state) {
  const { rules, materials, units } = state;
  const parts = [];
  const hardware = {
    hinges35mm: 0,
    mountingPlates: 0,
    shelfPins: 0,
    carcassFasteners: 0,
    runnerPairs: {}
  };
  const edgeBandingMm = {};
  const addEdge = (matName, thickness, mm) => {
    if (!thickness || mm <= 0) return;
    const key = `${matName} (${thickness}mm)`;
    edgeBandingMm[key] = (edgeBandingMm[key] || 0) + mm;
  };

  let totalDoors = 0;
  let totalDrawers = 0;

  for (const u of units) {
    const W = u.width, H = u.height, D = u.depth, Q = Math.max(1, u.qty);
    const tC = materials.carcass.thickness;
    const tB = materials.back.thickness;
    const tD = materials.drawerBox.thickness;
    const isSink = u.unitType === "sink_base";
    const isBelfast = u.unitType === "belfast_sink";
    const belfastSinkH = isBelfast ? 250 : 0;
    const effectiveH = isBelfast ? H - belfastSinkH : H;

    const usableDepth = D - rules.serviceVoid - tB;
    const internalW = W - 2 * tC;
    const sideH = u.construction === "full_height_sides" ? effectiveH : effectiveH - tC;
    const bottomW = u.construction === "full_height_sides" ? internalW : W;

    // Carcass sides
    parts.push({
      id: `${u.id}-SIDE`, unitId: u.id, label: `${u.label} Side`,
      material: materials.carcass, length: sideH, width: D, qty: 2 * Q,
      notes: u.construction === "full_height_sides" ? "Full height" : "Sits on bottom"
    });
    addEdge(materials.carcass.name, materials.carcass.edgeBandMm, sideH * 2 * Q);

    // Bottom panel
    parts.push({
      id: `${u.id}-BTM`, unitId: u.id, label: `${u.label} Bottom`,
      material: materials.carcass, length: bottomW, width: usableDepth, qty: 1 * Q,
      notes: `${rules.serviceVoid}mm void included in ${D}mm depth`
    });
    addEdge(materials.carcass.name, materials.carcass.edgeBandMm, bottomW * Q);

    // Top stretchers (or solid load-bearing deck for Belfast sink)
    if (isBelfast) {
      parts.push({
        id: `${u.id}-DECK`, unitId: u.id, label: `${u.label} Support Deck`,
        material: materials.carcass, length: W, width: usableDepth, qty: 1 * Q,
        notes: "Load-bearing shelf under Belfast basin"
      });
      hardware.carcassFasteners += 20 * Q;
    } else if (isSink) {
      parts.push({
        id: `${u.id}-APRON`, unitId: u.id, label: `${u.label} Front Apron Rail`,
        material: materials.carcass, length: internalW, width: rules.topStretcherWidth, qty: 1 * Q,
        notes: "Vertical apron (clears sink basin)"
      });
      parts.push({
        id: `${u.id}-STR-R`, unitId: u.id, label: `${u.label} Rear Top Stretcher`,
        material: materials.carcass, length: internalW, width: rules.topStretcherWidth, qty: 1 * Q,
        notes: "Rear top tie rail"
      });
      hardware.carcassFasteners += 16 * Q;
    } else {
      parts.push({
        id: `${u.id}-STR`, unitId: u.id, label: `${u.label} Top Stretcher`,
        material: materials.carcass, length: internalW, width: rules.topStretcherWidth, qty: 2 * Q,
        notes: "Front + Rear"
      });
      hardware.carcassFasteners += 16 * Q;
    }

    // Back panel (omitted for sink units for plumbing access)
    if (!isSink && !isBelfast) {
      parts.push({
        id: `${u.id}-BACK`, unitId: u.id, label: `${u.label} Back Panel`,
        material: materials.back, length: H, width: internalW, qty: 1 * Q,
        notes: `Set forward ${rules.serviceVoid}mm`
      });
    }

    // Shelves (skip on sink units)
    if (!isSink && !isBelfast && u.shelfCount > 0) {
      const shelfW = internalW - 2;
      const shelfD = usableDepth - rules.shelfSetback;
      parts.push({
        id: `${u.id}-SHLF`, unitId: u.id, label: `${u.label} Shelf`,
        material: materials.carcass, length: shelfW, width: shelfD, qty: u.shelfCount * Q,
        notes: `${rules.shelfSetback}mm front setback`
      });
      addEdge(materials.carcass.name, materials.carcass.edgeBandMm, shelfW * u.shelfCount * Q);
      hardware.shelfPins += 4 * u.shelfCount * Q;
    }

    // Vertical zones (split if both drawers and doors exist)
    const hasDrawers = u.drawerCount > 0;
    const hasDoors = u.doorCount > 0;
    const drawerZoneH = hasDrawers ? (hasDoors ? Math.round(effectiveH * 0.25) : effectiveH) : 0;
    const doorZoneH = hasDoors ? effectiveH - drawerZoneH : 0;

    // Doors (Shaker)
    if (hasDoors) {
      const doorCount = u.doorCount === 2 ? 2 : 1;
      const doorW = doorCount === 2
        ? round1((W - 3 * rules.doorReveal) / 2)
        : round1(W - 2 * rules.doorReveal);
      const doorH = round1(doorZoneH - 2 * rules.doorReveal);
      const railL = round1((doorW - 2 * rules.stileWidth) + 2 * rules.grooveDepth);
      const panelH = round1((doorH - 2 * rules.railWidth) + 2 * (rules.grooveDepth - rules.expansionGap));
      const panelW = round1((doorW - 2 * rules.stileWidth) + 2 * (rules.grooveDepth - rules.expansionGap));
      const hingeNote = doorCount === 2 ? "Double L+R" : `Hinge: ${u.hingeSide === "right" ? "R" : "L"}`;

      parts.push({
        id: `${u.id}-DR-ST`, unitId: u.id, label: `${u.label} Door Stile`,
        material: materials.frame, length: doorH, width: rules.stileWidth, qty: 2 * doorCount * Q,
        notes: hingeNote
      });
      parts.push({
        id: `${u.id}-DR-RL`, unitId: u.id, label: `${u.label} Door Rail`,
        material: materials.frame, length: railL, width: rules.railWidth, qty: 2 * doorCount * Q,
        notes: `Incl. 2×${rules.grooveDepth}mm tenons`
      });
      parts.push({
        id: `${u.id}-DR-PN`, unitId: u.id, label: `${u.label} Door Centre Panel`,
        material: materials.panel, length: panelH, width: panelW, qty: doorCount * Q,
        notes: `${rules.expansionGap}mm expansion gap/side`
      });

      totalDoors += doorCount * Q;
      const hingesPerDoor = doorH > 900 ? 3 : 2;
      hardware.hinges35mm += hingesPerDoor * doorCount * Q;
      hardware.mountingPlates += hingesPerDoor * doorCount * Q;
    }

    // Drawers (treated as fixed false fronts on sink_base)
    if (hasDrawers) {
      const eachZoneH = drawerZoneH / u.drawerCount;
      const frontW = round1(W - 2 * rules.doorReveal);
      const frontH = round1(eachZoneH - 2 * rules.doorReveal);
      const runnerLen = pickRunnerLength(usableDepth);
      const boxOuterW = round1(internalW - 2 * rules.slideClearancePerSide);
      const boxFBW = round1(boxOuterW - 2 * tD);
      const boxH = Math.max(80, Math.round(eachZoneH - 55));

      parts.push({
        id: `${u.id}-DRW-FR`, unitId: u.id, label: `${u.label} ${isSink ? "False " : ""}Drawer Front`,
        material: materials.frame, length: frontW, width: frontH, qty: u.drawerCount * Q,
        notes: isSink ? "Fixed false front (sink bowl behind)" : "Slab/Shaker front"
      });

      if (!isSink) {
        parts.push({
          id: `${u.id}-DRW-SD`, unitId: u.id, label: `${u.label} Drawer Side`,
          material: materials.drawerBox, length: runnerLen, width: boxH, qty: 2 * u.drawerCount * Q,
          notes: `${runnerLen}mm runner`
        });
        parts.push({
          id: `${u.id}-DRW-FB`, unitId: u.id, label: `${u.label} Drawer Front/Back`,
          material: materials.drawerBox, length: boxFBW, width: boxH, qty: 2 * u.drawerCount * Q,
          notes: `Clearance ${rules.slideClearancePerSide}mm/side`
        });
        parts.push({
          id: `${u.id}-DRW-BT`, unitId: u.id, label: `${u.label} Drawer Bottom`,
          material: materials.back, length: runnerLen, width: boxFBW, qty: u.drawerCount * Q,
          notes: "Fits between box walls"
        });

        totalDrawers += u.drawerCount * Q;
        hardware.runnerPairs[runnerLen] = (hardware.runnerPairs[runnerLen] || 0) + u.drawerCount * Q;
      }
    }
  }

  // Job-specific sacrificial shop jigs
  const jigs = {};
  if (totalDoors > 0) {
    const insideStopOffset = round1(rules.cupOffset + rules.doorReveal - materials.carcass.thickness);
    jigs.doorJig = { cupOffset: rules.cupOffset, cupSetback: rules.cupSetback };
    jigs.carcassJig = { frontSetback: 37, insideStopOffset };

    parts.push({
      id: "JIG-DOOR-BASE", unitId: "JIG", label: "Door Cup Jig (Base + L-Fence)",
      material: materials.back, length: 200, width: 90, qty: 1,
      notes: `Cup ${rules.cupOffset}mm from end, ${rules.cupSetback}mm setback`
    });
    parts.push({
      id: "JIG-CARC-BASE", unitId: "JIG", label: "Carcass Plate Jig (Base + Front Fence)",
      material: materials.back, length: 200, width: 90, qty: 1,
      notes: `37mm front setback, ${insideStopOffset}mm from inside top/btm`
    });
  }

  if (totalDrawers > 0) {
    jigs.slideJig = { frontSetback: 37, bottomReference: "Inside carcass bottom face" };
    parts.push({
      id: "JIG-SLIDE-BASE", unitId: "JIG", label: "Drawer Slide Jig (Base + Front Fence)",
      material: materials.back, length: 350, width: 90, qty: 1,
      notes: "Register flush to front edge & inside bottom"
    });
  }

  return { parts, hardware, edgeBandingMm, jigs, totalDoors, totalDrawers };
}
