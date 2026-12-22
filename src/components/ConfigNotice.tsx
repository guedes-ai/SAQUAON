import React from 'react';
import { isSupabaseConfigured } from '../lib/supabase';

export const ConfigNotice: React.FC = () => {
  if (isSupabaseConfigured) return null;
  return (
    <div role="alert" className="bg-sol px-4 py-3 text-center text-noite">
      Supabase não configurado: copie <code className="font-bold">.env.example</code> para <code className="font-bold">.env</code> e
      preencha <code className="font-bold">VITE_SUPABASE_URL</code> e <code className="font-bold">VITE_SUPABASE_ANON_KEY</code>.
    </div>
  );
};
