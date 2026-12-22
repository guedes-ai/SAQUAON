import { shadowNow, type Shadow } from './sun';

const shadows: Partial<Record<'praia' | 'mapa', Shadow>> = {};
const shadowFor = (view: 'praia' | 'mapa'): Shadow => (shadows[view] ??= shadowNow(view));

const n = (value: number) => value.toFixed(1);
const on = (angle: number, k: number) => `${n(Math.cos(angle) * 100 * k)} ${n(Math.sin(angle) * 100 * k)}`;

export interface UmbrellaDrawing {
  color: string;
  turn?: number;
  view?: 'praia' | 'mapa';
  star?: boolean;
}

const PANELS = 8;
const STAR = Array.from({ length: 10 }, (_, i) => {
  const angle = (i * Math.PI) / 5 - Math.PI / 2;
  const r = i % 2 ? 11 : 26;
  return `${n(Math.cos(angle) * r)},${n(Math.sin(angle) * r)}`;
}).join(' ');

export function umbrella({ color, turn = 0, view = 'praia', star = false }: UmbrellaDrawing): string {
  const shadow = shadowFor(view);
  const sun = Math.atan2(-shadow.y, -shadow.x);
  let outline = '';
  let panels = '';
  for (let i = 0; i < PANELS; i++) {
    const a = (i * 2 * Math.PI) / PANELS + turn;
    const b = a + (2 * Math.PI) / PANELS;
    const middle = (a + b) / 2;
    const edge = `Q${on(middle, 0.87)} ${on(b, 1)}`;
    const light = Math.cos(middle - sun);
    outline += `${i ? 'L' : 'M'}${on(a, 1)}${edge}`;
    panels +=
      `<path d="M0 0L${on(a, 1)}${edge}Z" fill="${i % 2 ? '#fff' : color}"/>` +
      `<path d="M0 0L${on(a, 1)}${edge}Z" fill="${light > 0 ? '#fff' : '#0a2233'}" opacity="${(Math.abs(light) * (light > 0 ? 0.1 : 0.2)).toFixed(3)}"/>`;
  }
  const center = star
    ? `<circle r="36" fill="#fff"/><polygon points="${STAR}" fill="#06283D"/>`
    : `<circle r="6.5" fill="${color}"/><circle r="6.5" fill="#0a2233" opacity=".28"/><circle cx="-1.5" cy="-1" r="3" fill="#fff" opacity=".75"/>`;
  return (
    `<g class="copa"><path d="${outline}Z" fill="#2c1d08" opacity=".32" transform="translate(${n(shadow.x)} ${n(shadow.y)})"/>` +
    `<g class="lona">${panels}</g>${center}</g>`
  );
}

export const emptySpot = (): string =>
  '<circle r="92" fill="none" stroke="currentColor" stroke-width="7" stroke-dasharray="22 17" stroke-linecap="round"/>' +
  '<path d="M0-30V30M-30 0H30" stroke="currentColor" stroke-width="11" stroke-linecap="round"/>';

export const umbrellaMarker = (drawing: UmbrellaDrawing, size: number): string =>
  `<svg class="guarda-sol" width="${size}" height="${size}" viewBox="-104 -104 208 208" aria-hidden="true">${umbrella({ ...drawing, view: 'mapa' })}</svg>`;

const withShadow = (shape: string, drawing: string) => {
  const { x, y } = shadowFor('praia');
  return `<g transform="translate(${n(x * 0.24)} ${n(y * 0.24 + 1)})" fill="#2c1d08" opacity=".28">${shape}</g>${drawing}`;
};
const at = (x: number, y: number, rotation: number, content: string) =>
  `<g transform="translate(${x} ${y}) rotate(${rotation})">${content}</g>`;

const BOARD = 'M0-104C17-78 24-40 23-4C22 40 14 82 0 96C-14 82-22 40-23-4C-24-40-17-78 0-104Z';
const COCONUT = 'M-26 0C-26-18-13-27 0-27S26-18 26 0 13 27 0 27-26 18-26 0Z';

