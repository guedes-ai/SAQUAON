import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from './api';
import { translateDbError } from './validation';

export interface SendingPhoto {
  id: number;
  preview: string;
}

let lastId = 0;

const loadPhoto = async (url: string) => {
  const image = new Image();
  image.src = url;
  await image.decode().catch(() => undefined);
};

export function usePhotoUpload(folder: string, onUploaded: (url: string) => void) {
  const { user } = useAuth();
  const [sending, setSending] = useState<SendingPhoto[]>([]);
  const [error, setError] = useState<string | null>(null);
  const open = useRef(true);
  const uploaded = useRef(onUploaded);
  uploaded.current = onUploaded;

  useEffect(() => {
    open.current = true;
    return () => {
      open.current = false;
    };
  }, []);

  const send = async (files: File[], room: number) => {
    if (!user) return;
    const queue = files.slice(0, Math.max(0, room)).map((file) => ({ id: ++lastId, file, preview: URL.createObjectURL(file) }));
    setError(files.length > queue.length ? 'Não cabem todas: o limite de fotos foi atingido.' : null);
    setSending((old) => [...old, ...queue]);
    for (const { id, file, preview } of queue) {
      try {
        if (!open.current) continue;
        const url = await api.uploadFoto(file, user.id, folder);
        if (open.current) {
          await loadPhoto(url);
          uploaded.current(url);
        } else {
          await api.removerFoto(url);
        }
      } catch (err) {
        setError(translateDbError(err));
      } finally {
        URL.revokeObjectURL(preview);
        setSending((old) => old.filter((photo) => photo.id !== id));
      }
    }
  };

  return { sending, error, send };
}
