import React from 'react';
import { findCategory } from '../../lib/categories';
import { MerchantCard, type MerchantCardInfo } from '../MerchantCard';
import { Umbrella } from '../Umbrella';
import { WaterEdge } from '../WaterEdge';

export const BeachPreview: React.FC<{ merchant?: MerchantCardInfo }> = ({ merchant }) => {
  const category = findCategory(merchant?.category ?? '');
  return (
    <div className="absolute inset-0 overflow-hidden bg-areia" aria-hidden="true">
      <p className="bg-raso px-8 pt-7 pb-2 font-display text-xl leading-tight font-bold text-white">Assim aparece no site</p>
      <WaterEdge className="h-12! lg:h-14!" />
      {category && (
        <Umbrella key={category.id} color={category.color} turn={category.turn} className="abre absolute -right-16 -bottom-16 w-54" />
      )}
      {merchant && (
        <div className="relative mx-auto mt-3 w-[72%] max-w-70 -rotate-1 [@media(max-height:760px)]:mt-1 [@media(max-height:760px)]:w-[62%]">
          <MerchantCard merchant={merchant} eager />
        </div>
      )}
    </div>
  );
};
