// ─────────────────────────────────────────────────────────────────────────────
//  Modelo de la arquitectura final del SLT (fuente: HITO 3/arquitectura_final.puml)
//  Cada nodo conserva el alias del .puml (C_VOU, S_DSP, T3 …) para trazabilidad.
// ─────────────────────────────────────────────────────────────────────────────

export type Kind =
  | 'actor' | 'node' | 'proxy' | 'web' | 'transversal' | 'controller' | 'service'
  | 'scheduler' | 'port' | 'adapter' | 'repository' | 'table' | 'cache' | 'backup'
  | 'cloud' | 'instance' | 'concurrency' | 'integration' | 'future';

export type LayerId =
  | 'acceso' | 'presentacion' | 'transversal' | 'aplicacion' | 'negocio'
  | 'integracion' | 'datos' | 'persistencia' | 'externo' | 'escenarios' | 'futuro';

export type Status = 'implementado' | 'propuesto' | 'pendiente' | 'futuro' | 'verificado';

export interface ArchNodeData {
  id: string;
  label: string;
  subtitle?: string;
  kind: Kind;
  layer: LayerId;
  area?: AreaId;
  x: number;
  y: number;
  w: number;
  classes?: string[];
  description: string;
  details?: string[];
  reqs?: string[];
  codeModules?: string[];
  status?: Status;
}

export interface ArchEdgeData {
  id: string;
  source: string;
  target: string;
  label?: string;
  flow?: FlowId;
  dashed?: boolean;
  color?: string;
  kind?: 'request' | 'uses' | 'implements' | 'proposed' | 'scenario' | 'extends';
}

export interface Lane {
  id: string;
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
  tone: 'sede' | 'layer' | 'module' | 'db' | 'scenario' | 'plain';
  layer?: LayerId;
  area?: AreaId;
}

export type FlowId = 1 | 2 | 3 | 4 | 5;
export type AreaId = 'acc' | 'ven' | 'vou' | 'nv' | 'inv' | 'pro' | 'per' | 'ges' | 'sed' | 'not';

// ─────────────────────────── Paleta (igual a la leyenda del .puml) ───────────
export const COLORS = {
  blue: '#1F4E79',
  green: '#1D6B57',
  gray: '#5B6B7F',
  orange: '#B0561A',
  purple: '#5B3A8C',
  amber: '#9C5A12',
  navy: '#122942',
};

export const FLOW_COLORS: Record<FlowId, string> = {
  1: COLORS.blue,
  2: COLORS.orange,
  3: COLORS.green,
  4: COLORS.purple,
  5: COLORS.purple,
};

export const LAYERS: { id: LayerId; label: string; color: string; description: string }[] = [
  { id: 'acceso', label: 'Distribución y acceso', color: COLORS.navy, description: 'Actores, puesto Windows y navegador, proxy HTTPS.' },
  { id: 'presentacion', label: 'Presentación', color: COLORS.blue, description: 'store-frontend · Next.js 16 + React 19 + MUI.' },
  { id: 'transversal', label: 'Transversales', color: '#4A6382', description: 'Seguridad, manejo de errores, PDF y validadores.' },
  { id: 'aplicacion', label: 'Aplicación (REST)', color: COLORS.blue, description: 'Controladores REST/JSON con @PreAuthorize.' },
  { id: 'negocio', label: 'Negocio', color: COLORS.green, description: 'Servicios por área con reglas de negocio.' },
  { id: 'integracion', label: 'Integración fiscal', color: COLORS.purple, description: 'Cola, scheduler, puerto SunatGateway y adaptador.' },
  { id: 'datos', label: 'Acceso a datos', color: COLORS.gray, description: 'Repositorios Spring Data JPA / Hibernate 7.' },
  { id: 'persistencia', label: 'Persistencia', color: COLORS.green, description: 'PostgreSQL 18, Redis 7 y respaldo diario.' },
  { id: 'externo', label: 'Servicios externos', color: '#6B7A8F', description: 'SUNAT/OSE, WhatsApp y la instancia de la Sede B.' },
  { id: 'escenarios', label: 'Escenarios críticos', color: COLORS.orange, description: 'Concurrencia y contingencia fiscal.' },
  { id: 'futuro', label: 'Mejoras futuras', color: '#9AA3AE', description: 'Fuera del alcance de esta entrega.' },
];

export const AREAS: Record<AreaId, { label: string; reqs: string[]; color: string; codeModules: string[] }> = {
  acc: { label: 'Acceso y seguridad', reqs: ['EDU-001', 'EDU-026', 'EDU-027'], color: '#1F4E79', codeModules: ['auth', 'user', 'role'] },
  ven: { label: 'Ventas y caja', reqs: ['EDU-002'], color: '#B0561A', codeModules: ['order', 'cash'] },
  vou: { label: 'Comprobantes', reqs: ['EDU-003', 'RNF-002', 'RNF-004', 'RNF-006'], color: '#5B3A8C', codeModules: ['voucher', 'numbering'] },
  nv: { label: 'Notas de venta', reqs: ['EDU-012', 'RNF-010'], color: '#8A5A00', codeModules: ['salenote'] },
  inv: { label: 'Inventario', reqs: ['EDU-004', 'EDU-005', 'EDU-007', 'EDU-019', 'EDU-020'], color: '#1D6B57', codeModules: ['product', 'category'] },
  pro: { label: 'Proveedores', reqs: ['EDU-006'], color: '#2D6A8A', codeModules: ['supplier'] },
  per: { label: 'Personal', reqs: ['EDU-009'], color: '#2D6A8A', codeModules: ['employee'] },
  ges: { label: 'Gestión', reqs: ['EDU-008', 'EDU-010'], color: '#1D6B57', codeModules: ['expense', 'report', 'dashboard'] },
  sed: { label: 'Sede', reqs: ['EDU-011', 'RNF-005'], color: '#9C5A12', codeModules: ['storeconfig', 'numbering'] },
  not: { label: 'Notificaciones', reqs: ['EDU-019'], color: '#5B6B7F', codeModules: ['notification'] },
};

// Columnas por área (x de la columna). GES y VOU ocupan dos columnas.
const COL = { acc: 420, pro: 670, per: 920, ges: 1170, ges2: 1420, sed: 1670, not: 1920, inv: 2170, ven: 2420, nv: 2670, vou: 2920, vou2: 3170 };
const W = 230;
const Y = { proxy: 118, fe: 282, trans: 500, app: 708, svc: 946, integ: 1150, adapter: 1300, repo: 1508, table: 1726, infra: 1964, esc: 2232 };

