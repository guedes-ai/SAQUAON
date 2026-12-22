import L from 'leaflet';

type Paint = (pixels: Uint8ClampedArray) => void;

const waterAmount = (r: number, g: number, b: number) => Math.max(0, 1 - Math.hypot(r - 170, g - 211, b - 223) / 46);

const paintDay: Paint = (px) => {
  for (let i = 0; i < px.length; i += 4) {
    const w = waterAmount(px[i], px[i + 1], px[i + 2]);
    const r = px[i];
    const g = px[i + 1] * 0.955;
    const b = px[i + 2] * 0.84;
    px[i] = r + (34 - r) * w;
    px[i + 1] = g + (160 - g) * w;
    px[i + 2] = b + (184 - b) * w;
  }
};

const paintNight: Paint = (px) => {
  for (let i = 0; i < px.length; i += 4) {
    const r0 = px[i];
    const g0 = px[i + 1];
    const b0 = px[i + 2];
    const w = waterAmount(r0, g0, b0);
    const flip = 255 - Math.max(r0, g0, b0) - Math.min(r0, g0, b0);
    const r = 24 + (r0 + flip) * 0.74;
    const g = 36 + (g0 + flip) * 0.76;
    const b = 47 + (b0 + flip) * 0.76;
    px[i] = r + (10 - r) * w;
    px[i + 1] = g + (52 - g) * w;
    px[i + 2] = b + (80 - b) * w;
  }
};

class PaintedTiles extends L.GridLayer {
  paint: Paint;

  constructor(paint: Paint, options: L.GridLayerOptions) {
    super(options);
    this.paint = paint;
  }

  createTile(coords: L.Coords, done: L.DoneCallback): HTMLElement {
    const tile = document.createElement('canvas');
    tile.width = tile.height = 256;
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => {
      const ctx = tile.getContext('2d', { willReadFrequently: true });
      if (ctx) {
        ctx.drawImage(image, 0, 0);
        const data = ctx.getImageData(0, 0, 256, 256);
        this.paint(data.data);
        ctx.putImageData(data, 0, 0);
      }
      done(undefined, tile);
    };
    image.onerror = () => done(new Error('pedaço do mapa não carregou'), tile);
    image.src = `https://tile.openstreetmap.org/${coords.z}/${coords.x}/${coords.y}.png`;
    return tile;
  }
}

export const paintedTiles = (night: boolean): L.GridLayer =>
  new PaintedTiles(night ? paintNight : paintDay, {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>',
  });
