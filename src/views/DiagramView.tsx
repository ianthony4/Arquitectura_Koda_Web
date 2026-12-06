import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Background, BackgroundVariant, Controls, MarkerType, MiniMap, ReactFlow, ReactFlowProvider,
  getNodesBounds, getViewportForBounds, useReactFlow, type Edge, type Node,
} from '@xyflow/react';
import { toPng } from 'html-to-image';
import {
  ChevronLeft, ChevronRight, Download, Expand, Map as MapIcon, Pause, Play, PanelLeft, ScanSearch, Tags, X,
  Eye,
} from 'lucide-react';
import {
  AREAS, EDGES, FLOWS, LANES, LAYERS, NODES, nodeById, COLORS,
  type AreaId, type ArchNodeData, type FlowId, type LayerId,
} from '../data/architecture';
import { ArchNode, LaneNode, type VisualState } from '../components/diagram/nodes';
import { FlowEdge } from '../components/diagram/FlowEdge';
import DetailPanel from '../components/diagram/DetailPanel';
import { useApp } from '../lib/store';

const nodeTypes = { arch: ArchNode, lane: LaneNode };
const edgeTypes = { flow: FlowEdge };

const EST_H: Partial<Record<string, number>> = { actor: 90, instance: 140, future: 170, integration: 150, web: 120 };
const estH = (n: ArchNodeData) => EST_H[n.kind] ?? 96;

type Side = 't' | 'b' | 'l' | 'r';
const HANDLE_OVERRIDES: Record<string, [Side, Side]> = {
  'PC->SEDE_B': ['t', 't'],
  'FE_PAGES->WA': ['t', 'l'],
  'ACT1->PC': ['b', 't'],
  'ACT2->PC': ['b', 't'],
  'STOCK->R_INV': ['t', 'b'],
  'RESULT->GEH': ['t', 'b'],
  'LOCKS->S_SED': ['t', 'b'],
  'LOCKS->R_VEN': ['t', 'b'],
  'CONT->S_DSP': ['t', 'b'],
};

function pickHandles(id: string, s: ArchNodeData, t: ArchNodeData): [Side, Side] {
  if (HANDLE_OVERRIDES[id]) return HANDLE_OVERRIDES[id];
  const sc = { x: s.x + s.w / 2, y: s.y + estH(s) / 2 };
  const tc = { x: t.x + t.w / 2, y: t.y + estH(t) / 2 };
  const dy = tc.y - sc.y;
  const gap = Math.max(t.x - (s.x + s.w), s.x - (t.x + t.w));
  const external = s.layer === 'externo' || t.layer === 'externo';
  if ((gap >= 0 && gap < 120 && Math.abs(dy) < 250) || (external && Math.abs(dy) < 120)) {
    return tc.x > sc.x ? ['r', 'l'] : ['l', 'r'];
  }
  if (Math.abs(dy) <= 80) return ['b', 'b'];
  return dy > 0 ? ['b', 't'] : ['t', 'b'];
}

interface PlayerState {
  flow: FlowId | null;
  step: number; // -1 = flujo completo
  playing: boolean;
}