// ─────────────────────────────── Carriles (fondos) ──────────────────────────
export const LANES: Lane[] = [
  { id: 'L_SEDE_A', label: 'Instancia Sede A · Linux en nube · RUC A  —  docker-compose.sedes.yml: proxy-a · frontend-a · backend-a · postgres-a · redis-a · backup-a', x: 380, y: 40, w: 3060, h: 2090, tone: 'sede' },
  { id: 'L_PROXY', label: 'Borde · TLS', x: 400, y: 96, w: 1460, h: 140, tone: 'layer', layer: 'acceso' },
  { id: 'L_PRES', label: 'Capa de Presentación · store-frontend (Next.js 16 + React 19 + MUI)', x: 400, y: 252, w: 1460, h: 200, tone: 'layer', layer: 'presentacion' },
  { id: 'L_BACK', label: 'store-backend · Spring Boot 4 · Java 21 · context-path /api', x: 395, y: 466, w: 3030, h: 1210, tone: 'plain' },
  { id: 'L_TRANS', label: 'Transversales (config / common)', x: 410, y: 490, w: 3000, h: 170, tone: 'layer', layer: 'transversal' },
  { id: 'L_APP', label: 'Capa de Aplicación · Controladores REST/JSON', x: 410, y: 676, w: 3000, h: 196, tone: 'layer', layer: 'aplicacion' },
  { id: 'L_NEG', label: 'Capa de Negocio · módulos y reglas por área', x: 410, y: 888, w: 3000, h: 576, tone: 'layer', layer: 'negocio' },
  { id: 'M_ACC', label: 'Acceso · EDU-001/026/027', x: COL.acc - 6, y: 914, w: W + 12, h: 200, tone: 'module', area: 'acc' },
  { id: 'M_PRO', label: 'Proveedores · EDU-006', x: COL.pro - 6, y: 914, w: W + 12, h: 200, tone: 'module', area: 'pro' },
  { id: 'M_PER', label: 'Personal · EDU-009', x: COL.per - 6, y: 914, w: W + 12, h: 200, tone: 'module', area: 'per' },
  { id: 'M_GES', label: 'Gestión · EDU-008, EDU-010', x: COL.ges - 6, y: 914, w: 2 * W + 32, h: 200, tone: 'module', area: 'ges' },
  { id: 'M_SED', label: 'Sede · EDU-011 (RNF-005)', x: COL.sed - 6, y: 914, w: W + 12, h: 200, tone: 'module', area: 'sed' },
  { id: 'M_NOT', label: 'Notificaciones', x: COL.not - 6, y: 914, w: W + 12, h: 200, tone: 'module', area: 'not' },
  { id: 'M_INV', label: 'Inventario · EDU-004/005/007', x: COL.inv - 6, y: 914, w: W + 12, h: 200, tone: 'module', area: 'inv' },
  { id: 'M_VEN', label: 'Ventas y caja · EDU-002', x: COL.ven - 6, y: 914, w: W + 12, h: 200, tone: 'module', area: 'ven' },
  { id: 'M_NV', label: 'Notas de venta · EDU-012', x: COL.nv - 6, y: 914, w: W + 12, h: 200, tone: 'module', area: 'nv' },
  { id: 'M_VOU', label: 'Comprobantes · EDU-003 (RNF-002/004/006)', x: COL.vou - 6, y: 914, w: 2 * W + 32, h: 536, tone: 'module', area: 'vou' },
  { id: 'L_DAT', label: 'Capa de Acceso a Datos · Spring Data JPA / Hibernate 7', x: 410, y: 1478, w: 3000, h: 184, tone: 'layer', layer: 'datos' },
  { id: 'L_PG', label: 'PostgreSQL 18 · store_db (datos de la sede)', x: 400, y: 1694, w: 3030, h: 220, tone: 'db', layer: 'persistencia' },
  { id: 'L_ESC', label: '03 · Escenarios críticos', x: 380, y: 2180, w: 3060, h: 420, tone: 'scenario', layer: 'escenarios' },
];

