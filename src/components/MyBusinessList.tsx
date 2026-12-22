import React, { useEffect, useState } from 'react';
import { Pencil } from 'lucide-react';
import { api, type MyBusiness } from '../lib/api';
import { translateDbError } from '../lib/validation';

const PLANO_LABEL: Record<string, string> = { gratuito: 'Gratuito', pago: 'Pro', premium: 'Master' };

export const MyBusinessList: React.FC<{ userId: string; onEdit?: (id: string) => void }> = ({ userId, onEdit }) => {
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
    <ul className="max-h-60 divide-y divide-linha overflow-y-auto">
      {businesses.map((b) => (
        <li key={b.id} className="flex items-center gap-3 py-2.5">
          <div className="min-w-0 flex-1">
            <p className="truncate font-bold">{b.nome}</p>
            <p className="text-sm text-suave">
              Plano {PLANO_LABEL[b.plano] ?? b.plano}
              {b.planoSolicitado && b.planoSolicitado !== b.plano
                ? `, aguardando ativação do ${PLANO_LABEL[b.planoSolicitado] ?? b.planoSolicitado}`
                : ''}
              {b.status !== 'ativo' ? `, ${b.status}` : ''}
            </p>
          </div>
          {onEdit && (
            <button
              type="button"
              onClick={() => onEdit(b.id)}
              aria-label={`Editar ${b.nome}`}
              className="flex min-h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl px-3 font-bold text-elo hover:bg-areia-clara"
            >
              <Pencil className="h-4 w-4" /> Editar
            </button>
          )}
        </li>
      ))}
    </ul>
  );
};
