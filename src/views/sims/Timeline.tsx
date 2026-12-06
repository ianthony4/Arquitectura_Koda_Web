import { useCallback, useEffect, useRef, useState } from 'react';

export interface Segment {
  from: number;
  to: number;
  label: string;
  color: string;
}
export interface LaneDef {
  id: string;
  name: string;
  sub?: string;
  segments: Segment[];
  result?: { at: number; text: string; tone: 'ok' | 'err' | 'warn' };
}
export interface LogLine {
  at: number;
  text: string;
  cls?: 'ok' | 'err' | 'warn' | 'info' | 'pur';
}

/** Reproduce una línea de tiempo simulada (ms) a velocidad reducida. */
export function usePlayback(total: number, slow = 4) {
  const [t, setT] = useState(-1);
  const [running, setRunning] = useState(false);
  const raf = useRef<number>();
  const start = useRef(0);

  const play = useCallback(() => {
    cancelAnimationFrame(raf.current!);
    start.current = performance.now();
    setRunning(true);
    setT(0);
    const loop = (now: number) => {
      const el = (now - start.current) / slow;
      if (el >= total) {
        setT(total);
        setRunning(false);
        return;
      }
      setT(el);
      raf.current = requestAnimationFrame(loop);
    };
    raf.current = requestAnimationFrame(loop);
  }, [total, slow]);

  useEffect(() => () => cancelAnimationFrame(raf.current!), []);
  const reset = () => {
    cancelAnimationFrame(raf.current!);
    setRunning(false);
    setT(-1);
  };
  return { t, running, play, reset };
}

const TONE: Record<string, string> = { ok: 'var(--green)', err: 'var(--red)', warn: 'var(--amber)' };

export function Lanes({ lanes, t, total }: { lanes: LaneDef[]; t: number; total: number }) {
  const pct = (v: number) => `${(v / total) * 100}%`;
  return (
    <div>
      {lanes.map((l) => {
        const res = l.result && t >= l.result.at ? l.result : null;
        return (
          <div key={l.id} className="sim-lane">
            <div>
              <div style={{ fontWeight: 600 }}>{l.name}</div>
              {l.sub && <div className="xs muted mono">{l.sub}</div>}
            </div>
            <div className="track">
              {l.segments.map((s, i) => {
                if (t < s.from) return null;
                const end = Math.min(t, s.to);
                return (
                  <div
                    key={i}
                    className="seg-b"
                    style={{ left: pct(s.from), width: pct(Math.max(0, end - s.from)), background: s.color, opacity: t >= s.to ? 0.92 : 1 }}
                    title={s.label}
                  >
                    {end - s.from > total * 0.12 ? s.label : ''}
                  </div>
                );
              })}
              {t >= 0 && t < total && <div style={{ position: 'absolute', top: 0, bottom: 0, left: pct(t), width: 2, background: 'var(--text)' }} />}
            </div>
            <div>
              {res ? (
                <div className="status-pill fade-in" style={{ background: TONE[res.tone], color: '#fff' }}>{res.text}</div>
              ) : (
                <div className="status-pill" style={{ background: 'var(--surface-3)', color: 'var(--muted)' }}>{t >= 0 ? '…' : '—'}</div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function Log({ lines, t, empty }: { lines: LogLine[]; t: number; empty: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const shown = lines.filter((l) => l.at <= t);
  useEffect(() => {
    if (ref.current) ref.current.scrollTop = ref.current.scrollHeight;
  }, [shown.length]);
  return (
    <div className="log" ref={ref}>
      {shown.length === 0 && <div className="muted">{empty}</div>}
      {shown.map((l, i) => (
        <div key={i} className="fade-in">
          <span className="t">{String(Math.round(l.at)).padStart(4, ' ')} ms</span>
          <span className={l.cls}>{l.text}</span>
        </div>
      ))}
    </div>
  );
}
