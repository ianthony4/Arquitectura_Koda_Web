import { useMemo, useState } from 'react';
import { CheckCircle2, XCircle, RefreshCw, Search, TestTube2, LayoutDashboard } from 'lucide-react';
import { useApp } from '../lib/store';
import { METHOD_COLORS, type CodeIndex } from '../lib/codeIndex';
import { NODES } from '../data/architecture';

const INTERNAL = ['salenote', 'expense', 'supplier', 'employee', 'report'];

function DepGraph({ code, sel, setSel }: { code: CodeIndex; sel: string | null; setSel: (m: string | null) => void }) {
  const [hover, setHover] = useState<string | null>(null);
  const mods = code.modules.filter((m) => m.name !== '(raíz)').map((m) => m.name).sort();
  const size = 520;
  const c = size / 2;
  const R = 200;
  const pos = Object.fromEntries(mods.map((m, i) => {
    const a = (i / mods.length) * Math.PI * 2 - Math.PI / 2;
    return [m, { x: c + Math.cos(a) * R, y: c + Math.sin(a) * R, a }];
  }));
  const loc = Object.fromEntries(code.modules.map((m) => [m.name, m.loc]));
  const maxLoc = Math.max(...Object.values(loc));
  const focus = hover ?? sel;
  const edges = Object.entries(code.deps).flatMap(([from, to]) =>
    Object.entries(to).filter(([t]) => pos[t] && pos[from]).map(([t, n]) => ({ from, to: t, n })),
  );
  const maxN = Math.max(1, ...edges.map((e) => e.n));

  return (
    <svg viewBox={`-80 -14 ${size + 160} ${size + 28}`} className="depgraph" style={{ width: "100%", maxWidth: 640, display: 'block', margin: '0 auto' }}>
      <defs>
        <marker id="dg-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" fill="context-stroke" />
        </marker>
      </defs>
      {edges.map((e) => {
        const a = pos[e.from];
        const b = pos[e.to];
        const mx = (a.x + b.x) / 2;
        const my = (a.y + b.y) / 2;
        const cx = mx + (c - mx) * 0.55;
        const cy = my + (c - my) * 0.55;
        const forbidden = INTERNAL.includes(e.from) && e.to === 'voucher';
        const on = focus ? e.from === focus || e.to === focus : true;
        const color = forbidden ? 'var(--red)' : focus && e.from === focus ? 'var(--blue)' : focus && e.to === focus ? 'var(--green)' : 'var(--gray)';
        return (
          <path
            key={e.from + e.to}
            d={`M${a.x},${a.y} Q${cx},${cy} ${b.x},${b.y}`}
            fill="none"
            stroke={color}
            strokeWidth={0.8 + (e.n / maxN) * 3.2}
            strokeOpacity={on ? (focus ? 0.85 : 0.35) : 0.06}
            markerEnd={focus && on ? 'url(#dg-arrow)' : undefined}
          >
            <title>{`${e.from} → ${e.to}: ${e.n} import(s)`}</title>
          </path>
        );
      })}
      {mods.map((m) => {
        const p = pos[m];
        const r = 6 + Math.sqrt(loc[m] / maxLoc) * 16;
        const active = focus === m;
        const related = focus && (code.deps[focus]?.[m] || code.deps[m]?.[focus]);
        const lx = c + Math.cos(p.a) * (R + r + 10);
        const ly = c + Math.sin(p.a) * (R + r + 10);
        const anchor = Math.abs(Math.cos(p.a)) < 0.2 ? 'middle' : Math.cos(p.a) > 0 ? 'start' : 'end';
        return (
          <g
            key={m}
            className="dnode"
            style={{ cursor: 'pointer', opacity: focus && !active && !related ? 0.35 : 1 }}
            onMouseEnter={() => setHover(m)}
            onMouseLeave={() => setHover(null)}
            onClick={() => setSel(sel === m ? null : m)}
          >
            <circle cx={p.x} cy={p.y} r={r + 6} fill="transparent" />
            <circle cx={p.x} cy={p.y} r={r} fill={m === 'voucher' ? 'var(--purple)' : INTERNAL.includes(m) ? 'var(--amber)' : 'var(--blue)'} stroke="var(--surface)" strokeWidth={2} />
            <text x={lx} y={ly + 4} textAnchor={anchor} style={{ fontWeight: active ? 700 : 500 }}>{m}</text>
          </g>
        );
      })}
    </svg>
  );
}

