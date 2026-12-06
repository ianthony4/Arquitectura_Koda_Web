import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, RotateCcw, Eye, Lock, LockOpen } from 'lucide-react';
import { Lanes, Log, usePlayback, type LaneDef, type LogLine } from './Timeline';
import { useApp } from '../../lib/store';

type Target = 'same' | 'different';
type Locking = 'lock' | 'none';

interface Plan {
  lanes: LaneDef[];
  log: LogLine[];
  total: number;
  counter: { at: number; value: number }[];
  issued: { at: number; doc: string; order: number; who: string; dup?: boolean }[];
  verdict: { tone: 'ok' | 'err'; text: string };
}

const pad = (n: number) => String(n).padStart(8, '0');

function buildPlan(target: Target, locking: Locking, start: number): Plan {
  const orderA = 501;
  const orderB = target === 'same' ? 501 : 502;
  const log: LogLine[] = [];
  const counter = [{ at: 0, value: start }];
  const issued: Plan['issued'] = [];
  const total = 1000;

  if (locking === 'lock') {
    // A1 obtiene los bloqueos primero; A2 espera hasta el COMMIT de A1.
    const a1 = { req: 0, lockOrder: 60, lockSeries: 180, commit: 420 };
    const a2 = { req: 40, wait: 70, lockOrder: 430, lockSeries: 520, commit: 760 };
    log.push({ at: a1.req, text: `A1 → POST /api/vouchers { orderId: ${orderA}, tipo: FACTURA }` });
    log.push({ at: a2.req, text: `A2 → POST /api/vouchers { orderId: ${orderB}, tipo: FACTURA }` });
    log.push({ at: a1.lockOrder, text: `A1: SELECT … FROM orders WHERE id=${orderA} FOR UPDATE  🔒`, cls: 'info' });
    if (target === 'same') log.push({ at: a2.wait, text: `A2: SELECT … FROM orders WHERE id=${orderB} FOR UPDATE → esperando bloqueo de A1…`, cls: 'warn' });
    else log.push({ at: a2.wait, text: `A2: SELECT … FROM orders WHERE id=${orderB} FOR UPDATE  🔒 (otra fila, no espera)`, cls: 'info' });
    log.push({ at: a1.lockSeries, text: `A1: SELECT … FROM tb_series_documentos WHERE serie='F001' FOR UPDATE  🔒 → último=${start}`, cls: 'info' });
    if (target === 'different') log.push({ at: a1.lockSeries + 30, text: 'A2: SELECT … tb_series_documentos WHERE serie=\'F001\' FOR UPDATE → esperando a A1…', cls: 'warn' });
    log.push({ at: a1.commit - 40, text: `A1: INSERT tb_comprobantes F001-${pad(start + 1)} + tb_cola_envio_comprobantes (PENDIENTE)` });
    log.push({ at: a1.commit, text: `A1: COMMIT · 201 Created · F001-${pad(start + 1)} · bloqueos liberados`, cls: 'ok' });
    counter.push({ at: a1.commit, value: start + 1 });
    issued.push({ at: a1.commit, doc: `F001-${pad(start + 1)}`, order: orderA, who: 'A1' });

    let a2Result: LaneDef['result'];
    if (target === 'same') {
      log.push({ at: a2.lockOrder, text: `A2: obtiene el bloqueo · orders.sale_document_ref = F001-${pad(start + 1)}`, cls: 'info' });
      log.push({ at: a2.lockOrder + 60, text: 'A2: BusinessRuleException «La venta ya tiene un documento vigente» · ROLLBACK · 422', cls: 'err' });
      a2Result = { at: a2.lockOrder + 60, text: '422', tone: 'warn' };
    } else {
      log.push({ at: a2.lockSeries, text: `A2: obtiene el bloqueo de la serie → último=${start + 1}`, cls: 'info' });
      log.push({ at: a2.commit, text: `A2: COMMIT · 201 Created · F001-${pad(start + 2)}`, cls: 'ok' });
      counter.push({ at: a2.commit, value: start + 2 });
      issued.push({ at: a2.commit, doc: `F001-${pad(start + 2)}`, order: orderB, who: 'A2' });
      a2Result = { at: a2.commit, text: '201', tone: 'ok' };
    }
    const a2End = target === 'same' ? a2.lockOrder + 60 : a2.commit;
    const lanes: LaneDef[] = [
      {
        id: 'A1', name: 'Cajero A1', sub: `venta #${orderA}`,
        segments: [
          { from: a1.req, to: a1.lockOrder, label: 'HTTP', color: '#5b6b7f' },
          { from: a1.lockOrder, to: a1.lockSeries, label: '🔒 venta', color: '#1f4e79' },
          { from: a1.lockSeries, to: a1.commit, label: '🔒 serie · INSERT', color: '#5b3a8c' },
          { from: a1.commit, to: total, label: 'COMMIT', color: '#1d6b57' },
        ],
        result: { at: a1.commit, text: '201', tone: 'ok' },
      },
      {
        id: 'A2', name: 'Cajero A2', sub: `venta #${orderB}`,
        segments: target === 'same'
          ? [
              { from: a2.req, to: a2.wait, label: 'HTTP', color: '#5b6b7f' },
              { from: a2.wait, to: a2.lockOrder, label: '⏳ espera bloqueo de la venta', color: '#9c5a12' },
              { from: a2.lockOrder, to: a2End, label: 'valida', color: '#1f4e79' },
              { from: a2End, to: total, label: 'ROLLBACK', color: '#a23b3b' },
            ]
          : [
              { from: a2.req, to: a2.wait, label: 'HTTP', color: '#5b6b7f' },
              { from: a2.wait, to: a1.lockSeries + 30, label: '🔒 venta', color: '#1f4e79' },
              { from: a1.lockSeries + 30, to: a2.lockSeries, label: '⏳ espera serie F001', color: '#9c5a12' },
              { from: a2.lockSeries, to: a2.commit, label: '🔒 serie · INSERT', color: '#5b3a8c' },
              { from: a2.commit, to: total, label: 'COMMIT', color: '#1d6b57' },
            ],
        result: a2Result,
      },
    ];
    return {
      lanes, log, total, counter, issued,
      verdict: target === 'same'
        ? { tone: 'ok', text: 'Una venta, un documento: el segundo intento se rechaza con 422.' }
        : { tone: 'ok', text: `Correlativos consecutivos sin huecos ni duplicados: F001-${pad(start + 1)} y F001-${pad(start + 2)}.` },
    };
  }

  // Sin bloqueo: ambos leen el mismo correlativo.
  const a1 = { req: 0, read: 120, insert: 380 };
  const a2 = { req: 40, read: 150, insert: 430 };
  log.push({ at: a1.req, text: `A1 → POST /api/vouchers { orderId: ${orderA} }` });
  log.push({ at: a2.req, text: `A2 → POST /api/vouchers { orderId: ${orderB} }` });
  log.push({ at: a1.read, text: `A1: SELECT último FROM tb_series_documentos → ${start} (sin bloqueo)`, cls: 'warn' });
  log.push({ at: a2.read, text: `A2: SELECT último FROM tb_series_documentos → ${start} (sin bloqueo)`, cls: 'warn' });
  log.push({ at: a1.insert, text: `A1: INSERT F001-${pad(start + 1)} · COMMIT · 201`, cls: 'ok' });
  counter.push({ at: a1.insert, value: start + 1 });
  issued.push({ at: a1.insert, doc: `F001-${pad(start + 1)}`, order: orderA, who: 'A1' });
  let a2Result: LaneDef['result'];
  let verdict: Plan['verdict'];
  if (target === 'same') {
    log.push({ at: a2.read + 20, text: `A2: la venta #${orderB} aún figura sin documento (A1 no confirmó) → pasa la validación`, cls: 'warn' });
    log.push({ at: a2.insert, text: `A2: INSERT F001-${pad(start + 2)} para la MISMA venta #${orderB} · COMMIT · 201`, cls: 'err' });
    log.push({ at: a2.insert + 40, text: 'Resultado: dos comprobantes vigentes para una sola venta (doble documento fiscal) ⚠', cls: 'err' });
    counter.push({ at: a2.insert, value: start + 2 });
    issued.push({ at: a2.insert, doc: `F001-${pad(start + 2)}`, order: orderB, who: 'A2', dup: true });
    a2Result = { at: a2.insert, text: '201 ⚠', tone: 'err' };
    verdict = { tone: 'err', text: 'Doble documento: sin bloquear la venta, ambos cajeros la ven libre y emiten dos comprobantes.' };
  } else {
    log.push({ at: a2.insert, text: `A2: INSERT F001-${pad(start + 1)} → viola UNIQUE(tipo, serie, numero)`, cls: 'err' });
    log.push({ at: a2.insert + 40, text: 'A2: DataIntegrityViolationException · ROLLBACK · el cajero debe reintentar', cls: 'err' });
    a2Result = { at: a2.insert + 40, text: '409', tone: 'err' };
    verdict = { tone: 'err', text: 'Choque de correlativo: sin FOR UPDATE ambos calculan el mismo número; solo la restricción UNIQUE lo detiene.' };
  }
  const lanes: LaneDef[] = [
    {
      id: 'A1', name: 'Cajero A1', sub: `venta #${orderA}`,
      segments: [
        { from: a1.req, to: a1.read, label: 'HTTP', color: '#5b6b7f' },
        { from: a1.read, to: a1.insert, label: `leyó ${start}`, color: '#9c5a12' },
        { from: a1.insert, to: total, label: 'COMMIT', color: '#1d6b57' },
      ],
      result: { at: a1.insert, text: '201', tone: 'ok' },
    },
    {
      id: 'A2', name: 'Cajero A2', sub: `venta #${orderB}`,
      segments: [
        { from: a2.req, to: a2.read, label: 'HTTP', color: '#5b6b7f' },
        { from: a2.read, to: a2.insert, label: target === 'same' ? 'venta «libre»' : `leyó ${start}`, color: '#9c5a12' },
        { from: a2.insert, to: total, label: target === 'same' ? 'COMMIT ⚠' : 'ROLLBACK', color: '#a23b3b' },
      ],
      result: a2Result,
    },
  ];
  return { lanes, log, total, counter, issued, verdict };
}

