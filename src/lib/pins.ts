import type { MerchantCategory } from '../types';

const FIXES: { slug: string; wrong: [number, number]; right: [number, number] }[] = [
  { slug: 'quiosque-do-russo', wrong: [-22.9255, -42.496], right: [-22.9357, -42.4805] },
  { slug: 'escola-surf-saqua', wrong: [-22.9265, -42.5005], right: [-22.9352, -42.4836] },
  { slug: 'pousada-sol-sal', wrong: [-22.925, -42.4975], right: [-22.935, -42.479] },
  { slug: 'mate-artesanal-ze', wrong: [-22.927, -42.502], right: [-22.9356, -42.4865] },
  { slug: 'cabana-vila-mar', wrong: [-22.9287, -42.5085], right: [-22.9339, -42.499] },
  { slug: 'sup-lagoa-aventura', wrong: [-22.9205, -42.5], right: [-22.9304, -42.4985] },
];

export function fixPin(slug: string | null, lat: number, lng: number): [number, number] {
  const fix = FIXES.find((f) => f.slug === slug && f.wrong[0] === lat && f.wrong[1] === lng);
  return fix ? fix.right : [lat, lng];
}

export const fixCategory = (slug: string | null, category: MerchantCategory): MerchantCategory =>
  slug === 'sup-lagoa-aventura' && category === 'Restaurante' ? 'Escola de Surf' : category;
