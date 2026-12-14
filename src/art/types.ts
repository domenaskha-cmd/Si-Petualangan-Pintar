export interface VectorDrawing {
  bounds: [number,number,number,number];
  colors: [string,number][];
  layers: [number,string][];
}
export const sourceIds = ['boy_1','girl_1','boy_2','girl_2','boy_3','girl_3'] as const;
