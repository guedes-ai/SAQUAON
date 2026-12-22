import React, { useEffect, useMemo, useRef, useState } from 'react';
import { MapContainer, Marker, Popup, Tooltip, ZoomControl, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Star } from 'lucide-react';
import type { KioskMerchant } from '../types';
import { categoryColor } from '../lib/categories';
import { sized } from '../lib/images';
import { merchantHash } from '../lib/links';
import { formatDecimal } from '../lib/mar';
import { paintedTiles } from '../lib/paintedTiles';
import { FALLBACK_IMAGE } from '../lib/placeholders';
import { isFeatured, sortByPlan } from '../lib/plans';
import { useTheme } from '../lib/theme';
import { umbrellaMarker } from '../lib/umbrella';
import { PlanBadge } from './PlanBadge';

interface KiosksMapProps {
  kiosks: KioskMerchant[];
  still?: boolean;
  activeId?: string | null;
}

type Placed = KioskMerchant & { lat: number; lng: number };
type Side = 'right' | 'left' | 'top' | 'bottom';

const CENTER: L.LatLngTuple = [-22.9335, -42.49];
const CITY = L.latLngBounds([-23.05, -42.75], [-22.75, -42.35]);

const pinSize = (k: KioskMerchant) => (window.innerWidth < 640 ? (isFeatured(k) ? 50 : 40) : isFeatured(k) ? 64 : 48);

const mapName = (k: KioskMerchant) => k.name.split(/\s[-–]\s/)[0];

function frameOf(kiosks: Placed[]): L.LatLngBounds | null {
  const inCity = kiosks.filter((k) => CITY.contains([k.lat, k.lng]));
  return inCity.length > 1 ? L.latLngBounds(inCity.map((k) => [k.lat, k.lng] as L.LatLngTuple)) : null;
}

const Tiles: React.FC<{ night: boolean }> = ({ night }) => {
  const map = useMap();
  useEffect(() => {
    const layer = paintedTiles(night).addTo(map);
    return () => {
      layer.remove();
    };
  }, [map, night]);
  useEffect(() => {
    map.attributionControl?.setPrefix('<a href="https://leafletjs.com" target="_blank" rel="noreferrer">Leaflet</a>');
  }, [map]);
  return null;
};

const FrameOnce: React.FC<{ kiosks: Placed[] }> = ({ kiosks }) => {
  const map = useMap();
  const done = useRef(false);
  useEffect(() => {
    const frame = done.current ? null : frameOf(kiosks);
    if (!frame) return;
    done.current = true;
    const wide = map.getSize().x >= 640;
    map.fitBounds(frame, { padding: wide ? [110, 80] : [44, 60], maxZoom: 16, animate: false });
  }, [map, kiosks]);
  return null;
};

function placeNames(map: L.Map, kiosks: Placed[], before: Record<string, Side | null>): Record<string, Side | null> {
  const ctx = document.createElement('canvas').getContext('2d');
  if (ctx) ctx.font = "700 17px Gabarito, 'Atkinson Hyperlegible Next', sans-serif";
  type Box = [number, number, number, number];
  const view = map.getSize();
  const spots = kiosks.map((k) => ({
    id: k.id,
    size: pinSize(k),
    width: ctx?.measureText(mapName(k)).width ?? mapName(k).length * 9,
    at: map.latLngToContainerPoint([k.lat, k.lng]),
  }));
  const taken: Box[] = [];
  const fits = (b: Box) => b[0] > 6 && b[1] > 6 && b[2] < view.x - 6 && b[3] < view.y - 6;
  const hits = (a: Box, b: Box) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
  const result: Record<string, Side | null> = {};
  for (const { id, size, width, at } of spots) {
    const r = size / 2;
    const options: [Side, Box][] = [
      ['right', [at.x + r + 4, at.y - 10, at.x + r + 12 + width, at.y + 10]],
      ['left', [at.x - r - 12 - width, at.y - 10, at.x - r - 4, at.y + 10]],
      ['top', [at.x - width / 2, at.y - r - 24, at.x + width / 2, at.y - r - 2]],
      ['bottom', [at.x - width / 2, at.y + r + 2, at.x + width / 2, at.y + r + 24]],
    ];
    options.sort(([a], [b]) => Number(b === before[id]) - Number(a === before[id]));
    const free = options.find(
      ([, box]) =>
        fits(box) &&
        !taken.some((t) => hits(box, t)) &&
        !spots.some((s) => s.id !== id && hits(box, [s.at.x - s.size / 2, s.at.y - s.size / 2, s.at.x + s.size / 2, s.at.y + s.size / 2]))
    );
    result[id] = free ? free[0] : null;
    if (free) taken.push(free[1]);
  }
  return result;
}

