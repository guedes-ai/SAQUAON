import React from 'react';
import { beachPhoto } from '../lib/fotos';
import { sized } from '../lib/images';
import type { BeachCondition } from '../types';
import { Photo } from './Photo';

export const BeachImage: React.FC<{ beach: BeachCondition; sizes: string; className?: string; decorative?: boolean; eager?: boolean }> = ({
  beach,
  sizes,
  className = 'h-full w-full object-cover',
  decorative,
  eager,
}) => {
  const id = beachPhoto(beach.id);
  if (id) return <Photo id={id} sizes={sizes} className={className} decorative={decorative} eager={eager} />;
  if (!beach.image) return null;
  return <img src={sized(beach.image, 1600)} alt={decorative ? '' : beach.name} loading={eager ? 'eager' : 'lazy'} decoding="async" referrerPolicy="no-referrer" className={className} />;
};