export default function CodeView() {
  const { code, codeSource, resync, syncing, endpointFilter, setEndpointFilter, focusInDiagram } = useApp();
  const [method, setMethod] = useState<string | null>(null);
  const [mod, setMod] = useState<string | null>(null);
  const s = code.stats;

  const endpoints = useMemo(() => {
    const toks = endpointFilter.toLowerCase().split(/\s+/).filter(Boolean);
    return code.endpoints.filter((e) => {
      if (method && e.method !== method) return false;
      if (mod && e.module !== mod) return false;
      const hay = `${e.method} ${e.path} ${e.controller} ${e.handler} ${e.authority} ${e.summary}`.toLowerCase();
      return toks.every((t) => hay.includes(t));
    });
  }, [code, endpointFilter, method, mod]);

  const methods = [...new Set(code.endpoints.map((e) => e.method))];
  const modInfo = mod ? code.modules.find((m) => m.name === mod) : null;
  const outDeps = mod ? Object.entries(code.deps[mod] ?? {}).sort((a, b) => b[1] - a[1]) : [];
  const inDeps = mod ? Object.entries(code.deps).filter(([, t]) => t[mod]).map(([f, t]) => [f, t[mod]] as [string, number]) : [];
  const nodesForModule = (m: string) => NODES.filter((n) => n.codeModules?.includes(m)).map((n) => n.id);
  const nodesForTable = (t: string) => NODES.filter((n) => n.kind === 'table' && n.classes?.includes(t)).map((n) => n.id);

  return (
    <div className="page">
      <div className="page-inner" style={{ maxWidth: 1440 }}>
        <div className="section-head">
          <div>
            <div className="eyebrow">Índice generado desde {code.kodaRoot}</div>
            <h1 className="h1">Código vivo</h1>
            <p className="lead">
              El servidor local escanea <code>store-backend</code>, <code>store-frontend</code> y <code>docker-compose.sedes.yml</code> y recalcula las reglas
              de <code>ArchitectureRulesTest</code> sobre los <code>import</code> reales. Modifica el código y pulsa «Reescanear».
            </p>
          </div>
          <div className="row">
            <span className="small muted">
              {codeSource === 'live' ? 'En vivo' : 'Estático'} · {new Date(code.generatedAt).toLocaleString('es-PE')} · {code.scanMs} ms
            </span>
            <button className="btn primary" onClick={() => void resync()} disabled={syncing}>
              <RefreshCw size={14} className={syncing ? 'spin' : ''} /> Reescanear
            </button>
          </div>
        </div>

        <div className="grid g5">
          {[
            [s.javaFiles, 'archivos Java'],
            [s.loc.toLocaleString('es-PE'), 'líneas'],
            [s.controllers, 'controladores'],
            [s.services, 'interfaces de servicio'],
            [s.repositories, 'repositorios'],
            [s.endpoints, 'endpoints'],
            [s.tables, 'entidades → tablas'],
            [s.modules, 'paquetes'],
            [s.pages, 'pantallas Next.js'],
            [s.tests, 'casos de prueba'],
          ].map(([v, l]) => (
            <div key={l as string} className="card kpi flat">
              <div className="v">{v}</div>
              <div className="l">{l}</div>
            </div>
          ))}
        </div>

        <section className="section">
          <div className="h2">Reglas de arquitectura (recalculadas)</div>
          <div className="muted small" style={{ marginBottom: 12 }}>Las mismas tres comprobaciones de <code>ArchitectureRulesTest.java</code>, evaluadas ahora sobre el código actual.</div>
          <div className="grid g3">
            {code.rules.map((r) => (
              <div key={r.id} className="card" style={{ borderLeft: `4px solid ${r.passed ? 'var(--green)' : 'var(--red)'}` }}>
                <div className="row">
                  {r.passed ? <CheckCircle2 size={18} color="var(--green)" /> : <XCircle size={18} color="var(--red)" />}
                  <div className="h3" style={{ margin: 0 }}>{r.title}</div>
                </div>
                <div className="small muted" style={{ marginTop: 6 }}>{r.detail}</div>
                <div className="row wrap" style={{ marginTop: 8, gap: 6 }}>
                  <span className="chip">{r.requirement}</span>
                  <span className="chip">{r.checked} archivos revisados</span>
                  <span className={`badge ${r.passed ? 'b-ok' : 'b-err'}`}>{r.passed ? '0 violaciones' : `${r.violations.length} violaciones`}</span>
                </div>
                <div className="xs mono muted" style={{ marginTop: 6 }}>{r.id}()</div>
                {r.violations.length > 0 && <div className="code-block" style={{ marginTop: 8, whiteSpace: 'pre-wrap' }}>{r.violations.join('\n')}</div>}
              </div>
            ))}
          </div>
        </section>

        <section className="section">
          <div className="grid" style={{ gridTemplateColumns: 'minmax(0, 1.1fr) minmax(0, 1fr)', gap: 16, alignItems: 'start' }}>
            <div className="card">
              <div className="h2">Dependencias entre paquetes</div>
              <div className="small muted">Calculadas de los <code>import com.yisus.store_backend.*</code>. Grosor = número de imports. Morado: voucher; ámbar: módulos de control interno (en rojo cualquier flecha prohibida hacia voucher).</div>
              <DepGraph code={code} sel={mod} setSel={setMod} />
            </div>
            <div className="card">
              {modInfo ? (
                <div className="fade-in" key={modInfo.name}>
                  <div className="row">
                    <div className="h2 mono" style={{ margin: 0 }}>{modInfo.name}/</div>
                    <div className="spacer" />
                    {nodesForModule(modInfo.name).length > 0 && (
                      <button className="btn sm" onClick={() => focusInDiagram(nodesForModule(modInfo.name), `Paquete ${modInfo.name}/`)}>Ver en diagrama</button>
                    )}
                    <button className="btn sm ghost" onClick={() => setMod(null)}>Quitar</button>
                  </div>
                  <div className="small muted">{modInfo.files} archivos · {modInfo.loc.toLocaleString('es-PE')} líneas</div>
                  <div className="row wrap" style={{ gap: 5, marginTop: 10 }}>
                    {Object.entries(modInfo.kinds).sort((a, b) => b[1] - a[1]).map(([k, n]) => (
                      <span key={k} className="chip">{k} · {n}</span>
                    ))}
                  </div>
                  <div className="grid g2" style={{ marginTop: 14 }}>
                    <div>
                      <div className="side-title">Usa a</div>
                      {outDeps.length === 0 && <div className="xs muted">—</div>}
                      {outDeps.map(([m, n]) => (
                        <button key={m} className="conn" onClick={() => setMod(m)}>{m}<span className="lbl">{n} imports</span></button>
                      ))}
                    </div>
                    <div>
                      <div className="side-title">Lo usan</div>
                      {inDeps.length === 0 && <div className="xs muted">—</div>}
                      {inDeps.map(([m, n]) => (
                        <button key={m} className="conn" onClick={() => setMod(m)}>{m}<span className="lbl">{n} imports</span></button>
                      ))}
                    </div>
                  </div>
                  <div className="side-title" style={{ marginTop: 12 }}>Clases</div>
                  <div style={{ maxHeight: 260, overflowY: 'auto' }}>
                    {code.classes.filter((c) => c.module === modInfo.name).map((c) => (
                      <div key={c.path} className="row xs" style={{ padding: '3px 0', borderBottom: '1px dashed var(--border)' }}>
                        <span className="badge b-gray" style={{ minWidth: 78, justifyContent: 'center' }}>{c.kind}</span>
                        <span className="mono">{c.name}</span>
                        <span className="muted" style={{ marginLeft: 'auto' }}>{c.loc}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div>
                  <div className="h2">Paquetes</div>
                  <div className="small muted" style={{ marginBottom: 10 }}>Elige un paquete en el grafo o en la lista.</div>
                  {code.modules.map((m) => (
                    <button key={m.name} className="conn" onClick={() => setMod(m.name)}>
                      <span className="mono">{m.name}/</span>
                      <span style={{ flex: 1, height: 6, background: 'var(--surface-3)', borderRadius: 3, margin: '0 8px', overflow: 'hidden' }}>
                        <span style={{ display: 'block', height: '100%', width: `${(m.loc / code.modules[0].loc) * 100}%`, background: 'var(--blue)', borderRadius: 3 }} />
                      </span>
                      <span className="lbl" style={{ marginLeft: 0 }}>{m.loc} lín.</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        <section className="section">
          <div className="section-head">
            <div>
              <div className="h2">Endpoints REST ({endpoints.length} de {code.endpoints.length})</div>
              <div className="small muted">Extraídos de <code>@RequestMapping</code>, <code>@GetMapping</code>… y <code>@PreAuthorize</code>. Todos bajo el context-path <code>/api</code>.</div>
            </div>
            <div className="row wrap">
              <div style={{ position: 'relative' }}>
                <Search size={14} style={{ position: 'absolute', left: 10, top: 10, color: 'var(--muted)' }} />
                <input className="input" style={{ paddingLeft: 30, width: 260 }} placeholder="Filtrar ruta, permiso, controlador…" value={endpointFilter} onChange={(e) => setEndpointFilter(e.target.value)} />
              </div>
              {methods.map((m) => (
                <button key={m} className={`chip ${method === m ? 'on' : ''}`} onClick={() => setMethod(method === m ? null : m)}>{m}</button>
              ))}
              {mod && <button className="chip on" onClick={() => setMod(null)}>{mod}/ ✕</button>}
            </div>
          </div>
          <div className="table-wrap" style={{ maxHeight: 480 }}>
            <table className="table">
              <thead><tr><th>Método</th><th>Ruta</th><th>Permiso</th><th>Controlador</th><th>Descripción</th></tr></thead>
              <tbody>
                {endpoints.map((e) => (
                  <tr key={e.method + e.path + e.handler + e.controller}>
                    <td><span className="method" style={{ background: METHOD_COLORS[e.method] }}>{e.method}</span></td>
                    <td className="mono" style={{ fontSize: 12 }}>{e.path}</td>
                    <td>{e.authority ? <code className="xs">{e.authority}</code> : <span className="xs muted">autenticado / público</span>}</td>
                    <td className="mono xs">{e.controller}.{e.handler}()</td>
                    <td className="small">{e.summary || <span className="muted">—</span>}</td>
                  </tr>
                ))}
                {endpoints.length === 0 && <tr><td colSpan={5} className="empty">Sin coincidencias.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>

        <section className="section grid g3" style={{ alignItems: 'start' }}>
          <div className="card">
            <div className="h3">Entidades JPA → tablas</div>
            <div style={{ maxHeight: 380, overflowY: 'auto', marginTop: 6 }}>
              {code.tables.map((t) => {
                const ids = nodesForTable(t.table);
                return (
                  <div key={t.table} className="row xs" style={{ padding: '4px 0', borderBottom: '1px dashed var(--border)' }}>
                    <button className="link-btn mono" disabled={!ids.length} onClick={() => focusInDiagram(ids, t.table, ids[0])}>{t.table}</button>
                    <span className="muted">{t.entity}</span>
                    {t.versioned && <span className="badge b-orange">@Version</span>}
                    <span className="muted" style={{ marginLeft: 'auto' }}>{ids[0] ?? '—'}</span>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="card">
            <div className="h3 row"><LayoutDashboard size={14} /> Pantallas Next.js</div>
            <div style={{ maxHeight: 380, overflowY: 'auto', marginTop: 6 }}>
              {code.pages.map((p) => (
                <div key={p.file} className="row xs" style={{ padding: '4px 0', borderBottom: '1px dashed var(--border)' }}>
                  <span className="mono" style={{ fontWeight: 600 }}>{p.route}</span>
                  <span className="badge b-info" style={{ marginLeft: 'auto' }}>{p.group}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="card">
            <div className="h3 row"><TestTube2 size={14} /> Pruebas del backend</div>
            <div style={{ marginTop: 6 }}>
              {code.tests.map((t) => (
                <div key={t.path} style={{ padding: '6px 0', borderBottom: '1px dashed var(--border)' }}>
                  <div className="mono small" style={{ fontWeight: 600 }}>{t.name}</div>
                  {t.cases.map((c) => (
                    <div key={c} className="xs mono muted">✓ {c}()</div>
                  ))}
                </div>
              ))}
            </div>
            <div className="xs muted" style={{ marginTop: 8 }}>Resultado reportado en la entrega: 13 pruebas, 0 fallos (./mvnw test).</div>
          </div>
        </section>
      </div>
    </div>
  );
}