const Umbrellas: React.FC<{ kiosks: Placed[]; activeId?: string | null }> = ({ kiosks, activeId }) => {
  const map = useMap();
  const markers = useRef(new Map<string, L.Marker>());
  const [sides, setSides] = useState<Record<string, Side | null>>({});

  useEffect(() => {
    const update = () => setSides((before) => placeNames(map, kiosks, before));
    update();
    map.on('moveend resize', update);
    void document.fonts?.ready.then(update);
    return () => {
      map.off('moveend resize', update);
    };
  }, [map, kiosks]);

  useEffect(() => {
    markers.current.forEach((m, id) => m.getElement()?.classList.toggle('is-ativo', id === activeId));
  }, [activeId]);

  const icons = useMemo(
    () =>
      new Map(
        kiosks.map((k, i) => {
          const size = pinSize(k);
          return [
            k.id,
            L.divIcon({
              className: 'pino',
              html: umbrellaMarker({ color: categoryColor(k.category), turn: 0.2 + i * 0.37, star: isFeatured(k) }, size),
              iconSize: [size, size],
              popupAnchor: [0, -size / 2],
            }),
          ];
        })
      ),
    [kiosks]
  );

  return (
    <>
      {kiosks.map((k) => {
        const side = sides[k.id];
        const gap = pinSize(k) / 2 + 6;
        const offset: Record<Side, L.PointTuple> = { right: [gap, 0], left: [-gap, 0], top: [0, -gap + 4], bottom: [0, gap - 4] };
        return (
          <Marker
            key={k.id}
            ref={(m) => {
              if (m) markers.current.set(k.id, m);
              else markers.current.delete(k.id);
            }}
            position={[k.lat, k.lng]}
            icon={icons.get(k.id)}
            zIndexOffset={isFeatured(k) ? 1000 : 0}
            title={k.name}
          >
            <Tooltip key={side ?? 'mouse'} permanent={!!side} direction={side ?? 'top'} offset={offset[side ?? 'top']} opacity={1} className="nome-no-mapa">
              {mapName(k)}
            </Tooltip>
            <Popup maxWidth={270} minWidth={240}>
              <div className="relative h-32 w-full bg-areia-clara">
                <img src={sized(k.image, 540) || FALLBACK_IMAGE} alt="" className="h-full w-full object-cover" referrerPolicy="no-referrer" />
                <PlanBadge plan={k.plan} className="absolute bottom-2 left-2" />
              </div>
              <div className="p-4 text-base">
                <h3 className="text-[1.375rem]">{k.name}</h3>
                <p className="mt-1! text-suave">
                  {k.category}, {k.beach}
                </p>
                {k.reviewCount > 0 && (
                  <p className="mt-1! flex items-center gap-1.5">
                    <Star className="h-4 w-4 fill-sol text-sol" aria-hidden="true" />
                    <strong>{formatDecimal(k.rating)}</strong>
                    <span className="text-suave">({k.reviewCount})</span>
                  </p>
                )}
                <p className="mt-1! text-sm text-suave">{k.distanceOrAddress}</p>
                <a href={merchantHash(k)} className="botao botao--menor mt-3 w-full text-noite!">
                  Ver perfil
                </a>
              </div>
            </Popup>
          </Marker>
        );
      })}
    </>
  );
};

export const KiosksMap: React.FC<KiosksMapProps> = ({ kiosks, still, activeId }) => {
  const { theme } = useTheme();
  const placed = useMemo(
    () => sortByPlan(kiosks).filter((k): k is Placed => Number.isFinite(k.lat) && Number.isFinite(k.lng)),
    [kiosks]
  );

  return (
    <>
      <MapContainer
        center={CENTER}
        zoom={14}
        minZoom={11}
        scrollWheelZoom={false}
        dragging={!(still && L.Browser.mobile)}
        zoomControl={false}
        className="h-full w-full"
      >
        <Tiles night={theme === 'escuro'} />
        <ZoomControl position="bottomright" zoomInTitle="Aproximar" zoomOutTitle="Afastar" />
        <FrameOnce kiosks={placed} />
        <Umbrellas kiosks={placed} activeId={activeId} />
      </MapContainer>
      {placed.length === 0 && (
        <p className="absolute inset-x-4 top-4 z-[500] mx-auto max-w-md rounded-xl bg-papel px-4 py-3 text-center">
          Nenhum lugar com ponto no mapa aparece com estes filtros.
        </p>
      )}
    </>
  );
};
