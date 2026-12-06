import { useEffect } from 'react';
import { Moon, Search, Sun } from 'lucide-react';
import { TABS, useApp } from './lib/store';
import CommandPalette from './components/CommandPalette';
import DiagramView from './views/DiagramView';
import SedesView from './views/SedesView';
import TraceView from './views/TraceView';

export default function App() {
  const { tab, setTab, theme, toggleTheme, setPaletteOpen } = useApp();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setPaletteOpen]);

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark">SLT</div>
          <div>
            <div className="brand-title">Sistema Logístico Titon</div>
            <div className="brand-sub">Arquitectura final · Grupo KODA</div>
          </div>
        </div>
        <nav className="tabs" aria-label="Secciones">
          {TABS.map((t) => (
            <button key={t.id} className={`tab ${tab === t.id ? 'active' : ''}`} onClick={() => setTab(t.id)} title={t.hint}>
              {t.label}
            </button>
          ))}
        </nav>
        <div className="topbar-right">
          <button className="icon-btn" onClick={() => setPaletteOpen(true)} title="Buscar (Ctrl K)" aria-label="Buscar">
            <Search size={16} />
          </button>
          <button className="icon-btn" onClick={toggleTheme} title="Cambiar tema" aria-label="Cambiar tema">
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>
        </div>
      </header>
      <main className="main">
        {tab === 'diagrama' && <DiagramView />}
        {tab === 'sedes' && <SedesView />}
        {tab === 'trazabilidad' && <TraceView />}
      </main>
      <CommandPalette />
    </div>
  );
}
