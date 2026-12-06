import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, RotateCcw, Shuffle, Eye } from 'lucide-react';
import { Lanes, Log, usePlayback, type LaneDef, type LogLine } from './Timeline';
import { useApp } from '../../lib/store';

type Mode = 'version' | 'none';

interface Plan {
  lanes: LaneDef[];
  log: LogLine[];
  states: { at: number; stock: number; version: number }[];
  total: number;
  summary: { ok: number; conflict: number; insufficient: number; finalStock: number; sold: number };
}

function rand(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

function buildPlan(stock0: number, cashiers: number, mode: Mode, seed: number): Plan {
  const r = rand(seed);
  const people = Array.from({ length: cashiers }, (_, i) => {
    const readAt = Math.round(40 + r() * 220);
    const writeAt = Math.round(readAt + 260 + r() * 380);
    return { id: `A${i + 1}`, readAt, writeAt };
  });
  type Ev = { at: number; who: string; type: 'read' | 'write' };
  const evs: Ev[] = people.flatMap((p) => [
    { at: p.readAt, who: p.id, type: 'read' as const },
    { at: p.writeAt, who: p.id, type: 'write' as const },
  ]).sort((a, b) => a.at - b.at);

  const row = { stock: stock0, version: 7 };
  const reads: Record<string, { stock: number; version: number }> = {};
  const outcome: Record<string, { at: number; text: string; tone: 'ok' | 'err' | 'warn' }> = {};
  const log: LogLine[] = [{ at: 0, text: `product_variants#42 → stock=${stock0}, version=7`, cls: 'info' }];
  const states = [{ at: 0, stock: row.stock, version: row.version }];
  let ok = 0, conflict = 0, insufficient = 0, sold = 0;

  for (const e of evs) {
    if (e.type === 'read') {
      reads[e.who] = { ...row };
      log.push({ at: e.at, text: `Cajero ${e.who}: BEGIN; SELECT stock, version → stock=${row.stock}, version=${row.version}` });
      continue;
    }
    const rd = reads[e.who];
    if (rd.stock < 1) {
      insufficient++;
      outcome[e.who] = { at: e.at, text: '422', tone: 'warn' };
      log.push({ at: e.at, text: `Cajero ${e.who}: stock insuficiente (leyó ${rd.stock}) → 422 regla de negocio · ROLLBACK`, cls: 'warn' });
      continue;
    }
    if (mode === 'version') {
      if (row.version === rd.version) {
        row.stock -= 1;
        row.version += 1;
        ok++;
        sold++;
        outcome[e.who] = { at: e.at, text: '201', tone: 'ok' };
        log.push({ at: e.at, text: `Cajero ${e.who}: UPDATE … SET stock=${row.stock}, version=${row.version} WHERE version=${rd.version} → 1 fila · COMMIT · 201 Created`, cls: 'ok' });
      } else {
        conflict++;
        outcome[e.who] = { at: e.at, text: '409', tone: 'err' };
        log.push({ at: e.at, text: `Cajero ${e.who}: UPDATE … WHERE version=${rd.version} → 0 filas · ObjectOptimisticLockingFailureException · ROLLBACK · 409 «refresque el stock»`, cls: 'err' });
      }
    } else {
      row.stock = rd.stock - 1;
      row.version += 1;
      ok++;
      sold++;
      outcome[e.who] = { at: e.at, text: '201', tone: 'ok' };
      log.push({ at: e.at, text: `Cajero ${e.who}: UPDATE … SET stock=${row.stock} (sin versión) · COMMIT · 201 — sobrescribe la lectura de otros`, cls: sold > stock0 ? 'err' : 'warn' });
    }
    states.push({ at: e.at, stock: row.stock, version: row.version });
  }

  const total = Math.max(...people.map((p) => p.writeAt)) + 80;
  const lanes: LaneDef[] = people.map((p) => ({
    id: p.id,
    name: `Cajero ${p.id}`,
    sub: 'POST /api/orders',
    segments: [
      { from: 0, to: p.readAt, label: 'HTTP · JWT', color: '#5b6b7f' },
      { from: p.readAt, to: p.writeAt, label: `@Transactional · leyó v${reads[p.id]?.version}`, color: '#1f4e79' },
      { from: p.writeAt, to: total, label: outcome[p.id]?.text === '201' ? 'COMMIT' : 'ROLLBACK', color: outcome[p.id]?.tone === 'ok' ? '#1d6b57' : outcome[p.id]?.tone === 'warn' ? '#9c5a12' : '#a23b3b' },
    ],
    result: outcome[p.id],
  }));
  return { lanes, log, states, total, summary: { ok, conflict, insufficient, finalStock: row.stock, sold } };
}

export default function ConcurrencySim() {
  const { focusInDiagram } = useApp();
  const [stock0, setStock0] = useState(1);
  const [cashiers, setCashiers] = useState(2);
  const [mode, setMode] = useState<Mode>('version');
  const [seed, setSeed] = useState(17);
  const plan = useMemo(() => buildPlan(stock0, cashiers, mode, seed), [stock0, cashiers, mode, seed]);
  const pb = usePlayback(plan.total, 5);

  const current = [...plan.states].reverse().find((s) => s.at <= Math.max(0, pb.t)) ?? plan.states[0];
  const done = pb.t >= plan.total;
  const oversold = plan.summary.sold > stock0;

  const reset = () => pb.reset();

  return (
    <div className="grid" style={{ gridTemplateColumns: 'minmax(0, 1fr) 320px', gap: 16, alignItems: 'start' }}>
      <div className="card">
        <div className="row wrap" style={{ gap: 10, marginBottom: 14 }}>
          <div className="seg">
            <button className={mode === 'version' ? 'on' : ''} onClick={() => { setMode('version'); reset(); }}>Con @Version (implementado)</button>
            <button className={mode === 'none' ? 'on' : ''} onClick={() => { setMode('none'); reset(); }}>Sin control (anti-patrón)</button>
          </div>
          <label className="row small">
            Stock inicial
            <input className="input" type="number" min={1} max={5} value={stock0} style={{ width: 64 }} onChange={(e) => { setStock0(Math.max(1, Math.min(5, +e.target.value || 1))); reset(); }} />
          </label>
          <label className="row small">
            Cajeros
            <input className="input" type="number" min={2} max={6} value={cashiers} style={{ width: 64 }} onChange={(e) => { setCashiers(Math.max(2, Math.min(6, +e.target.value || 2))); reset(); }} />
          </label>
          <div className="spacer" />
          <button className="btn" onClick={() => { setSeed((s) => s * 7 + 13); reset(); }} title="Otro orden de llegada">
            <Shuffle size={14} /> Otro orden
          </button>
          <button className="btn primary" onClick={pb.play} disabled={pb.running}>
            {pb.t >= 0 ? <RotateCcw size={14} /> : <Play size={14} />} {pb.t >= 0 ? 'Repetir' : 'Vender a la vez'}
          </button>
        </div>

        <Lanes lanes={plan.lanes} t={pb.t} total={plan.total} />

        <div style={{ marginTop: 14 }}>
          <div className="side-title">Bitácora SQL / HTTP</div>
          <Log lines={plan.log} t={pb.t} empty="Pulsa «Vender a la vez» para lanzar las ventas en paralelo." />
        </div>
      </div>

      <div className="grid" style={{ gap: 14 }}>
        <div className="dbrow">
          <div className="xs" style={{ color: 'var(--green)', fontWeight: 700 }}>product_variants · id 42 · «Plancha LAF 1.2 mm»</div>
          <div className="row" style={{ marginTop: 10, gap: 22 }}>
            <div>
              <div className="xs muted">stock</div>
              <AnimatePresence mode="popLayout">
                <motion.div
                  key={current.stock}
                  className="big"
                  initial={{ y: -12, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  style={{ color: current.stock < 0 ? 'var(--red)' : undefined }}
                >
                  {current.stock}
                </motion.div>
              </AnimatePresence>
            </div>
            <div>
              <div className="xs muted">version</div>
              <AnimatePresence mode="popLayout">
                <motion.div key={current.version} className="big" initial={{ y: -12, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
                  {current.version}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
          <div className="xs muted" style={{ marginTop: 8 }}>@Version private Long version; (ProductVariant.java)</div>
        </div>

        <div className="card">
          <div className="side-title">Resultado</div>
          {done ? (
            <div className="fade-in" style={{ display: 'grid', gap: 6 }}>
              <div className="row"><span className="status-pill" style={{ background: 'var(--green)', color: '#fff' }}>201</span> {plan.summary.ok} venta(s) confirmadas</div>
              <div className="row"><span className="status-pill" style={{ background: 'var(--red)', color: '#fff' }}>409</span> {plan.summary.conflict} conflicto(s) revertidos</div>
              <div className="row"><span className="status-pill" style={{ background: 'var(--amber)', color: '#fff' }}>422</span> {plan.summary.insufficient} sin stock</div>
              <div className="divider" />
              <div>
                Unidades vendidas: <b>{plan.summary.sold}</b> de <b>{stock0}</b> disponibles · stock final <b>{plan.summary.finalStock}</b>
              </div>
              {mode === 'version' ? (
                <div className="badge b-ok" style={{ whiteSpace: 'normal', textTransform: 'none', letterSpacing: 0, fontSize: 12, padding: '6px 8px' }}>
                  Nunca se vende más de lo que hay: el stock no queda negativo.
                </div>
              ) : oversold ? (
                <div className="badge b-err" style={{ whiteSpace: 'normal', textTransform: 'none', letterSpacing: 0, fontSize: 12, padding: '6px 8px' }}>
                  Sobreventa: se cobraron {plan.summary.sold} unidades con solo {stock0} en almacén (actualización perdida).
                </div>
              ) : (
                <div className="badge b-warn" style={{ whiteSpace: 'normal', textTransform: 'none', letterSpacing: 0, fontSize: 12, padding: '6px 8px' }}>
                  Esta vez no hubo solape; prueba «Otro orden».
                </div>
              )}
            </div>
          ) : (
            <div className="small muted">
              Cada transacción lee la versión de la fila y escribe con <code>WHERE version = ?</code>. La primera en confirmar gana; las demás se
              revierten y reciben <b>409</b>.
            </div>
          )}
        </div>
        <button className="btn" onClick={() => focusInDiagram(['CA1', 'CA2', 'STOCK', 'RESULT', 'C_VEN', 'S_VEN', 'S_INV', 'R_INV', 'T2', 'GEH'], 'Flujo 2 · Venta concurrente')}>
          <Eye size={14} /> Ver en el diagrama
        </button>
      </div>
    </div>
  );
}
