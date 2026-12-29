function downloadCsv(filename, rows) {
  const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
}

export function exportCutListCsv(calc) {
  const rows = [["ID", "Part", "Material", "Thickness (mm)", "Length (mm)", "Width (mm)", "Qty", "Notes"]];
  for (const p of calc.parts) {
    rows.push([p.id, p.label, p.material.name, p.material.thickness, p.length, p.width, p.qty, p.notes]);
  }
  downloadCsv("cabcraft-cutlist.csv", rows);
}

export function exportBomCsv(calc) {
  const rows = [["Item", "Qty / Amount"]];
  rows.push(["35mm Soft-Close Hinges", calc.hardware.hinges35mm]);
  rows.push(["Hinge Mounting Plates", calc.hardware.mountingPlates]);
  rows.push(["Adjustable Shelf Pins", calc.hardware.shelfPins]);
  rows.push(["Carcass Fasteners (est.)", calc.hardware.carcassFasteners]);
  for (const [len, qty] of Object.entries(calc.hardware.runnerPairs)) {
    rows.push([`Drawer Slide Pairs (${len}mm)`, qty]);
  }
  for (const [k, mm] of Object.entries(calc.edgeBandingMm)) {
    rows.push([`Edge Banding - ${k}`, `${(mm / 1000).toFixed(2)} m`]);
  }
  downloadCsv("cabcraft-hardware-bom.csv", rows);
}
