import type { SeaConditions, SeaReport } from '../types';

const SPOTS: Record<string, { lat: number; lng: number; lagoon?: boolean }> = {
  itauna: { lat: -22.9366, lng: -42.4797 },
  vila: { lat: -22.9346, lng: -42.4986 },
  barrinha: { lat: -22.9354, lng: -42.4906 },
  jacone: { lat: -22.94, lng: -42.64 },
  lagoa: { lat: -22.9207, lng: -42.499, lagoon: true },
};

const SHORT_NAMES: Record<string, [name: string, where: string]> = {
  itauna: ['Itaúna', 'em Itaúna'],
  barrinha: ['Barrinha', 'na Barrinha'],
  vila: ['Vila', 'na Vila'],
  jacone: ['Jaconé', 'em Jaconé'],
  lagoa: ['Lagoa', 'na lagoa'],
};
type NamedBeach = { id: string; name: string };
export const shortBeachName = (beach: NamedBeach): string => SHORT_NAMES[beach.id]?.[0] ?? beach.name.replace(/^Praia d[aeo]s? /, '');
export const beachWhere = (beach: NamedBeach): string => SHORT_NAMES[beach.id]?.[1] ?? `na ${beach.name}`;

export function inCoastOrder<T extends { id: string }>(beaches: T[]): T[] {
  const place = (id: string) => (!SPOTS[id] ? 100 : SPOTS[id].lagoon ? 200 : -SPOTS[id].lng);
  return [...beaches].sort((a, b) => place(a.id) - place(b.id));
}

export const SEA_REFRESH_MS = 15 * 60 * 1000;

export const BIG_SEA_METERS = 2.5;

type Num = number | null | undefined;

interface MarineResponse {
  current?: { time: string; wave_height?: Num; wave_period?: Num; sea_surface_temperature?: Num };
  hourly?: { time: string[]; sea_level_height_msl?: Num[] };
}

interface WeatherResponse {
  current?: { time: string; temperature_2m?: Num; wind_speed_10m?: Num; wind_direction_10m?: Num };
}

const twice = <T>(get: () => Promise<T>): Promise<T> => get().catch(() => new Promise((ok) => setTimeout(ok, 1500)).then(get));

async function getList<T>(url: string): Promise<T[]> {
  const res = await fetch(url, { signal: AbortSignal.timeout(12_000) });
  if (!res.ok) throw new Error(`O Open-Meteo respondeu com erro ${res.status}`);
  const data = await res.json();
  return Array.isArray(data) ? data : [data];
}

export function readTide(now: string, times: string[], levels: Num[]): SeaConditions['tide'] {
  const next = times.findIndex((t) => t > now);
  const level = (i: number) => levels[i];
  if (next < 1 || level(next) == null || level(next - 1) == null) return null;

  const rising = level(next)! > level(next - 1)!;
  let turn = next;
  while (turn + 1 < times.length && level(turn + 1) != null && level(turn + 1)! > level(turn)! === rising) turn++;
  const reachedTurn = turn + 1 < times.length && level(turn + 1) != null;
  const known = levels.filter((l): l is number => l != null);
  const low = Math.min(...known);
  const range = Math.max(...known) - low;
  return {
    rising,
    until: reachedTurn ? `${Number(times[turn].slice(11, 13))}h` : null,
    level: range > 0 ? (level(next - 1)! - low) / range : 0.5,
  };
}

export async function fetchSeaReport(): Promise<SeaReport> {
  const slugs = Object.keys(SPOTS);
  const where =
    `latitude=${slugs.map((s) => SPOTS[s].lat).join(',')}` +
    `&longitude=${slugs.map((s) => SPOTS[s].lng).join(',')}` +
    '&timezone=America%2FSao_Paulo';

  const [marine, weather] = await Promise.allSettled([
    twice(() =>
      getList<MarineResponse>(
        `https://marine-api.open-meteo.com/v1/marine?${where}&cell_selection=sea` +
          '&current=wave_height,wave_period,sea_surface_temperature&hourly=sea_level_height_msl&past_hours=2&forecast_hours=14'
      )
    ),
    twice(() =>
      getList<WeatherResponse>(
        `https://api.open-meteo.com/v1/forecast?${where}&wind_speed_unit=kn` +
          '&current=temperature_2m,wind_speed_10m,wind_direction_10m'
      )
    ),
  ]);
  const seaList = marine.status === 'fulfilled' ? marine.value : [];
  const skyList = weather.status === 'fulfilled' ? weather.value : [];
  const time = seaList[0]?.current?.time ?? skyList[0]?.current?.time;
  if (!time) throw marine.status === 'rejected' ? marine.reason : new Error('O Open-Meteo não devolveu a previsão');

  const beaches: Record<string, SeaConditions> = {};
  slugs.forEach((slug, i) => {
    const lagoon = SPOTS[slug].lagoon ?? false;
    const sky = skyList[i]?.current;
    const water = lagoon ? undefined : seaList[i];
    beaches[slug] = {
      lagoon,
      waveHeight: water?.current?.wave_height ?? null,
      wavePeriod: water?.current?.wave_period ?? null,
      waterTemp: water?.current?.sea_surface_temperature ?? null,
      airTemp: sky?.temperature_2m ?? null,
      windSpeed: sky?.wind_speed_10m ?? null,
      windFrom: sky?.wind_direction_10m ?? null,
      tide:
        water?.current && water.hourly?.sea_level_height_msl
          ? readTide(water.current.time, water.hourly.time, water.hourly.sea_level_height_msl)
          : null,
    };
  });
  return { time: time.slice(11, 16), beaches };
}

