import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Building2, CheckCircle2, CircleSlash, Monitor, Play, ShieldCheck, LayoutDashboard, Server, Database, Zap, HardDriveDownload, Eye } from 'lucide-react';
import { useApp } from '../lib/store';
import type { ComposeService } from '../lib/codeIndex';

type Role = 'proxy' | 'frontend' | 'backend' | 'postgres' | 'redis' | 'backup';
const ROLE_META: Record<Role, { icon: JSX.Element; title: string; node: string; down: string }> = {
  proxy: { icon: <ShieldCheck size={15} />, title: 'Proxy HTTPS (Caddy)', node: 'PROXY', down: 'La sede queda inaccesible desde los puestos.' },
  frontend: { icon: <LayoutDashboard size={15} />, title: 'Frontend Next.js', node: 'FE_PAGES', down: 'No cargan las pantallas.' },
  backend: { icon: <Server size={15} />, title: 'Backend Spring Boot', node: 'SEC', down: 'Las pantallas cargan pero toda operación responde 502.' },
  postgres: { icon: <Database size={15} />, title: 'PostgreSQL 18', node: 'T2', down: 'Ninguna operación puede leer ni escribir datos.' },
  redis: { icon: <Zap size={15} />, title: 'Redis 7', node: 'REDIS', down: 'No se puede validar la revocación de JWT: las sesiones fallan.' },
  backup: { icon: <HardDriveDownload size={15} />, title: 'Respaldo diario', node: 'BACKUP', down: 'La operación sigue, pero no se generan copias (RNF-011 en riesgo).' },
};
const roleOf = (name: string) => name.replace(/-[ab]$/, '') as Role;

const CAPS: { name: string; needs: Role[] }[] = [
  { name: 'Iniciar sesión', needs: ['proxy', 'frontend', 'backend', 'postgres', 'redis'] },
  { name: 'Registrar ventas', needs: ['proxy', 'frontend', 'backend', 'postgres', 'redis'] },
  { name: 'Emitir comprobantes + PDF', needs: ['proxy', 'frontend', 'backend', 'postgres', 'redis'] },
  { name: 'Envío a SUNAT (scheduler)', needs: ['backend', 'postgres'] },
  { name: 'Reportes', needs: ['proxy', 'frontend', 'backend', 'postgres', 'redis'] },
  { name: 'Respaldo diario', needs: ['postgres', 'backup'] },
];

const HOPS: Role[] = ['proxy', 'frontend', 'backend', 'redis', 'postgres'];

