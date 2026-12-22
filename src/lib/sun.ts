const LAT = (-22.93 * Math.PI) / 180;
const LNG = -42.49;
const RAD = Math.PI / 180;

interface Sun {
  azimuth: number;
  elevation: number;
}

export function sunInSaquarema(date: Date): Sun {
  const days = date.getTime() / 86_400_000 - 10_957.5;
  const g = (357.529 + 0.98560028 * days) * RAD;
  const lon = (280.459 + 0.98564736 * days + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD;
  const tilt = 23.439 * RAD;
  const rightAscension = Math.atan2(Math.cos(tilt) * Math.sin(lon), Math.cos(lon));
  const declination = Math.asin(Math.sin(tilt) * Math.sin(lon));
  const siderealHours = 18.697374558 + 24.06570982441908 * days;
  const hour = (siderealHours * 15 + LNG) * RAD - rightAscension;
  return {
    elevation: Math.asin(Math.sin(LAT) * Math.sin(declination) + Math.cos(LAT) * Math.cos(declination) * Math.cos(hour)),
    azimuth: Math.atan2(-Math.sin(hour), Math.tan(declination) * Math.cos(LAT) - Math.sin(LAT) * Math.cos(hour)),
  };
}

export interface Shadow {
  x: number;
  y: number;
}

export function shadowNow(view: 'praia' | 'mapa', date = new Date()): Shadow {
  const { azimuth, elevation } = sunInSaquarema(date);
  const length = Math.min(44, 10 + 13 / Math.tan(Math.max(elevation, 14 * RAD)));
  const side = view === 'praia' ? 1 : -1;
  return { x: Math.sin(azimuth) * length * side, y: -Math.cos(azimuth) * length * side };
}

export function applySunToPage(): void {
  const { x, y } = shadowNow('praia');
  const root = document.documentElement.style;
  root.setProperty('--sombra-x', `${(x * 0.28).toFixed(1)}px`);
  root.setProperty('--sombra-y', `${(y * 0.28).toFixed(1)}px`);
}
