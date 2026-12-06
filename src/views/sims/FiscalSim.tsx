import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FileText, Power, RotateCcw, Zap, Eye, Ban, FastForward, ShieldAlert } from 'lucide-react';
import { useApp } from '../../lib/store';
import { sunatNumber } from '../../lib/codeIndex';

type Tipo = 'FACTURA' | 'BOLETA';
type SunatStatus = 'PENDIENTE' | 'ACEPTADO' | 'RECHAZADO';

interface Voucher { id: number; tipo: Tipo; doc: string; total: number; status: SunatStatus; at: number }
interface Dispatch { voucherId: number; attempts: number; nextAt: number; lastError?: string; done: boolean }
interface Note { doc: string; total: number; at: number }
interface Line { t: number; cls: string; msg: string }

const pad = (n: number) => String(n).padStart(8, '0');
const clock = (s: number) => {
  const m = Math.floor(s / 60);
  const ss = Math.floor(s % 60);
  return `${String(m).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
};
const human = (s: number) => (s >= 60 ? `${Math.round(s / 60)} min` : `${Math.round(s)} s`);

export default function FiscalSim() {
  const { code, focusInDiagram } = useApp();
  const interval = sunatNumber(code, 'dispatch-interval-ms', 15000) / 1000;
  const base = sunatNumber(code, 'retry.base-seconds', 30);
  const max = sunatNumber(code, 'retry.max-seconds', 1800);
  const batch = sunatNumber(code, 'retry.batch-size', 20);

  const [now, setNow] = useState(0);
  const [speed, setSpeed] = useState(10);
  const [paused, setPaused] = useState(false);
  const [sunatUp, setSunatUp] = useState(false);
  const [rejectNext, setRejectNext] = useState(false);
  const [vouchers, setVouchers] = useState<Voucher[]>([]);
  const [queue, setQueue] = useState<Dispatch[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [log, setLog] = useState<Line[]>([]);
  const [nextTick, setNextTick] = useState(interval);
  const [pdf, setPdf] = useState<string | null>(null);
  const counters = useRef({ F: 0, B: 0, NV: 0, id: 0 });
  const state = useRef({ now, sunatUp, rejectNext, queue, vouchers });
  state.current = { now, sunatUp, rejectNext, queue, vouchers };
  const logRef = useRef<HTMLDivElement>(null);

  const push = (cls: string, msg: string, t = state.current.now) => setLog((l) => [...l.slice(-199), { t, cls, msg }]);

  const backoff = (n: number) => Math.min(base * 2 ** (n - 1), max);

  const runDispatch = (manual = false) => {
    const { now: t, sunatUp: up, queue: q, vouchers: vs } = state.current;
    const due = q.filter((d) => !d.done && d.nextAt <= t).slice(0, batch);
    if (!due.length) {
      if (manual) push('muted', 'processDue(): sin pendientes vencidos');
      return;
    }
    push('pur', `${manual ? 'POST /api/fiscal-dispatch/run' : '@Scheduled'} processDue() → ${due.length} pendiente(s) · FOR UPDATE`);
    let reject = state.current.rejectNext;
    const updatesV: Record<number, SunatStatus> = {};
    const newQ = q.map((d) => {
      if (!due.includes(d)) return d;
      const v = vs.find((x) => x.id === d.voucherId)!;
      if (up) {
        if (reject) {
          reject = false;
          updatesV[v.id] = 'RECHAZADO';
          push('err', `SunatGateway.send(${v.doc}) → CDR RECHAZADO (observación de validación)`);
        } else {
          updatesV[v.id] = 'ACEPTADO';
          push('ok', `SunatGateway.send(${v.doc}) → CDR ACEPTADO`);
        }
        return { ...d, attempts: d.attempts + 1, done: true, lastError: undefined };
      }
      const n = d.attempts + 1;
      const delay = backoff(n);
      push('err', `SunatGateway.send(${v.doc}) → SunatUnavailableException · intento ${n} · reintento en ${human(delay)}`);
      return { ...d, attempts: n, nextAt: t + delay, lastError: 'SUNAT no disponible' };
    });
    if (reject !== state.current.rejectNext) setRejectNext(reject);
    setQueue(newQ);
    if (Object.keys(updatesV).length) setVouchers((arr) => arr.map((v) => (updatesV[v.id] ? { ...v, status: updatesV[v.id] } : v)));
  };

  // Reloj simulado
  useEffect(() => {
    if (paused) return;
    const id = setInterval(() => setNow((t) => t + 0.1 * speed), 100);
    return () => clearInterval(id);
  }, [paused, speed]);

  // Scheduler
  useEffect(() => {
    if (now >= nextTick) {
      setNextTick((n) => n + interval * Math.max(1, Math.ceil((now - n) / interval + 0.0001)));
      runDispatch();
    }
  }, [now]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [log.length]);

  const emit = (tipo: Tipo) => {
    const c = counters.current;
    const serie = tipo === 'FACTURA' ? 'F001' : 'B001';
    const num = tipo === 'FACTURA' ? ++c.F : ++c.B;
    const id = ++c.id;
    const total = Math.round((80 + Math.random() * 1400) * 100) / 100;
    const doc = `${serie}-${pad(num)}`;
    setVouchers((v) => [...v, { id, tipo, doc, total, status: 'PENDIENTE', at: now }]);
    setQueue((q) => [...q, { voucherId: id, attempts: 0, nextAt: now, done: false }]);
    push('info', `POST /api/vouchers → ${tipo} ${doc} · S/ ${total.toFixed(2)} (IGV 18 % incl.) · comprobante + pendiente en UNA transacción · 201`);
    setPdf(doc);
    setTimeout(() => setPdf((p) => (p === doc ? null : p)), 2200);
  };

  const emitNote = () => {
    const c = counters.current;
    const doc = `NV01-${pad(++c.NV)}`;
    const total = Math.round((40 + Math.random() * 600) * 100) / 100;
    setNotes((n) => [...n, { doc, total, at: now }]);
    push('warn', `POST /api/sale-notes → ${doc} · S/ ${total.toFixed(2)} · control interno (tb_notas_venta) · no entra a la cola`);
    setPdf(doc);
    setTimeout(() => setPdf((p) => (p === doc ? null : p)), 2200);
  };

  const forceNote = () => {
    const last = notes[notes.length - 1];
    push('err', `new FiscalDocument(NOTA_VENTA${last ? ' ' + last.doc : ''}) → IllegalArgumentException: una nota de venta no es documento fiscal (RNF-010)`);
    push('muted', 'Además, ArchitectureRulesTest impide que salenote importe algo de voucher.');
  };

  const reset = () => {
    counters.current = { F: 0, B: 0, NV: 0, id: 0 };
    setVouchers([]); setQueue([]); setNotes([]); setLog([]); setNow(0); setNextTick(interval); setSunatUp(false); setRejectNext(false);
  };

  const pending = queue.filter((q) => !q.done);
  const maxAttempt = pending.reduce((m, q) => Math.max(m, q.attempts), 0);
  const tickPct = Math.max(0, Math.min(1, 1 - (nextTick - now) / interval));
  const bars = useMemo(() => Array.from({ length: 9 }, (_, i) => backoff(i + 1)), [base, max]); // eslint-disable-line react-hooks/exhaustive-deps
  const stat = (s: SunatStatus) => vouchers.filter((v) => v.status === s).length;

  return (
    <div className="grid" style={{ gap: 16 }}>
      {/* Controles */}
      <div className="card row wrap" style={{ gap: 18 }}>
        <div className="row" style={{ gap: 12 }}>
          <motion.div
            className="sunat-orb"
            animate={{ background: sunatUp ? '#1d6b57' : '#a23b3b', scale: [1, 1.04, 1] }}
            transition={{ scale: { repeat: Infinity, duration: 2 } }}
          >
            SUNAT<br />{sunatUp ? 'arriba' : 'caído'}
          </motion.div>
          <div>
            <div className="h3">SimulatedSunatGateway</div>
            <div className="xs muted mono">app.sunat.mode = {code.config?.sunat?.mode?.value ?? 'simulated'}</div>
            <div className="row" style={{ marginTop: 8, gap: 6 }}>
              <button className={`btn sm ${sunatUp ? '' : 'on'}`} onClick={() => { setSunatUp((u) => !u); push(sunatUp ? 'err' : 'ok', sunatUp ? 'SunatSimulator.setAvailable(false) — SUNAT cae' : 'SunatSimulator.setAvailable(true) — SUNAT vuelve'); }}>
                <Power size={13} /> {sunatUp ? 'Tumbar SUNAT' : 'Levantar SUNAT'}
              </button>
              <button className={`btn sm ${rejectNext ? 'on' : ''}`} onClick={() => setRejectNext((r) => !r)} title="El siguiente envío exitoso devolverá RECHAZADO">
                <Ban size={13} /> Rechazar el próximo
              </button>
            </div>
          </div>
        </div>

        <div style={{ width: 1, alignSelf: 'stretch', background: 'var(--border)' }} />

        <div>
          <div className="h3">Emitir desde caja</div>
          <div className="row wrap" style={{ gap: 6, marginTop: 6 }}>
            <button className="btn sm primary" onClick={() => emit('FACTURA')}><FileText size={13} /> FACTURA</button>
            <button className="btn sm primary" onClick={() => emit('BOLETA')}><FileText size={13} /> BOLETA</button>
            <button className="btn sm" onClick={emitNote}><FileText size={13} /> NOTA DE VENTA</button>
            <button className="btn sm danger" onClick={forceNote} title="Intentar enviar una nota de venta a SUNAT"><ShieldAlert size={13} /> Forzar nota → SUNAT</button>
          </div>
        </div>

        <div style={{ width: 1, alignSelf: 'stretch', background: 'var(--border)' }} />

        <div>
          <div className="h3">Reloj simulado <span className="mono">{clock(now)}</span></div>
          <div className="row" style={{ gap: 6, marginTop: 6 }}>
            <div className="seg">
              {[1, 10, 60].map((s) => (
                <button key={s} className={speed === s ? 'on' : ''} onClick={() => setSpeed(s)}>×{s}</button>
              ))}
            </div>
            <button className="btn sm" onClick={() => setPaused((p) => !p)}>{paused ? 'Reanudar' : 'Pausa'}</button>
            <button className="btn sm" onClick={() => runDispatch(true)} title="POST /api/fiscal-dispatch/run"><Zap size={13} /> Ejecutar cola</button>
            <button className="btn sm" onClick={() => setNow((t) => t + 300)} title="Adelantar 5 minutos"><FastForward size={13} /> +5 min</button>
            <button className="btn sm ghost" onClick={reset}><RotateCcw size={13} /> Reiniciar</button>
          </div>
        </div>

        <div className="row" style={{ gap: 10, marginLeft: 'auto' }}>
          <svg width="54" height="54" viewBox="0 0 54 54">
            <circle cx="27" cy="27" r="22" fill="none" stroke="var(--border)" strokeWidth="5" />
            <circle
              cx="27" cy="27" r="22" fill="none" stroke="var(--purple)" strokeWidth="5" strokeLinecap="round"
              strokeDasharray={`${tickPct * 138.2} 138.2`} transform="rotate(-90 27 27)"
            />
            <text x="27" y="31" textAnchor="middle" fontSize="11" fill="var(--text)" fontFamily="var(--mono)">{Math.max(0, Math.ceil(nextTick - now))}s</text>
          </svg>
          <div className="xs muted" style={{ maxWidth: 140 }}>
            FiscalDispatchScheduler cada <b>{interval} s</b> (dispatch-interval-ms) · lote {batch}
          </div>
        </div>
      </div>

      <div className="grid" style={{ gridTemplateColumns: 'minmax(0,1.3fr) minmax(0,1fr)', gap: 16, alignItems: 'start' }}>
        <div className="grid" style={{ gap: 16 }}>
          <div className="card" style={{ position: 'relative' }}>
            <div className="row" style={{ marginBottom: 8 }}>
              <div className="h3" style={{ margin: 0 }}>tb_comprobantes</div>
              <span className="chip">registros FISCALES</span>
              <div className="spacer" />
              <span className="badge b-warn">{stat('PENDIENTE')} pendiente</span>
              <span className="badge b-ok">{stat('ACEPTADO')} aceptado</span>
              <span className="badge b-err">{stat('RECHAZADO')} rechazado</span>
            </div>
            <div className="table-wrap" style={{ maxHeight: 220 }}>
              <table className="table">
                <thead><tr><th>Documento</th><th>Tipo</th><th>Total</th><th>Estado SUNAT</th><th>Emitido</th></tr></thead>
                <tbody>
                  {vouchers.length === 0 && <tr><td colSpan={5} className="muted">Tumba SUNAT y emite una factura: se registra igual.</td></tr>}
                  <AnimatePresence initial={false}>
                    {[...vouchers].reverse().map((v) => (
                      <motion.tr key={v.id} initial={{ opacity: 0, backgroundColor: 'rgba(91,58,140,.18)' }} animate={{ opacity: 1, backgroundColor: 'rgba(0,0,0,0)' }} transition={{ duration: 1.2 }}>
                        <td className="mono">{v.doc}</td>
                        <td>{v.tipo}</td>
                        <td className="mono">S/ {v.total.toFixed(2)}</td>
                        <td>
                          <motion.span key={v.status} initial={{ scale: 0.6 }} animate={{ scale: 1 }} className={`badge ${v.status === 'ACEPTADO' ? 'b-ok' : v.status === 'RECHAZADO' ? 'b-err' : 'b-warn'}`}>
                            {v.status}
                          </motion.span>
                        </td>
                        <td className="mono xs">{clock(v.at)}</td>
                      </motion.tr>
                    ))}
                  </AnimatePresence>
                </tbody>
              </table>
            </div>
            <AnimatePresence>
              {pdf && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -10 }}
                  style={{ position: 'absolute', right: 16, top: -14, background: 'var(--surface)', border: '1.5px solid var(--green)', borderRadius: 10, padding: '6px 10px', boxShadow: 'var(--shadow-lg)' }}
                  className="small"
                >
                  📄 PDF A4 de <b className="mono">{pdf}</b> generado al instante (RNF-004)
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="card">
            <div className="row" style={{ marginBottom: 8 }}>
              <div className="h3" style={{ margin: 0 }}>tb_cola_envio_comprobantes</div>
              <span className="chip">pendientes fiscales</span>
            </div>
            <div className="table-wrap" style={{ maxHeight: 200 }}>
              <table className="table">
                <thead><tr><th>Comprobante</th><th>Intentos</th><th>Próximo intento</th><th>Último error</th></tr></thead>
                <tbody>
                  {queue.length === 0 && <tr><td colSpan={4} className="muted">Cola vacía.</td></tr>}
                  {[...queue].reverse().map((d) => {
                    const v = vouchers.find((x) => x.id === d.voucherId)!;
                    return (
                      <tr key={d.voucherId} style={{ opacity: d.done ? 0.5 : 1 }}>
                        <td className="mono">{v?.doc}</td>
                        <td className="mono">{d.attempts}</td>
                        <td className="mono xs">{d.done ? '— enviado' : d.nextAt <= now ? 'vencido · siguiente ciclo' : `${clock(d.nextAt)} (en ${human(d.nextAt - now)})`}</td>
                        <td className="xs">{d.done ? <span className="badge b-ok">resuelto</span> : d.lastError ?? '—'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card">
            <div className="row" style={{ marginBottom: 8 }}>
              <div className="h3" style={{ margin: 0 }}>tb_notas_venta</div>
              <span className="chip">CONTROL INTERNO · nunca se envía</span>
            </div>
            {notes.length === 0 ? (
              <div className="small muted">Sin notas de venta.</div>
            ) : (
              <div className="row wrap" style={{ gap: 6 }}>
                {notes.map((n) => (
                  <span key={n.doc} className="chip mono">{n.doc} · S/ {n.total.toFixed(2)}</span>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="grid" style={{ gap: 16 }}>
          <div className="card">
            <div className="h3">Espera exponencial</div>
            <div className="xs muted">delay = min({base} s · 2ⁿ⁻¹, {max} s) · retry.base-seconds / retry.max-seconds</div>
            <div className="bar-chart" style={{ marginTop: 10 }}>
              {bars.map((b, i) => (
                <div key={i} className={`bar ${i + 1 === maxAttempt ? 'cur' : ''}`} style={{ height: `${Math.max(6, (b / max) * 100)}%` }} title={`intento ${i + 1}: ${human(b)}`}>
                  <span>{human(b)}</span>
                </div>
              ))}
            </div>
            <div className="row xs muted" style={{ justifyContent: 'space-between', marginTop: 4 }}>
              {bars.map((_, i) => <span key={i} style={{ flex: 1, textAlign: 'center' }}>{i + 1}</span>)}
            </div>
            <div className="xs muted" style={{ marginTop: 4 }}>Intento n · FiscalDispatchBackoffTest verifica 30 → 60 → 120 … tope {human(max)}.</div>
          </div>

          <div className="card">
            <div className="row">
              <div className="h3" style={{ margin: 0 }}>Bitácora del backend</div>
              <div className="spacer" />
              <button className="btn sm" onClick={() => focusInDiagram(['C_VOU', 'S_VOU', 'S_DSP', 'SCH', 'P_SUNAT', 'A_SUNAT', 'SUNAT', 'R_VOU', 'T3', 'CONT', 'PDF'], 'Contingencia fiscal · flujos 4 y 5')}>
                <Eye size={13} /> Diagrama
              </button>
            </div>
            <div className="log" ref={logRef} style={{ height: 380, marginTop: 8 }}>
              {log.length === 0 && <div className="muted">Guion sugerido: con SUNAT caído emite una FACTURA y una BOLETA, observa los reintentos crecer, luego levanta SUNAT y mira cómo pasan a ACEPTADO solas.</div>}
              {log.map((l, i) => (
                <div key={i}>
                  <span className="t">{clock(l.t)}</span>
                  <span className={l.cls === 'muted' ? 'muted' : l.cls}>{l.msg}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
