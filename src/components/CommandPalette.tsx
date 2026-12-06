import { useEffect, useMemo, useRef, useState } from 'react';
import { Database, FileText, Route, Search, Workflow, LayoutGrid } from 'lucide-react';
import { NODES, FLOWS } from '../data/architecture';
import { REQUIREMENTS } from '../data/requirements';
import { METHOD_COLORS } from '../lib/codeIndex';
import { TABS, useApp } from '../lib/store';
import KindIcon from './KindIcon';

interface Item {
  group: string;
  key: string;
  title: string;
  sub: string;
  hay: string;
  icon: JSX.Element;
  run: () => void;
}

export default function CommandPalette() {
  const app = useApp();
  const { paletteOpen, setPaletteOpen, code } = app;
  const [q, setQ] = useState('');
  const [idx, setIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (paletteOpen) {
      setQ('');
      setIdx(0);
      setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [paletteOpen]);

  const items = useMemo<Item[]>(() => {
    const out: Item[] = [];
    for (const t of TABS)
      out.push({ group: 'Secciones', key: 'tab' + t.id, title: t.label, sub: t.hint, hay: `${t.label} ${t.hint}`, icon: <LayoutGrid size={14} />, run: () => app.setTab(t.id) });
    for (const f of FLOWS)
      out.push({ group: 'Flujos', key: 'f' + f.id, title: `(${f.id}) ${f.name}`, sub: f.short, hay: `flujo ${f.id} ${f.name} ${f.short} ${f.summary}`, icon: <Workflow size={14} color={f.color} />, run: () => app.focusInDiagram(f.steps.flatMap((s) => s.nodes), `Flujo ${f.id} · ${f.name}`) });
    for (const n of NODES)
      out.push({
        group: 'Componentes',
        key: 'n' + n.id,
        title: n.label,
        sub: `${n.id} · ${(n.classes ?? []).join(', ') || n.subtitle || ''}`,
        hay: `${n.id} ${n.label} ${n.subtitle ?? ''} ${(n.classes ?? []).join(' ')} ${(n.reqs ?? []).join(' ')} ${n.description}`,
        icon: <KindIcon kind={n.kind} size={14} />,
        run: () => app.focusInDiagram([n.id], n.label, n.id),
      });
    for (const r of REQUIREMENTS)
      out.push({ group: 'Requisitos', key: 'r' + r.id, title: `${r.id} · ${r.title}`, sub: r.code ?? r.status, hay: `${r.id} ${r.title} ${r.code ?? ''} ${r.frontend ?? ''}`, icon: <FileText size={14} />, run: () => { app.setReqFilter(r.id); app.setTab('trazabilidad'); } });
    for (const e of code.endpoints)
      out.push({
        group: 'Endpoints',
        key: 'e' + e.method + e.path + e.handler,
        title: e.path,
        sub: `${e.controller}.${e.handler}() ${e.authority ? '· ' + e.authority : ''}`,
        hay: `${e.method} ${e.path} ${e.controller} ${e.handler} ${e.authority} ${e.summary}`,
        icon: <span className="method" style={{ background: METHOD_COLORS[e.method], minWidth: 44, fontSize: 9.5 }}>{e.method}</span>,
        run: () => { app.setEndpointFilter(e.path); app.setTab('codigo'); },
      });
    for (const t of code.tables)
      out.push({
        group: 'Tablas',
        key: 't' + t.table,
        title: t.table,
        sub: `@Entity ${t.entity} · ${t.module}/`,
        hay: `${t.table} ${t.entity} ${t.module}`,
        icon: <Database size={14} />,
        run: () => {
          const n = NODES.find((x) => x.kind === 'table' && x.classes?.includes(t.table));
          if (n) app.focusInDiagram([n.id], t.table, n.id);
        },
      });
    return out;
  }, [code, app]);

  const results = useMemo(() => {
    const tokens = q.toLowerCase().split(/\s+/).filter(Boolean);
    if (!tokens.length) return items.filter((i) => i.group === 'Secciones' || i.group === 'Flujos');
    const scored = items
      .map((i) => {
        const h = i.hay.toLowerCase();
        if (!tokens.every((t) => h.includes(t))) return null;
        const title = i.title.toLowerCase();
        const score = tokens.reduce((s, t) => s + (title.startsWith(t) ? 3 : title.includes(t) ? 2 : 1), 0);
        return { i, score };
      })
      .filter((x): x is { i: Item; score: number } => !!x)
      .sort((a, b) => b.score - a.score);
    return scored.slice(0, 60).map((x) => x.i);
  }, [items, q]);

  useEffect(() => setIdx(0), [q]);
  useEffect(() => {
    listRef.current?.querySelector('.pitem.act')?.scrollIntoView({ block: 'nearest' });
  }, [idx]);

  if (!paletteOpen) return null;

  const choose = (it?: Item) => {
    if (!it) return;
    setPaletteOpen(false);
    it.run();
  };

  let lastGroup = '';
  return (
    <div className="overlay" onMouseDown={() => setPaletteOpen(false)}>
      <div className="palette fade-in" onMouseDown={(e) => e.stopPropagation()} role="dialog" aria-label="Búsqueda global">
        <div style={{ position: 'relative' }}>
          <Search size={17} style={{ position: 'absolute', left: 18, top: 18, color: 'var(--muted)' }} />
          <input
            ref={inputRef}
            autoFocus
            value={q}
            style={{ paddingLeft: 46 }}
            placeholder="Busca VoucherService, /api/orders, EDU-003, tb_comprobantes, flujo 4…"
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') { e.preventDefault(); setIdx((i) => Math.min(results.length - 1, i + 1)); }
              if (e.key === 'ArrowUp') { e.preventDefault(); setIdx((i) => Math.max(0, i - 1)); }
              if (e.key === 'Enter') choose(results[idx]);
              if (e.key === 'Escape') setPaletteOpen(false);
            }}
          />
        </div>
        <div className="results" ref={listRef}>
          {results.length === 0 && <div className="empty">Sin resultados para «{q}».</div>}
          {results.map((r, i) => {
            const head = r.group !== lastGroup ? <div className="pgroup">{r.group}</div> : null;
            lastGroup = r.group;
            return (
              <div key={r.key}>
                {head}
                <div className={`pitem ${i === idx ? 'act' : ''}`} onMouseEnter={() => setIdx(i)} onClick={() => choose(r)}>
                  <span style={{ width: 46, display: 'grid', placeItems: 'center', color: 'var(--muted)', flex: 'none' }}>{r.icon}</span>
                  <div style={{ minWidth: 0 }}>
                    <div className="pt">{r.title}</div>
                    <div className="ps">{r.sub}</div>
                  </div>
                  {r.group === 'Componentes' && <Route size={13} style={{ marginLeft: 'auto', color: 'var(--muted)' }} />}
                </div>
              </div>
            );
          })}
        </div>
        <div className="row xs muted" style={{ padding: '8px 14px', borderTop: '1px solid var(--border)' }}>
          <span>↑↓ navegar</span> · <span>Enter abrir</span> · <span>Esc cerrar</span>
          <span style={{ marginLeft: 'auto' }}>{items.length} elementos indexados</span>
        </div>
      </div>
    </div>
  );
}