// ─────────────────────────────────── Nodos ──────────────────────────────────
export const NODES: ArchNodeData[] = [
  // 01 · Distribución y acceso
  { id: 'ACT1', label: 'Administrador', subtitle: 'ACT-001', kind: 'actor', layer: 'acceso', x: 60, y: 90, w: 140,
    description: 'Gestiona usuarios, roles, materiales, proveedores, personal, gastos, reportes y datos de la sede.', reqs: ['EDU-001', 'EDU-026', 'EDU-027'] },
  { id: 'ACT2', label: 'Cajero A1 / A2', subtitle: 'ACT-002', kind: 'actor', layer: 'acceso', x: 210, y: 90, w: 140,
    description: 'Registra ventas, emite comprobantes y notas de venta. No ve gastos ni reportes (403 por rol).', reqs: ['EDU-002', 'EDU-003', 'EDU-012'] },
  { id: 'PC', label: 'Puesto de trabajo', subtitle: 'Windows 10/11 · navegador', kind: 'node', layer: 'acceso', x: 60, y: 300, w: 290,
    description: 'Cualquier puesto con Chrome, Firefox, Edge o Brave accede por HTTPS a la instancia de su sede.',
    details: ['Windows 10/11 (RNF-016)', 'Chrome · Firefox · Edge · Brave (RNF-014)', 'Usuarios de la Sede B usan proxy-b :9443'], reqs: ['RNF-014', 'RNF-016'] },

  // 02 · Instancia Sede A
  { id: 'PROXY', label: 'Proxy HTTPS', subtitle: 'Caddy · reverse-proxy :8443', kind: 'proxy', layer: 'acceso', x: 420, y: Y.proxy, w: 340,
    description: 'Única entrada de la sede. Termina TLS y reenvía al frontend por la red interna app-a.',
    details: ['caddy:2.8-alpine', 'caddy reverse-proxy --from https://localhost:8443 --to frontend-a:3000', 'Certificados internos (--internal-certs)'],
    reqs: ['RNF-012'], status: 'implementado' },

  { id: 'FE_PAGES', label: 'Pantallas por rol', subtitle: 'app/(dashboard)', kind: 'web', layer: 'presentacion', x: 420, y: Y.fe, w: 520,
    description: 'Rutas del App Router de Next.js. Cada rol ve solo las pantallas que sus permisos habilitan.',
    details: ['/cash · /vouchers · /sale-notes · /products · /categories', '/suppliers · /expenses · /employees · /reports', '/users · /roles · /settings · /dashboard · /notifications'],
    reqs: ['EDU-026', 'EDU-027'] },
  { id: 'FE_SHARED', label: 'Componentes compartidos', subtitle: 'CrudPage · DataTable · SaleSelector', kind: 'web', layer: 'presentacion', x: 970, y: Y.fe, w: 430,
    description: 'Piezas reutilizables de UI y control de permisos en cliente.',
    details: ['FinancialReport (@mui/x-charts)', 'apiError · openPdfBlob', 'usePermission + navigation.ts'] },
  { id: 'FE_API', label: 'next.config.ts rewrites', subtitle: '/api/* → BACKEND_URL', kind: 'web', layer: 'presentacion', x: 1430, y: Y.fe, w: 410,
    description: 'El navegador nunca habla directo con el backend: Next.js reescribe /api/* hacia backend-a:8080. axios envía las cookies JWT.',
    details: ['axios con withCredentials', 'Cookies httpOnly + Secure (AUTH_COOKIE_SECURE)'] },

  { id: 'SEC', label: 'SecurityConfig + JwtAuthenticationFilter', subtitle: '@EnableMethodSecurity · @PreAuthorize', kind: 'transversal', layer: 'transversal', x: 1430, y: Y.trans, w: 410,
    classes: ['SecurityConfig', 'JwtAuthenticationFilter', 'CorsConfig'],
    description: 'Autentica cada solicitud con JWT, consulta la lista de revocación en Redis y autoriza por permiso (@PreAuthorize).',
    details: ['BCrypt para contraseñas (RNF-012)', 'CORS restringido al origen de la sede', '@PreAuthorize("hasAuthority(\'vouchers.create\')")'],
    reqs: ['RNF-012', 'EDU-027'], codeModules: ['config', 'auth'] },
  { id: 'GEH', label: 'GlobalExceptionHandler', subtitle: '400 · 403 · 404 · 409 · 422', kind: 'transversal', layer: 'transversal', x: 1870, y: Y.trans, w: 380,
    classes: ['GlobalExceptionHandler', 'BusinessRuleException'],
    description: 'Traduce excepciones a respuestas HTTP con mensaje útil.',
    details: ['400 validación con campos', '403 permiso denegado', '409 concurrencia (@Version / ObjectOptimisticLockingFailureException)', '422 regla de negocio (BusinessRuleException)'],
    reqs: ['RNF-013'], codeModules: ['common'] },
  { id: 'PDF', label: 'A4DocumentPdfRenderer', subtitle: 'OpenPDF · PeruDocumentValidator', kind: 'transversal', layer: 'transversal', x: 2280, y: Y.trans, w: 380,
    classes: ['A4DocumentPdfRenderer', 'PrintableDocument', 'PeruDocumentValidator'],
    description: 'PDF A4 inmediato para factura, boleta y nota de venta (no depende de SUNAT). Valida RUC (módulo 11) y DNI.',
    reqs: ['RNF-004', 'RNF-006', 'RNF-019'], codeModules: ['common'] },

  // Controladores
  { id: 'C_ACC', label: 'Auth · User · Role', subtitle: 'Controllers', kind: 'controller', layer: 'aplicacion', area: 'acc', x: COL.acc, y: Y.app, w: W,
    classes: ['AuthController', 'UserController', 'RoleController'], description: 'Login, refresco y cierre de sesión; administración de usuarios y roles.', codeModules: ['auth', 'user', 'role'], reqs: ['EDU-001', 'EDU-026', 'EDU-027'] },
  { id: 'C_PRO', label: 'SupplierController', subtitle: '/suppliers', kind: 'controller', layer: 'aplicacion', area: 'pro', x: COL.pro, y: Y.app, w: W,
    classes: ['SupplierController'], description: 'CRUD de proveedores.', codeModules: ['supplier'], reqs: ['EDU-006'] },
  { id: 'C_PER', label: 'EmployeeController', subtitle: '/employees', kind: 'controller', layer: 'aplicacion', area: 'per', x: COL.per, y: Y.app, w: W,
    classes: ['EmployeeController'], description: 'CRUD de personal.', codeModules: ['employee'], reqs: ['EDU-009'] },
  { id: 'C_GES', label: 'Expense · Report · Dashboard', subtitle: '/expenses · /reports/financial', kind: 'controller', layer: 'aplicacion', area: 'ges', x: COL.ges, y: Y.app, w: 2 * W + 20,
    classes: ['ExpenseController', 'ReportController', 'DashboardController'], description: 'Gastos internos, reportes financieros (mensual, anual, rango, PDF) y tablero.', codeModules: ['expense', 'report', 'dashboard'], reqs: ['EDU-008', 'EDU-010'] },
  { id: 'C_SED', label: 'StoreConfigController', subtitle: '/store-config', kind: 'controller', layer: 'aplicacion', area: 'sed', x: COL.sed, y: Y.app, w: W,
    classes: ['StoreConfigController'], description: 'Datos de la sede: RUC, razón social, código y series.', codeModules: ['storeconfig'], reqs: ['EDU-011'] },
  { id: 'C_NOT', label: 'NotificationController', subtitle: 'SSE /notifications/stream', kind: 'controller', layer: 'aplicacion', area: 'not', x: COL.not, y: Y.app, w: W,
    classes: ['NotificationController'], description: 'Notificaciones en tiempo real por Server-Sent Events.', codeModules: ['notification'], reqs: ['EDU-019'] },
  { id: 'C_INV', label: 'Product · Variant · Category', subtitle: 'Color · Size', kind: 'controller', layer: 'aplicacion', area: 'inv', x: COL.inv, y: Y.app, w: W,
    classes: ['ProductController', 'ProductVariantController', 'CategoryController', 'ColorController', 'SizeController'], description: 'Materiales (producto), acabado/medida (variante), categorías y stock.', codeModules: ['product', 'category'], reqs: ['EDU-004', 'EDU-005', 'EDU-007'] },
  { id: 'C_VEN', label: 'Order · Cash', subtitle: 'POST /api/orders', kind: 'controller', layer: 'aplicacion', area: 'ven', x: COL.ven, y: Y.app, w: W,
    classes: ['OrderController', 'CashController', 'CashOpeningController', 'CashRegisterController', 'OutflowReasonController'], description: 'Ventas, apertura/cierre de caja, ingresos y egresos.', codeModules: ['order', 'cash'], reqs: ['EDU-002'] },
  { id: 'C_NV', label: 'SaleNoteController', subtitle: '/sale-notes', kind: 'controller', layer: 'aplicacion', area: 'nv', x: COL.nv, y: Y.app, w: W,
    classes: ['SaleNoteController'], description: 'Notas de venta internas: crear, editar, anular, PDF.', codeModules: ['salenote'], reqs: ['EDU-012'] },
  { id: 'C_VOU', label: 'Voucher · FiscalDispatch', subtitle: '/vouchers · /fiscal-dispatch', kind: 'controller', layer: 'aplicacion', area: 'vou', x: COL.vou, y: Y.app, w: 2 * W + 20,
    classes: ['VoucherController', 'FiscalDispatchController'], description: 'Emisión, consulta, anulación y PDF de comprobantes; estado y ejecución manual de la cola fiscal.', codeModules: ['voucher'], reqs: ['EDU-003', 'RNF-002'] },

  // Servicios
  { id: 'S_ACC', label: 'AuthService · JwtService', subtitle: 'TokenBlacklist · User · Role', kind: 'service', layer: 'negocio', area: 'acc', x: COL.acc, y: Y.svc, w: W,
    classes: ['AuthService', 'JwtService', 'TokenBlacklistService', 'UserService', 'RoleService', 'CurrentUserService'],
    description: 'Emite y revoca JWT; roles SUPERADMIN / ADMINISTRADOR / CAJERO y sus permisos.', details: ['Auto-registro público deshabilitado (app.auth.self-registration-enabled=false)'], codeModules: ['auth', 'user', 'role'], reqs: ['EDU-001', 'EDU-026', 'EDU-027'] },
  { id: 'S_PRO', label: 'SupplierService', subtitle: 'RUC único válido · baja lógica', kind: 'service', layer: 'negocio', area: 'pro', x: COL.pro, y: Y.svc, w: W,
    classes: ['SupplierService'], description: 'RUC único y válido (módulo 11), teléfono de 9 dígitos, baja lógica con operador.', codeModules: ['supplier'], reqs: ['EDU-006'] },
  { id: 'S_PER', label: 'EmployeeService', subtitle: 'documento único · baja lógica', kind: 'service', layer: 'negocio', area: 'per', x: COL.per, y: Y.svc, w: W,
    classes: ['EmployeeService'], description: 'Documento de 8–11 dígitos único, baja lógica.', codeModules: ['employee'], reqs: ['EDU-009'] },
  { id: 'S_EXP', label: 'ExpenseService', subtitle: 'gastos internos · eliminación lógica', kind: 'service', layer: 'negocio', area: 'ges', x: COL.ges, y: Y.svc, w: W,
    classes: ['ExpenseService'], description: 'Gasto > 0 y no futuro; comprobante alfanumérico; nunca se envía a SUNAT.', codeModules: ['expense'], reqs: ['EDU-008', 'RNF-009'] },
  { id: 'S_REP', label: 'FinancialReportService', subtitle: 'Report · Dashboard', kind: 'service', layer: 'negocio', area: 'ges', x: COL.ges2, y: Y.svc, w: W,
    classes: ['FinancialReportService', 'ReportService', 'DashboardService'], description: 'Mensual, anual con % de crecimiento, rango de fechas, gastos por categoría y PDF. Solo lectura.', codeModules: ['report', 'dashboard'], reqs: ['EDU-010'] },
  { id: 'S_SED', label: 'StoreConfigService', subtitle: 'DocumentNumberingService', kind: 'service', layer: 'negocio', area: 'sed', x: COL.sed, y: Y.svc, w: W,
    classes: ['StoreConfigService', 'StoreConfigBootstrap', 'DocumentNumberingService'],
    description: 'RUC, razón social, sede y series. Arranque desde APP_BRANCH_*. Correlativo por tipo+serie con SELECT … FOR UPDATE.', codeModules: ['storeconfig', 'numbering'], reqs: ['EDU-011', 'RNF-005', 'RNF-013'] },
  { id: 'S_NOT', label: 'NotificationService', subtitle: 'NotificationSseRegistry', kind: 'service', layer: 'negocio', area: 'not', x: COL.not, y: Y.svc, w: W,
    classes: ['NotificationService', 'NotificationSseRegistry'], description: 'Registra y difunde alertas (stock bajo) a los clientes conectados por SSE.', codeModules: ['notification'], reqs: ['EDU-019'] },
  { id: 'S_INV', label: 'Product · Variant · Stock', subtitle: 'Category · Color · Size', kind: 'service', layer: 'negocio', area: 'inv', x: COL.inv, y: Y.svc, w: W,
    classes: ['ProductService', 'ProductVariantService', 'StockMovementService', 'CategoryService', 'ColorService', 'SizeService'],
    description: 'Material · acabado/medida · stock mínimo. Cada descuento genera un movimiento de stock.', codeModules: ['product', 'category'], reqs: ['EDU-004', 'EDU-005', 'EDU-007', 'EDU-020'] },
  { id: 'S_VEN', label: 'OrderService', subtitle: 'venta atómica · @Version', kind: 'service', layer: 'negocio', area: 'ven', x: COL.ven, y: Y.svc, w: W,
    classes: ['OrderService', 'CashService', 'CashOpeningService', 'CashRegisterService', 'SaleReceiptService', 'EscPosPrintService'],
    description: 'Venta atómica en una transacción: detalle, pago y descuento de stock con bloqueo optimista. assignSaleDocument / releaseSaleDocument con FOR UPDATE.',
    details: ['Efectivo · Yape · tarjeta', 'Una venta admite UN documento vigente', 'CashRegisterService corrige el salto de capa heredado'], codeModules: ['order', 'cash'], reqs: ['EDU-002', 'RNF-013'] },
  { id: 'S_NV', label: 'SaleNoteService', subtitle: 'sin dependencia hacia SUNAT', kind: 'service', layer: 'negocio', area: 'nv', x: COL.nv, y: Y.svc, w: W,
    classes: ['SaleNoteService'], description: 'Crear, editar, anular (repone stock y anula la venta) y PDF. Ningún import hacia voucher: lo verifica ArchitectureRulesTest.', codeModules: ['salenote'], reqs: ['EDU-012', 'RNF-009', 'RNF-010'] },
  { id: 'S_VOU', label: 'VoucherService', subtitle: 'FACTURA/BOLETA · IGV 18 %', kind: 'service', layer: 'negocio', area: 'vou', x: COL.vou, y: Y.svc, w: W,
    classes: ['VoucherService'], description: 'Emite factura o boleta sobre una venta: IGV 18 % incluido, RUC válido para factura, boleta ≥ S/ 700 exige DNI, anulación con motivo y operador, PDF.',
    details: ['Guarda comprobante + pendiente fiscal en la MISMA transacción', 'Marca requiere_baja_sunat al anular un aceptado'], codeModules: ['voucher'], reqs: ['EDU-003', 'RNF-002', 'RNF-004'] },
  { id: 'S_DSP', label: 'FiscalDispatchService', subtitle: 'cola · reintento exponencial', kind: 'service', layer: 'integracion', area: 'vou', x: COL.vou2, y: Y.svc, w: W,
    classes: ['FiscalDispatchService'], description: 'Toma los pendientes vencidos (FOR UPDATE), los envía por el puerto y registra ACEPTADO / RECHAZADO. Si SUNAT no responde, reprograma con 30 s·2ⁿ (máx. 30 min).', codeModules: ['voucher'], reqs: ['RNF-002'] },
  { id: 'SCH', label: 'FiscalDispatchScheduler', subtitle: '@Scheduled · dispatch-interval-ms', kind: 'scheduler', layer: 'integracion', area: 'vou', x: COL.vou2, y: Y.integ, w: W,
    classes: ['FiscalDispatchScheduler'], description: 'Un proceso por instancia que invoca processDue() cada app.sunat.dispatch-interval-ms (15 000 ms por defecto).', codeModules: ['voucher'], reqs: ['RNF-002'] },
  { id: 'P_SUNAT', label: 'SunatGateway', subtitle: '«puerto de salida»', kind: 'port', layer: 'integracion', area: 'vou', x: COL.vou, y: Y.integ, w: W,
    classes: ['SunatGateway', 'FiscalDocument', 'SunatResponse'], description: 'Interfaz que aísla el negocio del proveedor fiscal. FiscalDocument rechaza NOTA_VENTA: segunda barrera de RNF-010.', codeModules: ['voucher'], reqs: ['RNF-002', 'RNF-010'] },
  { id: 'A_SUNAT', label: 'SimulatedSunatGateway', subtitle: 'app.sunat.mode=simulated', kind: 'adapter', layer: 'integracion', area: 'vou', x: COL.vou, y: Y.adapter, w: W,
    classes: ['SimulatedSunatGateway', 'SunatSimulator', 'SunatUnavailableException'], description: 'Adaptador simulado sin credenciales. SunatSimulator permite "tumbar" SUNAT y probar la contingencia. Un adaptador OSE real se agrega sin tocar VoucherService.', codeModules: ['voucher'], reqs: ['RNF-002'], status: 'implementado' },

  // Repositorios
  { id: 'R_ACC', label: 'User · Role · Permission', subtitle: 'Repository', kind: 'repository', layer: 'datos', area: 'acc', x: COL.acc, y: Y.repo, w: W, classes: ['UserRepository', 'RoleRepository', 'PermissionRepository'], description: 'Usuarios, roles y permisos.', codeModules: ['user', 'role'] },
  { id: 'R_PRO', label: 'SupplierRepository', kind: 'repository', layer: 'datos', area: 'pro', x: COL.pro, y: Y.repo, w: W, classes: ['SupplierRepository'], description: 'tb_proveedores.', codeModules: ['supplier'] },
  { id: 'R_PER', label: 'EmployeeRepository', kind: 'repository', layer: 'datos', area: 'per', x: COL.per, y: Y.repo, w: W, classes: ['EmployeeRepository'], description: 'tb_personal.', codeModules: ['employee'] },
  { id: 'R_EXP', label: 'ExpenseRepository', subtitle: 'sumByDate · sumByCategory', kind: 'repository', layer: 'datos', area: 'ges', x: COL.ges, y: Y.repo, w: W, classes: ['ExpenseRepository'], description: 'tb_gastos con agregaciones para reportes.', codeModules: ['expense'] },
  { id: 'R_SED', label: 'StoreConfig · DocumentSeries', subtitle: 'Repository (FOR UPDATE)', kind: 'repository', layer: 'datos', area: 'sed', x: COL.sed, y: Y.repo, w: W, classes: ['StoreConfigRepository', 'DocumentSeriesRepository'], description: 'store_config y tb_series_documentos (bloqueo pesimista del correlativo).', codeModules: ['storeconfig', 'numbering'] },
  { id: 'R_NOT', label: 'NotificationRepository', kind: 'repository', layer: 'datos', area: 'not', x: COL.not, y: Y.repo, w: W, classes: ['NotificationRepository'], description: 'notifications.', codeModules: ['notification'] },
  { id: 'R_INV', label: 'Product · Variant · Stock', subtitle: 'Repository (@Version)', kind: 'repository', layer: 'datos', area: 'inv', x: COL.inv, y: Y.repo, w: W, classes: ['ProductRepository', 'ProductVariantRepository', 'StockMovementRepository', 'CategoryRepository', 'ColorRepository', 'SizeRepository', 'ProductImageRepository'], description: 'UPDATE product_variants … WHERE version = ? (bloqueo optimista).', codeModules: ['product', 'category'] },
  { id: 'R_VEN', label: 'OrderRepository', subtitle: 'findByIdForUpdate · Cash*', kind: 'repository', layer: 'datos', area: 'ven', x: COL.ven, y: Y.repo, w: W, classes: ['OrderRepository', 'OrderItemRepository', 'PaymentRepository', 'ShippingAddressRepository', 'CashInflowRepository', 'CashOutflowRepository', 'CashOpeningRepository', 'CashRegisterRepository', 'OutflowReasonRepository'], description: 'Ventas, detalle, pagos y caja. findByIdForUpdate bloquea la venta al asignar documento.', codeModules: ['order', 'cash'] },
  { id: 'R_NV', label: 'SaleNoteRepository', kind: 'repository', layer: 'datos', area: 'nv', x: COL.nv, y: Y.repo, w: W, classes: ['SaleNoteRepository'], description: 'tb_notas_venta y su detalle.', codeModules: ['salenote'] },
  { id: 'R_VOU', label: 'Voucher · Cancellation · FiscalDispatch', subtitle: 'Repository (findByIdForUpdate)', kind: 'repository', layer: 'datos', area: 'vou', x: COL.vou, y: Y.repo, w: 2 * W + 20, classes: ['VoucherRepository', 'VoucherCancellationRepository', 'FiscalDispatchRepository'], description: 'Comprobantes, anulaciones y cola de envío fiscal.', codeModules: ['voucher'] },

  // Tablas
  { id: 'T1', label: 'Seguridad', subtitle: 'users · roles · permissions · role_permissions', kind: 'table', layer: 'persistencia', x: COL.acc, y: Y.table, w: W,
    classes: ['users', 'roles', 'permissions'], description: 'Cuentas y permisos (52 permisos al arrancar).' },
  { id: 'T5', label: 'Maestros y sede', subtitle: 'tb_proveedores · tb_personal · store_config · tb_series_documentos · notifications', kind: 'table', layer: 'persistencia', x: COL.pro, y: Y.table, w: 960,
    classes: ['tb_proveedores', 'tb_personal', 'store_config', 'tb_series_documentos', 'notifications'], description: 'Datos maestros de la sede y series de numeración.' },
  { id: 'T4', label: 'Registros de CONTROL INTERNO', subtitle: 'tb_notas_venta · tb_detalle_notas_venta · tb_gastos', kind: 'table', layer: 'persistencia', x: 1680, y: Y.table, w: 470,
    classes: ['tb_notas_venta', 'tb_detalle_notas_venta', 'tb_gastos'], description: 'Aislados lógicamente de los registros fiscales: nunca se envían a SUNAT.', reqs: ['RNF-009', 'RNF-010'] },
  { id: 'T2', label: 'Ventas, caja e inventario', subtitle: 'orders · order_items · payments · cash_* · products · product_variants (version) · stock_movements …', kind: 'table', layer: 'persistencia', x: COL.inv, y: Y.table, w: 2 * W + 20,
    classes: ['orders', 'order_items', 'payments', 'shipping_addresses', 'cash_register', 'cash_openings', 'cash_inflows', 'cash_outflows', 'outflow_reasons', 'products', 'product_variants', 'stock_movements', 'categories', 'colors', 'sizes', 'product_images'],
    description: 'Operación diaria. orders guarda sale_document_type/ref; product_variants lleva la columna version.' },
  { id: 'T3', label: 'Registros FISCALES', subtitle: 'tb_comprobantes · detalles · anulaciones · tb_cola_envio_comprobantes', kind: 'table', layer: 'persistencia', x: COL.nv, y: Y.table, w: 3 * W + 40,
    classes: ['tb_comprobantes', 'tb_comprobantes_detalles', 'tb_comprobantes_anulaciones', 'tb_cola_envio_comprobantes'],
    description: 'Comprobantes y pendientes fiscales. UNIQUE(tipo, serie, número).', reqs: ['RNF-009', 'RNF-002'] },
  { id: 'REDIS', label: 'Redis 7', subtitle: 'revocación de JWT', kind: 'cache', layer: 'persistencia', x: COL.acc, y: Y.infra, w: W,
    description: 'Lista negra de tokens (TokenBlacklistService): un logout invalida el JWT antes de su expiración.', details: ['redis:7-alpine · red datos-a'], reqs: ['RNF-012'] },
  { id: 'BACKUP', label: 'backup-a', subtitle: 'pg_dump diario · 7 días', kind: 'backup', layer: 'persistencia', x: COL.pro, y: Y.infra, w: 300,
    description: 'Copia lógica cada 24 h con retención de 7 días en el volumen backups_a. El RTO ≤ 2 h sigue siendo objetivo (no medido).', reqs: ['RNF-011'], status: 'implementado' },

  // Externos
  { id: 'SEDE_B', label: 'Instancia Sede B', subtitle: 'mismo diseño · RUC B · datos aislados', kind: 'instance', layer: 'externo', x: 3530, y: 96, w: 380,
    description: 'Pila completa e independiente: proxy-b :9443 · frontend-b · backend-b · postgres-b · redis-b · backup-b. Series F002 / B002 / NV02. No comparte red ni base de datos con la Sede A.',
    reqs: ['EDU-011', 'RNF-005', 'RNF-008'] },
  { id: 'WA', label: 'WhatsApp', subtitle: 'wa.me · RNF-007 opcional', kind: 'cloud', layer: 'externo', x: 3530, y: 330, w: 260,
    description: 'Enlace wa.me con el resumen del comprobante o la nota de venta.', reqs: ['RNF-007'] },
  { id: 'SUNAT', label: 'SUNAT / OSE', subtitle: 'envía XML · recibe CDR', kind: 'cloud', layer: 'externo', x: 3530, y: Y.adapter - 20, w: 280,
    description: 'Servicio fiscal externo. Hoy se usa el adaptador simulado; el adaptador OSE real requiere credenciales y certificado digital del emisor.', status: 'propuesto', reqs: ['RNF-002'] },

  // Escenarios críticos
  { id: 'CA1', label: 'Cajero A1 · venta', subtitle: 'POST /api/orders', kind: 'concurrency', layer: 'escenarios', x: 420, y: Y.esc, w: 250, description: 'Vende la última plancha al mismo tiempo que A2.' },
  { id: 'CA2', label: 'Cajero A2 · venta', subtitle: 'POST /api/orders', kind: 'concurrency', layer: 'escenarios', x: 420, y: Y.esc + 170, w: 250, description: 'Vende la misma última unidad en paralelo.' },
  { id: 'STOCK', label: 'Stock compartido', subtitle: 'transacción + JPA @Version', kind: 'concurrency', layer: 'escenarios', x: 740, y: Y.esc + 60, w: 340,
    description: 'OrderService.createOrder (@Transactional) · ProductVariant.version · UPDATE … WHERE version = ?', reqs: ['RNF-013', 'ESP-002-1'] },
  { id: 'RESULT', label: 'Última unidad', subtitle: 'una 201 · otra 409', kind: 'concurrency', layer: 'escenarios', x: 1150, y: Y.esc + 60, w: 340, status: 'verificado',
    description: 'Una venta confirma (201); la otra revierte (409) y el cajero refresca el stock. Prueba simultánea ejecutada: stock final 0, nunca negativo.' },
  { id: 'LOCKS', label: 'Doble documento / correlativo', subtitle: 'FOR UPDATE · UNIQUE(tipo, serie, número)', kind: 'concurrency', layer: 'escenarios', x: 1560, y: Y.esc + 60, w: 400,
    description: 'assignSaleDocument bloquea la venta (findByIdForUpdate); DocumentNumberingService bloquea la fila de tb_series_documentos. Nunca se repite un número.', reqs: ['RNF-013'] },
  { id: 'CARGA', label: 'Carga concurrente', subtitle: 'meta ≥ 15 usuarios por sede', kind: 'concurrency', layer: 'escenarios', x: 2030, y: Y.esc + 60, w: 300, status: 'pendiente',
    description: 'Objetivo de RNF-013 por instancia. La prueba de carga está pendiente.', reqs: ['RNF-013'] },
  { id: 'CONT', label: 'Contingencia fiscal', subtitle: 'RNF-002 · caída simulada → pendiente → aceptado', kind: 'integration', layer: 'escenarios', x: 2400, y: Y.esc, w: 520, status: 'verificado',
    description: 'Venta → comprobante + pendiente en la MISMA transacción; PDF A4 inmediato. El proceso de envío toma pendientes y reintenta (30 s·2ⁿ, máx. 30 min). Notas de venta y gastos nunca se envían.',
    details: ['(4) comprobante + pendiente en una transacción', '(5) proceso de envío → SunatGateway → ACEPTADO / RECHAZADO'], reqs: ['RNF-002', 'RNF-004', 'RNF-006', 'RNF-009', 'RNF-010'] },

  // Futuro
  { id: 'F1', label: 'Mejoras futuras', subtitle: 'siguiente iteración', kind: 'future', layer: 'futuro', x: 3530, y: 1720, w: 380, status: 'futuro',
    description: 'Fuera del alcance de esta entrega.',
    details: ['Remuneraciones EDU-013', 'Producción EDU-014 a EDU-017', 'Almacenes EDU-018 · Órdenes de compra EDU-021', 'Asignación de personal EDU-022 · Horas EDU-023', 'Clientes EDU-024 · Cotizaciones EDU-025'],
    reqs: ['EDU-013', 'EDU-014', 'EDU-015', 'EDU-016', 'EDU-017', 'EDU-018', 'EDU-021', 'EDU-022', 'EDU-023', 'EDU-024', 'EDU-025'] },
];