export default function DocumentSim() {
  const { focusInDiagram } = useApp();
  const [target, setTarget] = useState<Target>('same');
  const [locking, setLocking] = useState<Locking>('lock');
  const [start, setStart] = useState(123);
  const plan = useMemo(() => buildPlan(target, locking, start), [target, locking, start]);
  const pb = usePlayback(plan.total, 6);
  const counter = [...plan.counter].reverse().find((c) => c.at <= Math.max(0, pb.t))?.value ?? start;
  const issued = plan.issued.filter((i) => i.at <= pb.t);
  const done = pb.t >= plan.total;

  return (
    <div className="grid" style={{ gridTemplateColumns: 'minmax(0, 1fr) 320px', gap: 16, alignItems: 'start' }}>
      <div className="card">
        <div className="row wrap" style={{ gap: 10, marginBottom: 14 }}>
          <div className="seg">
            <button className={target === 'same' ? 'on' : ''} onClick={() => { setTarget('same'); pb.reset(); }}>Misma venta</button>
            <button className={target === 'different' ? 'on' : ''} onClick={() => { setTarget('different'); pb.reset(); }}>Ventas distintas</button>
          </div>
          <div className="seg">
            <button className={locking === 'lock' ? 'on' : ''} onClick={() => { setLocking('lock'); pb.reset(); }}><Lock size={12} /> FOR UPDATE (implementado)</button>
            <button className={locking === 'none' ? 'on' : ''} onClick={() => { setLocking('none'); pb.reset(); }}><LockOpen size={12} /> Sin bloqueo</button>
          </div>
          <div className="spacer" />
          <button
            className="btn primary"
            onClick={() => {
              if (done) setStart((s) => s + (locking === 'lock' && target === 'different' ? 2 : 1));
              setTimeout(pb.play, 0);
            }}
            disabled={pb.running}
          >
            {pb.t >= 0 ? <RotateCcw size={14} /> : <Play size={14} />} {pb.t >= 0 ? 'Repetir' : 'Emitir a la vez'}
          </button>
        </div>
        <Lanes lanes={plan.lanes} t={pb.t} total={plan.total} />
        <div style={{ marginTop: 14 }}>
          <div className="side-title">Bitácora</div>
          <Log lines={plan.log} t={pb.t} empty="Dos cajeros emiten una FACTURA al mismo tiempo." />
        </div>
      </div>

      <div className="grid" style={{ gap: 14 }}>
        <div className="dbrow" style={{ borderColor: 'var(--purple)', background: 'var(--purple-soft)' }}>
          <div className="xs" style={{ color: 'var(--purple)', fontWeight: 700 }}>tb_series_documentos · FACTURA · F001</div>
          <div className="xs muted" style={{ marginTop: 8 }}>último número</div>
          <AnimatePresence mode="popLayout">
            <motion.div key={counter} className="big" initial={{ y: -12, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
              {pad(counter)}
            </motion.div>
          </AnimatePresence>
          <div className="xs muted" style={{ marginTop: 8 }}>DocumentNumberingService.next() · SELECT … FOR UPDATE</div>
        </div>
        <div className="card">
          <div className="side-title">tb_comprobantes</div>
          {issued.length === 0 && <div className="small muted">Aún no hay comprobantes emitidos.</div>}
          <AnimatePresence>
            {issued.map((i) => (
              <motion.div key={i.doc + i.who} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} className="row" style={{ padding: '6px 0', borderBottom: '1px dashed var(--border)' }}>
                <code style={{ fontWeight: 600, color: i.dup ? 'var(--red)' : undefined }}>{i.doc}</code>
                <span className="xs muted">venta #{i.order} · {i.who}</span>
                {i.dup && <span className="badge b-err" style={{ marginLeft: 'auto' }}>duplicado</span>}
              </motion.div>
            ))}
          </AnimatePresence>
          {done && (
            <div className={`badge ${plan.verdict.tone === 'ok' ? 'b-ok' : 'b-err'} fade-in`} style={{ whiteSpace: 'normal', textTransform: 'none', letterSpacing: 0, fontSize: 12, padding: '6px 8px', marginTop: 10 }}>
              {plan.verdict.text}
            </div>
          )}
        </div>
        <button className="btn" onClick={() => focusInDiagram(['LOCKS', 'S_VOU', 'S_VEN', 'S_SED', 'R_SED', 'R_VEN', 'T3', 'T5'], 'Doble documento / correlativo')}>
          <Eye size={14} /> Ver en el diagrama
        </button>
      </div>
    </div>
  );
}
