import { STANDARD_RUNNERS } from "./config.js";

function round1(n) { return Math.round(n * 10) / 10; }

function pickRunnerLength(usableDepth) {
  const maxFit = usableDepth - 10;
  for (let i = STANDARD_RUNNERS.length - 1; i >= 0; i--) {
    if (STANDARD_RUNNERS[i] <= maxFit) return STANDARD_RUNNERS[i];
  }
  return STANDARD_RUNNERS[0];
}

export function getDrawerHeights(u, effectiveH) {
  if (!u.drawerCount || u.drawerCount <= 0) return [];
  const hasDoors = u.doorCount > 0;
  if (Array.isArray(u.drawerHeights) && u.drawerHeights.length === u.drawerCount) {
    return u.drawerHeights.map(h => Math.max(80, Number(h) || 140));
  }
  const defaultZoneH = hasDoors ? Math.round(effectiveH * 0.25) : effectiveH;
  const each = Math.round(defaultZoneH / u.drawerCount);
  const arr = Array(u.drawerCount).fill(each);
  arr[arr.length - 1] = defaultZoneH - each * (u.drawerCount - 1);
  return arr;
}

export function isShakerDrawerFront(frontH, railWidth, doorStyle = "shaker") {
  if (doorStyle === "slab" || doorStyle === "jpull") return false;
  return (frontH - 2 * railWidth) >= 40;
}

