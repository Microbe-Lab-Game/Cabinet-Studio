export const UNIT_TYPE_META = {
  base_cupboard: {
    label: "Base Cupboard",
    suggestedConstruction: "full_height_sides",
    defaultHeight: 720,
    defaultDepth: 560,
    defaultTopStyle: "stretchers",
    hint: "Suggested: Full-height sides (pairs cleanly with adjustable feet)."
  },
  wall_cabinet: {
    label: "Wall Cabinet",
    suggestedConstruction: "full_height_sides",
    defaultHeight: 720,
    defaultDepth: 300,
    defaultTopStyle: "solid_top",
    hint: "Suggested: Full-height sides with a solid finished top."
  },
  drawer_bank: {
    label: "Drawer Bank",
    suggestedConstruction: "full_height_sides",
    defaultHeight: 720,
    defaultDepth: 560,
    defaultTopStyle: "stretchers",
    hint: "Suggested: Full-height sides (switch to full-width bottom if sitting on a solid plinth)."
  },
  drawer_plus_cupboard: {
    label: "Drawer + Cupboard",
    suggestedConstruction: "full_height_sides",
    defaultHeight: 720,
    defaultDepth: 560,
    defaultTopStyle: "stretchers",
    hint: "Suggested: Full-height sides for standard base runs."
  },
  tall_pantry: {
    label: "Tall / Pantry / Larder",
    suggestedConstruction: "full_width_bottom",
    defaultHeight: 2150,
    defaultDepth: 560,
    defaultTopStyle: "stretchers",
    hint: "Suggested: Full-width bottom (transfers vertical load straight down through the sides)."
  },
  appliance_housing: {
    label: "Appliance Housing",
    suggestedConstruction: "full_width_bottom",
    defaultHeight: 2150,
    defaultDepth: 560,
    defaultTopStyle: "stretchers",
    hint: "Suggested: Full-width bottom (best for heavy static oven/fridge loads)."
  },
  sink_base: {
    label: "Sink Base (Inset / Undermount)",
    suggestedConstruction: "full_height_sides",
    defaultHeight: 720,
    defaultDepth: 560,
    defaultTopStyle: "stretchers",
    hint: "Suggested: Full-height sides. Open back, vertical front apron rail & no shelves for basin/plumbing."
  },
  belfast_sink: {
    label: "Belfast / Apron-Front Sink",
    suggestedConstruction: "full_width_bottom",
    defaultHeight: 720,
    defaultDepth: 560,
    defaultTopStyle: "stretchers",
    hint: "Suggested: Full-width bottom. Solid load-bearing support deck below ceramic basin (~250mm sink height)."
  }
};

export const AVAILABLE_TOOLS = [
  { id: "track_saw", label: "Track / Plunge Saw" },
  { id: "table_saw", label: "Table Saw" },
  { id: "router_table", label: "Router / Router Table" },
  { id: "domino_joiner", label: "Domino / Dowel / Biscuit" },
  { id: "pocket_hole_jig", label: "Pocket-Hole Jig" },
  { id: "edge_bander", label: "Edge Bander / Iron" }
];

export const DOMINO_SIZES = [
  { id: "4x20", label: "4 × 20 mm", thickness: 4, length: 20 },
  { id: "5x30", label: "5 × 30 mm", thickness: 5, length: 30 },
  { id: "6x40", label: "6 × 40 mm", thickness: 6, length: 40 },
  { id: "8x40", label: "8 × 40 mm", thickness: 8, length: 40 },
  { id: "8x50", label: "8 × 50 mm", thickness: 8, length: 50 },
  { id: "10x50", label: "10 × 50 mm", thickness: 10, length: 50 }
];

export const STANDARD_RUNNERS = [250, 300, 350, 400, 450, 500, 550];

export function createDefaultState() {
  return {
    activeTab: "builder",
    viewMode: "all",
    selectedUnitId: "U1",
    openAmount: 0,
    rules: {
      serviceVoid: 50,
      topStretcherWidth: 100,
      shelfSetback: 20,
      sawKerf: 3,
      doorReveal: 2,
      slideClearancePerSide: 12.7,
      stileWidth: 70,
      railWidth: 70,
      grooveDepth: 10,
      expansionGap: 1
    },
    materials: {
      carcass: { id: "carcass", role: "Carcass", name: "22mm Birch Ply", thickness: 22, sheetLength: 2440, sheetWidth: 1220, hasGrain: false, edgeBandMm: 0.8 },
      back: { id: "back", role: "Back Panel", name: "9mm Ply", thickness: 9, sheetLength: 2440, sheetWidth: 1220, hasGrain: false, edgeBandMm: 0 },
      frame: { id: "frame", role: "Door Stiles/Rails", name: "18mm MDF", thickness: 18, sheetLength: 2440, sheetWidth: 1220, hasGrain: false, edgeBandMm: 0 },
      panel: { id: "panel", role: "Door Centre Panel", name: "9mm Ply", thickness: 9, sheetLength: 2440, sheetWidth: 1220, hasGrain: false, edgeBandMm: 0 },
      drawerBox: { id: "drawerBox", role: "Drawer Box", name: "15mm Birch Ply", thickness: 15, sheetLength: 2440, sheetWidth: 1220, hasGrain: false, edgeBandMm: 0.8 }
    },
    tools: ["track_saw", "router_table", "pocket_hole_jig"],
    dominoSizes: ["5x30", "6x40", "8x40"],
    units: [
      {
        id: "U1", label: "Standard Cupboard", qty: 1, unitType: "base_cupboard",
        width: 600, height: 720, depth: 560, construction: "full_height_sides",
        topStyle: "stretchers", doorCount: 1, hingeSide: "left", drawerCount: 0, shelfCount: 1
      },
      {
        id: "U2", label: "3-Drawer Bank", qty: 1, unitType: "drawer_bank",
        width: 800, height: 720, depth: 560, construction: "full_height_sides",
        topStyle: "stretchers", doorCount: 0, hingeSide: "left", drawerCount: 3, shelfCount: 0,
        drawerHeights: [140, 140, 440]
      },
      {
        id: "U3", label: "Double Cupboard", qty: 1, unitType: "base_cupboard",
        width: 1000, height: 720, depth: 560, construction: "full_height_sides",
        topStyle: "stretchers", doorCount: 2, hingeSide: "left", drawerCount: 0, shelfCount: 1
      }
    ]
  };
}
