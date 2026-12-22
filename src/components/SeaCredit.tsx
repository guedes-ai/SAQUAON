import React from 'react';
import { useData } from '../context/DataContext';

export const SeaCredit: React.FC<{ className?: string }> = ({ className = '' }) => {
  const { sea } = useData();
  return (
    <p className={className}>
      Previsão do{' '}
      <a href="https://open-meteo.com/" target="_blank" rel="noreferrer" className="underline underline-offset-2">
        Open-Meteo
      </a>
      {sea && `, atualizada às ${sea.time}`}
    </p>
  );
};