export function getUnitDoorStyle(u) {
  return u.doorStyle || "shaker";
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
    const doorStyle = getUnitDoorStyle(u);
    const isSink = u.unitType === "sink_base";
    const isBelfast = u.unitType === "belfast_sink";
    const isSolidTop = !isSink && !isBelfast && (u.topStyle === "solid_top" || (!u.topStyle && u.unitType === "wall_cabinet"));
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

    // Top stretchers / Solid finished top / Sink apron / Belfast support deck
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
    } else if (isSolidTop) {
      parts.push({
        id: `${u.id}-TOP`, unitId: u.id, label: `${u.label} Solid Top Panel`,
        material: materials.carcass, length: bottomW, width: usableDepth, qty: 1 * Q,
        notes: "Finished full top panel"
      });
      addEdge(materials.carcass.name, materials.carcass.edgeBandMm, bottomW * Q);
      hardware.carcassFasteners += 16 * Q;
    } else {
      parts.push({
        id: `${u.id}-STR`, unitId: u.id, label: `${u.label} Top Stretcher`,
        material: materials.carcass, length: internalW, width: rules.topStretcherWidth, qty: 2 * Q,
        notes: "Front + Rear"
      });
      hardware.carcassFasteners += 16 * Q;
    }

    // Back panel
    if (!isSink && !isBelfast) {
      parts.push({
        id: `${u.id}-BACK`, unitId: u.id, label: `${u.label} Back Panel`,
        material: materials.back, length: H, width: internalW, qty: 1 * Q,
        notes: `Set forward ${rules.serviceVoid}mm`
      });
    }

    // Shelves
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

    // Vertical zones
    const hasDrawers = u.drawerCount > 0;
    const hasDoors = u.doorCount > 0;
    const drwHeights = getDrawerHeights(u, effectiveH);
    const drawerZoneH = drwHeights.reduce((sum, h) => sum + h, 0);
    const doorZoneH = hasDoors ? Math.max(0, effectiveH - drawerZoneH) : 0;

        // Doors
    if (hasDoors && doorZoneH > 0) {
      const doorCount = u.doorCount === 2 ? 2 : 1;
      const ffW = doorStyle === "inframe_shaker" ? (rules.inFrameWidth || 25) : 0;
      const ffRev = doorStyle === "inframe_shaker" ? (rules.inFrameReveal || 2) : 0;

      let doorH = 0;

      if (doorStyle === "inframe_shaker") {
        const innerW = W - 2 * ffW;
        const innerH = doorZoneH - 2 * ffW;
        parts.push({
          id: `${u.id}-FF-ST`, unitId: u.id, label: `${u.label} Face Frame Stile`,
          material: materials.frame, length: doorZoneH, width: ffW, qty: 2 * Q,
          notes: "Flush carcass face frame"
        });
        parts.push({
          id: `${u.id}-FF-RL`, unitId: u.id, label: `${u.label} Face Frame Rail`,
          material: materials.frame, length: innerW, width: ffW, qty: 2 * Q,
          notes: "Top + bottom face frame"
        });
        const doorW = doorCount === 2
          ? round1((innerW - 3 * ffRev) / 2)
          : round1(innerW - 2 * ffRev);
        doorH = round1(innerH - 2 * ffRev);
        const railL = round1((doorW - 2 * rules.stileWidth) + 2 * rules.grooveDepth);
        const panelH = round1((doorH - 2 * rules.railWidth) + 2 * (rules.grooveDepth - rules.expansionGap));
        const panelW = round1((doorW - 2 * rules.stileWidth) + 2 * (rules.grooveDepth - rules.expansionGap));

        parts.push({
          id: `${u.id}-DR-ST`, unitId: u.id, label: `${u.label} Door Stile`,
          material: materials.frame, length: doorH, width: rules.stileWidth, qty: 2 * doorCount * Q,
          notes: "In-frame Shaker"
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
      } else {
        const doorW = doorCount === 2
          ? round1((W - 3 * rules.doorReveal) / 2)
          : round1(W - 2 * rules.doorReveal);
        doorH = round1(doorZoneH - 2 * rules.doorReveal);

        if (doorStyle === "slab") {
          parts.push({
            id: `${u.id}-DR-SLAB`, unitId: u.id, label: `${u.label} Slab Door`,
            material: materials.frame, length: doorH, width: doorW, qty: doorCount * Q,
            notes: "Single flat panel"
          });
          addEdge(materials.frame.name, materials.frame.edgeBandMm || 0.8, 2 * (doorH + doorW) * doorCount * Q);
        } else if (doorStyle === "jpull") {
          const edgeFlag = u.unitType === "wall_cabinet" ? "bottom edge J-profile" : "top edge J-profile";
          parts.push({
            id: `${u.id}-DR-JPULL`, unitId: u.id, label: `${u.label} J-Pull Door`,
            material: materials.frame, length: doorH, width: doorW, qty: doorCount * Q,
            notes: `Route ${edgeFlag}`
          });
          addEdge(materials.frame.name, materials.frame.edgeBandMm || 0.8, 2 * (doorH + doorW) * doorCount * Q);
        } else {
          const railL = round1((doorW - 2 * rules.stileWidth) + 2 * rules.grooveDepth);
          const panelH = round1((doorH - 2 * rules.railWidth) + 2 * (rules.grooveDepth - rules.expansionGap));
          const panelW = round1((doorW - 2 * rules.stileWidth) + 2 * (rules.grooveDepth - rules.expansionGap));
          const isReeded = doorStyle === "reeded_shaker";

          parts.push({
            id: `${u.id}-DR-ST`, unitId: u.id, label: `${u.label} Door Stile`,
            material: materials.frame, length: doorH, width: rules.stileWidth, qty: 2 * doorCount * Q,
            notes: doorCount === 2 ? "Double L+R" : `Hinge: ${u.hingeSide === "right" ? "R" : "L"}`
          });
          parts.push({
            id: `${u.id}-DR-RL`, unitId: u.id, label: `${u.label} Door Rail`,
            material: materials.frame, length: railL, width: rules.railWidth, qty: 2 * doorCount * Q,
            notes: `Incl. 2×${rules.grooveDepth}mm tenons`
          });
          parts.push({
            id: `${u.id}-DR-PN`, unitId: u.id, label: `${u.label} Door Centre Panel`,
            material: materials.panel, length: panelH, width: panelW, qty: doorCount * Q,
            notes: isReeded ? "Reeded / V-grooved panel" : `${rules.expansionGap}mm expansion gap/side`
          });
        }
      }

      totalDoors += doorCount * Q;
      const hingesPerDoor = doorH > 900 ? 3 : 2;
      hardware.hinges35mm += hingesPerDoor * doorCount * Q;
      hardware.mountingPlates += hingesPerDoor * doorCount * Q;
    }

    // Drawers
    if (hasDrawers) {
      const runnerLen = pickRunnerLength(usableDepth);
      const boxOuterW = round1(internalW - 2 * rules.slideClearancePerSide);
      const boxFBW = round1(boxOuterW - 2 * tD);

      drwHeights.forEach((zoneH, idx) => {
        const dNum = idx + 1;
        const frontW = round1(W - 2 * rules.doorReveal);
        const frontH = round1(zoneH - 2 * rules.doorReveal);
        const boxH = Math.max(70, Math.round(frontH - 50));
        const useShaker = isShakerDrawerFront(frontH, rules.railWidth, doorStyle);

        if (useShaker) {
          const railL = round1((frontW - 2 * rules.stileWidth) + 2 * rules.grooveDepth);
          const panelH = round1((frontH - 2 * rules.railWidth) + 2 * (rules.grooveDepth - rules.expansionGap));
          const panelW = round1((frontW - 2 * rules.stileWidth) + 2 * (rules.grooveDepth - rules.expansionGap));
          const isReeded = doorStyle === "reeded_shaker";

          parts.push({
            id: `${u.id}-DRW${dNum}-ST`, unitId: u.id,
            label: `${u.label} Drawer ${dNum} Front Stile`,
            material: materials.frame, length: frontH, width: rules.stileWidth, qty: 2 * Q,
            notes: `Shaker front (${frontW}×${frontH}mm)`
          });
          parts.push({
            id: `${u.id}-DRW${dNum}-RL`, unitId: u.id,
            label: `${u.label} Drawer ${dNum} Front Rail`,
            material: materials.frame, length: railL, width: rules.railWidth, qty: 2 * Q,
            notes: `Incl. 2×${rules.grooveDepth}mm tenons`
          });
          parts.push({
            id: `${u.id}-DRW${dNum}-PN`, unitId: u.id,
            label: `${u.label} Drawer ${dNum} Centre Panel`,
            material: materials.panel, length: panelH, width: panelW, qty: 1 * Q,
            notes: isReeded ? "Reeded / V-grooved panel" : `${rules.expansionGap}mm expansion gap/side`
          });
        } else {
          const isJpull = doorStyle === "jpull";
          parts.push({
            id: `${u.id}-DRW${dNum}-${isJpull ? "JPULL" : "SLAB"}`, unitId: u.id,
            label: `${u.label} ${isSink ? "False " : ""}Drawer ${dNum} ${isJpull ? "J-Pull" : "Slab"} Front`,
            material: materials.frame, length: frontW, width: frontH, qty: 1 * Q,
            notes: isSink ? "Fixed false front" : (isJpull ? "Top-edge J-profile" : "Flat slab front")
          });
          addEdge(materials.frame.name, materials.frame.edgeBandMm || 0.8, 2 * (frontW + frontH) * Q);
        }

        if (!isSink) {
          parts.push({
            id: `${u.id}-DRW${dNum}-SD`, unitId: u.id,
            label: `${u.label} Drawer ${dNum} Box Side`,
            material: materials.drawerBox, length: runnerLen, width: boxH, qty: 2 * Q,
            notes: `${runnerLen}mm runner (shorter than ${frontH}mm front)`
          });
          parts.push({
            id: `${u.id}-DRW${dNum}-FB`, unitId: u.id,
            label: `${u.label} Drawer ${dNum} Box Front/Back`,
            material: materials.drawerBox, length: boxFBW, width: boxH, qty: 2 * Q,
            notes: `Clearance ${rules.slideClearancePerSide}mm/side`
          });
          parts.push({
            id: `${u.id}-DRW${dNum}-BT`, unitId: u.id,
            label: `${u.label} Drawer ${dNum} Box Bottom`,
            material: materials.back, length: runnerLen, width: boxFBW, qty: 1 * Q,
            notes: "Fits between box walls"
          });

          totalDrawers += 1 * Q;
          hardware.runnerPairs[runnerLen] = (hardware.runnerPairs[runnerLen] || 0) + 1 * Q;
        }
      });
    }
  }

  return { parts, hardware, edgeBandingMm, totalDoors, totalDrawers };
}