const board = () =>
  withShadow(
    `<path d="${BOARD}"/>`,
    `<path d="${BOARD}" fill="#fff"/><path d="M-20 26C-10 34 10 34 20 26L16 52C8 59-8 59-16 52Z" fill="#1F4FCF"/>` +
      '<path d="M-22.5 12C-10 20 10 20 22.5 12L21.5 19C10 27-10 27-21.5 19Z" fill="#FFC524"/>' +
      '<path d="M0-98V90" stroke="#06283D" stroke-opacity=".22" stroke-width="1.5"/>'
  );
const coconut = () =>
  withShadow(
    `<path d="${COCONUT}"/>`,
    `<path d="${COCONUT}" fill="#3C9A4B"/><path d="M-15-3C-15-14-7-19 1-19S16-13 16-3 9 13 1 13-15 8-15-3Z" fill="#6DBB58"/>` +
      '<circle cx="1" cy="-3" r="8.5" fill="#FBF7E6"/><path d="M2-4L26-24L34-22" stroke="#E2492F" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>'
  );
const plate = () =>
  withShadow(
    '<circle r="25"/>',
    '<circle r="25" fill="#fff"/><circle r="17" fill="#E9EEF0"/><path d="M-12 1C-5-8 5-7 9 0L15-6V8L9 2C5 9-5 9-12 1Z" fill="#E2902F"/>'
  );
const towel = () =>
  withShadow(
    '<rect x="-30" y="-52" width="60" height="104" rx="2"/>',
    '<rect x="-30" y="-52" width="60" height="104" rx="2" fill="#fff"/>' +
      [-36, -20, -4, 12, 28].map((y) => `<rect x="-30" y="${y}" width="60" height="7" fill="#1C8757"/>`).join('')
  );
const cooler = () =>
  withShadow(
    '<rect x="-25" y="-18" width="50" height="36" rx="5"/>',
    '<rect x="-25" y="-18" width="50" height="36" rx="5" fill="#fff"/><rect x="-20" y="-13" width="40" height="26" rx="3" fill="#E4EBEE"/>' +
      '<path d="M-25 0H25" stroke="#1C8757" stroke-width="5"/>'
  );

const swimRing = () =>
  withShadow(
    '<circle r="29" fill="none" stroke="#2c1d08" stroke-width="22"/>',
    '<circle r="29" fill="none" stroke="#fff" stroke-width="22"/>' +
      '<circle r="29" fill="none" stroke="#E2492F" stroke-width="22" stroke-dasharray="22.78"/>'
  );

export type BeachThing = 'coco' | 'prato' | 'prancha' | 'canga' | 'isopor' | 'boia';

const THINGS: Record<BeachThing, [draw: () => string, x: number, y: number, rotation: number]> = {
  coco: [coconut, -86, 76, -10],
  prato: [plate, -82, 76, -20],
  prancha: [board, -88, 44, 24],
  canga: [towel, -74, 66, 28],
  isopor: [cooler, -80, 78, -14],
  boia: [swimRing, -82, 74, 0],
};

export const beachThing = (thing: BeachThing): string => {
  const [draw, x, y, rotation] = THINGS[thing];
  return at(x, y, rotation, draw());
};

export const looseThing = (thing: BeachThing, rotation = 0): string => at(0, 0, rotation, THINGS[thing][0]());

const FLAG = 'M9-86C38-100 62-66 112-82V-10C64 8 40-28 9-14Z';
export const flag = (color: string): string =>
  withShadow(
    `<path d="M-4-96H6V100H-4Z"/><path d="${FLAG}"/>`,
    `<path d="M1-92V96" stroke="#8B6A3C" stroke-width="9" stroke-linecap="round"/><path d="${FLAG}" fill="${color}"/>` +
      '<path d="M9-86C24-93 37-88 51-83V-13C38-19 24-21 9-14Z" fill="#0a2233" opacity=".14"/>'
  );
