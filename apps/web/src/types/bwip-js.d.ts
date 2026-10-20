declare module 'bwip-js' {
  export interface ToCanvasOptions {
    bcid: string;
    text: string;
    scale?: number;
    height?: number;
    width?: number;
    includetext?: boolean;
    textxalign?: string;
    textyoffset?: number;
    paddingwidth?: number;
    paddingheight?: number;
    rotate?: string;
    [key: string]: any;
  }

  export function toCanvas(canvas: HTMLCanvasElement | string, opts: ToCanvasOptions): HTMLCanvasElement;
  export function toBuffer(opts: ToCanvasOptions): Promise<Buffer>;
  export default {
    toCanvas,
    toBuffer
  };
}
