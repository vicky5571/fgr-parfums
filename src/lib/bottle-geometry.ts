export interface BottleGeometry {
  capX: number;
  capY: number;
  capW: number;
  capH: number;
  collarX: number;
  collarY: number;
  collarW: number;
  collarH: number;
  bodyX: number;
  bodyY: number;
  bodyW: number;
  bodyH: number;
  bodyRx: number;
  liquidX: number;
  liquidY: number;
  liquidW: number;
  liquidH: number;
  liquidRx: number;
  glassX: number;
  glassY: number;
  glassW: number;
  glassH: number;
  glassRx: number;
  sealX: number;
  sealY: number;
  sealR: number;
  lblX: number;
  lblY: number;
  lblW: number;
  lblH: number;
  cx: number;
  tTitleY: number;
  tTitleSize: number;
  tInscY: number;
  tInscSize: number;
  divY: number;
  divX1: number;
  divX2: number;
  tSpecY: number;
  tSpecSize: number;
  tSubY: number;
  tSubSize: number;
}

export const WAX_SEAL_CONFIG = {
  BURGUNDY: { fill: '#6B1111', ring: '#991B1B', text: '#FCA5A5', name: 'Burgundy Crimson' },
  OBSIDIAN: { fill: '#141414', ring: '#383838', text: '#E5E5E5', name: 'Obsidian Black' },
  AMBER: { fill: '#92400E', ring: '#D97706', text: '#FDE68A', name: 'Imperial Amber' },
};

export function getBottleGeometry(is50ml: boolean): BottleGeometry {
  return is50ml
    ? {
        capX: 135, capY: 24, capW: 50, capH: 48,
        collarX: 125, collarY: 72, collarW: 70, collarH: 18,
        bodyX: 45, bodyY: 90, bodyW: 230, bodyH: 330, bodyRx: 24,
        liquidX: 55, liquidY: 104, liquidW: 210, liquidH: 306, liquidRx: 16,
        glassX: 53, glassY: 98, glassW: 214, glassH: 314, glassRx: 18,
        sealX: 68, sealY: 116, sealR: 15,
        lblX: 68, lblY: 195, lblW: 184, lblH: 150, cx: 92,
        tTitleY: 54, tTitleSize: 11.5,
        tInscY: 75, tInscSize: 8,
        divY: 92, divX1: 30, divX2: 154,
        tSpecY: 112, tSpecSize: 7,
        tSubY: 130, tSubSize: 6.5,
      }
    : {
        capX: 138, capY: 82, capW: 44, capH: 44,
        collarX: 130, collarY: 126, collarW: 60, collarH: 16,
        bodyX: 70, bodyY: 142, bodyW: 180, bodyH: 278, bodyRx: 20,
        liquidX: 78, liquidY: 154, liquidW: 164, liquidH: 256, liquidRx: 14,
        glassX: 76, glassY: 148, glassW: 168, glassH: 264, glassRx: 16,
        sealX: 88, sealY: 162, sealR: 13,
        lblX: 85, lblY: 230, lblW: 150, lblH: 136, cx: 75,
        tTitleY: 48, tTitleSize: 10.5,
        tInscY: 67, tInscSize: 7.5,
        divY: 82, divX1: 20, divX2: 130,
        tSpecY: 100, tSpecSize: 6.5,
        tSubY: 118, tSubSize: 6,
      };
}
