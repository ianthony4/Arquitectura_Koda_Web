import { ArrowDownLeft, ArrowUpRight, X } from 'lucide-react';
import { AREAS, EDGES, LAYERS, nodeById, type ArchNodeData } from '../../data/architecture';
import { useApp } from '../../lib/store';
import KindIcon, { KIND_LABEL } from '../KindIcon';

/** Panel compacto para presentación: qué es, de qué clases se compone y con quién se conecta. */
export default function DetailPanel({ node, onClose, onPick }: { node: ArchNodeData; onClose: () => void; onPick: (id: string) => void }) {
  const { code, setTab, setReqFilter } = useApp();
  const layer = LAYERS.find((l) => l.id === node.layer);
  const area = node.area ? AREAS[node.area] : null;
  const outgoing = EDGES.filter((e) => e.source === node.id);
  const incoming = EDGES.filter((e) => e.target === node.id);
  const reqs = node.reqs ?? (area ? area.reqs : []);
  const endpoints = node.kind === 'controller' ? code.endpoints.filter((e) => node.classes?.includes(e.controller)).length : 0;

  return (
    <aside className="side right fade-in" key={node.id}>
      <div className="detail-head">
        <div className={`detail-icon k-${node.kind}`}>
          <KindIcon kind={node.kind} size={18} />
        </div>
        <div style={{ minWidth: 0, flex: 1 }}>
          <div className="eyebrow">«{KIND_LABEL[node.kind]}» · {layer?.label}</div>
          <div className="h2" style={{ marginTop: 2 }}>{node.label}</div>
          {area && <div className="small muted">{area.label}</div>}
        </div>
        <button className="icon-btn" onClick={onClose} aria-label="Cerrar">
          <X size={15} />
        </button>
      </div>

      <p style={{ margin: 0, color: 'var(--text-2)' }}>{node.description}</p>

      {(node.classes?.length ?? 0) > 0 && (
        <div>
          <div className="side-title">{node.kind === 'table' ? 'Tablas' : 'Clases'}{endpoints ? ` · ${endpoints} endpoints` : ''}</div>
          <div className="row wrap" style={{ gap: 5 }}>
            {node.classes!.map((c) => (
              <span key={c} className="chip mono">{c}</span>
            ))}
          </div>
        </div>
      )}

      {reqs.length > 0 && (
        <div>
          <div className="side-title">Requisitos</div>
          <div className="row wrap" style={{ gap: 5 }}>
            {reqs.map((r) => (
              <button key={r} className="chip" onClick={() => { setReqFilter(r); setTab('trazabilidad'); }}>{r}</button>
            ))}
          </div>
        </div>
      )}

      <div>
        <div className="side-title">Conexiones</div>
        {outgoing.map((e) => (
          <button key={e.id} className="conn" onClick={() => onPick(e.target)}>
            <ArrowUpRight size={13} color="var(--green)" />
            <span>{nodeById[e.target]?.label ?? e.target}</span>
          </button>
        ))}
        {incoming.map((e) => (
          <button key={e.id} className="conn" onClick={() => onPick(e.source)}>
            <ArrowDownLeft size={13} color="var(--blue)" />
            <span>{nodeById[e.source]?.label ?? e.source}</span>
          </button>
        ))}
      </div>
    </aside>
  );
}
