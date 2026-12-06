import {
  Boxes, Building2, Cloud, Cog, Database, GitMerge, HardDriveDownload, Layers, LayoutDashboard,
  Monitor, Plug, PlugZap, Route, Send, ShieldCheck, Sparkles, Timer, User, Zap,
} from 'lucide-react';
import type { Kind } from '../data/architecture';

const MAP: Record<Kind, typeof User> = {
  actor: User,
  node: Monitor,
  proxy: ShieldCheck,
  web: LayoutDashboard,
  transversal: Layers,
  controller: Route,
  service: Cog,
  scheduler: Timer,
  port: Plug,
  adapter: PlugZap,
  repository: Boxes,
  table: Database,
  cache: Zap,
  backup: HardDriveDownload,
  cloud: Cloud,
  instance: Building2,
  concurrency: GitMerge,
  integration: Send,
  future: Sparkles,
};

export const KIND_LABEL: Record<Kind, string> = {
  actor: 'Actor',
  node: 'Nodo',
  proxy: 'Proxy',
  web: 'Web',
  transversal: 'Transversal',
  controller: 'RestController',
  service: 'Service',
  scheduler: 'Scheduler',
  port: 'Puerto',
  adapter: 'Adaptador',
  repository: 'Repository',
  table: 'Tablas',
  cache: 'Caché',
  backup: 'Respaldo',
  cloud: 'Externo',
  instance: 'Instancia',
  concurrency: 'Concurrencia',
  integration: 'Integración',
  future: 'Futuro',
};

export default function KindIcon({ kind, size = 13 }: { kind: Kind; size?: number }) {
  const I = MAP[kind] ?? Database;
  return <I size={size} strokeWidth={2} />;
}
