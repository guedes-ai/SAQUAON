import React, { useEffect, useId, useState } from 'react';
import { Loader2, Star } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api, type Review } from '../lib/api';
import { translateDbError, validateReview } from '../lib/validation';
import type { KioskMerchant } from '../types';
import { inputCls, Modal, Notice } from './ui/Modal';

interface ReviewModalProps {
  merchant: KioskMerchant | null;
  onClose: () => void;
  onSaved: () => void;
}

const LABELS = ['', 'Ruim', 'Regular', 'Bom', 'Muito bom', 'Excelente'];

export const ReviewModal: React.FC<ReviewModalProps> = ({ merchant, onClose, onSaved }) => {
  const uid = useId();
  const { user } = useAuth();
  const [nota, setNota] = useState(0);
  const [comentario, setComentario] = useState('');
  const [existingId, setExistingId] = useState<string | undefined>();
  const [recent, setRecent] = useState<Review[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const merchantId = merchant?.id;
  const userId = user?.id;

  useEffect(() => {
    if (!merchantId || !userId) return;
    let cancelled = false;
    setNota(0);
    setComentario('');
    setExistingId(undefined);
    setError(null);
    setDone(false);
    setLoading(true);

    Promise.all([api.fetchMinhaAvaliacao(merchantId, userId), api.fetchAvaliacoes(merchantId, 5)])
      .then(([mine, list]) => {
        if (cancelled) return;
        if (mine) {
          setExistingId(mine.id);
          setNota(mine.nota);
          setComentario(mine.comentario ?? '');
        }
        setRecent(list);
      })
      .catch((err) => {
        if (!cancelled) setError(translateDbError(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [merchantId, userId]);

  if (!merchant || !user) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const problems = validateReview(nota, comentario);
    if (problems.nota || problems.comentario) {
      setError(problems.nota ?? problems.comentario ?? null);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await api.salvarAvaliacao({
        existingId,
        userId: user.id,
        comercianteId: merchant.id,
        nota,
        comentario: comentario.trim() || null,
      });
      setDone(true);
      onSaved();
    } catch (err) {
      setError(translateDbError(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={existingId ? 'Editar avaliação' : 'Avaliar'}
      subtitle={`${merchant.name}, ${merchant.beach}`}
    >
          {done ? (
            <div className="space-y-5">
              <div>
                <h3 className="text-2xl">Obrigado pela avaliação!</h3>
                <p className="mt-2">Ela ajuda outros visitantes a escolher melhor.</p>
              </div>
              <button type="button" onClick={onClose} className="botao botao--mar w-full">
                Fechar
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              <div>
                <span id={`${uid}-nota`} className="block font-bold">
                  Sua nota
                </span>
                <div role="radiogroup" aria-labelledby={`${uid}-nota`} className="-ml-1.5 flex flex-wrap items-center">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      role="radio"
                      aria-checked={nota === n}
                      aria-label={`${n} ${n === 1 ? 'estrela' : 'estrelas'}`}
                      onClick={() => setNota(n)}
                      className="cursor-pointer p-1.5"
                    >
                      <Star strokeWidth={1.5} className={`h-10 w-10 transition-colors ${n <= nota ? 'fill-sol text-tinta' : 'text-tinta/50'}`} />
                    </button>
                  ))}
                  <span className="ml-3 text-lg font-bold">{LABELS[nota]}</span>
                </div>
              </div>

              <div>
                <label htmlFor={`${uid}-comentario`} className="mb-1.5 block font-bold">
                  Comentário (opcional)
                </label>
                <textarea
                  id={`${uid}-comentario`}
                  value={comentario}
                  onChange={(e) => setComentario(e.target.value)}
                  maxLength={1000}
                  rows={4}
                  placeholder="Conte como foi sua experiência..."
                  className={inputCls}
                />
                <p className="mt-1 text-right text-sm text-suave">{comentario.length}/1000</p>
              </div>

              {error && <Notice kind="error">{error}</Notice>}

              <button
                type="submit"
                disabled={saving || loading}
                className="botao botao--mar w-full"
              >
                {(saving || loading) && <Loader2 className="h-5 w-5 animate-spin" />}
                {saving ? 'Salvando...' : existingId ? 'Atualizar avaliação' : 'Enviar avaliação'}
              </button>

              {recent.length > 0 && (
                <div className="border-t border-linha pt-5">
                  <h3 className="text-xl">O que dizem sobre este lugar</h3>
                  <ul className="mt-3 space-y-4">
                    {recent.map((r) => (
                      <li key={r.id}>
                        <p className="flex flex-wrap items-center gap-x-2.5">
                          <strong>{r.autor}</strong>
                          <span className="flex" role="img" aria-label={`Nota ${r.nota} de 5`}>
                            {[...Array(r.nota)].map((_, i) => (
                              <Star key={i} className="h-4.5 w-4.5 fill-sol text-sol" />
                            ))}
                          </span>
                        </p>
                        <p>{r.comentario}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </form>
          )}
    </Modal>
  );
};
