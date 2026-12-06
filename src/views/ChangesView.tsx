import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Eye, HelpCircle } from 'lucide-react';
import { CHANGES, PENDING_DECISIONS, type Change } from '../data/requirements';
import { useApp } from '../lib/store';

const KINDS: { id: Change['kind'] | 'all'; label: string; badge: string }[] = [
  { id: 'all', label: 'Todos', badge: 'b-gray' },
  { id: 'propuesto→implementado', label: 'Propuesto → implementado', badge: 'b-purple' },
  { id: 'nuevo', label: 'Componente nuevo', badge: 'b-ok' },
  { id: 'corrección', label: 'Corrección del código heredado', badge: 'b-orange' },
];

export default function ChangesView() {
  const { focusInDiagram } = useApp();
  const [kind, setKind] = useState<Change['kind'] | 'all'>('all');
  const list = CHANGES.filter((c) => kind === 'all' || c.kind === kind);

  return (
    <div className="page">
      <div className="page-inner">
        <div className="section-head">
          <div>
            <div className="eyebrow">CAMBIOS_ARQUITECTURA.md · 13/11 → 19/11/2026</div>
            <h1 className="h1">Del diseño del Hito 3 a la arquitectura implementada</h1>
            <p className="lead">
              El estilo no cambia. Los cambios son de <b>precisión</b> (lo propuesto ahora existe en el código con nombre de clase) y de{' '}<b>alcance</b>{' '}
              (esta entrega cubre EDU-001 a EDU-012).
            </p>
          </div>
        </div>
        <div className="seg" style={{ marginBottom: 16, flexWrap: 'wrap' }}>
          {KINDS.map((k) => (
            <button key={k.id} className={kind === k.id ? 'on' : ''} onClick={() => setKind(k.id)}>
              {k.label} <span className="muted">({k.id === 'all' ? CHANGES.length : CHANGES.filter((c) => c.kind === k.id).length})</span>
            </button>
          ))}
        </div>
        <div className="grid" style={{ gap: 10 }}>
          {list.map((c, i) => {
            const k = KINDS.find((x) => x.id === c.kind)!;
            return (
              <motion.div
                key={c.n}
                className="card"
                style={{ display: 'grid', gridTemplateColumns: '40px minmax(0,1fr) 28px minmax(0,1.3fr) auto', gap: 14, alignItems: 'center', padding: 14 }}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.025 }}
              >
                <div className="mono muted" style={{ fontWeight: 700, fontSize: 16 }}>{String(c.n).padStart(2, '0')}</div>
                <div>
                  <div className="xs muted">Antes</div>
                  <div className="small" style={{ textDecoration: c.before === '—' ? undefined : 'none' }}>{c.before}</div>
                </div>
                <ArrowRight size={18} color="var(--muted)" />
                <div>
                  <div className="row"><span className={`badge ${k.badge}`}>{c.kind}</span></div>
                  <div style={{ fontWeight: 600, marginTop: 3 }}>{c.after}</div>
                  <div className="xs muted">{c.why}</div>
                </div>
                <button className="btn sm" onClick={() => focusInDiagram(c.nodes, `Cambio ${c.n}`)}>
                  <Eye size={13} /> Ver
                </button>
              </motion.div>
            );
          })}
        </div>

        <section className="section">
          <div className="h2 row"><HelpCircle size={18} /> Decisiones y verificaciones pendientes</div>
          <div className="muted small" style={{ marginBottom: 12 }}>No son de código; quedan para formalizar con el equipo y el cliente.</div>
          <div className="grid g3">
            {PENDING_DECISIONS.map((d) => (
              <div key={d.title} className="card" style={{ borderTop: '3px solid var(--amber)' }}>
                <div className="h3">{d.title}</div>
                <div className="small muted">{d.text}</div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