// ─────────────────────────────────── Aristas ────────────────────────────────
type E = [string, string, string?, FlowId?, Partial<ArchEdgeData>?];
const RAW_EDGES: E[] = [
  ['ACT1', 'PC'], ['ACT2', 'PC'],
  ['PC', 'PROXY', '(1) HTTPS/TLS', 1],
  ['PC', 'SEDE_B', 'HTTPS · usuarios sede B', undefined, { dashed: true }],
  ['PROXY', 'FE_PAGES', 'HTTP interno :3000', 1],
  ['FE_PAGES', 'FE_SHARED', undefined, 1],
  ['FE_SHARED', 'FE_API', undefined, 1],
  ['FE_API', 'SEC', '(1) REST/JSON /api · cookies JWT', 1],
  ['SEC', 'C_ACC', 'autentica y autoriza', 1],
  ['SEC', 'C_VEN', undefined, 2],
  ['SEC', 'C_GES', undefined, 3],
  ['SEC', 'C_VOU', undefined, 4],
  // Aplicación → negocio
  ['C_ACC', 'S_ACC', undefined, 1],
  ['C_VEN', 'S_VEN', '(2) POST /api/orders', 2],
  ['C_VOU', 'S_VOU', '(4) POST /api/vouchers', 4],
  ['C_VOU', 'S_DSP', 'estado / ejecutar cola'],
  ['C_NV', 'S_NV'], ['C_INV', 'S_INV'], ['C_PRO', 'S_PRO'], ['C_PER', 'S_PER'],
  ['C_GES', 'S_EXP'],
  ['C_GES', 'S_REP', '(3) GET /api/reports/financial', 3],
  ['C_SED', 'S_SED'], ['C_NOT', 'S_NOT'],
  // Colaboración entre módulos
  ['S_VOU', 'S_VEN', 'getOrderById / assignSaleDocument', 4],
  ['S_NV', 'S_VEN', 'assignSaleDocument / cancelOrder'],
  ['S_VOU', 'S_SED', 'RUC, series, nextNumber', 4],
  ['S_NV', 'S_SED', 'serie NV, nextNumber'],
  ['S_VEN', 'S_INV', '(2) descuenta stock + movimiento', 2],
  ['S_VEN', 'S_NOT', 'alerta stock bajo (EDU-019)'],
  ['S_EXP', 'S_PRO', 'requireActive(proveedor)'],
  ['S_VOU', 'PDF', 'PDF A4', 4, { dashed: true }],
  ['S_NV', 'PDF', undefined, undefined, { dashed: true }],
  ['S_REP', 'PDF', 'PDF', 3, { dashed: true }],
  // Integración fiscal
  ['SCH', 'S_DSP', '(5) processDue()', 5],
  ['S_DSP', 'P_SUNAT', '(5) send(FiscalDocument) · solo FACTURA/BOLETA', 5],
  ['A_SUNAT', 'P_SUNAT', 'implementa', 5, { kind: 'implements', dashed: true }],
  ['A_SUNAT', 'SUNAT', 'propuesto (OSE real)', 5, { kind: 'proposed', dashed: true }],
  // Negocio → datos
  ['S_ACC', 'R_ACC', undefined, 1],
  ['S_VEN', 'R_VEN', '(2) venta + detalle + caja', 2],
  ['S_VOU', 'R_VOU', '(4) comprobante + pendiente', 4],
  ['S_DSP', 'R_VOU', '(5) ACEPTADO / RECHAZADO', 5],
  ['S_NV', 'R_NV'], ['S_INV', 'R_INV', undefined, 2], ['S_PRO', 'R_PRO'], ['S_PER', 'R_PER'], ['S_EXP', 'R_EXP'],
  ['S_REP', 'R_EXP', '(3) sumByDate / sumByCategory', 3],
  ['S_REP', 'R_VEN', '(3) findSalesBetween (solo lectura)', 3],
  ['S_SED', 'R_SED', undefined, 4],
  ['S_NOT', 'R_NOT'],
  ['S_ACC', 'REDIS', 'blacklist JWT', 1],
  // Datos → PostgreSQL
  ['R_ACC', 'T1', undefined, 1], ['R_VEN', 'T2', undefined, 2],
  ['R_INV', 'T2', '(2) UPDATE stock … version', 2],
  ['R_VOU', 'T3', undefined, 4], ['R_NV', 'T4'], ['R_EXP', 'T4', undefined, 3],
  ['R_PRO', 'T5'], ['R_PER', 'T5'], ['R_SED', 'T5', undefined, 4], ['R_NOT', 'T5'],
  ['BACKUP', 'T5', 'pg_dump', undefined, { dashed: true }],
  ['FE_PAGES', 'WA', 'compartir comprobante', undefined, { dashed: true }],
  // Escenarios
  ['CA1', 'STOCK', undefined, 2, { kind: 'scenario' }],
  ['CA2', 'STOCK', undefined, 2, { kind: 'scenario' }],
  ['STOCK', 'RESULT', undefined, 2, { kind: 'scenario' }],
  ['STOCK', 'R_INV', 'ProductVariantRepository (@Version)', undefined, { dashed: true, kind: 'scenario', color: COLORS.orange }],
  ['RESULT', 'GEH', '409 · ObjectOptimisticLockingFailureException', 2, { dashed: true, kind: 'scenario' }],
  ['LOCKS', 'S_SED', 'correlativo por serie', undefined, { dashed: true, kind: 'scenario', color: COLORS.orange }],
  ['LOCKS', 'R_VEN', 'findByIdForUpdate', undefined, { dashed: true, kind: 'scenario', color: COLORS.orange }],
  ['CONT', 'S_DSP', 'se implementa en', undefined, { dashed: true, kind: 'scenario', color: COLORS.purple }],
];

