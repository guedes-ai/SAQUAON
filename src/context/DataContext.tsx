import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../lib/api';
import { SEA_REFRESH_MS, fetchSeaReport } from '../lib/mar';
import { isSupabaseConfigured } from '../lib/supabase';
import { translateDbError } from '../lib/validation';
import type { BeachCondition, KioskMerchant, LocalEvent, MerchantTier, SeaReport, Testimonial } from '../types';

const SEA_MAX_AGE_MS = 60 * 60 * 1000;

type SeaStatus = 'carregando' | 'ok' | 'erro';

interface DataContextValue {
  beaches: BeachCondition[];
  merchants: KioskMerchant[];
  events: LocalEvent[];
  testimonials: Testimonial[];
  plans: MerchantTier[];
  sea: SeaReport | null;
  seaStatus: SeaStatus;
  reloadSea: () => Promise<void>;
  loading: boolean;
  error: string | null;
  reload: () => Promise<void>;
  refreshMerchants: () => Promise<void>;
  refreshEvents: () => Promise<void>;
}

const DataContext = createContext<DataContextValue | null>(null);

export const DataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [beaches, setBeaches] = useState<BeachCondition[]>([]);
  const [merchants, setMerchants] = useState<KioskMerchant[]>([]);
  const [events, setEvents] = useState<LocalEvent[]>([]);
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [plans, setPlans] = useState<MerchantTier[]>([]);
  const [sea, setSea] = useState<SeaReport | null>(null);
  const [seaStatus, setSeaStatus] = useState<SeaStatus>('carregando');
  const seaLoadedAt = useRef(0);
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);
  const [error, setError] = useState<string | null>(
    isSupabaseConfigured ? null : 'O Supabase ainda não foi configurado (arquivo .env).'
  );

  const reload = useCallback(async () => {
    if (!isSupabaseConfigured) return;
    setLoading(true);
    const results = await Promise.allSettled([
      api.fetchPraias(),
      api.fetchComerciantes(),
      api.fetchEventos(),
      api.fetchDepoimentos(),
      api.fetchPlanos(),
    ]);
    const [praias, comerciantes, eventos, depoimentos, planos] = results;

    if (praias.status === 'fulfilled') setBeaches(praias.value);
    if (comerciantes.status === 'fulfilled') setMerchants(comerciantes.value);
    if (eventos.status === 'fulfilled') setEvents(eventos.value);
    if (depoimentos.status === 'fulfilled') setTestimonials(depoimentos.value);
    if (planos.status === 'fulfilled') setPlans(planos.value);

    const firstFailure = results.find((r): r is PromiseRejectedResult => r.status === 'rejected');
    setError(firstFailure ? translateDbError(firstFailure.reason) : null);
    setLoading(false);
  }, []);

  const refreshMerchants = useCallback(async () => {
    if (!isSupabaseConfigured) return;
    try {
      setMerchants(await api.fetchComerciantes());
    } catch (err) {
      setError(translateDbError(err));
    }
  }, []);

  const refreshEvents = useCallback(async () => {
    if (!isSupabaseConfigured) return;
    try {
      setEvents(await api.fetchEventos());
    } catch (err) {
      setError(translateDbError(err));
    }
  }, []);

  const loadSea = useCallback(async () => {
    try {
      setSea(await fetchSeaReport());
      seaLoadedAt.current = Date.now();
      setSeaStatus('ok');
    } catch (err) {
      console.warn('Previsão do mar indisponível:', err);
      if (Date.now() - seaLoadedAt.current > SEA_MAX_AGE_MS) {
        setSea(null);
        setSeaStatus('erro');
      }
    }
  }, []);

  const reloadSea = useCallback(async () => {
    setSeaStatus('carregando');
    await loadSea();
  }, [loadSea]);

  useEffect(() => {
    void reload();
  }, [reload]);

  useEffect(() => {
    const refreshIfOld = () => {
      if (!document.hidden && Date.now() - seaLoadedAt.current >= SEA_REFRESH_MS) void loadSea();
    };
    void loadSea();
    const timer = window.setInterval(refreshIfOld, 60_000);
    document.addEventListener('visibilitychange', refreshIfOld);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refreshIfOld);
    };
  }, [loadSea]);

  const value = useMemo(
    () => ({ beaches, merchants, events, testimonials, plans, sea, seaStatus, reloadSea, loading, error, reload, refreshMerchants, refreshEvents }),
    [beaches, merchants, events, testimonials, plans, sea, seaStatus, reloadSea, loading, error, reload, refreshMerchants, refreshEvents]
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
};

export function useData(): DataContextValue {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData precisa estar dentro de <DataProvider>.');
  return ctx;
}
