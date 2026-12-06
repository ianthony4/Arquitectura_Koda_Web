import { motion } from 'framer-motion';
import { ArrowRight, Boxes, Database, GitBranch, Route, ShieldCheck, TestTube2, Workflow, Server, LayoutDashboard } from 'lucide-react';
import { FLOWS, LAYERS, NODES, type LayerId } from '../data/architecture';
import { REQUIREMENTS, STYLE_PILLARS } from '../data/requirements';
import { useApp } from '../lib/store';

const STACK_LAYERS: { layer: LayerId; title: string; tech: string }[] = [
  { layer: 'acceso', title: 'Borde', tech: 'Caddy 2.8 · TLS :8443 / :9443' },
  { layer: 'presentacion', title: 'Presentación', tech: 'Next.js · React · MUI · axios' },
  { layer: 'aplicacion', title: 'Aplicación', tech: 'Spring MVC · @RestController · @PreAuthorize' },
  { layer: 'negocio', title: 'Negocio', tech: 'Servicios por módulo · @Transactional' },
  { layer: 'integracion', title: 'Integración fiscal', tech: '@Scheduled · SunatGateway (puerto/adaptador)' },
  { layer: 'datos', title: 'Acceso a datos', tech: 'Spring Data JPA · Hibernate 7 · @Version / FOR UPDATE' },
  { layer: 'persistencia', title: 'Persistencia', tech: 'PostgreSQL 18 · Redis 7 · pg_dump diario' },
];