export const EDGES: ArchEdgeData[] = RAW_EDGES.map(([source, target, label, flow, extra]) => ({
  id: `${source}->${target}`,
  source,
  target,
  label,
  flow,
  kind: 'request',
  ...extra,
}));

// ─────────────────────────────────── Flujos ─────────────────────────────────
export interface FlowStep {
  title: string;
  text: string;
  nodes: string[];
  edges?: string[];
  code?: string;
}
export interface FlowDef {
  id: FlowId;
  name: string;
  short: string;
  color: string;
  summary: string;
  steps: FlowStep[];
}

const e = (s: string, t: string) => `${s}->${t}`;

export const FLOWS: FlowDef[] = [
  {
    id: 1, name: 'Acceso seguro', short: 'Puesto → proxy → Next.js → /api', color: FLOW_COLORS[1],
    summary: 'Cómo entra una solicitud: TLS en el borde, Next.js reescribe /api y Spring Security valida JWT y permisos.',
    steps: [
      { title: 'Puesto → Proxy HTTPS', text: 'El cajero abre https://localhost:8443. Caddy termina TLS (RNF-012) y es la única puerta de la sede.', nodes: ['ACT2', 'PC', 'PROXY'], edges: [e('ACT2', 'PC'), e('PC', 'PROXY')] },
      { title: 'Proxy → Next.js', text: 'El proxy reenvía por la red interna app-a al frontend (:3000). La pantalla se arma según los permisos del rol (usePermission).', nodes: ['PROXY', 'FE_PAGES', 'FE_SHARED'], edges: [e('PROXY', 'FE_PAGES'), e('FE_PAGES', 'FE_SHARED')] },
      { title: 'Rewrites /api/*', text: 'axios llama a /api/*; next.config.ts lo reescribe hacia backend-a:8080 con las cookies JWT. El navegador nunca ve el backend.', nodes: ['FE_SHARED', 'FE_API', 'SEC'], edges: [e('FE_SHARED', 'FE_API'), e('FE_API', 'SEC')], code: "rewrites: [{ source: '/api/:path*', destination: `${BACKEND_URL}/api/:path*` }]" },
      { title: 'JWT + lista de revocación', text: 'JwtAuthenticationFilter valida la firma y consulta Redis: si el token fue revocado (logout) la solicitud se rechaza.', nodes: ['SEC', 'C_ACC', 'S_ACC', 'REDIS'], edges: [e('SEC', 'C_ACC'), e('C_ACC', 'S_ACC'), e('S_ACC', 'REDIS')] },
      { title: '@PreAuthorize por permiso', text: 'Cada endpoint exige un permiso (p. ej. vouchers.create). Si el rol no lo tiene: 403 con mensaje, vía GlobalExceptionHandler.', nodes: ['SEC', 'GEH', 'C_ACC', 'R_ACC', 'T1'], edges: [e('S_ACC', 'R_ACC'), e('R_ACC', 'T1')], code: "@PreAuthorize(\"hasAuthority('vouchers.create')\")" },
    ],
  },
  {
    id: 2, name: 'Venta concurrente', short: 'POST /api/orders → @Version', color: FLOW_COLORS[2],
    summary: 'Dos cajeros venden la última unidad: la transacción y el bloqueo optimista garantizan que el stock nunca sea negativo.',
    steps: [
      { title: 'Dos ventas en paralelo', text: 'Cajero A1 y Cajero A2 envían POST /api/orders por la misma última plancha.', nodes: ['CA1', 'CA2', 'STOCK'], edges: [e('CA1', 'STOCK'), e('CA2', 'STOCK')] },
      { title: 'Controlador → OrderService', text: 'OrderController delega en OrderService.createOrder, anotado con @Transactional: venta, detalle, pago y stock son una sola unidad.', nodes: ['SEC', 'C_VEN', 'S_VEN'], edges: [e('SEC', 'C_VEN'), e('C_VEN', 'S_VEN')] },
      { title: 'Descuento de stock', text: 'OrderService descuenta stock en ProductVariantService y registra el movimiento (EDU-020).', nodes: ['S_VEN', 'S_INV', 'R_INV'], edges: [e('S_VEN', 'S_INV'), e('S_INV', 'R_INV')] },
      { title: 'UPDATE … WHERE version = ?', text: 'Hibernate escribe con la versión leída. La primera venta gana e incrementa version; la segunda no encuentra la fila con su versión.', nodes: ['R_INV', 'R_VEN', 'T2'], edges: [e('R_INV', 'T2'), e('S_VEN', 'R_VEN'), e('R_VEN', 'T2')], code: 'UPDATE product_variants SET stock = 0, version = 8 WHERE id = 42 AND version = 7' },
      { title: '201 y 409', text: 'Una venta confirma (201). La otra lanza ObjectOptimisticLockingFailureException → la transacción revierte → GlobalExceptionHandler responde 409 «refresque el stock».', nodes: ['STOCK', 'RESULT', 'GEH'], edges: [e('STOCK', 'RESULT'), e('RESULT', 'GEH')] },
    ],
  },
  {
    id: 3, name: 'Reporte financiero', short: 'GET /api/reports/financial', color: FLOW_COLORS[3],
    summary: 'Consulta de solo lectura sobre la base de datos de la sede: ventas vs gastos, JSON para el gráfico o PDF.',
    steps: [
      { title: 'Pantalla /reports', text: 'El administrador abre Reportes → Ventas y gastos. FinancialReport dibuja con @mui/x-charts.', nodes: ['FE_PAGES', 'FE_SHARED', 'FE_API'], edges: [e('FE_PAGES', 'FE_SHARED'), e('FE_SHARED', 'FE_API')] },
      { title: 'Permiso reports.read', text: 'Solo roles con reports.read llegan a ReportController; un cajero recibe 403.', nodes: ['SEC', 'C_GES'], edges: [e('FE_API', 'SEC'), e('SEC', 'C_GES')] },
      { title: 'FinancialReportService', text: 'Calcula mensual, anual con % de crecimiento, rango de fechas y gastos por categoría.', nodes: ['C_GES', 'S_REP'], edges: [e('C_GES', 'S_REP')] },
      { title: 'Consultas de solo lectura', text: 'sumByDate / sumByCategory sobre tb_gastos y findSalesBetween sobre orders. No modifica nada.', nodes: ['S_REP', 'R_EXP', 'R_VEN', 'T4', 'T2'], edges: [e('S_REP', 'R_EXP'), e('S_REP', 'R_VEN'), e('R_EXP', 'T4'), e('R_VEN', 'T2')] },
      { title: 'JSON o PDF', text: 'Devuelve JSON para el gráfico o el PDF A4 generado con OpenPDF.', nodes: ['S_REP', 'PDF'], edges: [e('S_REP', 'PDF')] },
    ],
  },
  {
    id: 4, name: 'Emisión de comprobante', short: 'comprobante + pendiente en una transacción', color: FLOW_COLORS[4],
    summary: 'La factura o boleta se registra y queda en cola en la MISMA transacción; el PDF sale de inmediato aunque SUNAT esté caído.',
    steps: [
      { title: 'POST /api/vouchers', text: 'El cajero elige la venta (SaleSelector) y emite FACTURA o BOLETA. Requiere vouchers.create.', nodes: ['FE_PAGES', 'SEC', 'C_VOU', 'S_VOU'], edges: [e('SEC', 'C_VOU'), e('C_VOU', 'S_VOU')] },
      { title: 'Una venta, un documento', text: 'assignSaleDocument bloquea la venta con findByIdForUpdate: dos cajeros no pueden emitir dos comprobantes de la misma venta.', nodes: ['S_VOU', 'S_VEN', 'LOCKS'], edges: [e('S_VOU', 'S_VEN')], code: 'SELECT … FROM orders WHERE id = ? FOR UPDATE' },
      { title: 'Correlativo por serie', text: 'DocumentNumberingService bloquea la fila de la serie (F001/B001) y entrega el siguiente número. UNIQUE(tipo, serie, número).', nodes: ['S_VOU', 'S_SED', 'R_SED', 'T5'], edges: [e('S_VOU', 'S_SED'), e('S_SED', 'R_SED'), e('R_SED', 'T5')] },
      { title: 'Comprobante + pendiente', text: 'Se guardan tb_comprobantes, su detalle y una fila PENDIENTE en tb_cola_envio_comprobantes en la misma transacción (RNF-002).', nodes: ['S_VOU', 'R_VOU', 'T3'], edges: [e('S_VOU', 'R_VOU'), e('R_VOU', 'T3')] },
      { title: 'PDF A4 inmediato', text: 'El PDF sale al instante (RNF-004 / RNF-006): no depende de la respuesta de SUNAT.', nodes: ['S_VOU', 'PDF', 'CONT'], edges: [e('S_VOU', 'PDF')] },
    ],
  },
  {
    id: 5, name: 'Envío a SUNAT', short: 'scheduler → SunatGateway → estado', color: FLOW_COLORS[5],
    summary: 'Proceso asíncrono por sede: toma pendientes, los envía por el puerto y reintenta con espera exponencial.',
    steps: [
      { title: '@Scheduled processDue()', text: 'FiscalDispatchScheduler se dispara cada dispatch-interval-ms (15 s) dentro de la instancia.', nodes: ['SCH', 'S_DSP'], edges: [e('SCH', 'S_DSP')] },
      { title: 'Pendientes vencidos', text: 'FiscalDispatchService lee los pendientes con next_attempt_at ≤ ahora, bloqueándolos (FOR UPDATE) para no enviarlos dos veces.', nodes: ['S_DSP', 'R_VOU', 'T3'], edges: [e('S_DSP', 'R_VOU'), e('R_VOU', 'T3')] },
      { title: 'Puerto SunatGateway', text: 'Envía un FiscalDocument por el puerto. FiscalDocument rechaza NOTA_VENTA: solo FACTURA/BOLETA cruzan la frontera.', nodes: ['S_DSP', 'P_SUNAT'], edges: [e('S_DSP', 'P_SUNAT')] },
      { title: 'Adaptador → SUNAT', text: 'SimulatedSunatGateway responde (o simula la caída). Un adaptador OSE real se conectaría aquí sin tocar el negocio.', nodes: ['P_SUNAT', 'A_SUNAT', 'SUNAT'], edges: [e('A_SUNAT', 'P_SUNAT'), e('A_SUNAT', 'SUNAT')] },
      { title: 'ACEPTADO / RECHAZADO o reintento', text: 'Con respuesta: actualiza el estado. Sin respuesta: intentos+1 y próximo intento en 30 s·2ⁿ (máx. 30 min).', nodes: ['S_DSP', 'R_VOU', 'T3', 'CONT'], edges: [e('S_DSP', 'R_VOU')], code: 'delay = min(30 · 2^(n-1), 1800) s' },
    ],
  },
];

export const nodeById = Object.fromEntries(NODES.map((n) => [n.id, n])) as Record<string, ArchNodeData>;
