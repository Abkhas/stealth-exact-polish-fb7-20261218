// 20 Emberwharf cover kinds: 15 tall (solid, block sight) and 5 low (floor dressing).
export const COVER_KINDS = [
  { id: 'crate', name: 'Crate', w: 1, h: 1, tall: true },
  { id: 'crateStack', name: 'Crate stack', w: 2, h: 1, tall: true },
  { id: 'folioRack', name: 'Folio rack', w: 2, h: 1, tall: true },
  { id: 'barrel', name: 'Barrel', w: 1, h: 1, tall: true },
  { id: 'netPile', name: 'Net pile', w: 2, h: 1, tall: true },
  { id: 'fileCabinet', name: 'File cabinet', w: 1, h: 2, tall: true },
  { id: 'piling', name: 'Piling', w: 1, h: 1, tall: true },
  { id: 'winch', name: 'Winch', w: 1, h: 1, tall: true },
  { id: 'ballastBlock', name: 'Ballast block', w: 1, h: 1, tall: true },
  { id: 'canvasBale', name: 'Canvas bale', w: 2, h: 1, tall: true },
  { id: 'saltCrate', name: 'Salt crate', w: 1, h: 1, tall: true },
  { id: 'ropeDrum', name: 'Rope drum', w: 1, h: 1, tall: true },
  { id: 'trolley', name: 'Trolley', w: 2, h: 1, tall: true },
  { id: 'skiff', name: 'Skiff', w: 2, h: 1, tall: true },
  { id: 'mooringPost', name: 'Mooring post', w: 1, h: 1, tall: true },
  { id: 'ropeCoil', name: 'Rope coil', w: 1, h: 1, tall: false },
  { id: 'bench', name: 'Bench', w: 2, h: 1, tall: false },
  { id: 'chartTable', name: 'Chart table', w: 2, h: 1, tall: false },
  { id: 'rug', name: 'Runner rug', w: 3, h: 2, tall: false },
  { id: 'floorMap', name: 'Floor map', w: 2, h: 2, tall: false },
];

export const COVER_BY_ID = Object.fromEntries(COVER_KINDS.map((k) => [k.id, k]));
export const TALL_KINDS = COVER_KINDS.filter((k) => k.tall);
export const LOW_KINDS = COVER_KINDS.filter((k) => !k.tall);
