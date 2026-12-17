// Five floor-plan templates. Every template is 49 x 33 cells with a 2-cell border.
// topH + hallH + botH = 27 and colW[0] + colW[1] + colW[2] = 37.
export const LAYOUTS = {
  A: { topH: 9, hallH: 4, botH: 14, colW: [12, 13, 12] },
  B: { topH: 9, hallH: 4, botH: 14, colW: [13, 12, 12] },
  C: { topH: 8, hallH: 5, botH: 14, colW: [12, 13, 12] },
  D: { topH: 9, hallH: 4, botH: 14, colW: [13, 11, 13] },
  E: { topH: 8, hallH: 5, botH: 14, colW: [13, 12, 12] },
};

export function getLayout(key) {
  return LAYOUTS[key] || LAYOUTS.A;
}
