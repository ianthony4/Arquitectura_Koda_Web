import { useState } from 'react';
import { GitMerge, Hash, Send, Gauge } from 'lucide-react';
import ConcurrencySim from './sims/ConcurrencySim';
import DocumentSim from './sims/DocumentSim';
import FiscalSim from './sims/FiscalSim';
import LoadSim from './sims/LoadSim';

type Sim = 'concurrencia' | 'documento' | 'fiscal' | 'carga';

const SIMS: { id: Sim; label: string; icon: JSX.Element; req: string; title: string; text: string }[] = [
  {
    id: 'fiscal', label: 'Contingencia SUNAT', icon: <Send size={14} />, req: 'RNF-002 · RNF-004 · RNF-010',
    title: 'Vender aunque SUNAT esté caído',
    text: 'El comprobante y su pendiente se guardan en la misma transacción y el PDF sale de inmediato. Un proceso por sede envía los pendientes y reintenta con espera exponencial. Los parámetros salen de application.yaml.',
  },
  {
    id: 'concurrencia', label: 'Ventas simultáneas', icon: <GitMerge size={14} />, req: 'RNF-013 · ESP-002-1',
    title: 'Dos cajeros, la última plancha',
    text: 'OrderService.createOrder es @Transactional y ProductVariant lleva @Version. Compara el diseño implementado con el anti-patrón sin control de concurrencia.',
  },
  {
    id: 'documento', label: 'Doble documento', icon: <Hash size={14} />, req: 'RNF-013 · RD-06 · RD-07',
    title: 'Una venta, un documento · correlativo sin duplicados',
    text: 'assignSaleDocument bloquea la venta (findByIdForUpdate) y DocumentNumberingService bloquea la serie. UNIQUE(tipo, serie, numero) es la última barrera.',
  },
  {
    id: 'carga', label: 'Carga concurrente', icon: <Gauge size={14} />, req: 'RNF-013 · pendiente',
    title: 'Meta: ≥ 15 usuarios simultáneos por sede',
    text: 'Modelo de capacidad ilustrativo (no es una medición). La prueba de carga real sigue pendiente, tal como indica el diagrama.',
  },
];

export default function SimulatorsView() {
  const [sim, setSim] = useState<Sim>('fiscal');
  const meta = SIMS.find((s) => s.id === sim)!;
  return (
    <div className="page">
      <div className="page-inner" style={{ maxWidth: 1440 }}>
        <div className="section-head">
          <div>
            <div className="eyebrow">03 · Escenarios críticos</div>
            <h1 className="h1">{meta.title}</h1>
            <p className="lead">{meta.text}</p>
          </div>
          <span className="chip">{meta.req}</span>
        </div>
        <div className="seg" style={{ marginBottom: 16, flexWrap: 'wrap' }}>
          {SIMS.map((s) => (
            <button key={s.id} className={sim === s.id ? 'on' : ''} onClick={() => setSim(s.id)}>
              <span className="row" style={{ gap: 6 }}>{s.icon} {s.label}</span>
            </button>
          ))}
        </div>
        <div className="fade-in" key={sim}>
          {sim === 'concurrencia' && <ConcurrencySim />}
          {sim === 'documento' && <DocumentSim />}
          {sim === 'fiscal' && <FiscalSim />}
          {sim === 'carga' && <LoadSim />}
        </div>
      </div>
    </div>
  );
}