export const NO_DATA = '–';
const oneDecimal = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const WIND_NAMES = ['norte', 'nordeste', 'leste', 'sudeste', 'sul', 'sudoeste', 'oeste', 'noroeste'];

export const formatDecimal = (value: number): string => oneDecimal.format(value);

export function formatWave(c?: SeaConditions): string {
  if (c?.lagoon) return 'Sem ondas';
  return c?.waveHeight == null ? NO_DATA : `${formatDecimal(c.waveHeight)} m`;
}

const waveSize = (meters: number): string =>
  meters < 0.5 ? 'Quase sem ondas' : meters < 1.2 ? 'Ondas pequenas' : meters < 2 ? 'Ondas médias' : 'Ondas grandes';

export function seaHeadline(where: string, c?: SeaConditions): string {
  if (c?.lagoon) return 'A lagoa agora';
  return c?.waveHeight == null ? `O mar ${where} agora` : `${waveSize(c.waveHeight)} ${where} agora`;
}

export function wavePace(c: SeaConditions): string {
  if (c.lagoon) return 'A lagoa não recebe as ondas do mar.';
  return c.wavePeriod == null ? '' : `Uma onda a cada ${Math.round(c.wavePeriod)} segundos.`;
}

export function formatWind(c?: SeaConditions): string {
  if (c?.windSpeed == null) return NO_DATA;
  const knots = Math.round(c.windSpeed);
  return `${knots} ${knots === 1 ? 'nó' : 'nós'}`;
}

const windName = (degrees: number) => WIND_NAMES[Math.round(degrees / 45) % 8];

const windKind = (name: string): string =>
  /^nor/.test(name) ? 'da terra para o mar' : /^su/.test(name) ? 'do mar para a terra' : 'de lado para a praia';

export function windSide(c: SeaConditions): string {
  if (c.windFrom == null) return '';
  const name = windName(c.windFrom);
  if (c.lagoon) return `Vem do ${name}`;
  const kind = windKind(name);
  return kind.charAt(0).toUpperCase() + kind.slice(1);
}

export const formatTemp = (value?: number | null): string => (value == null ? NO_DATA : `${Math.round(value)} °C`);

export const formatTide = (c?: SeaConditions): string => (!c?.tide ? NO_DATA : c.tide.rising ? 'Enchendo' : 'Vazando');

export const tideDetail = (c: SeaConditions): string => (c.tide?.until ? `Até por volta das ${c.tide.until}` : '');

export function seaSummary(report: SeaReport | null): { label: string; value: string }[] {
  const c = report?.beaches.itauna;
  return [
    { label: 'Ondas', value: formatWave(c) },
    { label: 'Vento', value: formatWind(c) },
    { label: 'Água', value: formatTemp(c?.waterTemp) },
    { label: 'Maré', value: formatTide(c) },
  ];
}

export function seaSentence(c: SeaConditions): string {
  const parts = [
    c.lagoon ? 'sem ondas' : c.waveHeight != null ? `ondas de ${formatWave(c)}` : null,
    c.windSpeed != null ? `vento de ${formatWind(c)}` : null,
    c.waterTemp != null ? `água a ${formatTemp(c.waterTemp)}` : null,
  ].filter((p): p is string => p !== null);
  return parts.length > 1 ? `${parts.slice(0, -1).join(', ')} e ${parts[parts.length - 1]}` : (parts[0] ?? '');
}
