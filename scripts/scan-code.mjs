// ─────────────────────────────────────────────────────────────────────────────
//  Escáner de código · Arquitectura_Koda_Web
//  Lee ../KODA-main (store-backend + store-frontend + docker-compose.sedes.yml)
//  y genera src/data/code-index.json con:
//    · módulos y clases por tipo (controller/service/repository/model/…)
//    · endpoints REST reales (método, ruta, permiso, resumen)
//    · entidades JPA → tablas
//    · grafo de dependencias entre módulos (a partir de los import)
//    · resultado de las reglas de ArchitectureRulesTest (recalculadas aquí)
//    · configuración SUNAT de application.yaml
//    · rutas del frontend Next.js y servicios de docker-compose.sedes.yml
//  Se usa en `npm run dev` (predev), `npm run sync` y desde el plugin de Vite
//  (endpoint /__code-index) para resincronizar en vivo desde el navegador.
// ─────────────────────────────────────────────────────────────────────────────
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PROJECT = path.resolve(HERE, '..');
export const DEFAULT_KODA = process.env.KODA_ROOT
  ? path.resolve(process.env.KODA_ROOT)
  : path.resolve(PROJECT, '..', 'KODA-main');
const OUT = path.join(PROJECT, 'src', 'data', 'code-index.json');

const PKG = 'com/yisus/store_backend';
const IMPORT_PREFIX = 'com.yisus.store_backend.';

function walk(dir, filter = () => true, acc = []) {
  if (!fs.existsSync(dir)) return acc;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name.startsWith('.')) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, filter, acc);
    else if (filter(full)) acc.push(full);
  }
  return acc;
}

const read = (f) => fs.readFileSync(f, 'utf8');
const firstString = (s) => {
  const m = s.match(/"([^"]*)"/);
  return m ? m[1] : '';
};

function kindOf(rel) {
  const parts = rel.split('/');
  const dirs = parts.slice(1, -1);
  const name = parts[parts.length - 1].replace('.java', '');
  if (dirs.includes('controller')) return 'controller';
  if (dirs.includes('repository')) return 'repository';
  if (dirs.includes('integration')) return 'integration';
  if (dirs.includes('scheduler')) return 'scheduler';
  if (dirs.includes('service')) return name.endsWith('Impl') ? 'serviceImpl' : 'service';
  if (dirs.includes('model') || dirs.includes('entity')) return 'model';
  if (dirs.includes('dto')) return 'dto';
  if (dirs.includes('exception')) return 'exception';
  if (dirs.includes('mapper')) return 'mapper';
  if (dirs.includes('security') || dirs.includes('filter')) return 'security';
  if (dirs.includes('config') || parts[0] === 'config') return 'config';
  return 'other';
}