function SedeCard({ sede, services, down, toggle, hop, failAt }: {
  sede: 'a' | 'b';
  services: ComposeService[];
  down: Set<string>;
  toggle: (name: string) => void;
  hop: number;
  failAt: number | null;
}) {
  const backend = services.find((s) => roleOf(s.name) === 'backend');
  const proxy = services.find((s) => roleOf(s.name) === 'proxy');
  const env = backend?.env ?? {};
  const port = (proxy?.ports?.[0] ?? '').split(':')[0] || (sede === 'a' ? '8443' : '9443');
  const name = (env.APP_BRANCH_NAME ?? '').replace(/^\$\{\w+:-?([^}]*)\}$/, '$1') || `Titon - Local ${sede.toUpperCase()}`;
  const byRole = (r: Role) => services.find((s) => roleOf(s.name) === r);
  const anyDown = services.some((s) => down.has(s.name));

  const svc = (r: Role) => {
    const s = byRole(r);
    if (!s) return null;
    const off = down.has(s.name);
    const hi = HOPS.indexOf(r);
    const hit = hi >= 0 && hop >= hi && (failAt === null || hi <= failAt);
    const fail = failAt !== null && hi === failAt;
    return (
      <motion.button
        key={s.name}
        layout
        className={`svc ${off ? 'off' : ''} ${fail ? 'fail' : hit ? 'hit' : ''}`}
        onClick={() => toggle(s.name)}
        title="Clic para apagar / encender"
      >
        <div className="row" style={{ gap: 8 }}>
          <span style={{ color: off ? 'var(--red)' : 'var(--accent)' }}>{ROLE_META[r].icon}</span>
          <b className="mono" style={{ fontSize: 12.5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{s.name}</b>
          <i style={{ width: 8, height: 8, borderRadius: '50%', marginLeft: 'auto', flex: 'none', background: off ? 'var(--red)' : 'var(--green)' }} />
        </div>
        <div className="xs muted" style={{ marginTop: 4 }}>{ROLE_META[r].title} · <b style={{ color: off ? 'var(--red)' : 'var(--green)' }}>{off ? 'detenido' : 'arriba'}</b></div>
        <div className="xs mono" style={{ color: 'var(--text-2)', marginTop: 2, wordBreak: 'break-word' }}>{s.image}</div>
        {(s.ports?.length || s.expose?.length) ? (
          <div className="xs mono muted">{s.ports?.length ? `ports ${s.ports.join(', ')}` : `expose ${s.expose?.join(', ')}`}</div>
        ) : null}
      </motion.button>
    );
  };

  return (
    <div className={`sede ${anyDown ? 'down' : ''}`}>
      <div className="row" style={{ marginBottom: 12 }}>
        <Building2 size={18} />
        <div>
          <div className="h2" style={{ margin: 0 }}>Instancia Sede {sede.toUpperCase()}</div>
          <div className="xs muted">{name} · {env.APP_BRANCH_CODE ?? `SEDE-${sede.toUpperCase()}`} · https://localhost:{port}</div>
        </div>
        <div className="spacer" />
        <div className="row wrap" style={{ gap: 4, justifyContent: 'flex-end' }}>
          {['APP_BRANCH_INVOICE_SERIES', 'APP_BRANCH_RECEIPT_SERIES', 'APP_BRANCH_SALE_NOTE_SERIES'].map((k) => (
            <span key={k} className="chip mono" title={k}>{env[k] ?? '—'}</span>
          ))}
        </div>
      </div>
      <div className="net">
        <span className="nl">red app-{sede}</span>
        <div className="grid g3" style={{ gap: 8 }}>
          {svc('proxy')}
          {svc('frontend')}
          {svc('backend')}
        </div>
      </div>
      <div style={{ textAlign: 'center', fontSize: 11, color: 'var(--muted)', margin: '4px 0' }} className="mono">
        backend-{sede} conecta ambas redes · datos-{sede} es interna (sin puertos publicados)
      </div>
      <div className="net">
        <span className="nl">red datos-{sede}</span>
        <div className="grid g3" style={{ gap: 8 }}>
          {svc('postgres')}
          {svc('redis')}
          {svc('backup')}
        </div>
      </div>
      <div className="divider" />
      <div className="grid g2" style={{ gap: 6 }}>
        {CAPS.map((c) => {
          const ok = c.needs.every((r) => {
            const s = byRole(r);
            return !s || !down.has(s.name);
          });
          return (
            <div key={c.name} className="row small">
              {ok ? <CheckCircle2 size={14} color="var(--green)" /> : <CircleSlash size={14} color="var(--red)" />}
              <span style={{ color: ok ? undefined : 'var(--red)' }}>{c.name}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function SedesView() {
  const { code, focusInDiagram } = useApp();
  const [down, setDown] = useState<Set<string>>(new Set());
  const [req, setReq] = useState<{ sede: 'a' | 'b'; hop: number; failAt: number | null } | null>(null);

  const bySede = useMemo(() => {
    const a = code.compose.filter((s) => s.name.endsWith('-a'));
    const b = code.compose.filter((s) => s.name.endsWith('-b'));
    return { a, b };
  }, [code]);

  const toggle = (name: string) =>
    setDown((d) => {
      const n = new Set(d);
      if (n.has(name)) n.delete(name);
      else n.add(name);
      return n;
    });

  const send = (sede: 'a' | 'b') => {
    const failAt = HOPS.findIndex((r) => down.has(`${r}-${sede}`));
    setReq({ sede, hop: -1, failAt: failAt >= 0 ? failAt : null });
  };

  useEffect(() => {
    if (!req) return;
    const last = req.failAt ?? HOPS.length - 1;
    if (req.hop >= last) return;
    const t = setTimeout(() => setReq((r) => (r ? { ...r, hop: r.hop + 1 } : r)), 550);
    return () => clearTimeout(t);
  }, [req]);

  const finished = req && req.hop >= (req.failAt ?? HOPS.length - 1);
  const downList = [...down];

  return (
    <div className="page">
      <div className="page-inner" style={{ maxWidth: 1440 }}>
        <div className="section-head">
          <div>
            <div className="eyebrow">EDU-011 · RNF-005</div>
            <h1 className="h1">Una instancia completa por local</h1>

          </div>
        </div>

        <div className="card row wrap" style={{ gap: 10, marginBottom: 16 }}>
          <Monitor size={16} />
          <b>Puesto de trabajo</b>
          <span className="muted small">envía POST /api/orders a</span>
          <button className="btn sm primary" onClick={() => send('a')}><Play size={13} /> Sede A :8443</button>
          <button className="btn sm primary" onClick={() => send('b')}><Play size={13} /> Sede B :9443</button>
          {req && (
            <span className="small fade-in" key={`${req.sede}-${req.hop}`} style={{ marginLeft: 8 }}>
              {req.hop < 0
                ? 'Enviando…'
                : finished
                  ? req.failAt !== null
                    ? <span style={{ color: 'var(--red)' }}>✗ Falla en {HOPS[req.failAt]}-{req.sede}: {ROLE_META[HOPS[req.failAt]].down}</span>
                    : <span style={{ color: 'var(--green)' }}>✓ 201 Created · venta registrada en postgres-{req.sede}</span>
                  : <>→ {HOPS[req.hop]}-{req.sede}</>}
            </span>
          )}
          <div className="spacer" />
          {downList.length > 0 && <button className="btn sm" onClick={() => setDown(new Set())}>Encender todo</button>}
          <button className="btn sm" onClick={() => focusInDiagram(['PROXY', 'BACKUP', 'REDIS', 'SEDE_B', 'PC'], 'Instancias por sede')}><Eye size={13} /> Diagrama</button>
        </div>

        <div className="grid g2" style={{ alignItems: 'start' }}>
          <SedeCard sede="a" services={bySede.a} down={down} toggle={toggle} hop={req?.sede === 'a' ? req.hop : -2} failAt={req?.sede === 'a' ? req.failAt : null} />
          <SedeCard sede="b" services={bySede.b} down={down} toggle={toggle} hop={req?.sede === 'b' ? req.hop : -2} failAt={req?.sede === 'b' ? req.failAt : null} />
        </div>

      </div>
    </div>
  );
}
