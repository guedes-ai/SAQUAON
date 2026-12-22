import React, { useState } from 'react';
import { MessageCircle, Star } from 'lucide-react';
import { useData } from '../context/DataContext';
import { merchantHash } from '../lib/links';
import { formatDecimal, seaSentence } from '../lib/mar';
import { sortByPlan } from '../lib/plans';
import type { BeachThing } from '../lib/umbrella';
import { BeachImage } from './BeachImage';
import { SeaCredit } from './SeaCredit';
import { BeachThingDrawing } from './Umbrella';

interface InteractiveFinderProps {
  onSeeBeachPlaces: (beachName: string) => void;
}

interface Wish {
  id: string;
  title: string;
  text: string;
  beachId: string;
  merchantSlug: string;
  thing: BeachThing;
  rotation: number;
}

const WISHES: Wish[] = [
  {
    id: 'surf',
    title: 'Surf de alta performance',
    text: 'Ondas tubulares, esquerdas lendárias e clima da WSL',
    beachId: 'itauna',
    merchantSlug: 'escola-surf-saqua',
    thing: 'prancha',
    rotation: 38,
  },
  {
    id: 'familia',
    title: 'Família e crianças pequenas',
    text: 'Lagoa sem ondas e com sombra. Fique sempre perto das crianças',
    beachId: 'lagoa',
    merchantSlug: 'sup-lagoa-aventura',
    thing: 'boia',
    rotation: 0,
  },
  {
    id: 'quiosque',
    title: 'Petiscos, caipirinha e música',
    text: 'Pastel de camarão, peixe frito, cerveja gelada e ducha doce',
    beachId: 'vila',
    merchantSlug: 'cabana-vila-mar',
    thing: 'coco',
    rotation: 0,
  },
  {
    id: 'paz',
    title: 'Sossego, natureza e descanso',
    text: 'Areia espaçosa, tranquilidade para ler e contemplar o mar',
    beachId: 'jacone',
    merchantSlug: '',
    thing: 'canga',
    rotation: 24,
  },
];

const EXTRAS = [
  { id: 'ducha', label: 'Tem ducha', test: /ducha/i },
  { id: 'pet', label: 'Aceita animais', test: /pet|anima/i },
];