function parseEndpoints(src, className, module) {
  const lines = src.split('\n');
  let base = '';
  const classIdx = lines.findIndex((l) => /\bclass\s+\w+/.test(l));
  for (let i = 0; i < classIdx; i++) {
    if (/@RequestMapping\s*\(/.test(lines[i])) base = firstString(lines[i]);
  }
  const out = [];
  let pending = null;
  for (let i = classIdx + 1; i < lines.length; i++) {
    const l = lines[i].trim();
    const m = l.match(/^@(Get|Post|Put|Patch|Delete)Mapping\b(.*)$/);
    if (m) {
      pending = { method: m[1].toUpperCase(), sub: m[2] ? firstString(m[2]) : '', authority: '', summary: '' };
      continue;
    }
    if (!pending) continue;
    if (l.startsWith('@PreAuthorize')) {
      const a = l.match(/'([^']+)'/g);
      pending.authority = a ? a.map((x) => x.replace(/'/g, '')).join(' | ') : firstString(l);
    } else if (l.startsWith('@Operation')) {
      const s = l.match(/summary\s*=\s*"([^"]*)"/);
      if (s) pending.summary = s[1];
    } else if (/^public\s/.test(l)) {
      const nm = l.match(/\s(\w+)\s*\(/);
      out.push({
        controller: className,
        module,
        method: pending.method,
        path: ('/api' + (base || '') + (pending.sub || '')).replace(/\/+/g, '/').replace(/(.)\/$/, '$1'),
        authority: pending.authority,
        summary: pending.summary,
        handler: nm ? nm[1] : '',
      });
      pending = null;
    }
  }
  return out;
}

function parseYamlBlock(text, key) {
  const lines = text.split('\n');
  const start = lines.findIndex((l) => l.startsWith(key + ':'));
  if (start < 0) return {};
  const res = {};
  const stack = [];
  for (let i = start + 1; i < lines.length; i++) {
    const raw = lines[i];
    if (/^\S/.test(raw)) break;
    if (!raw.trim() || raw.trim().startsWith('#')) continue;
    const indent = raw.match(/^\s*/)[0].length;
    const m = raw.trim().match(/^([\w.-]+):\s*(.*)$/);
    if (!m) continue;
    while (stack.length && stack[stack.length - 1].indent >= indent) stack.pop();
    const fullKey = [...stack.map((s) => s.key), m[1]].join('.');
    if (m[2] === '') stack.push({ key: m[1], indent });
    else {
      const v = m[2].replace(/#.*$/, '').trim();
      const env = v.match(/^\$\{(\w+):?([^}]*)\}$/);
      res[fullKey] = env ? { env: env[1], value: env[2] } : { value: v };
    }
  }
  return res;
}

function parseCompose(text) {
  const services = [];
  const lines = text.split('\n');
  let inServices = false;
  let cur = null;
  for (const raw of lines) {
    if (/^services:/.test(raw)) { inServices = true; continue; }
    if (inServices && /^\S/.test(raw) && !raw.startsWith('#')) { inServices = false; }
    if (!inServices) continue;
    const svc = raw.match(/^  ([\w-]+):\s*$/);
    if (svc) { cur = { name: svc[1], image: '', ports: [], networks: [], env: {} }; services.push(cur); continue; }
    if (!cur) continue;
    const t = raw.trim();
    let m;
    if (/^    networks:\s*$/.test(raw)) { cur._netBlock = true; continue; }
    if (cur._netBlock) {
      if ((m = raw.match(/^      ([\w-]+):/))) { cur.networks.push(m[1]); continue; }
      if (/^    \S/.test(raw)) cur._netBlock = false; else continue;
    }
    if ((m = t.match(/^image:\s*(.+)$/))) cur.image = m[1];
    else if ((m = t.match(/^build:\s*(.+)$/))) cur.image = 'build ' + m[1];
    else if ((m = t.match(/^context:\s*(.+)$/)) && !cur.image) cur.image = 'build ' + m[1];
    else if ((m = t.match(/^ports:\s*\[(.+)\]/))) cur.ports = m[1].split(',').map((s) => s.replace(/["\s]/g, ''));
    else if ((m = t.match(/^expose:\s*\[(.+)\]/))) cur.expose = m[1].split(',').map((s) => s.replace(/["\s]/g, ''));
    else if ((m = t.match(/^networks:\s*\[(.+)\]/))) cur.networks = m[1].split(',').map((s) => s.trim());
    else if ((m = t.match(/^(APP_BRANCH_\w+|CORS_ALLOWED_ORIGINS|SUNAT_MODE):\s*(.+)$/))) cur.env[m[1]] = m[2];
    else if ((m = t.match(/^command:\s*(.+)$/))) cur.command = m[1];
  }
  services.forEach((s) => delete s._netBlock);
  return services;
}

export function scan(kodaRoot = DEFAULT_KODA) {
  const started = Date.now();
  const backendSrc = path.join(kodaRoot, 'store-backend', 'src', 'main', 'java', PKG);
  const testSrc = path.join(kodaRoot, 'store-backend', 'src', 'test', 'java', PKG);
  if (!fs.existsSync(backendSrc)) {
    return { ok: false, error: `No se encontró el backend en ${backendSrc}`, kodaRoot };
  }
  const javaFiles = walk(backendSrc, (f) => f.endsWith('.java'));
  const modules = {};
  const classes = [];
  const endpoints = [];
  const tables = [];
  const deps = {};
  let loc = 0;

  for (const file of javaFiles) {
    const rel = path.relative(backendSrc, file).split(path.sep).join('/');
    const module = rel.includes('/') ? rel.split('/')[0] : '(raíz)';
    const name = path.basename(file, '.java');
    const src = read(file);
    const lines = src.split('\n').length;
    loc += lines;
    const kind = kindOf(rel);
    modules[module] ??= { name: module, files: 0, loc: 0, kinds: {} };
    modules[module].files++;
    modules[module].loc += lines;
    modules[module].kinds[kind] = (modules[module].kinds[kind] || 0) + 1;
    classes.push({ name, module, kind, path: 'store-backend/src/main/java/' + PKG + '/' + rel, loc: lines });

    for (const m of src.matchAll(/^import\s+com\.yisus\.store_backend\.([\w]+)\./gm)) {
      const target = m[1];
      if (target !== module) {
        deps[module] ??= {};
        deps[module][target] = (deps[module][target] || 0) + 1;
      }
    }
    if (kind === 'controller') endpoints.push(...parseEndpoints(src, name, module));
    const t = src.match(/@Table\s*\(\s*name\s*=\s*"([^"]+)"/);
    if (t) tables.push({ table: t[1], entity: name, module, versioned: /@Version\b/.test(src) });
  }

  // ── Reglas de ArchitectureRulesTest recalculadas sobre el código actual ──
  const importsOf = (f) => read(f).split('\n').filter((l) => l.startsWith('import ')).map((l) => l.trim());
  const rel = (f) => path.relative(backendSrc, f).split(path.sep).join('/');
  const ruleViolations = (files, fragment) =>
    files.flatMap((f) => importsOf(f).filter((l) => l.includes(fragment)).map((l) => `${rel(f)} → ${l.replace(/^import\s+|;$/g, '')}`));
  const controllers = javaFiles.filter((f) => f.includes(`${path.sep}controller${path.sep}`));
  const internalModules = ['salenote', 'expense', 'supplier', 'employee', 'report'];
  const internalFiles = javaFiles.filter((f) => internalModules.includes(rel(f).split('/')[0]));
  const nonVoucher = javaFiles.filter((f) => rel(f).split('/')[0] !== 'voucher');
  const rules = [
    {
      id: 'controllersDoNotAccessRepositoriesDirectly',
      title: 'Los controladores no acceden a repositorios',
      detail: 'Presentación/aplicación → datos sin pasar por negocio sería un salto de capa.',
      requirement: 'Estilo por capas',
      checked: controllers.length,
      violations: ruleViolations(controllers, '.repository.'),
    },
    {
      id: 'internalControlRecordsNeverReachSunat',
      title: 'Registros de control interno nunca llegan a SUNAT',
      detail: `Los módulos ${internalModules.join(', ')} no importan nada de voucher.`,
      requirement: 'RNF-009 · RNF-010',
      checked: internalFiles.length,
      violations: ruleViolations(internalFiles, '.voucher.'),
    },
    {
      id: 'sunatPortIsOnlyUsedInsideVoucherModule',
      title: 'El puerto SUNAT solo se usa dentro de voucher',
      detail: 'voucher.integration (SunatGateway y adaptadores) es privado del módulo de comprobantes.',
      requirement: 'Puerto / adaptador',
      checked: nonVoucher.length,
      violations: ruleViolations(nonVoucher, '.voucher.integration.'),
    },
  ].map((r) => ({ ...r, passed: r.violations.length === 0 }));

  // ── Configuración ──
  const yamlPath = path.join(kodaRoot, 'store-backend', 'src', 'main', 'resources', 'application.yaml');
  const yaml = fs.existsSync(yamlPath) ? read(yamlPath) : '';
  const sunatConfig = parseYamlBlock(yaml, 'app.sunat');
  const branchConfig = parseYamlBlock(yaml, 'app.branch');

  // ── Frontend ──
  const feApp = path.join(kodaRoot, 'store-frontend', 'src', 'app');
  const pages = walk(feApp, (f) => /page\.tsx$/.test(f)).map((f) => {
    const r = path.relative(feApp, f).split(path.sep).join('/');
    const group = (r.match(/^\(([^)]+)\)/) || [])[1] || 'público';
    const route = '/' + r.replace(/^\([^)]+\)\/?/, '').replace(/\/?page\.tsx$/, '');
    return { route: route === '/' ? '/' : route.replace(/\/$/, ''), group, file: 'store-frontend/src/app/' + r };
  }).sort((a, b) => a.route.localeCompare(b.route));
  let frontendDeps = {};
  const fePkg = path.join(kodaRoot, 'store-frontend', 'package.json');
  if (fs.existsSync(fePkg)) {
    const p = JSON.parse(read(fePkg));
    const pick = ['next', 'react', '@mui/material', '@mui/x-charts', 'axios'];
    for (const k of pick) if (p.dependencies?.[k]) frontendDeps[k] = p.dependencies[k];
  }
  let backendStack = {};
  const pom = path.join(kodaRoot, 'store-backend', 'pom.xml');
  if (fs.existsSync(pom)) {
    const x = read(pom);
    const parent = x.match(/<artifactId>spring-boot-starter-parent<\/artifactId>\s*<version>([^<]+)</);
    const java = x.match(/<java\.version>([^<]+)</);
    backendStack = { springBoot: parent?.[1] || '', java: java?.[1] || '' };
  }

  // ── Despliegue por sede ──
  const composePath = path.join(kodaRoot, 'docker-compose.sedes.yml');
  const compose = fs.existsSync(composePath) ? parseCompose(read(composePath)) : [];

  // ── Pruebas ──
  const tests = walk(testSrc, (f) => f.endsWith('Test.java')).map((f) => {
    const src = read(f);
    return {
      name: path.basename(f, '.java'),
      path: 'store-backend/src/test/java/' + PKG + '/' + path.relative(testSrc, f).split(path.sep).join('/'),
      cases: [...src.matchAll(/@Test[\s\S]*?void\s+(\w+)\s*\(/g)].map((m) => m[1]),
    };
  });

  return {
    ok: true,
    generatedAt: new Date().toISOString(),
    scanMs: Date.now() - started,
    kodaRoot: path.relative(PROJECT, kodaRoot) || '.',
    stats: {
      javaFiles: javaFiles.length,
      loc,
      modules: Object.keys(modules).length,
      endpoints: endpoints.length,
      tables: tables.length,
      controllers: classes.filter((c) => c.kind === 'controller').length,
      services: classes.filter((c) => c.kind === 'service').length,
      repositories: classes.filter((c) => c.kind === 'repository').length,
      pages: pages.length,
      tests: tests.reduce((n, t) => n + t.cases.length, 0),
    },
    stack: { backend: backendStack, frontend: frontendDeps },
    modules: Object.values(modules).sort((a, b) => b.loc - a.loc),
    classes: classes.sort((a, b) => a.name.localeCompare(b.name)),
    endpoints,
    tables: tables.sort((a, b) => a.table.localeCompare(b.table)),
    deps,
    rules,
    config: { sunat: sunatConfig, branch: branchConfig },
    pages,
    compose,
    tests,
  };
}

// CLI
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const index = scan();
  if (!index.ok) {
    console.warn('[scan-code] ' + index.error);
    if (fs.existsSync(OUT)) {
      console.warn('[scan-code] Se conserva el índice anterior: ' + path.relative(PROJECT, OUT));
      process.exit(0);
    }
  }
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(index, null, 2));
  if (index.ok) {
    const s = index.stats;
    const failed = index.rules.filter((r) => !r.passed).length;
    console.log(
      `[scan-code] ${s.javaFiles} clases Java · ${s.endpoints} endpoints · ${s.tables} tablas · ${s.pages} pantallas · ` +
      `reglas ${index.rules.length - failed}/${index.rules.length} OK · ${index.scanMs} ms`,
    );
  }
}
