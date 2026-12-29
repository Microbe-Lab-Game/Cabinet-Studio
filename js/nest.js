function packMaxRects(items, sheetL, sheetW, kerf) {
  const sheets = [];

  for (const item of items) {
    let placed = false;

    for (const sheet of sheets) {
      let best = null;
      for (let i = 0; i < sheet.freeRects.length; i++) {
        const r = sheet.freeRects[i];
        const orientations = item.grainLocked
          ? [{ w: item.length, h: item.width, rotated: false }]
          : [
              { w: item.length, h: item.width, rotated: false },
              { w: item.width, h: item.length, rotated: true }
            ];

        for (const o of orientations) {
          if (o.w <= r.w && o.h <= r.h) {
            const leftoverH = Math.abs(r.h - o.h);
            const leftoverW = Math.abs(r.w - o.w);
            const shortSide = Math.min(leftoverW, leftoverH);
            const longSide = Math.max(leftoverW, leftoverH);
            if (!best || shortSide < best.shortSide || (shortSide === best.shortSide && longSide < best.longSide)) {
              best = { rect: r, x: r.x, y: r.y, w: o.w, h: o.h, rotated: o.rotated, shortSide, longSide };
            }
          }
        }
      }

      if (best) {
        sheet.placements.push({ ...item, x: best.x, y: best.y, w: best.w, h: best.h, rotated: best.rotated });
        const cut = { x: best.x, y: best.y, w: best.w + kerf, h: best.h + kerf };
        const nextFree = [];
        for (const fr of sheet.freeRects) {
          if (cut.x >= fr.x + fr.w || cut.x + cut.w <= fr.x || cut.y >= fr.y + fr.h || cut.y + cut.h <= fr.y) {
            nextFree.push(fr);
            continue;
          }
          if (cut.x > fr.x) nextFree.push({ x: fr.x, y: fr.y, w: cut.x - fr.x, h: fr.h });
          if (cut.x + cut.w < fr.x + fr.w) nextFree.push({ x: cut.x + cut.w, y: fr.y, w: fr.x + fr.w - (cut.x + cut.w), h: fr.h });
          if (cut.y > fr.y) nextFree.push({ x: fr.x, y: fr.y, w: fr.w, h: cut.y - fr.y });
          if (cut.y + cut.h < fr.y + fr.h) nextFree.push({ x: fr.x, y: cut.y + cut.h, w: fr.w, h: fr.y + fr.h - (cut.y + cut.h) });
        }
        sheet.freeRects = nextFree.filter((a, idx) =>
          a.w > 0 && a.h > 0 && !nextFree.some((b, j) =>
            j !== idx && a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h
          )
        );
        placed = true;
        break;
      }
    }

    if (!placed) {
      const sheetObj = { freeRects: [{ x: 0, y: 0, w: sheetL, h: sheetW }], placements: [] };
      const fitsNormal = item.length <= sheetL && item.width <= sheetW;
      const w = fitsNormal || item.grainLocked ? item.length : item.width;
      const h = fitsNormal || item.grainLocked ? item.width : item.length;
      const rotated = !fitsNormal && !item.grainLocked;
      sheetObj.placements.push({ ...item, x: 0, y: 0, w, h, rotated });
      sheetObj.freeRects = [
        { x: w + kerf, y: 0, w: Math.max(0, sheetL - w - kerf), h: sheetW },
        { x: 0, y: h + kerf, w: sheetL, h: Math.max(0, sheetW - h - kerf) }
      ];
      sheets.push(sheetObj);
    }
  }

  const sheetArea = sheetL * sheetW * sheets.length;
  const usedArea = items.reduce((s, i) => s + i.length * i.width, 0);
  const wastePct = sheetArea > 0 ? ((sheetArea - usedArea) / sheetArea) * 100 : 0;
  return { sheets, wastePct };
}

export function runSheetNesting(parts, kerf) {
  const groups = {};
  for (const p of parts) {
    const key = `${p.material.name} (${p.material.thickness}mm)`;
    if (!groups[key]) groups[key] = { material: p.material, items: [] };
    for (let i = 0; i < p.qty; i++) {
      groups[key].items.push({
        id: p.id, label: p.label, length: p.length, width: p.width,
        grainLocked: p.material.hasGrain
      });
    }
  }

  const strategies = [
    (a, b) => (b.length * b.width) - (a.length * a.width),
    (a, b) => Math.max(b.length, b.width) - Math.max(a.length, a.width),
    (a, b) => (b.length + b.width) - (a.length + a.width),
    (a, b) => Math.min(b.length, b.width) - Math.min(a.length, a.width),
    (a, b) => b.length - a.length
  ];

  const results = [];
  for (const [key, g] of Object.entries(groups)) {
    let best = null;
    for (const sortFn of strategies) {
      const sorted = [...g.items].sort(sortFn);
      const res = packMaxRects(sorted, g.material.sheetLength, g.material.sheetWidth, kerf);
      if (!best || res.sheets.length < best.sheets.length || (res.sheets.length === best.sheets.length && res.wastePct < best.wastePct)) {
        best = res;
      }
    }
    results.push({ key, material: g.material, ...best });
  }
  return results;
}
