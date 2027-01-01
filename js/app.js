import { UNIT_TYPE_META, DOOR_STYLES, HANDLE_STYLES, FINISH_PRESETS, AVAILABLE_TOOLS, DOMINO_SIZES, createDefaultState } from "./config.js";
import { calculateProject, getDrawerHeights } from "./engine.js";
import { runSheetNesting } from "./nest.js";
import { buildAssemblyGuide } from "./guide.js";
import { renderWireframe } from "./viewer3d.js";
import { exportCutListCsv, exportBomCsv } from "./export.js";

const state = createDefaultState();
let rotY = 0.55, rotX = 0.35, zoom = 1, panX = 0, panY = 0;

const sidebar = document.getElementById("sidebar");
const tabContent = document.getElementById("tabContent");

function renderSidebar() {
  const r = state.rules;
  sidebar.innerHTML = `
    <h3>Global Rules (mm)</h3>
    <div class="field-grid">
      <div class="field"><label>Service Void</label><input type="number" data-rule="serviceVoid" value="${r.serviceVoid}"></div>
      <div class="field"><label>Top Stretcher W</label><input type="number" data-rule="topStretcherWidth" value="${r.topStretcherWidth}"></div>
      <div class="field"><label>Shelf Setback</label><input type="number" data-rule="shelfSetback" value="${r.shelfSetback}"></div>
      <div class="field"><label>Saw Kerf</label><input type="number" step="0.5" data-rule="sawKerf" value="${r.sawKerf}"></div>
      <div class="field"><label>Door Reveal</label><input type="number" step="0.5" data-rule="doorReveal" value="${r.doorReveal}"></div>
      <div class="field"><label>Slide Clear/Side</label><input type="number" step="0.1" data-rule="slideClearancePerSide" value="${r.slideClearancePerSide}"></div>
    </div>

    <h3>Door &amp; Frame Rules (mm)</h3>
    <div class="field-grid">
      <div class="field"><label>Stile Width</label><input type="number" data-rule="stileWidth" value="${r.stileWidth}"></div>
      <div class="field"><label>Rail Width</label><input type="number" data-rule="railWidth" value="${r.railWidth}"></div>
      <div class="field"><label>Groove Depth</label><input type="number" data-rule="grooveDepth" value="${r.grooveDepth}"></div>
      <div class="field"><label>Expansion Gap</label><input type="number" data-rule="expansionGap" value="${r.expansionGap}"></div>
      <div class="field"><label>In-Frame W</label><input type="number" data-rule="inFrameWidth" value="${r.inFrameWidth || 25}"></div>
      <div class="field"><label>In-Frame Gap</label><input type="number" step="0.5" data-rule="inFrameReveal" value="${r.inFrameReveal || 2}"></div>
    </div>

    <h3>Materials by Role</h3>
    ${Object.values(state.materials).map(m => `
      <div class="mat-card">
        <div class="mat-head">
          <span>${m.role}</span>
          <label class="chk"><input type="checkbox" data-mat-grain="${m.id}" ${m.hasGrain ? "checked" : ""}>Grain</label>
        </div>
        <div class="field-grid">
          <div class="field"><label>Name</label><input type="text" data-mat-name="${m.id}" value="${m.name}"></div>
          <div class="field"><label>Thick (mm)</label><input type="number" step="0.5" data-mat-thick="${m.id}" value="${m.thickness}"></div>
        </div>
      </div>
    `).join("")}

    <h3>Workshop Tools</h3>
    ${AVAILABLE_TOOLS.map(t => `
      <label class="chk" style="display:flex;margin-bottom:4px;">
        <input type="checkbox" data-tool="${t.id}" ${state.tools.includes(t.id) ? "checked" : ""}> ${t.label}
      </label>
    `).join("")}

    ${state.tools.includes("domino_joiner") ? `
      <div style="margin:6px 0 0 18px;padding:6px 8px;background:#ffffff;border:1px solid #cbd5e1;border-radius:6px;">
        <div style="font-size:10px;text-transform:uppercase;color:#64748b;margin-bottom:4px;font-weight:600;">Owned Domino Tenons / Bits</div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:3px;">
          ${DOMINO_SIZES.map(d => `
            <label class="chk">
              <input type="checkbox" data-domino="${d.id}" ${(state.dominoSizes || []).includes(d.id) ? "checked" : ""}> ${d.label}
            </label>
          `).join("")}
        </div>
      </div>
    ` : ""}
  `;
}

