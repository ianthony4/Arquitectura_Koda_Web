import { useMemo, useState } from 'react';
import { AlertTriangle, Eye } from 'lucide-react';
import { useApp } from '../../lib/store';

/**
 * Modelo de capacidad ILUSTRATIVO (análisis de valor medio, sistema cerrado con una
 * estación y tiempo de reflexión). No reemplaza la prueba de carga real de RNF-013.
 */
function mva(n: number, demandMs: number, thinkS: number) {
  const D = demandMs / 1000;
  const out: { n: number; r: number; x: number; u: number }[] = [];
  let q = 0;
  for (let i = 1; i <= n; i++) {
    const r = D * (1 + q);
    const x = i / (r + thinkS);
    q = x * r;
    out.push({ n: i, r, x, u: Math.min(1, x * D) });
  }
  return out;
}

const W = 640;
const H = 260;
const PAD = { l: 52, r: 16, t: 14, b: 36 };

export default function LoadSim() {
  const { focusInDiagram } = useApp();
  const [demand, setDemand] = useState(120);
  const [think, setThink] = useState(4);
  const [users, setUsers] = useState(15);
  const [hover, setHover] = useState<number | null>(null);
  const MAXN = 60;
  const data = useMemo(() => mva(MAXN, demand, think), [demand, think]);
  const maxR = Math.max(2.5, ...data.map((d) => d.r)) * 1.08;
  const sx = (n: number) => PAD.l + ((n - 1) / (MAXN - 1)) * (W - PAD.l - PAD.r);
  const sy = (r: number) => H - PAD.b - (r / maxR) * (H - PAD.t - PAD.b);
  const path = data.map((d, i) => `${i ? 'L' : 'M'}${sx(d.n).toFixed(1)},${sy(d.r).toFixed(1)}`).join(' ');
  const at = data[users - 1];
  const h = hover ? data[hover - 1] : null;
  const ticksY = Array.from({ length: 5 }, (_, i) => (maxR / 4) * i);
  const target = 2; // s · umbral de referencia para la gráfica

  return (
    <div className="grid" style={{ gridTemplateColumns: 'minmax(0,1fr) 300px', gap: 16, alignItems: 'start' }}>
      <div className="card">
        <div className="row" style={{ marginBottom: 6 }}>
          <div className="h3" style={{ margin: 0 }}>Tiempo de respuesta estimado vs usuarios simultáneos</div>
          <div className="spacer" />
          <span className="badge b-warn"><AlertTriangle size={11} /> estimación, no medición</span>
        </div>
        <svg
          viewBox={`0 0 ${W} ${H}`}
          style={{ width: '100%', height: 'auto', display: 'block' }}
          onMouseMove={(e) => {
            const rect = (e.currentTarget as SVGSVGElement).getBoundingClientRect();
            const x = ((e.clientX - rect.left) / rect.width) * W;
            const n = Math.round(((x - PAD.l) / (W - PAD.l - PAD.r)) * (MAXN - 1) + 1);
            setHover(n >= 1 && n <= MAXN ? n : null);
          }}
          onMouseLeave={() => setHover(null)}
          role="img"
          aria-label="Curva de tiempo de respuesta estimado según el número de usuarios"
        >
          {ticksY.map((t) => (
            <g key={t}>
              <line x1={PAD.l} x2={W - PAD.r} y1={sy(t)} y2={sy(t)} stroke="var(--border)" strokeWidth={1} />
              <text x={PAD.l - 8} y={sy(t) + 4} textAnchor="end" fontSize="11" fill="var(--muted)" fontFamily="var(--mono)">{t.toFixed(1)} s</text>
            </g>
          ))}
          {[1, 10, 20, 30, 40, 50, 60].map((n) => (
            <text key={n} x={sx(n)} y={H - PAD.b + 18} textAnchor="middle" fontSize="11" fill="var(--muted)" fontFamily="var(--mono)">{n}</text>
          ))}
          <text x={(W + PAD.l) / 2} y={H - 4} textAnchor="middle" fontSize="11" fill="var(--muted)">usuarios simultáneos por sede</text>
          {/* umbral y meta */}
          <line x1={PAD.l} x2={W - PAD.r} y1={sy(target)} y2={sy(target)} stroke="var(--muted)" strokeDasharray="4 4" />
          <text x={W - PAD.r} y={sy(target) - 6} textAnchor="end" fontSize="11" fill="var(--text-2)">referencia 2 s</text>
          <line x1={sx(15)} x2={sx(15)} y1={PAD.t} y2={H - PAD.b} stroke="var(--orange)" strokeWidth={1.5} strokeDasharray="3 3" />
          <text x={sx(15) + 6} y={PAD.t + 12} fontSize="11" fill="var(--text-2)">meta RNF-013: 15</text>
          <path d={path} fill="none" stroke="var(--purple)" strokeWidth={2} strokeLinejoin="round" />
          <circle cx={sx(users)} cy={sy(at.r)} r={5} fill="var(--purple)" stroke="var(--surface)" strokeWidth={2} />
          {h && (
            <g pointerEvents="none">
              <line x1={sx(h.n)} x2={sx(h.n)} y1={PAD.t} y2={H - PAD.b} stroke="var(--text-2)" strokeWidth={1} />
              <circle cx={sx(h.n)} cy={sy(h.r)} r={4} fill="var(--purple)" stroke="var(--surface)" strokeWidth={2} />
              <g transform={`translate(${Math.min(sx(h.n) + 10, W - 170)}, ${Math.max(PAD.t, sy(h.r) - 50)})`}>
                <rect width="160" height="46" rx="6" fill="var(--surface)" stroke="var(--border)" />
                <text x="10" y="18" fontSize="11.5" fill="var(--text)" fontWeight="600">{h.n} usuarios</text>
                <text x="10" y="35" fontSize="11" fill="var(--text-2)" fontFamily="var(--mono)">{(h.r * 1000).toFixed(0)} ms · {h.x.toFixed(1)} req/s</text>
              </g>
            </g>
          )}
        </svg>
        <div className="xs muted" style={{ marginTop: 6 }}>
          Análisis de valor medio de un sistema cerrado: R(n) = D·(1 + Q(n−1)), X(n) = n / (R(n) + Z). D es la demanda por solicitud en el recurso
          cuello de botella (PostgreSQL / pool de conexiones) y Z el tiempo que el cajero tarda entre clics.
        </div>
      </div>

      <div className="grid" style={{ gap: 14 }}>
        <div className="card">
          <label className="small" style={{ display: 'block' }}>
            Usuarios simultáneos: <b>{users}</b>
            <input type="range" min={1} max={MAXN} value={users} onChange={(e) => setUsers(+e.target.value)} style={{ width: '100%' }} />
          </label>
          <label className="small" style={{ display: 'block', marginTop: 8 }}>
            Demanda por solicitud D: <b>{demand} ms</b>
            <input type="range" min={20} max={400} step={10} value={demand} onChange={(e) => setDemand(+e.target.value)} style={{ width: '100%' }} />
          </label>
          <label className="small" style={{ display: 'block', marginTop: 8 }}>
            Tiempo entre clics Z: <b>{think} s</b>
            <input type="range" min={1} max={15} value={think} onChange={(e) => setThink(+e.target.value)} style={{ width: '100%' }} />
          </label>
          <div className="divider" />
          <div className="grid g2" style={{ gap: 8 }}>
            <div><div className="xs muted">respuesta</div><div style={{ fontSize: 22, fontWeight: 700 }}>{(at.r * 1000).toFixed(0)} ms</div></div>
            <div><div className="xs muted">throughput</div><div style={{ fontSize: 22, fontWeight: 700 }}>{at.x.toFixed(1)}/s</div></div>
            <div><div className="xs muted">utilización</div><div style={{ fontSize: 22, fontWeight: 700 }}>{Math.round(at.u * 100)} %</div></div>
            <div><div className="xs muted">saturación ≈</div><div style={{ fontSize: 22, fontWeight: 700 }}>{Math.round((demand / 1000 + think) / (demand / 1000))} u.</div></div>
          </div>
        </div>
        <div className="card small">
          <div className="h3">Estado real</div>
          <p className="muted" style={{ margin: 0 }}>
            La concurrencia funcional está verificada (201/409). La prueba de carga con ≥ 15 usuarios por sede (p. ej. con k6 o JMeter contra
            <code> docker-compose.sedes.yml</code>) está <b>pendiente</b>.
          </p>
        </div>
        <button className="btn" onClick={() => focusInDiagram(['CARGA', 'PROXY', 'SEC', 'S_VEN', 'T2'], 'Carga concurrente · RNF-013')}>
          <Eye size={14} /> Ver en el diagrama
        </button>
      </div>
    </div>
  );
}
