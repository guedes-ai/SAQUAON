import type { MerchantCategory } from '../types';
import type { BeachThing } from './umbrella';

export interface CategoryInfo {
  id: MerchantCategory;
  plural: string;
  menu: 'Cardápio' | 'Serviços' | 'Produtos';
  slug: string;
  color: string;
  turn: number;
  thing: BeachThing;
  example: string;
}

export const CATEGORIES: CategoryInfo[] = [
  { id: 'Quiosque', plural: 'Quiosques', menu: 'Cardápio', slug: 'quiosque', color: '#FFC524', turn: 0.2, thing: 'coco', example: 'Pastel de camarão' },
  { id: 'Restaurante', plural: 'Restaurantes', menu: 'Cardápio', slug: 'restaurante', color: '#E2492F', turn: 0.52, thing: 'prato', example: 'Moqueca para dois' },
  { id: 'Escola de Surf', plural: 'Escolas de surf', menu: 'Serviços', slug: 'escola-de-surf', color: '#1F4FCF', turn: 0.1, thing: 'prancha', example: 'Aula de surf' },
  { id: 'Pousada', plural: 'Pousadas', menu: 'Serviços', slug: 'pousada', color: '#1C8757', turn: 0.36, thing: 'canga', example: 'Diária para casal' },
  { id: 'Ambulante', plural: 'Ambulantes', menu: 'Produtos', slug: 'ambulante', color: '#FF8A1F', turn: 0.62, thing: 'isopor', example: 'Mate gelado' },
];

export const findCategory = (id: string): CategoryInfo | undefined => CATEGORIES.find((c) => c.id === id);

export const categoryColor = (id: string): string => findCategory(id)?.color ?? '#0B7285';

export const categoryMenu = (id: string): CategoryInfo['menu'] => findCategory(id)?.menu ?? 'Serviços';

export const categoryHash = (c: CategoryInfo): string => `#/quiosques?tipo=${c.slug}`;
