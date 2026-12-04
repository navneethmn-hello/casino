import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

export type EraId = '1999' | '2010' | '2077' | 'now';

export interface EraMeta {
  id: EraId;
  label: string;
  subtitle: string;
}

export const ERA_OPTIONS: EraMeta[] = [
  { id: '1999', label: '1999', subtitle: 'Afterhours Home Page' },
  { id: '2010', label: '2010', subtitle: 'Afterhours Social Club' },
  { id: '2077', label: '2077', subtitle: 'Afterhours Terminal' },
  { id: 'now', label: 'Now', subtitle: 'Afterhours · Fest Casino Night' },
];

const ERA_STORAGE_KEY = 'ah_era_v1';

export function readStoredEra(): EraId {
  try {
    const raw = window.localStorage.getItem(ERA_STORAGE_KEY);
    if (raw === '1999' || raw === '2010' || raw === '2077' || raw === 'now') {
      return raw;
    }
  } catch {
    // ignore storage errors
  }
  return 'now';
}

interface EraContextValue {
  era: EraId;
  setEra: (next: EraId) => void;
}

const EraContext = createContext<EraContextValue | null>(null);

export function EraProvider({ children }: { children: React.ReactNode }) {
  const [era, setEraState] = useState<EraId>(() => {
    const initial = typeof window !== 'undefined' ? readStoredEra() : 'now';
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-era', initial);
    }
    return initial;
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-era', era);
    try {
      window.localStorage.setItem(ERA_STORAGE_KEY, era);
    } catch {
      // ignore storage errors
    }
  }, [era]);

  const setEra = useCallback((next: EraId) => {
    document.documentElement.setAttribute('data-era', next);
    try {
      window.localStorage.setItem(ERA_STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
    setEraState(next);
  }, []);

  const value = useMemo(() => ({ era, setEra }), [era, setEra]);

  return <EraContext.Provider value={value}>{children}</EraContext.Provider>;
}

export function useEra(): EraContextValue {
  const ctx = useContext(EraContext);
  if (!ctx) {
    throw new Error('useEra must be used inside EraProvider');
  }
  return ctx;
}