export default function OverviewView() {
  const { code, setTab, focusInDiagram, setReqFilter } = useApp();
  const s = code.stats;
  const rulesOk = code.rules.filter((r) => r.passed).length;
  const edu = REQUIREMENTS.filter((r) => r.type === 'EDU').sort((a, b) => a.id.localeCompare(b.id));
  const implemented = edu.filter((r) => r.status === 'implementado' || r.status === 'heredado').length;

  const kpis = [
    { v: s.javaFiles, l: 'clases Java', icon: <Boxes size={16} /> },
    { v: s.loc.toLocaleString('es-PE'), l: 'líneas de backend', icon: <GitBranch size={16} /> },
    { v: s.endpoints, l: 'endpoints REST', icon: <Route size={16} /> },
    { v: s.tables, l: 'entidades JPA', icon: <Database size={16} /> },
    { v: s.pages, l: 'pantallas Next.js', icon: <LayoutDashboard size={16} /> },
    { v: `${rulesOk}/${code.rules.length}`, l: 'reglas de arquitectura', icon: <ShieldCheck size={16} /> },
    { v: s.tests, l: 'casos de prueba', icon: <TestTube2 size={16} /> },
    { v: `${implemented}/${edu.length}`, l: 'educciones cubiertas', icon: <Workflow size={16} /> },
  ];

  return (
    <div className="page">
      <div className="page-inner">
        <motion.section className="hero" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }}>
          <div className="hero-grid" />
          <div style={{ position: 'relative' }}>
            <div className="eyebrow" style={{ color: '#9cc8f2' }}>Grupo KODA · Hito 3 · Arquitectura final implementada</div>
            <h1 className="h1" style={{ fontSize: 34, marginTop: 8 }}>Sistema Logístico Titon (SLT)</h1>
            <p className="lead">
              Servicios Generales Titon vende planchas, tubos y canaletas en Arequipa. El SLT permite vender aunque SUNAT esté caído,
              emitir comprobantes en pocos pasos y mantener separados los datos de cada local con su propio RUC.
            </p>
            <div className="row wrap" style={{ marginTop: 18, gap: 10 }}>
              <button className="btn primary" onClick={() => setTab('diagrama')} style={{ background: '#e8f1fb', color: '#122942', borderColor: '#e8f1fb' }}>
                Abrir el diagrama interactivo <ArrowRight size={15} />
              </button>
              <button className="btn" onClick={() => setTab('simuladores')} style={{ background: 'transparent', color: '#e8f1fb', borderColor: 'rgba(232,241,251,.35)' }}>
                Probar los escenarios críticos
              </button>
              <span className="xs" style={{ color: '#9cb7d4', marginLeft: 6 }}>
                Spring Boot {code.stack.backend.springBoot || '4'} · Java {code.stack.backend.java || '21'} · Next.js {code.stack.frontend.next || '16'} · React {code.stack.frontend.react || '19'}
              </span>
            </div>
          </div>
        </motion.section>

        <div className="grid g4 section" style={{ marginTop: 18 }}>
          {kpis.map((k, i) => (
            <motion.div
              key={k.l}
              className="card kpi"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 * i, duration: 0.35 }}
            >
              <div className="row muted">{k.icon}</div>
              <div className="v" style={{ marginTop: 6 }}>{k.v}</div>
              <div className="l">{k.l}</div>
            </motion.div>
          ))}
        </div>
        <div className="xs muted" style={{ marginTop: 6 }}>
          Cifras calculadas al escanear <code>{code.kodaRoot}</code> ({new Date(code.generatedAt).toLocaleString('es-PE')}).
        </div>

        <section className="section">
          <div className="section-head">
            <div>
              <div className="h2">Estilo arquitectónico: modelo híbrido</div>
              <div className="muted small">Tres ideas combinadas; el estilo no cambió respecto al Hito 3, ganó precisión.</div>
            </div>
          </div>
          <div className="grid g3">
            {STYLE_PILLARS.map((p, i) => (
              <motion.div key={p.title} className="card pillar" style={{ ['--pc' as string]: p.color }} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 * i }}>
                <div className="h3">{p.title}</div>
                <div className="muted small">{p.text}</div>
              </motion.div>
            ))}
          </div>
        </section>

        <section className="section">
          <div className="grid g2" style={{ alignItems: 'start' }}>
            <div>
              <div className="h2">Capas de una instancia</div>
              <div className="muted small" style={{ marginBottom: 12 }}>Cada capa solo habla con la de abajo. Haz clic para verla en el diagrama.</div>
              <div className="layer-stack">
                {STACK_LAYERS.map((l) => {
                  const meta = LAYERS.find((x) => x.id === l.layer)!;
                  const nodes = NODES.filter((n) => n.layer === l.layer);
                  return (
                    <div
                      key={l.layer}
                      className="layer-bar"
                      style={{ ['--lc' as string]: meta.color }}
                      onClick={() => focusInDiagram(nodes.map((n) => n.id), `Capa · ${meta.label}`)}
                    >
                      <Server size={15} color={meta.color} />
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 600 }}>{l.title}</div>
                        <div className="xs muted mono">{l.tech}</div>
                      </div>
                      <span className="chip" style={{ marginLeft: 'auto' }}>{nodes.length} componentes</span>
                    </div>
                  );
                })}
              </div>
            </div>
            <div>
              <div className="h2">Los cinco flujos</div>
              <div className="muted small" style={{ marginBottom: 12 }}>Recórrelos paso a paso en el diagrama.</div>
              <div className="layer-stack">
                {FLOWS.map((f) => (
                  <div
                    key={f.id}
                    className="layer-bar"
                    style={{ ['--lc' as string]: f.color }}
                    onClick={() => focusInDiagram(f.steps.flatMap((x) => x.nodes), `Flujo ${f.id} · ${f.name}`)}
                  >
                    <span className="flow-num" style={{ ['--fc' as string]: f.color }}>{f.id}</span>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 600 }}>{f.name}</div>
                      <div className="xs muted">{f.summary}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="section">
          <div className="section-head">
            <div>
              <div className="h2">Alcance de la entrega · EDU-001 a EDU-027</div>
              <div className="muted small">EDU-001 a EDU-012 implementadas, más EDU-019/020 y EDU-026/027 heredadas. El resto queda como mejora futura.</div>
            </div>
            <div className="row wrap small">
              <span className="row"><i className="dotc st-implementado" style={{ border: '1px solid var(--green)' }} /> implementado</span>
              <span className="row"><i className="dotc st-heredado" style={{ border: '1px solid var(--blue)' }} /> heredado</span>
              <span className="row"><i className="dotc st-futuro" style={{ border: '1px dashed var(--border-strong)' }} /> futuro</span>
            </div>
          </div>
          <div className="scope-grid">
            {edu.map((r, i) => (
              <motion.div
                key={r.id}
                className={`scope-tile st-${r.status}`}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.015 * i }}
                onClick={() => {
                  setReqFilter(r.id);
                  setTab('trazabilidad');
                }}
                title={r.code ?? 'Fuera del alcance de esta entrega'}
              >
                <div className="id">{r.id}</div>
                <div className="nm">{r.title}</div>
              </motion.div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
