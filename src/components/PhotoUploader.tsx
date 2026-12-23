import React, { useRef } from 'react';
import { ImagePlus, Loader2, Trash2 } from 'lucide-react';
import { api } from '../lib/api';
import { usePhotoUpload } from '../lib/usePhotoUpload';

interface PhotoUploaderProps {
  url: string;
  onChange: (url: string) => void;
  folder: string;
  label?: string;
  deferRemove?: boolean;
}

export const PhotoUploader: React.FC<PhotoUploaderProps> = ({ url, onChange, folder, label = 'Adicionar foto', deferRemove = false }) => {
  const input = useRef<HTMLInputElement>(null);
  const { sending, error, send } = usePhotoUpload(folder, onChange);
  const preview = sending[0]?.preview;

  const remove = () => {
    onChange('');
    if (!deferRemove) void api.removerFoto(url).catch(() => undefined);
  };

  return (
    <div>
      {url || preview ? (
        <div className="relative h-28 w-28 overflow-hidden rounded-xl bg-areia-clara">
          <img src={url || preview} alt="" className={`h-full w-full object-cover ${url ? '' : 'opacity-45'}`} />
          {url ? (
            <button
              type="button"
              onClick={remove}
              aria-label="Tirar a foto"
              title="Tirar foto"
              className="absolute top-1.5 right-1.5 flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg bg-[#06283d]/80 text-white hover:bg-[#c0331a]"
            >
              <Trash2 className="h-4.5 w-4.5" />
            </button>
          ) : (
            <p className="absolute inset-0 flex flex-col items-center justify-center gap-1 text-sm font-bold">
              <Loader2 className="h-6 w-6 animate-spin" /> Enviando
            </p>
          )}
        </div>
      ) : (
        <button
          type="button"
          onClick={() => input.current?.click()}
          className="flex h-28 w-28 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-tinta/45 px-2 text-sm leading-tight font-bold text-suave hover:border-elo hover:text-elo"
        >
          <ImagePlus className="h-6 w-6" />
          {label}
        </button>
      )}
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => {
          void send(Array.from(e.target.files ?? []), 1);
          e.target.value = '';
        }}
      />
      <p className="mt-2 text-sm text-suave">JPG, PNG ou WebP. O site diminui o tamanho sozinho.</p>
      {error && <p className="mt-1 text-sm text-telha" role="alert">{error}</p>}
    </div>
  );
};
