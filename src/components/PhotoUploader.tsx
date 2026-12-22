import React, { useRef, useState } from 'react';
import { ImagePlus, Loader2, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { translateDbError } from '../lib/validation';

interface PhotoUploaderProps {
  urls: string[];
  onChange: (urls: string[]) => void;
  folder: string;
  max: number;
  label?: string;
  deferRemove?: boolean;
}

export const PhotoUploader: React.FC<PhotoUploaderProps> = ({ urls, onChange, folder, max, label = 'Adicionar foto', deferRemove = false }) => {
  const { user } = useAuth();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFiles = async (files: FileList | null) => {
    if (!files || !user) return;
    setError(null);
    setBusy(true);
    let current = urls;
    try {
      for (const file of Array.from(files)) {
        if (current.length >= max) break;
        const url = await api.uploadFoto(file, user.id, folder);
        current = [...current, url];
        onChange(current);
      }
    } catch (err) {
      setError(translateDbError(err));
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const remove = (url: string) => {
    onChange(urls.filter((u) => u !== url));
    if (!deferRemove) void api.removerFoto(url).catch(() => undefined);
  };

  return (
    <div>
      <div className="flex flex-wrap gap-2.5">
        {urls.map((url) => (
          <div key={url} className="relative h-28 w-28 overflow-hidden rounded-xl border border-linha">
            <img src={url} alt="" className="h-full w-full object-cover" loading="lazy" />
            <button
              type="button"
              onClick={() => remove(url)}
              aria-label="Remover foto"
              className="absolute top-1.5 right-1.5 flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg bg-[#06283d]/80 text-white hover:bg-[#c0331a]"
            >
              <Trash2 className="h-4.5 w-4.5" />
            </button>
          </div>
        ))}
        {urls.length < max && (
          <button
            type="button"
            disabled={busy}
            onClick={() => inputRef.current?.click()}
            className="flex h-28 w-28 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-tinta/45 px-2 text-sm leading-tight font-bold text-suave hover:border-elo hover:text-elo disabled:opacity-60"
          >
            {busy ? <Loader2 className="h-6 w-6 animate-spin" /> : <ImagePlus className="h-6 w-6" />}
            {busy ? 'Enviando' : label}
          </button>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple={max > 1}
        className="hidden"
        onChange={(e) => void handleFiles(e.target.files)}
      />
      <p className="mt-2 text-sm text-suave">JPG, PNG ou WebP, até 20 MB. A foto é reduzida automaticamente antes de enviar. Máximo de {max}.</p>
      {error && <p className="mt-1 text-sm text-telha" role="alert">{error}</p>}
    </div>
  );
};