function renderActiveTab(calc) {
  if (state.activeTab === "builder") {
    tabContent.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
        <h2 style="margin:0;font-size:16px;">Job Builder (${state.units.length} unit types)</h2>
        <button id="btnAddUnit" class="btn">+ Add Unit</button>
      </div>
      ${state.units.map((u, idx) => {
        const meta = UNIT_TYPE_META[u.unitType] || UNIT_TYPE_META.base_cupboard;
        const mismatch = u.construction !== meta.suggestedConstruction;
        const isSinkUnit = u.unitType === "sink_base" || u.unitType === "belfast_sink";
        const effectiveTop = u.topStyle || (u.unitType === "wall_cabinet" ? "solid_top" : "stretchers");
        const effectiveDoorStyle = u.doorStyle || "shaker";
        return `
          <div class="card">
            <div class="unit-row">
              <div class="field"><label>Label</label><input type="text" data-u-idx="${idx}" data-u-key="label" value="${u.label}"></div>
              <div class="field"><label>Qty</label><input type="number" min="1" data-u-idx="${idx}" data-u-key="qty" value="${u.qty}"></div>
              <div class="field"><label>Unit Type</label>
                <select data-u-idx="${idx}" data-u-key="unitType">
                  ${Object.entries(UNIT_TYPE_META).map(([k, v]) => `<option value="${k}" ${u.unitType === k ? "selected" : ""}>${v.label}</option>`).join("")}
                </select>
              </div>
              <div class="field"><label>W (mm)</label><input type="number" data-u-idx="${idx}" data-u-key="width" value="${u.width}"></div>
              <div class="field"><label>H (mm)</label><input type="number" data-u-idx="${idx}" data-u-key="height" value="${u.height}"></div>
              <div class="field"><label>D (mm)</label><input type="number" data-u-idx="${idx}" data-u-key="depth" value="${u.depth}"></div>
              <div class="field"><label>Construction</label>
                <select data-u-idx="${idx}" data-u-key="construction">
                  <option value="full_height_sides" ${u.construction === "full_height_sides" ? "selected" : ""}>Full-height sides</option>
                  <option value="full_width_bottom" ${u.construction === "full_width_bottom" ? "selected" : ""}>Full-width bottom</option>
                </select>
              </div>
              <div class="field"><label>Top</label>
                <select data-u-idx="${idx}" data-u-key="topStyle" ${isSinkUnit ? "disabled" : ""}>
                  <option value="stretchers" ${effectiveTop === "stretchers" ? "selected" : ""}>Stretchers</option>
                  <option value="solid_top" ${effectiveTop === "solid_top" ? "selected" : ""}>Solid Top</option>
                </select>
              </div>
              <div class="field"><label>Front Style</label>
                <select data-u-idx="${idx}" data-u-key="doorStyle">
                  ${Object.entries(DOOR_STYLES).map(([k, v]) => `<option value="${k}" ${effectiveDoorStyle === k ? "selected" : ""}>${v.label}</option>`).join("")}
                </select>
              </div>
              <div class="field"><label>Doors</label>
                <select data-u-idx="${idx}" data-u-key="doorCount">
                  <option value="0" ${u.doorCount === 0 ? "selected" : ""}>0 Doors</option>
                  <option value="1" ${u.doorCount === 1 ? "selected" : ""}>1 Door</option>
                  <option value="2" ${u.doorCount === 2 ? "selected" : ""}>2 Doors</option>
                </select>
              </div>
              <div class="field"><label>Drawers</label><input type="number" min="0" data-u-idx="${idx}" data-u-key="drawerCount" value="${u.drawerCount}"></div>
              <button class="btn danger" data-remove-idx="${idx}">Remove</button>
            </div>
            <div class="hint">
              ${u.doorCount === 1 ? `<label class="chk" style="margin-right:10px;">Hinge Side: <select data-u-idx="${idx}" data-u-key="hingeSide" style="width:auto;margin-left:4px;"><option value="left" ${u.hingeSide === "left" ? "selected" : ""}>Left</option><option value="right" ${u.hingeSide === "right" ? "selected" : ""}>Right</option></select></label>` : ""}
              <span class="badge ${mismatch ? "warn" : ""}">${meta.hint}</span>
            </div>
            ${u.drawerCount > 0 ? (() => {
              const effH = u.unitType === "belfast_sink" ? u.height - 250 : u.height;
              const hs = getDrawerHeights(u, effH);
              const totalD = hs.reduce((s, h) => s + h, 0);
              const remDoor = Math.max(0, effH - totalD);
              return `
                <div style="margin-top:8px;padding-top:8px;border-top:1px dashed #cbd5e1;display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
                  <span style="font-size:11px;font-weight:600;color:#475569;">Drawer Heights (Top &rarr; Bottom, mm):</span>
                  ${hs.map((h, dIdx) => `
                    <label class="chk" style="gap:4px;">D${dIdx + 1}:
                      <input type="number" min="80" data-u-idx="${idx}" data-drw-idx="${dIdx}" value="${h}" style="width:68px;">
                    </label>
                  `).join("")}
                  <button class="btn secondary" data-drw-even="${idx}" style="padding:3px 8px;font-size:11px;">Even Split</button>
                  ${u.drawerCount === 3 && u.doorCount === 0 ? `<button class="btn secondary" data-drw-preset="${idx}" style="padding:3px 8px;font-size:11px;">2×140 + Pan</button>` : ""}
                  <span class="badge ${u.doorCount === 0 && totalD !== effH ? "warn" : ""}">
                    ${u.doorCount > 0 ? `Drawers: ${totalD}mm &bull; Door below: ${remDoor}mm` : `Total: ${totalD} / ${effH}mm`}
                  </span>
                </div>
              `;
            })() : ""}
          </div>
        `;
      }).join("")}
    `;
  } else if (state.activeTab === "viewer3d") {
    if (state.units.length > 0 && !state.units.some(u => u.id === state.selectedUnitId)) {
      state.selectedUnitId = state.units[0].id;
    }
    tabContent.innerHTML = `
      <div class="viewer-controls">
        <label class="chk">Mode:
          <select id="viewModeSelect" style="width:auto;margin-left:6px;">
            <option value="all" ${state.viewMode === "all" ? "selected" : ""}>All Units</option>
            <option value="single" ${state.viewMode === "single" ? "selected" : ""}>Single Unit</option>
          </select>
        </label>
        ${state.viewMode === "single" ? `
          <label class="chk">Unit:
            <select id="selectedUnitSelect" style="width:auto;margin-left:6px;">
              ${state.units.map(u => `<option value="${u.id}" ${u.id === state.selectedUnitId ? "selected" : ""}>${u.id} — ${u.label}</option>`).join("")}
            </select>
          </label>
        ` : ""}
        <label class="chk">View Style:
          <select id="viewStyleSelect" style="width:auto;margin-left:6px;">
            <option value="rendered" ${(state.viewStyle || "rendered") === "rendered" ? "selected" : ""}>Rendered Finish</option>
            <option value="blueprint" ${state.viewStyle === "blueprint" ? "selected" : ""}>CAD Blueprint</option>
          </select>
        </label>
        <label class="chk">Finish:
          <select id="finishPresetSelect" style="width:auto;margin-left:6px;">
            ${Object.entries(FINISH_PRESETS).map(([k, v]) => `<option value="${k}" ${state.finishPreset === k ? "selected" : ""}>${v.label}</option>`).join("")}
          </select>
        </label>
        <label class="chk">Handles:
          <select id="handleStyleSelect" style="width:auto;margin-left:6px;">
            ${Object.entries(HANDLE_STYLES).map(([k, v]) => `<option value="${k}" ${state.handleStyle === k ? "selected" : ""}>${v.label}</option>`).join("")}
          </select>
        </label>
        <label class="chk">Open Doors &amp; Drawers:
          <input id="openSlider" type="range" min="0" max="1" step="0.02" value="${state.openAmount}" style="width:140px;margin-left:6px;">
        </label>
        <button id="btnResetView" class="btn secondary">Reset View</button>
        <span class="badge">Drag: orbit &bull; Shift+Drag / Right-Drag: pan &bull; Wheel: zoom</span>
      </div>
      <canvas id="wireframeCanvas"></canvas>
    `;
    const canvas = document.getElementById("wireframeCanvas");
    const redraw = () => renderWireframe(canvas, state, rotY, rotX, zoom, panX, panY);
    redraw();

    let mode = null, lx = 0, ly = 0;
    canvas.oncontextmenu = e => e.preventDefault();
    canvas.onmousedown = e => {
      mode = (e.button === 2 || e.shiftKey) ? "pan" : "orbit";
      lx = e.clientX; ly = e.clientY;
    };
    window.onmouseup = () => { mode = null; };
    window.onmousemove = e => {
      if (!mode) return;
      const dx = e.clientX - lx, dy = e.clientY - ly;
      if (mode === "pan") { panX += dx; panY += dy; }
      else { rotY += dx * 0.008; rotX += dy * 0.008; }
      lx = e.clientX; ly = e.clientY;
      redraw();
    };
    canvas.onwheel = e => {
      e.preventDefault();
      zoom = Math.max(0.4, Math.min(3.5, zoom * (e.deltaY > 0 ? 0.9 : 1.1)));
      redraw();
    };
    document.getElementById("btnResetView").onclick = () => {
      rotY = 0.55; rotX = 0.35; zoom = 1; panX = 0; panY = 0;
      redraw();
    };
  } else if (state.activeTab === "cutlist") {
    tabContent.innerHTML = `
      <div class="card">
        <table>
          <thead><tr><th>ID</th><th>Part</th><th>Material</th><th>L × W (mm)</th><th>Qty</th><th>Notes</th></tr></thead>
          <tbody>
            ${calc.parts.map(p => `
              <tr>
                <td><code>${p.id}</code></td>
                <td>${p.label}</td>
                <td>${p.material.name} (${p.material.thickness}mm)</td>
                <td>${p.length} × ${p.width}</td>
                <td>${p.qty}</td>
                <td>${p.notes}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    `;
  } else if (state.activeTab === "nesting") {
    const nested = runSheetNesting(calc.parts, state.rules.sawKerf);
    tabContent.innerHTML = nested.map(g => {
      const sL = g.material.sheetLength;
      const sW = g.material.sheetWidth;
      const padLeft = 170, padTop = 120, padRight = 40, padBottom = 40;
      const vbW = sL + padLeft + padRight;
      const vbH = sW + padTop + padBottom;
      return `
        <div class="card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <strong>${g.key} &mdash; Sheet: ${sL} × ${sW} mm</strong>
            <span class="badge">${g.sheets.length} sheet(s) &bull; ${g.wastePct.toFixed(1)}% waste</span>
          </div>
          ${g.sheets.map((s, idx) => `
            <div class="sheet-box">
              <div style="font-size:11px;color:#475569;margin-bottom:4px;">Sheet ${idx + 1} &bull; Full stock: ${sL} × ${sW} mm (shaded area = remaining offcut)</div>
              <svg viewBox="0 0 ${vbW} ${vbH}" style="width:100%;max-height:300px;background:#ffffff;border:1px solid #cbd5e1;border-radius:4px;">
                <line x1="${padLeft}" y1="55" x2="${padLeft + sL}" y2="55" stroke="#475569" stroke-width="4" />
                <line x1="${padLeft}" y1="35" x2="${padLeft}" y2="75" stroke="#475569" stroke-width="4" />
                <line x1="${padLeft + sL}" y1="35" x2="${padLeft + sL}" y2="75" stroke="#475569" stroke-width="4" />
                <text x="${padLeft + sL / 2}" y="42" fill="#0f172a" font-size="46" font-weight="600" text-anchor="middle">${sL} mm</text>

                <line x1="85" y1="${padTop}" x2="85" y2="${padTop + sW}" stroke="#475569" stroke-width="4" />
                <line x1="65" y1="${padTop}" x2="105" y2="${padTop}" stroke="#475569" stroke-width="4" />
                <line x1="65" y1="${padTop + sW}" x2="105" y2="${padTop + sW}" stroke="#475569" stroke-width="4" />
                <text x="68" y="${padTop + sW / 2}" fill="#0f172a" font-size="46" font-weight="600" text-anchor="middle" transform="rotate(-90 68 ${padTop + sW / 2})">${sW} mm</text>

                <rect x="${padLeft}" y="${padTop}" width="${sL}" height="${sW}" fill="#f1f5f9" stroke="#334155" stroke-width="6" />

                ${s.placements.map(p => {
                  const cx = padLeft + p.x + p.w / 2;
                  const cy = padTop + p.y + p.h / 2;
                  const isPortrait = p.h > p.w;
                  const longSide = isPortrait ? p.h : p.w;
                  const shortSide = isPortrait ? p.w : p.h;
                  const showDims = longSide > 180 && shortSide > 75;
                  const idFontSize = Math.min(38, Math.max(16, shortSide * 0.42));
                  const dimFontSize = Math.min(28, Math.max(13, shortSide * 0.3));
                  const transform = isPortrait ? `transform="rotate(-90 ${cx} ${cy})"` : "";
                  return `
                    <g>
                      <rect x="${padLeft + p.x}" y="${padTop + p.y}" width="${p.w}" height="${p.h}" fill="#e0f2fe" stroke="#0284c7" stroke-width="4" />
                      <g ${transform}>
                        <text x="${cx}" y="${cy - (showDims ? idFontSize * 0.45 : 0)}" fill="#0f172a" font-size="${idFontSize.toFixed(0)}" font-weight="600" text-anchor="middle" dominant-baseline="middle">${p.id}${p.rotated ? " (R)" : ""}</text>
                        ${showDims ? `<text x="${cx}" y="${cy + idFontSize * 0.55}" fill="#0369a1" font-size="${dimFontSize.toFixed(0)}" text-anchor="middle" dominant-baseline="middle">${p.w} × ${p.h}</text>` : ""}
                      </g>
                    </g>
                  `;
                }).join("")}
              </svg>
            </div>
          `).join("")}
        </div>
      `;
    }).join("");
  } else if (state.activeTab === "hardware") {
    tabContent.innerHTML = `
      <div class="card">
        <h3 style="margin-top:0;">Hardware Bill of Materials</h3>
        <table>
          <tbody>
            <tr><td>35mm Soft-Close Hinges</td><td><strong>${calc.hardware.hinges35mm}</strong></td></tr>
            <tr><td>Hinge Mounting Plates</td><td><strong>${calc.hardware.mountingPlates}</strong></td></tr>
            <tr><td>Adjustable Shelf Pins</td><td><strong>${calc.hardware.shelfPins}</strong></td></tr>
            <tr><td>Carcass Fasteners (est.)</td><td><strong>${calc.hardware.carcassFasteners}</strong></td></tr>
            ${Object.entries(calc.hardware.runnerPairs).map(([len, q]) => `<tr><td>Drawer Slide Pairs (${len}mm)</td><td><strong>${q}</strong></td></tr>`).join("")}
          </tbody>
        </table>
      </div>
      <div class="card">
        <h3 style="margin-top:0;">Edge Banding Summary</h3>
        <table>
          <tbody>
            ${Object.entries(calc.edgeBandingMm).map(([k, mm]) => `<tr><td>${k}</td><td><strong>${(mm / 1000).toFixed(2)} m</strong></td></tr>`).join("") || `<tr><td colspan="2">No edge banding configured.</td></tr>`}
          </tbody>
        </table>
      </div>
    `;
  } else if (state.activeTab === "guide") {
    const steps = buildAssemblyGuide(state, calc);
    tabContent.innerHTML = steps.map(s => `
      <div class="step">
        <strong>Step ${s.order}: ${s.title}</strong>
        <p>${s.detail}</p>
        ${s.diagrams && s.diagrams.length ? `<div class="diagram-grid">${s.diagrams.join("")}</div>` : ""}
      </div>
    `).join("");
  }
}

function renderAll() {
  const calc = calculateProject(state);
  renderActiveTab(calc);
  document.getElementById("btnExportCutCsv").onclick = () => exportCutListCsv(calc);
  document.getElementById("btnExportBomCsv").onclick = () => exportBomCsv(calc);
}

renderSidebar();
renderAll();

sidebar.addEventListener("input", e => {
  const t = e.target;
  if (t.dataset.rule) state.rules[t.dataset.rule] = Number(t.value) || 0;
  if (t.dataset.matName) state.materials[t.dataset.matName].name = t.value;
  if (t.dataset.matThick) state.materials[t.dataset.matThick].thickness = Number(t.value) || 0;
  if (t.dataset.matGrain) state.materials[t.dataset.matGrain].hasGrain = t.checked;
  if (t.dataset.tool) {
    state.tools = t.checked
      ? [...new Set([...state.tools, t.dataset.tool])]
      : state.tools.filter(x => x !== t.dataset.tool);
    renderSidebar();
  }
  if (t.dataset.domino) {
    const cur = state.dominoSizes || [];
    state.dominoSizes = t.checked
      ? [...new Set([...cur, t.dataset.domino])]
      : cur.filter(x => x !== t.dataset.domino);
  }
  renderAll();
});

document.getElementById("tabs").addEventListener("click", e => {
  if (!e.target.dataset.tab) return;
  document.querySelectorAll(".tab").forEach(b => b.classList.remove("active"));
  e.target.classList.add("active");
  state.activeTab = e.target.dataset.tab;
  renderAll();
});

tabContent.addEventListener("click", e => {
  if (e.target.id === "btnAddUnit") {
    const nextNum = state.units.length + 1;
    state.units.push({
      id: `U${nextNum}`, label: `Unit ${nextNum}`, qty: 1, unitType: "base_cupboard",
      width: 600, height: 720, depth: 560, construction: "full_height_sides",
      topStyle: "stretchers", doorStyle: "shaker", doorCount: 1, hingeSide: "left", drawerCount: 0, shelfCount: 1
    });
    renderAll();
  }
  if (e.target.dataset.removeIdx !== undefined) {
    state.units.splice(Number(e.target.dataset.removeIdx), 1);
    renderAll();
  }
  if (e.target.dataset.drwEven !== undefined) {
    const u = state.units[Number(e.target.dataset.drwEven)];
    const effH = u.unitType === "belfast_sink" ? u.height - 250 : u.height;
    const zone = u.doorCount > 0 ? Math.round(effH * 0.25) : effH;
    const each = Math.round(zone / u.drawerCount);
    u.drawerHeights = Array(u.drawerCount).fill(each);
    u.drawerHeights[u.drawerCount - 1] = zone - each * (u.drawerCount - 1);
    renderAll();
  }
  if (e.target.dataset.drwPreset !== undefined) {
    const u = state.units[Number(e.target.dataset.drwPreset)];
    const effH = u.unitType === "belfast_sink" ? u.height - 250 : u.height;
    u.drawerHeights = [140, 140, Math.max(120, effH - 280)];
    renderAll();
  }
});

tabContent.addEventListener("input", e => {
  const t = e.target;
  if (t.id === "openSlider") {
    state.openAmount = Number(t.value);
    const canvas = document.getElementById("wireframeCanvas");
    if (canvas) renderWireframe(canvas, state, rotY, rotX, zoom, panX, panY);
    return;
  }
  if (t.id === "viewModeSelect") {
    state.viewMode = t.value;
    renderAll();
    return;
  }
  if (t.id === "selectedUnitSelect") {
    state.selectedUnitId = t.value;
    renderAll();
    return;
  }
  if (t.id === "viewStyleSelect") {
    state.viewStyle = t.value;
    const canvas = document.getElementById("wireframeCanvas");
    if (canvas) renderWireframe(canvas, state, rotY, rotX, zoom, panX, panY);
    return;
  }
  if (t.id === "finishPresetSelect") {
    state.finishPreset = t.value;
    const canvas = document.getElementById("wireframeCanvas");
    if (canvas) renderWireframe(canvas, state, rotY, rotX, zoom, panX, panY);
    return;
  }
  if (t.id === "handleStyleSelect") {
    state.handleStyle = t.value;
    const canvas = document.getElementById("wireframeCanvas");
    if (canvas) renderWireframe(canvas, state, rotY, rotX, zoom, panX, panY);
    return;
  }
  if (t.dataset.drwIdx !== undefined) {
    const u = state.units[Number(t.dataset.uIdx)];
    const effH = u.unitType === "belfast_sink" ? u.height - 250 : u.height;
    if (!Array.isArray(u.drawerHeights) || u.drawerHeights.length !== u.drawerCount) {
      u.drawerHeights = getDrawerHeights(u, effH);
    }
    u.drawerHeights[Number(t.dataset.drwIdx)] = Number(t.value) || 0;
    const calc = calculateProject(state);
    document.getElementById("btnExportCutCsv").onclick = () => exportCutListCsv(calc);
    document.getElementById("btnExportBomCsv").onclick = () => exportBomCsv(calc);
    return;
  }
  if (t.dataset.uIdx !== undefined) {
    const u = state.units[Number(t.dataset.uIdx)];
    const k = t.dataset.uKey;
    u[k] = ["qty", "width", "height", "depth", "doorCount", "drawerCount", "shelfCount"].includes(k)
      ? Number(t.value)
      : t.value;

    if (k === "drawerCount") {
      u.drawerHeights = undefined;
      renderAll();
      return;
    }

    if (t.tagName === "SELECT") {
      if (k === "unitType") {
        const meta = UNIT_TYPE_META[u.unitType] || UNIT_TYPE_META.base_cupboard;
        u.construction = meta.suggestedConstruction;
        const isTall = u.unitType === "tall_pantry" || u.unitType === "appliance_housing";
        u.height = meta.defaultHeight || (isTall ? 2150 : 720);
        u.depth = meta.defaultDepth || (u.unitType === "wall_cabinet" ? 300 : 560);
        u.topStyle = meta.defaultTopStyle || (u.unitType === "wall_cabinet" ? "solid_top" : "stretchers");
        if (u.unitType === "sink_base" || u.unitType === "belfast_sink") u.shelfCount = 0;
        if (u.unitType === "tall_pantry" && u.shelfCount < 3) u.shelfCount = 4;
      }
      renderAll();
    } else {
      const calc = calculateProject(state);
      document.getElementById("btnExportCutCsv").onclick = () => exportCutListCsv(calc);
      document.getElementById("btnExportBomCsv").onclick = () => exportBomCsv(calc);
    }
  }
});
