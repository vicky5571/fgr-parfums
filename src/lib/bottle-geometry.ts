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
  sealScale: number;
}

export function getBottleGeometry(is50ml: boolean): BottleGeometry {
  return is50ml
    ? {
        capX: 135, capY: 24, capW: 50, capH: 48,
        collarX: 125, collarY: 72, collarW: 70, collarH: 18,
        bodyX: 45, bodyY: 90, bodyW: 230, bodyH: 330, bodyRx: 24,
        liquidX: 55, liquidY: 104, liquidW: 210, liquidH: 306, liquidRx: 16,
        glassX: 53, glassY: 98, glassW: 214, glassH: 314, glassRx: 18,
        sealX: 98, sealY: 183, sealScale: 1,
      }
    : {
        capX: 138, capY: 82, capW: 44, capH: 44,
        collarX: 130, collarY: 126, collarW: 60, collarH: 16,
        bodyX: 70, bodyY: 142, bodyW: 180, bodyH: 278, bodyRx: 20,
        liquidX: 78, liquidY: 154, liquidW: 164, liquidH: 256, liquidRx: 14,
        glassX: 76, glassY: 148, glassW: 168, glassH: 264, glassRx: 16,
        sealX: 111, sealY: 225, sealScale: 0.783,
      };
}