function DiagramInner() {
  const { code, selected, select, highlight, setHighlight, theme } = useApp();
  const rf = useReactFlow();
  const wrapRef = useRef<HTMLDivElement>(null);
  const [hidden, setHidden] = useState<Set<LayerId>>(new Set());
  const [area, setArea] = useState<AreaId | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const [showLabels, setShowLabels] = useState(false);
  const [compact, setCompact] = useState(false);
  const [minimap, setMinimap] = useState(true);
  const [player, setPlayer] = useState<PlayerState>({ flow: null, step: -1, playing: false });
  const [sideOpen, setSideOpen] = useState(true);

  // ── Sincronización diagrama ↔ código ──
  const sync = useMemo(() => {
    const names = new Set(code.classes.map((c) => c.name));
    const tables = new Set(code.tables.map((t) => t.table));
    const missing: Record<string, string[]> = {};
    let total = 0;
    let found = 0;
    for (const n of NODES) {
      for (const c of n.classes ?? []) {
        total++;
        if (names.has(c) || tables.has(c)) found++;
        else (missing[n.id] ??= []).push(c);
      }
    }
    return { missing, total, found };
  }, [code]);

  // ── Conjunto activo (qué se resalta) ──
  const active = useMemo(() => {
    let nodes: Set<string> | null = null;
    let edges: Set<string> | null = null;
    let label = '';
    let color: string | undefined;
    if (player.flow) {
      const f = FLOWS.find((x) => x.id === player.flow)!;
      color = f.color;
      if (player.step >= 0) {
        const st = f.steps[player.step];
        nodes = new Set(st.nodes);
        edges = new Set(st.edges ?? []);
        label = st.title;
      } else {
        edges = new Set(EDGES.filter((e) => e.flow === f.id).map((e) => e.id));
        nodes = new Set(f.steps.flatMap((s) => s.nodes));
        label = f.name;
      }
    } else if (highlight) {
      nodes = new Set(highlight.nodes);
      label = highlight.label;
    } else if (area) {
      nodes = new Set(NODES.filter((n) => n.area === area).map((n) => n.id));
      label = AREAS[area].label;
    }
    if (hover && !player.flow) {
      const nb = EDGES.filter((e) => e.source === hover || e.target === hover);
      const hn = new Set([hover, ...nb.map((e) => e.source), ...nb.map((e) => e.target)]);
      const he = new Set(nb.map((e) => e.id));
      if (!nodes) {
        nodes = hn;
        edges = he;
      } else {
        hn.forEach((n) => nodes!.add(n));
        edges = new Set([...(edges ?? []), ...he]);
      }
    }
    if (nodes && !edges) {
      edges = new Set(EDGES.filter((e) => nodes!.has(e.source) && nodes!.has(e.target)).map((e) => e.id));
    }
    return { nodes, edges, label, color };
  }, [player, highlight, area, hover]);

  // ── Nodos y aristas de React Flow ──
  const rfNodes = useMemo<Node[]>(() => {
    const lanes: Node[] = LANES.map((l) => ({
      id: l.id,
      type: 'lane',
      position: { x: l.x, y: l.y },
      data: {
        lane: l,
        dim: !!active.nodes && !!l.area && !NODES.some((n) => n.area === l.area && active.nodes!.has(n.id)),
      },
      draggable: false,
      selectable: false,
      focusable: false,
      zIndex: l.tone === 'sede' || l.tone === 'plain' ? -3 : l.tone === 'module' ? -1 : -2,
      hidden: !!l.layer && hidden.has(l.layer),
      style: { width: l.w, height: l.h },
    }));
    const arch: Node[] = NODES.map((n) => {
      let state: VisualState = 'normal';
      if (active.nodes) state = active.nodes.has(n.id) ? 'hl' : 'dim';
      if (selected === n.id) state = 'sel';
      return {
        id: n.id,
        type: 'arch',
        position: { x: n.x, y: n.y },
        data: {
          node: n,
          state,
          pulse: !!active.nodes && active.nodes.has(n.id) && player.step >= 0,
          missing: sync.missing[n.id] ?? [],
          compact,
        },
        hidden: hidden.has(n.layer),
        draggable: true,
        zIndex: 2,
      };
    });
    return [...lanes, ...arch];
  }, [active, selected, hidden, sync, compact, player.step]);

  const rfEdges = useMemo<Edge[]>(() => {
    return EDGES.filter((e) => nodeById[e.source] && nodeById[e.target]).map((e) => {
      const s = nodeById[e.source];
      const t = nodeById[e.target];
      const [sh, th] = pickHandles(e.id, s, t);
      const baseColor = e.color ?? (e.flow ? FLOWS.find((f) => f.id === e.flow)!.color : theme === 'dark' ? '#5f7491' : '#8a9bb0');
      const isActive = !!active.edges?.has(e.id);
      const color = isActive && active.color && !e.color ? active.color : baseColor;
      const dim = !!active.edges && !isActive;
      return {
        id: e.id,
        source: e.source,
        target: e.target,
        sourceHandle: sh + 's',
        targetHandle: th + 't',
        type: 'flow',
        hidden: hidden.has(s.layer) || hidden.has(t.layer),
        zIndex: isActive ? 5 : 1,
        markerEnd: e.kind === 'implements' ? 'realize' : { type: MarkerType.ArrowClosed, color, width: 16, height: 16 },
        data: {
          color,
          dashed: !!e.dashed,
          active: isActive,
          dim,
          label: e.label,
          showLabel: showLabels,
          faint: e.kind === 'scenario',
        },
      };
    });
  }, [active, hidden, showLabels, theme]);

  // ── Cámara ──
  const focus = useCallback(
    (ids: string[], duration = 750) => {
      const visible = ids.filter((id) => nodeById[id] && !hidden.has(nodeById[id].layer));
      if (!visible.length) {
        void rf.fitView({ duration, padding: 0.04 });
        return;
      }
      const nodes = visible.map((id) => rf.getNode(id)).filter((n): n is Node => !!n);
      const raw = getNodesBounds(nodes);
      // Reserva espacio para la insignia superior y el reproductor inferior.
      const extra = Math.max(raw.height, 260);
      const mx = Math.max(raw.width * 0.1, 80);
      const b = { x: raw.x - mx, y: raw.y - extra * 0.22, width: raw.width + 2 * mx, height: raw.height + extra * 0.95 };
      void rf.fitBounds(b, { duration, padding: 0.02 }).then(() => {
        if (rf.getZoom() > 0.9) void rf.zoomTo(0.9, { duration: 250 });
      });
    },
    [rf, hidden],
  );

  useEffect(() => {
    if (player.flow) focus([...(active.nodes ?? [])]);
  }, [player.flow, player.step]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (highlight) {
      const t = setTimeout(() => focus(highlight.nodes), 120);
      return () => clearTimeout(t);
    }
  }, [highlight]); // eslint-disable-line react-hooks/exhaustive-deps

  // Reencuadra al mostrar u ocultar el panel lateral.
  useEffect(() => {
    const t = setTimeout(() => {
      if (player.flow) focus([...(active.nodes ?? [])], 400);
      else void rf.fitView({ duration: 400, padding: 0.04 });
    }, 60);
    return () => clearTimeout(t);
  }, [sideOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Reproducción automática del flujo ──
  useEffect(() => {
    if (!player.playing || !player.flow) return;
    const f = FLOWS.find((x) => x.id === player.flow)!;
    const t = setTimeout(() => {
      setPlayer((p) => {
        if (p.step + 1 >= f.steps.length) return { ...p, step: f.steps.length - 1, playing: false };
        return { ...p, step: p.step + 1 };
      });
    }, player.step < 0 ? 900 : 4200);
    return () => clearTimeout(t);
  }, [player]);

  // ── Teclado ──
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if ((ev.target as HTMLElement)?.tagName === 'INPUT') return;
      if (ev.key === 'p' || ev.key === 'P') setSideOpen((v) => !v);
      if (player.flow) {
        const f = FLOWS.find((x) => x.id === player.flow)!;
        if (ev.key === 'ArrowRight') setPlayer((p) => ({ ...p, playing: false, step: Math.min(f.steps.length - 1, p.step + 1) }));
        if (ev.key === 'ArrowLeft') setPlayer((p) => ({ ...p, playing: false, step: Math.max(-1, p.step - 1) }));
        if (ev.key === ' ') {
          ev.preventDefault();
          setPlayer((p) => ({ ...p, playing: !p.playing }));
        }
      }
      if (ev.key === 'Escape') {
        setPlayer({ flow: null, step: -1, playing: false });
        select(null);
        setHighlight(null);
      }
      if (/^[1-5]$/.test(ev.key) && !ev.ctrlKey && !ev.metaKey) {
        const id = Number(ev.key) as FlowId;
        setPlayer({ flow: id, step: -1, playing: false });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [player.flow, select, setHighlight]);

  const startFlow = (id: FlowId) => {
    setHighlight(null);
    setArea(null);
    setPlayer((p) => (p.flow === id ? { flow: null, step: -1, playing: false } : { flow: id, step: -1, playing: false }));
  };

  const exportPng = async () => {
    const viewportEl = wrapRef.current?.querySelector('.react-flow__viewport') as HTMLElement | null;
    if (!viewportEl) return;
    const nodes = rf.getNodes().filter((n) => !n.hidden);
    const bounds = getNodesBounds(nodes);
    const width = Math.min(6000, Math.round(bounds.width + 120));
    const height = Math.round((width * (bounds.height + 120)) / (bounds.width + 120));
    const vp = getViewportForBounds(bounds, width, height, 0.1, 2, 0.02);
    const bg = getComputedStyle(document.body).backgroundColor;
    const url = await toPng(viewportEl, {
      backgroundColor: bg,
      width,
      height,
      style: { width: `${width}px`, height: `${height}px`, transform: `translate(${vp.x}px, ${vp.y}px) scale(${vp.zoom})` },
    });
    const a = document.createElement('a');
    a.href = url;
    a.download = 'arquitectura_final_SLT.png';
    a.click();
  };

  const fullscreen = () => {
    const el = wrapRef.current?.parentElement;
    if (!document.fullscreenElement) void el?.requestFullscreen?.();
    else void document.exitFullscreen();
  };

  const toggleLayer = (id: LayerId) =>
    setHidden((h) => {
      const n = new Set(h);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  const selNode = selected ? nodeById[selected] : null;
  const flowDef = player.flow ? FLOWS.find((f) => f.id === player.flow)! : null;

  return (
    <div className={`diagram ${selNode ? 'has-detail' : ''}`}>
      {/* ─────────── Panel izquierdo ─────────── */}
      {sideOpen && (
        <aside className="side slim">
          <div>
            <div className="side-title">Flujos</div>
            {FLOWS.map((f) => (
              <button
                key={f.id}
                className={`flow-btn ${player.flow === f.id ? 'on' : ''}`}
                style={{ ['--fc' as string]: f.color }}
                onClick={() => startFlow(f.id)}
              >
                <span className="flow-num">{f.id}</span>
                <span className="flow-name">{f.name}</span>
              </button>
            ))}
          </div>

          <div>
            <div className="side-title">Capas</div>
            {LAYERS.map((l) => (
              <label key={l.id} className="toggle-row">
                <button
                  className={`switch ${hidden.has(l.id) ? '' : 'on'}`}
                  onClick={() => toggleLayer(l.id)}
                  aria-label={`Mostrar ${l.label}`}
                  style={hidden.has(l.id) ? undefined : { background: l.color }}
                />
                <span>{l.label}</span>
              </label>
            ))}
          </div>

          <div>
            <div className="side-title">Leyenda</div>
            <div className="small" style={{ display: 'grid', gap: 5 }}>
              {[
                [COLORS.blue, 'Web y entrada REST'],
                [COLORS.green, 'Servicios y almacenamiento'],
                [COLORS.gray, 'Repositorios JPA'],
                [COLORS.purple, 'Envío fiscal (SUNAT)'],
                [COLORS.amber, 'Proxy HTTPS y respaldo'],
                [COLORS.orange, 'Concurrencia'],
                ['#4A6382', 'Transversal (seguridad, errores, PDF)'],
                ['#9AA3AE', 'Futuro'],
              ].map(([c, l]) => (
                <div key={l} className="row">
                  <i className="dotc" style={{ background: c }} /> {l}
                </div>
              ))}
              <div className="row" style={{ marginTop: 4 }}>
                <svg width="30" height="10"><line x1="0" y1="5" x2="22" y2="5" stroke="currentColor" strokeWidth="2" /><path d="M22,1 L30,5 L22,9 z" fill="currentColor" /></svg> Llamada / datos
              </div>
              <div className="row">
                <svg width="30" height="10"><line x1="0" y1="5" x2="22" y2="5" stroke="currentColor" strokeWidth="2" strokeDasharray="4 3" /><path d="M22,1 L30,5 L22,9 z" fill="currentColor" /></svg> Uso / propuesta
              </div>
              <div className="row">
                <svg width="30" height="10"><line x1="0" y1="5" x2="21" y2="5" stroke={COLORS.purple} strokeWidth="2" strokeDasharray="4 3" /><path d="M21,1 L29,5 L21,9 z" fill="var(--surface)" stroke={COLORS.purple} strokeWidth="1.5" /></svg> Implementa (adaptador → puerto)
              </div>
            </div>
          </div>
        </aside>
      )}

      {/* ─────────── Lienzo ─────────── */}
      <div className="diagram-canvas" ref={wrapRef}>
        <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden>
          <defs>
            <marker id="realize" viewBox="0 0 12 12" refX="11" refY="6" markerWidth="14" markerHeight="14" orient="auto-start-reverse">
              <path d="M1,1 L11,6 L1,11 z" fill="var(--surface)" stroke={COLORS.purple} strokeWidth="1.5" />
            </marker>
          </defs>
        </svg>
        <ReactFlow
          nodes={rfNodes}
          edges={rfEdges}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          defaultViewport={{ x: 0, y: 0, zoom: 0.3 }}
          fitView
          fitViewOptions={{ padding: 0.04 }}
          minZoom={0.08}
          maxZoom={2.2}
          nodesConnectable={false}
          elementsSelectable
          onlyRenderVisibleElements={false}
          proOptions={{ hideAttribution: true }}
          onNodeClick={(_, n) => {
            if (n.type !== 'arch') return;
            select(n.id === selected ? null : n.id);
          }}
          onNodeMouseEnter={(_, n) => n.type === 'arch' && setHover(n.id)}
          onNodeMouseLeave={() => setHover(null)}
          onPaneClick={() => select(null)}
        >
          <Background variant={BackgroundVariant.Dots} gap={22} size={1.2} color="var(--bg-grid)" />
          <Controls showInteractive={false} position="bottom-left" />
          {minimap && !player.flow && (
            <MiniMap
              position="bottom-right"
              pannable
              zoomable
              nodeColor={(n) => {
                if (n.type === 'lane') return 'transparent';
                const k = (n.data as { node: ArchNodeData }).node;
                const area = k.area ? AREAS[k.area].color : '#8a9bb0';
                return area;
              }}
              nodeStrokeWidth={0}
              maskColor={theme === 'dark' ? 'rgba(6,12,22,.6)' : 'rgba(240,244,249,.6)'}
              style={{ width: 200, height: 130 }}
            />
          )}
        </ReactFlow>

        {active.label && !player.flow && (highlight || area) && (
          <div className="highlight-banner">
            <Eye size={14} /> {active.label}
            <button
              className="icon-btn"
              style={{ width: 24, height: 24 }}
              onClick={() => {
                setHighlight(null);
                setArea(null);
              }}
              aria-label="Quitar resaltado"
            >
              <X size={13} />
            </button>
          </div>
        )}

        <div className="canvas-toolbar">
          <button className={`icon-btn ${sideOpen ? 'on' : ''}`} title="Panel lateral (P)" onClick={() => setSideOpen((v) => !v)}>
            <PanelLeft size={16} />
          </button>
          <button className={`icon-btn ${showLabels ? 'on' : ''}`} title="Mostrar etiquetas de las flechas" onClick={() => setShowLabels((v) => !v)}>
            <Tags size={16} />
          </button>
          <button className={`icon-btn ${compact ? 'on' : ''}`} title="Vista compacta (oculta clases)" onClick={() => setCompact((v) => !v)}>
            <ScanSearch size={16} />
          </button>
          <button className={`icon-btn ${minimap ? 'on' : ''}`} title="Minimapa" onClick={() => setMinimap((v) => !v)}>
            <MapIcon size={16} />
          </button>
          <button className="icon-btn" title="Exportar PNG" onClick={() => void exportPng()}>
            <Download size={16} />
          </button>
          <button className="icon-btn" title="Pantalla completa" onClick={fullscreen}>
            <Expand size={16} />
          </button>
        </div>

        {/* Reproductor de flujo */}
        {flowDef && (
          <div className="player compact fade-in" style={{ ['--fc' as string]: flowDef.color }}>
            <div className="row">
              <span className="flow-num" style={{ ['--fc' as string]: flowDef.color }}>{flowDef.id}</span>
              <div style={{ minWidth: 0 }}>
                <div className="h3" style={{ margin: 0 }}>{flowDef.name}</div>
                <div className="small muted">
                  {player.step >= 0 ? `${player.step + 1}/${flowDef.steps.length} · ${flowDef.steps[player.step].title}` : 'Flujo completo'}
                </div>
              </div>
              <div className="spacer" />
              <button className="icon-btn" onClick={() => setPlayer((p) => ({ ...p, playing: false, step: Math.max(-1, p.step - 1) }))} aria-label="Anterior">
                <ChevronLeft size={16} />
              </button>
              <button
                className="icon-btn"
                onClick={() =>
                  setPlayer((p) => ({ ...p, playing: !p.playing, step: !p.playing && p.step >= flowDef.steps.length - 1 ? -1 : p.step }))
                }
                aria-label="Reproducir / pausar"
              >
                {player.playing ? <Pause size={16} /> : <Play size={16} />}
              </button>
              <button
                className="icon-btn on"
                onClick={() => setPlayer((p) => ({ ...p, playing: false, step: Math.min(flowDef.steps.length - 1, p.step + 1) }))}
                aria-label="Siguiente"
              >
                <ChevronRight size={16} />
              </button>
              <button className="icon-btn" onClick={() => setPlayer({ flow: null, step: -1, playing: false })} aria-label="Cerrar">
                <X size={16} />
              </button>
            </div>
            <div className="steps">
              {flowDef.steps.map((st, i) => (
                <button
                  key={st.title}
                  title={st.title}
                  className={i === player.step ? 'cur' : i < player.step ? 'done' : ''}
                  onClick={() => setPlayer((p) => ({ ...p, playing: false, step: i }))}
                />
              ))}
            </div>
          </div>
        )}

      </div>

      {selNode && <DetailPanel node={selNode} onClose={() => select(null)} onPick={(id) => { select(id); focus([id], 600); }} />}
    </div>
  );
}

export default function DiagramView() {
  return (
    <ReactFlowProvider>
      <DiagramInner />
    </ReactFlowProvider>
  );
}
