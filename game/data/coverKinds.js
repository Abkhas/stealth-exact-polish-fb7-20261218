// 20 cover kinds: 15 tall (solid, block sight) and 5 low (floor dressing).
export const COVER_KINDS = [
  { id: 'crate', name: 'Crate', w: 1, h: 1, tall: true },
  { id: 'crateStack', name: 'Crate stack', w: 2, h: 1, tall: true },
  { id: 'ledgerShelf', name: 'Ledger shelf', w: 2, h: 1, tall: true },
  { id: 'barrel', name: 'Barrel', w: 1, h: 1, tall: true },
  { id: 'cargoNet', name: 'Cargo net', w: 2, h: 1, tall: true },
  { id: 'customsLocker', name: 'Customs locker', w: 1, h: 2, tall: true },
  { id: 'bollard', name: 'Bollard', w: 1, h: 1, tall: true },
  { id: 'capstan', name: 'Capstan', w: 1, h: 1, tall: true },
  { id: 'anchorBlock', name: 'Anchor block', w: 1, h: 1, tall: true },
  { id: 'sailBale', name: 'Sail bale', w: 2, h: 1, tall: true },
  { id: 'fishCrate', name: 'Fish crate', w: 1, h: 1, tall: true },
  { id: 'cableDrum', name: 'Cable drum', w: 1, h: 1, tall: true },
  { id: 'handcart', name: 'Handcart', w: 2, h: 1, tall: true },
  { id: 'dinghy', name: 'Dinghy', w: 2, h: 1, tall: true },
  { id: 'mooringPost', name: 'Mooring post', w: 1, h: 1, tall: true },
  { id: 'ropeCoil', name: 'Rope coil', w: 1, h: 1, tall: false },
  { id: 'bench', name: 'Bench', w: 2, h: 1, tall: false },
  { id: 'tideChartTable', name: 'Tide-chart table', w: 2, h: 1, tall: false },
  { id: 'rug', name: 'Purple rug', w: 3, h: 2, tall: false },
  { id: 'floorChart', name: 'Floor chart', w: 2, h: 2, tall: false },
];

export const COVER_BY_ID = Object.fromEntries(COVER_KINDS.map((k) => [k.id, k]));
export const TALL_KINDS = COVER_KINDS.filter((k) => k.tall);
export const LOW_KINDS = COVER_KINDS.filter((k) => !k.tall);
