import { useMemo, useState } from 'react';
import { Eye, Search } from 'lucide-react';
import { REQUIREMENTS, type ReqStatus } from '../data/requirements';
import { nodeById } from '../data/architecture';
import { useApp } from '../lib/store';

const STATUS: Record<ReqStatus, [string, string]> = {
  implementado: ['b-ok', 'implementado'],
  heredado: ['b-info', 'heredado'],
  parcial: ['b-warn', 'parcial'],
  futuro: ['b-gray', 'futuro'],
};

export default function TraceView() {
  const { reqFilter, setReqFilter, focusInDiagram } = useApp();
  const [type, setType] = useState<'all' | 'EDU' | 'RNF'>('all');
  const [status, setStatus] = useState<ReqStatus | null>(null);

  const rows = useMemo(() => {
    const toks = reqFilter.toLowerCase().split(/\s+/).filter(Boolean);
    return REQUIREMENTS.filter((r) => {
      if (type !== 'all' && r.type !== type) return false;
      if (status && r.status !== status) return false;
      const hay = `${r.id} ${r.title} ${r.code ?? ''} ${r.frontend ?? ''} ${r.nodes.join(' ')} ${r.verification ?? ''}`.toLowerCase();
      return toks.every((t) => hay.includes(t));
    });
  }, [reqFilter, type, status]);

  const counts = (Object.keys(STATUS) as ReqStatus[]).map((s) => [s, REQUIREMENTS.filter((r) => r.status === s).length] as const);
  const total = REQUIREMENTS.length;

  return (
    <div className="page">
      <div className="page-inner" style={{ maxWidth: 1440 }}>
        <div className="section-head">
          <div>
            <div className="eyebrow">Matriz de trazabilidad</div>
            <h1 className="h1">Trazabilidad</h1>
          </div>
        </div>

        <div className="card" style={{ marginBottom: 16 }}>
          <div className="row" style={{ height: 14, borderRadius: 7, overflow: 'hidden', gap: 2 }}>
            {counts.map(([s, n]) => (
              <button
                key={s}
                title={`${STATUS[s][1]}: ${n}`}
                onClick={() => setStatus(status === s ? null : s)}
                style={{
                  flex: n, height: '100%', border: 0, cursor: 'pointer', padding: 0,
                  background: s === 'implementado' ? 'var(--green)' : s === 'heredado' ? 'var(--blue)' : s === 'parcial' ? 'var(--amber)' : 'var(--future)',
                  opacity: status && status !== s ? 0.3 : 1,
                }}
              />
            ))}
          </div>
          <div className="row wrap small" style={{ marginTop: 8, gap: 14 }}>
            {counts.map(([s, n]) => (
              <button key={s} className={`chip ${status === s ? 'on' : ''}`} onClick={() => setStatus(status === s ? null : s)}>
                <span className={`badge ${STATUS[s][0]}`}>{STATUS[s][1]}</span> {n} · {Math.round((n / total) * 100)} %
              </button>
            ))}
          </div>
        </div>

        <div className="row wrap" style={{ marginBottom: 12 }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: 10, color: 'var(--muted)' }} />
            <input className="input" style={{ paddingLeft: 30, width: 300 }} placeholder="EDU-003, SUNAT, /vouchers, T3…" value={reqFilter} onChange={(e) => setReqFilter(e.target.value)} />
          </div>
          <div className="seg">
            {(['all', 'EDU', 'RNF'] as const).map((t) => (
              <button key={t} className={type === t ? 'on' : ''} onClick={() => setType(t)}>{t === 'all' ? 'Todos' : t}</button>
            ))}
          </div>
          {(reqFilter || status) && <button className="btn sm ghost" onClick={() => { setReqFilter(''); setStatus(null); }}>Limpiar filtros</button>}
          <span className="small muted" style={{ marginLeft: 'auto' }}>{rows.length} de {total}</span>
        </div>

        <div className="table-wrap" style={{ maxHeight: 'calc(100vh - 360px)', minHeight: 320 }}>
          <table className="table">
            <thead>
              <tr><th>Requisito</th><th>Estado</th><th>Código (backend · endpoints)</th><th>Frontend</th><th>Diagrama</th><th>Verificación</th><th /></tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td style={{ minWidth: 170 }}>
                    <div className="mono" style={{ fontWeight: 600 }}>{r.id}</div>
                    <div className="small">{r.title}</div>
                    {r.spec && <div className="xs muted">{r.spec}</div>}
                  </td>
                  <td><span className={`badge ${STATUS[r.status][0]}`}>{STATUS[r.status][1]}</span></td>
                  <td className="small" style={{ maxWidth: 360 }}>{r.code ?? <span className="muted">—</span>}</td>
                  <td className="mono xs">{r.frontend ?? '—'}</td>
                  <td>
                    <div className="row wrap" style={{ gap: 4 }}>
                      {r.nodes.map((n) => (
                        <button key={n} className="chip mono" title={nodeById[n]?.label} onClick={() => focusInDiagram([n], `${r.id} · ${nodeById[n]?.label}`, n)}>{n}</button>
                      ))}
                    </div>
                  </td>
                  <td className="small">{r.verification ?? '—'}</td>
                  <td>
                    <button className="btn sm" onClick={() => focusInDiagram(r.nodes, `${r.id} · ${r.title}`)}>
                      <Eye size={13} /> Ver
                    </button>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan={7} className="empty">Sin requisitos que coincidan.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
