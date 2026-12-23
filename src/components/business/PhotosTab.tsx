import React, { useEffect, useRef, useState } from 'react';
import { Loader2, Trash2 } from 'lucide-react';
import type { SendingPhoto } from '../../lib/usePhotoUpload';
import { Umbrella } from '../Umbrella';
import { Notice } from '../ui/Modal';
import { MAX_PHOTOS } from './draft';

interface PhotosTabProps {
  photos: string[];
  sending: SendingPhoto[];
  error: string | null;
  onFiles: (files: File[]) => void;
  onChange: (photos: string[]) => void;
}

const COVER = 'col-span-2 aspect-4/3 sm:row-span-2 sm:aspect-square';
const TILE = 'relative overflow-hidden rounded-xl bg-areia-clara';
const TILE_BUTTON = 'absolute flex h-10 min-w-10 cursor-pointer items-center justify-center rounded-lg bg-[#06283d]/80 text-white transition-colors';

export const PhotosTab: React.FC<PhotosTabProps> = ({ photos, sending, error, onFiles, onChange }) => {
  const input = useRef<HTMLInputElement>(null);
  const [dropping, setDropping] = useState(false);
  const total = photos.length + sending.length;
  const pick = () => input.current?.click();

  useEffect(() => {
    const stay = (e: DragEvent) => e.preventDefault();
    window.addEventListener('dragover', stay);
    window.addEventListener('drop', stay);
    return () => {
      window.removeEventListener('dragover', stay);
      window.removeEventListener('drop', stay);
    };
  }, []);

  const drop = (e: React.DragEvent) => {
    e.preventDefault();
    setDropping(false);
    if (e.dataTransfer.files.length > 0) onFiles(Array.from(e.dataTransfer.files));
  };

  return (
    <div
      onDragOver={() => setDropping(true)}
      onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node | null) && setDropping(false)}
      onDrop={drop}
      className={`rounded-2xl transition-shadow ${dropping ? 'shadow-[0_0_0_4px_var(--elo)]' : ''}`}
    >
      {error && <Notice kind="error">{error}</Notice>}

      {total === 0 ? (
        <button
          type="button"
          onClick={pick}
          className="flex w-full cursor-pointer flex-col items-center rounded-2xl bg-areia-clara px-6 py-14 text-center hover:shadow-[inset_0_0_0_2px_var(--linha)]"
        >
          <Umbrella className="w-28 text-elo" />
          <span className="mt-6 font-display text-3xl leading-tight font-extrabold tracking-tight">Coloque a primeira foto</span>
          <span className="mt-2 max-w-[24em]">
            Mostre a fachada, a comida ou a vista. Toque para escolher
            <span className="max-md:hidden"> ou arraste as fotos para cá</span>.
          </span>
        </button>
      ) : (
        <>
          <p className="mb-4 flex flex-wrap items-baseline justify-between gap-x-6">
            <span>A foto grande é a capa, a que aparece na vitrine.</span>
            <span className="text-suave">
              {total} de {MAX_PHOTOS}
            </span>
          </p>
          <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3">
            {photos.map((url, i) => (
              <li key={url} className={`${TILE} ${i === 0 ? COVER : 'aspect-square'}`}>
                <img src={url} alt={i === 0 ? 'Foto de capa' : `Foto ${i + 1}`} referrerPolicy="no-referrer" className="h-full w-full object-cover" />
                {i === 0 ? (
                  <span className="absolute bottom-2 left-2 rounded-lg bg-sol px-3 py-1.5 font-bold text-noite">Capa</span>
                ) : (
                  <button
                    type="button"
                    onClick={() => onChange([url, ...photos.filter((u) => u !== url)])}
                    aria-label={`Pôr a foto ${i + 1} na capa`}
                    className={`${TILE_BUTTON} bottom-2 left-2 px-3 text-sm font-bold hover:bg-mar`}
                  >
                    Pôr na capa
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onChange(photos.filter((u) => u !== url))}
                  aria-label={`Tirar a foto ${i + 1}`}
                  title="Tirar foto"
                  className={`${TILE_BUTTON} top-2 right-2 hover:bg-[#c0331a]`}
                >
                  <Trash2 className="h-4.5 w-4.5" />
                </button>
              </li>
            ))}
            {sending.map((photo, i) => (
              <li key={photo.id} className={`${TILE} ${photos.length + i === 0 ? COVER : 'aspect-square'}`}>
                <img src={photo.preview} alt="" className="h-full w-full object-cover opacity-45" />
                <p className="absolute inset-0 flex flex-col items-center justify-center gap-1 text-sm font-bold">
                  <Loader2 className="h-7 w-7 animate-spin" /> Enviando
                </p>
              </li>
            ))}
            {total < MAX_PHOTOS && (
              <li className="aspect-square">
                <button
                  type="button"
                  onClick={pick}
                  className="flex h-full w-full cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl bg-areia-clara text-sm leading-tight font-bold text-elo hover:shadow-[inset_0_0_0_2px_var(--linha)]"
                >
                  <Umbrella className="w-[46%]" />
                  Adicionar
                </button>
              </li>
            )}
          </ul>
        </>
      )}

      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        className="hidden"
        onChange={(e) => {
          onFiles(Array.from(e.target.files ?? []));
          e.target.value = '';
        }}
      />
      <p className="mt-4 text-sm text-suave">JPG, PNG ou WebP. Pode mandar direto do celular: o site diminui o tamanho sozinho.</p>
    </div>
  );
};
