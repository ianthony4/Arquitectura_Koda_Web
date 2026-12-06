import { memo, type CSSProperties } from 'react';
import { Handle, Position, type Node, type NodeProps } from '@xyflow/react';
import type { ArchNodeData, Lane } from '../../data/architecture';
import { AREAS } from '../../data/architecture';
import KindIcon, { KIND_LABEL } from '../KindIcon';

export type VisualState = 'normal' | 'dim' | 'hl' | 'sel';

export type ArchFlowNode = Node<{ node: ArchNodeData; state: VisualState; pulse: boolean; missing: string[]; compact: boolean }, 'arch'>;
export type LaneFlowNode = Node<{ lane: Lane; dim: boolean }, 'lane'>;

const SIDES: [string, Position][] = [
  ['t', Position.Top],
  ['b', Position.Bottom],
  ['l', Position.Left],
  ['r', Position.Right],
];

function Handles() {
  return (
    <>
      {SIDES.map(([id, pos]) => (
        <Handle key={id + 's'} id={id + 's'} type="source" position={pos} isConnectable={false} />
      ))}
      {SIDES.map(([id, pos]) => (
        <Handle key={id + 't'} id={id + 't'} type="target" position={pos} isConnectable={false} />
      ))}
    </>
  );
}

const STATUS_BADGE: Record<string, [string, string]> = {
  verificado: ['b-ok', '✓ verificado'],
  pendiente: ['b-warn', 'pendiente'],
  propuesto: ['b-purple', 'propuesto'],
  futuro: ['b-gray', 'futuro'],
};

function ActorFigure() {
  return (
    <svg className="actor-fig" viewBox="0 0 38 46" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <circle cx="19" cy="8" r="6" />
      <path d="M19 14v16M7 20h24M19 30l-9 13M19 30l9 13" />
    </svg>
  );
}

export const ArchNode = memo(function ArchNode({ data }: NodeProps<ArchFlowNode>) {
  const { node, state, pulse, missing, compact } = data;
  const area = node.area ? AREAS[node.area] : null;
  const badge = node.status ? STATUS_BADGE[node.status] : null;
  const cls = ['anode', `k-${node.kind}`, state !== 'normal' ? state : '', pulse ? 'pulse' : '', missing.length ? 'missing' : ''].join(' ');

  if (node.kind === 'actor') {
    return (
      <div className={cls} style={{ width: node.w }}>
        <Handles />
        <ActorFigure />
        <div className="t">{node.label}</div>
        <div className="s">{node.subtitle}</div>
      </div>
    );
  }

  return (
    <div className={cls} style={{ width: node.w }} title={missing.length ? `No encontrado en el código: ${missing.join(', ')}` : undefined}>
      <Handles />
      {badge && <span className={`badge st ${badge[0]}`}>{badge[1]}</span>}
      <div className="k">
        <KindIcon kind={node.kind} size={12} />
        <span>«{KIND_LABEL[node.kind]}»</span>
        {area && <span className="areatag" style={{ background: area.color }} title={area.label} />}
        <span className="alias">{node.id}</span>
      </div>
      <div className="t">{node.label}</div>
      {node.subtitle && <div className="s">{node.subtitle}</div>}
      {!compact && node.details && node.kind !== 'future' && node.kind !== 'integration' && (node.kind === 'web' || node.kind === 'instance') && (
        <div className="s" style={{ marginTop: 4, fontFamily: 'var(--font)' }}>
          {node.details.map((d) => (
            <div key={d}>{d}</div>
          ))}
        </div>
      )}
      {!compact && (node.kind === 'future' || node.kind === 'integration') && node.details && (
        <ul className="s" style={{ margin: '6px 0 0', paddingLeft: 16, fontFamily: 'var(--font)' }}>
          {node.details.map((d) => (
            <li key={d}>{d}</li>
          ))}
        </ul>
      )}
      {!compact && node.classes && node.classes.length > 1 && node.kind !== 'table' && (
        <div className="cls">
          {node.classes.slice(0, 7).map((c) => (
            <span key={c}>{c}</span>
          ))}
          {node.classes.length > 7 && <span>+{node.classes.length - 7}</span>}
        </div>
      )}
    </div>
  );
});

export const LaneNode = memo(function LaneNode({ data }: NodeProps<LaneFlowNode>) {
  const { lane, dim } = data;
  const area = lane.area ? AREAS[lane.area] : null;
  return (
    <div
      className={`lane lane-${lane.tone} ${dim ? 'dim' : ''}`}
      style={{ width: lane.w, height: lane.h, ...(area ? ({ ['--ac' as string]: area.color } as CSSProperties) : {}) }}
    >
      <span className="ll">{lane.label}</span>
    </div>
  );
});
