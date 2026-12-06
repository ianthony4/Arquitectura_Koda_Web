import staticIndex from '../data/code-index.json';

export interface CodeEndpoint {
  controller: string;
  module: string;
  method: string;
  path: string;
  authority: string;
  summary: string;
  handler: string;
}
export interface CodeClass { name: string; module: string; kind: string; path: string; loc: number }
export interface CodeTable { table: string; entity: string; module: string; versioned: boolean }
export interface CodeRule { id: string; title: string; detail: string; requirement: string; checked: number; violations: string[]; passed: boolean }
export interface CodeModule { name: string; files: number; loc: number; kinds: Record<string, number> }
export interface ComposeService { name: string; image: string; ports: string[]; expose?: string[]; networks: string[]; env: Record<string, string>; command?: string }
export interface ConfigValue { env?: string; value: string }

export interface CodeIndex {
  ok: boolean;
  error?: string;
  generatedAt: string;
  scanMs: number;
  kodaRoot: string;
  stats: {
    javaFiles: number; loc: number; modules: number; endpoints: number; tables: number;
    controllers: number; services: number; repositories: number; pages: number; tests: number;
  };
  stack: { backend: { springBoot?: string; java?: string }; frontend: Record<string, string> };
  modules: CodeModule[];
  classes: CodeClass[];
  endpoints: CodeEndpoint[];
  tables: CodeTable[];
  deps: Record<string, Record<string, number>>;
  rules: CodeRule[];
  config: { sunat: Record<string, ConfigValue>; branch: Record<string, ConfigValue> };
  pages: { route: string; group: string; file: string }[];
  compose: ComposeService[];
  tests: { name: string; path: string; cases: string[] }[];
}

export const STATIC_INDEX = staticIndex as unknown as CodeIndex;

export async function fetchLiveIndex(): Promise<CodeIndex | null> {
  try {
    const res = await fetch('/__code-index', { cache: 'no-store' });
    if (!res.ok) return null;
    const ct = res.headers.get('content-type') || '';
    if (!ct.includes('json')) return null;
    const data = (await res.json()) as CodeIndex;
    return data.ok ? data : null;
  } catch {
    return null;
  }
}

export function sunatNumber(index: CodeIndex, key: string, fallback: number): number {
  const v = index.config?.sunat?.[key]?.value;
  const n = v ? Number(v) : NaN;
  return Number.isFinite(n) ? n : fallback;
}

export const METHOD_COLORS: Record<string, string> = {
  GET: '#1D6B57',
  POST: '#1F4E79',
  PUT: '#9C5A12',
  PATCH: '#7A5C00',
  DELETE: '#A23B3B',
};
