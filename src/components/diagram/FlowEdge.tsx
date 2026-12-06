import { memo } from 'react';
import { BaseEdge, EdgeLabelRenderer, getSmoothStepPath, type Edge, type EdgeProps } from '@xyflow/react';

export type ArchEdgeVisual = Edge<
  {
    color: string;
    dashed: boolean;
    active: boolean;
    dim: boolean;
    label?: string;
    showLabel: boolean;
    faint: boolean;
    reverse?: boolean;
  },
  'flow'
>;

export const FlowEdge = memo(function FlowEdge(props: EdgeProps<ArchEdgeVisual>) {
  const { sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, data, markerEnd, id } = props;
  const [path, lx, ly] = getSmoothStepPath({
    sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, borderRadius: 14, offset: 18,
  });
  if (!data) return null;
  const { color, dashed, active, dim, label, showLabel, faint } = data;
  const width = active ? 2.8 : 1.5;
  const opacity = dim ? 0.07 : faint && !active ? 0.35 : active ? 1 : 0.75;

  return (
    <g style={{ opacity, transition: 'opacity .25s' }}>
      {active && <path d={path} fill="none" stroke={color} strokeOpacity={0.18} strokeWidth={10} strokeLinecap="round" />}
      <BaseEdge
        id={id}
        path={path}
        markerEnd={markerEnd}
        style={{
          stroke: color,
          strokeWidth: width,
          strokeDasharray: dashed ? '6 5' : active ? '10 6' : undefined,
          animation: active ? 'dashflow 0.9s linear infinite' : undefined,
        }}
      />
      {active && (
        <circle r={4.5} fill={color} stroke="var(--surface)" strokeWidth={1.5}>
          <animateMotion dur="1.8s" repeatCount="indefinite" path={path} />
        </circle>
      )}
      {label && (showLabel || active) && !dim && (
        <EdgeLabelRenderer>
          <div
            className="elabel"
            style={{
              transform: `translate(-50%, -50%) translate(${lx}px, ${ly}px)`,
              ['--ec' as string]: active ? color : undefined,
              zIndex: active ? 10 : 1,
            }}
          >
            {label}
          </div>
        </EdgeLabelRenderer>
      )}
    </g>
  );
});
