import React, { useEffect, useState } from 'react';
import { Pencil } from 'lucide-react';
import { api, type MyBusiness } from '../lib/api';
import { categoryColor } from '../lib/categories';
import { translateDbError } from '../lib/validation';
import { Umbrella } from './Umbrella';

const PLAN_LABEL = { gratuito: 'Gratuito', pago: 'Pro', premium: 'Master' } as const;
const OFF_AIR = { inativo: 'Fora do ar', suspenso: 'Suspenso pela equipe' } as const;

const situation = (b: MyBusiness): string => {
  if (b.status !== 'ativo') return OFF_AIR[b.status];
  const wanted = b.planoSolicitado && b.planoSolicitado !== b.plano ? `, pediu o ${PLAN_LABEL[b.planoSolicitado]}` : '';
  return `Plano ${PLAN_LABEL[b.plano]}${wanted}`;
};

export const MyBusinessList: React.FC<{ userId: string; onEdit: (id: string) => void }> = ({ userId, onEdit }) => {
  const [businesses, setBusinesses] = useState<MyBusiness[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoadError(null);
    api
      .fetchMeusComerciantes(userId)
      .then((list) => !cancelled && setBusinesses(list))
      .catch((err) => !cancelled && setLoadError(translateDbError(err)));
    return () => {
      cancelled = true;
    };
  }, [userId]);

  if (loadError) return <p className="text-telha">{loadError}</p>;
  if (businesses === null) return <p className="text-suave">Carregando...</p>;
  if (businesses.length === 0) return <p className="text-suave">Você ainda não cadastrou nenhum.</p>;

  return (
    <ul className="-mx-2 max-h-76 overflow-y-auto">
      {businesses.map((b) => (
        <li key={b.id}>
          <button
            type="button"
            onClick={() => onEdit(b.id)}
            aria-label={`Editar ${b.nome}`}
            className="flex w-full cursor-pointer items-center gap-3 rounded-xl p-2 text-left transition-colors -outline-offset-3! hover:bg-areia-clara"
          >
            <span className="h-15 w-15 shrink-0 overflow-hidden rounded-lg bg-areia-clara">
              {b.foto ? (
                <img src={b.foto} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-full w-full object-cover" />
              ) : (
                <Umbrella color={categoryColor(b.categoria)} turn={0.2} className="w-full p-1" />
              )}
            </span>
            <span className="min-w-0 flex-1">
              <span className="line-clamp-2 leading-tight font-bold">{b.nome}</span>
              <span className={`mt-0.5 block text-sm leading-tight ${b.status === 'ativo' ? 'text-suave' : 'font-bold text-telha'}`}>{situation(b)}</span>
            </span>
            <Pencil className="mr-1 h-5 w-5 shrink-0 text-elo" />
          </button>
        </li>
      ))}
    </ul>
  );
};
