import type { MerchantCategory } from '../types';
import type { BeachThing } from './umbrella';

export interface CategoryInfo {
  id: MerchantCategory;
  plural: string;
  slug: string;
  color: string;
  turn: number;
  thing: BeachThing;
}

export const CATEGORIES: CategoryInfo[] = [
  { id: 'Quiosque', plural: 'Quiosques', slug: 'quiosque', color: '#FFC524', turn: 0.2, thing: 'coco' },
  { id: 'Restaurante', plural: 'Restaurantes', slug: 'restaurante', color: '#E2492F', turn: 0.52, thing: 'prato' },
  { id: 'Escola de Surf', plural: 'Escolas de surf', slug: 'escola-de-surf', color: '#1F4FCF', turn: 0.1, thing: 'prancha' },
  { id: 'Pousada', plural: 'Pousadas', slug: 'pousada', color: '#1C8757', turn: 0.36, thing: 'canga' },
  { id: 'Ambulante', plural: 'Ambulantes', slug: 'ambulante', color: '#FF8A1F', turn: 0.62, thing: 'isopor' },
];

export const categoryColor = (id: string): string => CATEGORIES.find((c) => c.id === id)?.color ?? '#0B7285';

export const categoryHash = (c: CategoryInfo): string => `#/quiosques?tipo=${c.slug}`;
