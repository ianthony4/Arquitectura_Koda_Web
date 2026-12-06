import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { fetchLiveIndex, STATIC_INDEX, type CodeIndex } from './codeIndex';

export type Tab = 'resumen' | 'diagrama' | 'simuladores' | 'sedes' | 'codigo' | 'trazabilidad' | 'cambios';
export const ALL_TABS: { id: Tab; label: string; hint: string }[] = [
  { id: 'resumen', label: 'Resumen', hint: 'Estilo, alcance y cifras' },
  { id: 'diagrama', label: 'Diagrama', hint: 'Arquitectura interactiva' },
  { id: 'simuladores', label: 'Escenarios', hint: 'Concurrencia y contingencia fiscal' },
  { id: 'sedes', label: 'Sedes', hint: 'Despliegue por instancia' },
  { id: 'codigo', label: 'Código vivo', hint: 'Índice de KODA-main' },
  { id: 'trazabilidad', label: 'Trazabilidad', hint: 'Requisito → código → diagrama' },
  { id: 'cambios', label: 'Cambios', hint: 'Hito 3 → arquitectura final' },
];
/** Modo presentación: solo estas pestañas se muestran (las demás siguen en el código). */
const VISIBLE: Tab[] = ['diagrama', 'sedes', 'trazabilidad'];
export const TABS = ALL_TABS.filter((t) => VISIBLE.includes(t.id));

export type Theme = 'light' | 'dark';

interface Highlight {
  nodes: string[];
  label: string;
}

interface AppState {
  tab: Tab;
  setTab: (t: Tab) => void;
  theme: Theme;
  toggleTheme: () => void;
  selected: string | null;
  select: (id: string | null) => void;
  highlight: Highlight | null;
  setHighlight: (h: Highlight | null) => void;
  focusInDiagram: (nodes: string[], label: string, select?: string) => void;
  reqFilter: string;
  setReqFilter: (s: string) => void;
  endpointFilter: string;
  setEndpointFilter: (s: string) => void;
  code: CodeIndex;
  codeSource: 'live' | 'static';
  syncing: boolean;
  resync: () => Promise<void>;
  paletteOpen: boolean;
  setPaletteOpen: (b: boolean) => void;
}

const Ctx = createContext<AppState | null>(null);

function tabFromHash(): Tab {
  const h = window.location.hash.replace(/^#\/?/, '').split('?')[0] as Tab;
  return TABS.some((t) => t.id === h) ? h : 'diagrama';
}

function initialTheme(): Theme {
  try {
    const saved = localStorage.getItem('slt-theme');
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    /* sin almacenamiento */
  }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [tab, setTabState] = useState<Tab>(tabFromHash);
  const [theme, setTheme] = useState<Theme>(initialTheme);
  const [selected, setSelected] = useState<string | null>(null);
  const [highlight, setHighlight] = useState<Highlight | null>(null);
  const [reqFilter, setReqFilter] = useState('');
  const [endpointFilter, setEndpointFilter] = useState('');
  const [code, setCode] = useState<CodeIndex>(STATIC_INDEX);
  const [codeSource, setCodeSource] = useState<'live' | 'static'>('static');
  const [syncing, setSyncing] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  useEffect(() => {
    const onHash = () => setTabState(tabFromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem('slt-theme', theme);
    } catch {
      /* sin almacenamiento */
    }
  }, [theme]);

  const setTab = useCallback((t: Tab) => {
    if (window.location.hash !== `#/${t}`) window.location.hash = `/${t}`;
    setTabState(t);
  }, []);

  const resync = useCallback(async () => {
    setSyncing(true);
    const live = await fetchLiveIndex();
    if (live) {
      setCode(live);
      setCodeSource('live');
    }
    setTimeout(() => setSyncing(false), 350);
  }, []);

  useEffect(() => {
    void resync();
  }, [resync]);

  const focusInDiagram = useCallback(
    (nodes: string[], label: string, sel?: string) => {
      setHighlight({ nodes, label });
      setSelected(sel ?? (nodes.length === 1 ? nodes[0] : null));
      setTab('diagrama');
    },
    [setTab],
  );

  const value = useMemo<AppState>(
    () => ({
      tab, setTab,
      theme, toggleTheme: () => setTheme((t) => (t === 'dark' ? 'light' : 'dark')),
      selected, select: setSelected,
      highlight, setHighlight,
      focusInDiagram,
      reqFilter, setReqFilter,
      endpointFilter, setEndpointFilter,
      code, codeSource, syncing, resync,
      paletteOpen, setPaletteOpen,
    }),
    [tab, setTab, theme, selected, highlight, focusInDiagram, reqFilter, endpointFilter, code, codeSource, syncing, resync, paletteOpen],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp(): AppState {
  const v = useContext(Ctx);
  if (!v) throw new Error('useApp fuera de AppProvider');
  return v;
}