export const InteractiveFinder: React.FC<InteractiveFinderProps> = ({ onSeeBeachPlaces }) => {
  const [wishId, setWishId] = useState(WISHES[0].id);
  const [extras, setExtras] = useState<string[]>([]);
  const { beaches, merchants, loading, sea } = useData();

  const wish = WISHES.find((w) => w.id === wishId)!;
  const beach = beaches.find((b) => b.id === wish.beachId);
  const now = sea?.beaches[wish.beachId];

  const wanted = EXTRAS.filter((e) => extras.includes(e.id));
  const places = sortByPlan(merchants.filter((m) => m.beach === beach?.name)).sort(
    (a, b) => Number(b.slug === wish.merchantSlug) - Number(a.slug === wish.merchantSlug)
  );
  const place = places.find((m) => wanted.every((e) => m.amenities.some((a) => e.test.test(a))));

  const toggle = (id: string) => setExtras((list) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]));

  return (
    <section id="encontre-sua-praia" className="secao lado scroll-mt-10 bg-areia-clara">
      <h2 className="titulo">Qual é a sua vibe de praia hoje?</h2>
      <p className="mt-4 max-w-[36em] text-lg">
        Escolha o que você quer fazer e veja a praia que mais combina, com a previsão de agora.
      </p>

      <div className="mt-10 grid gap-x-14 gap-y-10 lg:grid-cols-[1fr_1.25fr]">
        <div>
          <div role="radiogroup" aria-label="O que você quer fazer" className="grid gap-2">
            {WISHES.map((w) => {
              const on = w.id === wishId;
              return (
                <label
                  key={w.id}
                  className={`flex cursor-pointer items-center gap-5 rounded-2xl py-4 pr-5 pl-4 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-elo ${
                    on ? 'na-areia bg-papel' : 'hover:bg-papel/60'
                  }`}
                >
                  <input type="radio" name="vibe" checked={on} onChange={() => setWishId(w.id)} className="sr-only" />
                  <BeachThingDrawing
                    thing={w.thing}
                    rotation={w.rotation}
                    className={`w-20 shrink-0 transition-transform duration-300 ${on ? 'scale-110' : 'scale-85'}`}
                  />
                  <span>
                    <span className="block font-display text-2xl leading-tight font-bold tracking-tight">{w.title}</span>
                    <span className="mt-1 block text-suave">{w.text}</span>
                  </span>
                </label>
              );
            })}
          </div>

          <fieldset className="mt-7">
            <legend className="mb-2 font-bold">Só me mostre um lugar que:</legend>
            <div className="flex flex-wrap gap-x-8">
              {EXTRAS.map((e) => (
                <label key={e.id} className="flex min-h-11 cursor-pointer items-center gap-3 text-lg">
                  <input
                    type="checkbox"
                    checked={extras.includes(e.id)}
                    onChange={() => toggle(e.id)}
                    className="h-6 w-6 cursor-pointer accent-[#004f8a]"
                  />
                  {e.label}
                </label>
              ))}
            </div>
          </fieldset>
        </div>

        {beach ? (
          <div aria-live="polite">
            <div className="sobre-mar relative isolate flex min-h-[340px] flex-col justify-end overflow-hidden rounded-2xl bg-mar p-6 text-white sm:min-h-[440px] sm:p-8">
              <BeachImage
                key={beach.id}
                beach={beach}
                sizes="(max-width: 1023px) 92vw, 52vw"
                decorative
                className="absolute inset-0 -z-20 h-full w-full object-cover"
              />
              <div className="absolute inset-0 -z-10 bg-linear-to-t from-[#06283d]/92 via-[#06283d]/50 to-transparent" />
              <h3 className="text-[clamp(2.25rem,4vw,3.75rem)]">{beach.name}</h3>
              <p className="mt-3 max-w-[34em] text-lg leading-snug">
                {beach.tagline}.{now && ` Agora: ${seaSentence(now)}.`}
              </p>
              {now && <SeaCredit className="mt-2 text-xs" />}
            </div>

            {place ? (
              <div className="mt-7">
                <p className="text-suave">Um lugar para você nesta praia</p>
                <div className="mt-1 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
                  <div>
                    <h4 className="font-display text-2xl leading-tight font-bold tracking-tight">{place.name}</h4>
                    {place.reviewCount > 0 && (
                      <p className="mt-1 flex items-center gap-1.5">
                        <Star className="h-5 w-5 fill-sol text-sol" aria-hidden="true" />
                        <strong>{formatDecimal(place.rating)}</strong>
                        <span className="text-suave">em {place.reviewCount} avaliações</span>
                      </p>
                    )}
                    {place.featuredDish && (
                      <p className="mt-1">
                        {place.featuredDish}
                        {place.featuredPrice && <strong>, {place.featuredPrice}</strong>}
                      </p>
                    )}
                    {place.amenities.length > 0 && <p className="mt-1 text-suave">{place.amenities.join(', ')}</p>}
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <a href={merchantHash(place)} className="botao botao--mar botao--menor">
                      Ver perfil
                    </a>
                    <a
                      href={`https://wa.me/${place.whatsAppNumber}?text=${encodeURIComponent(
                        `Olá! Vi o ${place.name} no app SAQUA ON e queria informações sobre vagas e cardápio de hoje!`
                      )}`}
                      target="_blank"
                      rel="noreferrer"
                      className="botao botao--linha botao--menor"
                    >
                      <MessageCircle className="h-5 w-5" /> WhatsApp
                    </a>
                  </div>
                </div>
              </div>
            ) : (
              <p className="mt-7 text-lg">
                {wanted.length > 0 && places.length > 0
                  ? 'Nenhum lugar cadastrado nesta praia avisou que tem isso.'
                  : 'Ainda não há lugares cadastrados nesta praia.'}
              </p>
            )}

            <button
              type="button"
              onClick={() => (places.length > 0 ? onSeeBeachPlaces(beach.name) : onSeeBeachPlaces(''))}
              className="elo mt-5 cursor-pointer text-elo"
            >
              {places.length > 0 ? 'Ver todos os lugares desta praia' : 'Ver todos os lugares de Saquarema'}
            </button>
          </div>
        ) : (
          <p className="text-lg">{loading ? 'Carregando sugestões...' : 'Sugestões indisponíveis no momento.'}</p>
        )}
      </div>
    </section>
  );
};
