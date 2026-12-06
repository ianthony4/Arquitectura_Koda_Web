// Trazabilidad requisito → código → frontend → diagrama → verificación
// Fuente: ENTREGA_FINAL_SLT.md y CAMBIOS_ARQUITECTURA.md (Hito 3).

export type ReqStatus = 'implementado' | 'heredado' | 'parcial' | 'futuro';

export interface Requirement {
  id: string;
  title: string;
  type: 'EDU' | 'RNF';
  status: ReqStatus;
  spec?: string;
  code?: string;
  frontend?: string;
  nodes: string[];
  verification?: string;
}

export const REQUIREMENTS: Requirement[] = [
  { id: 'EDU-001', title: 'Usuarios', type: 'EDU', status: 'implementado', spec: 'ESP-001-1..4', code: 'user/* · /users · AuthService (registro público deshabilitado)', frontend: '/users', nodes: ['C_ACC', 'S_ACC', 'R_ACC', 'T1'], verification: 'E2E: login, alta de cajera, 403 por rol' },
  { id: 'EDU-002', title: 'Ventas', type: 'EDU', status: 'implementado', spec: 'ESP-002-1..4', code: 'order/*, cash/* · /orders, /cash/* · Yape/efectivo/tarjeta', frontend: '/cash', nodes: ['C_VEN', 'S_VEN', 'R_VEN', 'T2'], verification: 'E2E: 3 ventas; concurrencia 201/409' },
  { id: 'EDU-003', title: 'Comprobantes', type: 'EDU', status: 'implementado', spec: 'ESP-003-1 registro · 003-2 consulta · 003-3 anulación · 003-4 PDF', code: 'voucher/* · POST /vouchers, GET /vouchers, POST /vouchers/{id}/cancel, GET /vouchers/{id}/pdf, /fiscal-dispatch/*', frontend: '/vouchers', nodes: ['C_VOU', 'S_VOU', 'S_DSP', 'R_VOU', 'T3', 'SCH', 'P_SUNAT', 'A_SUNAT'], verification: 'E2E + VoucherRulesTest' },
  { id: 'EDU-004', title: 'Inventario', type: 'EDU', status: 'implementado', spec: 'ESP-004-1..4', code: 'product/* · /product-variants/{id}/stock/add·subtract, StockMovementService', frontend: '/products', nodes: ['C_INV', 'S_INV', 'R_INV', 'T2'], verification: 'E2E: stock repuesto al anular' },
  { id: 'EDU-005', title: 'Materiales', type: 'EDU', status: 'implementado', spec: 'ESP-005', code: 'product/* (Producto = material; color/talla = acabado/medida)', frontend: '/products («Materiales»)', nodes: ['C_INV', 'S_INV'], verification: 'E2E: alta de material y variante' },
  { id: 'EDU-006', title: 'Proveedores', type: 'EDU', status: 'implementado', spec: 'ESP-006-1..4', code: 'supplier/* · /suppliers (RUC único válido, baja lógica)', frontend: '/suppliers', nodes: ['C_PRO', 'S_PRO', 'R_PRO', 'T5'], verification: 'E2E: 201 / 409 / 422' },
  { id: 'EDU-007', title: 'Categorías', type: 'EDU', status: 'implementado', spec: 'ESP-007-1..4', code: 'category/* · /categories', frontend: '/categories', nodes: ['C_INV', 'S_INV'], verification: 'E2E: alta de categoría' },
  { id: 'EDU-008', title: 'Gastos', type: 'EDU', status: 'implementado', spec: 'ESP-008-1..4', code: 'expense/* · /expenses (filtros, total, eliminación lógica)', frontend: '/expenses', nodes: ['C_GES', 'S_EXP', 'R_EXP', 'T4'], verification: 'E2E: total 420.5 → 300 tras eliminar' },
  { id: 'EDU-009', title: 'Personal', type: 'EDU', status: 'implementado', spec: 'ESP-009-1..4', code: 'employee/* · /employees (regex de documento y teléfono)', frontend: '/employees', nodes: ['C_PER', 'S_PER', 'R_PER', 'T5'], verification: 'E2E: 201 / 400 / 409' },
  { id: 'EDU-010', title: 'Reportes', type: 'EDU', status: 'implementado', spec: 'ESP-010-1 mensual · 010-2 anual · 010-3 gráficos · 010-4 ventas y gastos · 010-5 fechas', code: 'report/* · /reports/financial/monthly·annual·range (+ /pdf)', frontend: '/reports → «Ventas y gastos»', nodes: ['C_GES', 'S_REP', 'R_EXP', 'R_VEN'], verification: 'E2E + FinancialGrowthTest' },
  { id: 'EDU-011', title: 'Locales', type: 'EDU', status: 'implementado', spec: 'RNF-005, RNF-008', code: 'storeconfig/* (RUC, razón social, sede, series), StoreConfigBootstrap; docker-compose.sedes.yml', frontend: '/settings → Datos de la tienda', nodes: ['C_SED', 'S_SED', 'R_SED', 'SEDE_B'], verification: 'E2E: SEDE-A y RUC; compose validado' },
  { id: 'EDU-012', title: 'Notas de venta', type: 'EDU', status: 'implementado', spec: 'ESP-012-1..4', code: 'salenote/* · /sale-notes (+ /cancel, /pdf)', frontend: '/sale-notes', nodes: ['C_NV', 'S_NV', 'R_NV', 'T4'], verification: 'E2E + ArchitectureRulesTest' },
  { id: 'EDU-013', title: 'Remuneraciones', type: 'EDU', status: 'futuro', nodes: ['F1'] },
  { id: 'EDU-014', title: 'Órdenes de producción', type: 'EDU', status: 'futuro', nodes: ['F1'] },
  { id: 'EDU-015', title: 'Procesos de producción', type: 'EDU', status: 'futuro', nodes: ['F1'] },
  { id: 'EDU-016', title: 'Maquinaria', type: 'EDU', status: 'futuro', nodes: ['F1'] },
  { id: 'EDU-017', title: 'Avance de producción', type: 'EDU', status: 'futuro', nodes: ['F1'] },
  { id: 'EDU-018', title: 'Almacenes', type: 'EDU', status: 'futuro', nodes: ['F1'] },
  { id: 'EDU-019', title: 'Alertas de stock', type: 'EDU', status: 'heredado', code: 'DashboardController /low-stock, notificaciones SSE', frontend: '/dashboard, /notifications', nodes: ['S_VEN', 'S_NOT', 'C_NOT'], verification: 'Heredado' },
  { id: 'EDU-020', title: 'Movimientos de stock', type: 'EDU', status: 'heredado', code: 'StockMovementService', frontend: '/products', nodes: ['S_INV', 'R_INV'], verification: 'Heredado' },
  { id: 'EDU-021', title: 'Órdenes de compra', type: 'EDU', status: 'futuro', nodes: ['F1'] },
  { id: 'EDU-022', title: 'Asignación de personal', type: 'EDU', status: 'futuro', nodes: ['F1'] },
  { id: 'EDU-023', title: 'Horas trabajadas', type: 'EDU', status: 'futuro', nodes: ['F1'] },
  { id: 'EDU-024', title: 'Clientes', type: 'EDU', status: 'futuro', nodes: ['F1'] },
  { id: 'EDU-025', title: 'Cotizaciones', type: 'EDU', status: 'futuro', nodes: ['F1'] },
  { id: 'EDU-026', title: 'Roles', type: 'EDU', status: 'heredado', code: 'role/* · /roles; roles ADMINISTRADOR y CAJERO', frontend: '/roles', nodes: ['SEC', 'C_ACC', 'S_ACC'], verification: 'E2E: 403 al cajero' },
  { id: 'EDU-027', title: 'Permisos', type: 'EDU', status: 'heredado', code: '@PreAuthorize por permiso (52 permisos)', frontend: 'usePermission + navigation.ts', nodes: ['SEC', 'FE_SHARED', 'C_ACC'], verification: 'E2E: 403 al cajero' },

  { id: 'RNF-002', title: 'Tolerancia a caídas de SUNAT', type: 'RNF', status: 'implementado', code: 'FiscalDispatch, FiscalDispatchScheduler, SunatGateway', frontend: 'Estado de la cola en /vouchers', nodes: ['SCH', 'S_DSP', 'P_SUNAT', 'CONT'], verification: 'E2E caída → aceptado' },
  { id: 'RNF-004', title: 'PDF inmediato', type: 'RNF', status: 'implementado', code: 'A4DocumentPdfRenderer', frontend: 'Abre el PDF al emitir', nodes: ['PDF'], verification: 'PDF revisado visualmente' },
  { id: 'RNF-005', title: 'Datos separados por local', type: 'RNF', status: 'implementado', code: 'Una instancia por sede (docker-compose.sedes.yml)', nodes: ['SEDE_B', 'S_SED'], verification: 'Compose validado' },
  { id: 'RNF-006', title: 'Formato A4', type: 'RNF', status: 'implementado', code: 'A4DocumentPdfRenderer', nodes: ['PDF'], verification: 'PDF revisado visualmente' },
  { id: 'RNF-007', title: 'Compartir por WhatsApp (opcional)', type: 'RNF', status: 'implementado', code: 'Enlace wa.me con el resumen del documento', frontend: 'Botón en comprobantes y notas', nodes: ['WA'], verification: 'Manual' },
  { id: 'RNF-008', title: 'Instalación por sede', type: 'RNF', status: 'parcial', code: 'Despliegue por instancia (local o VM en nube)', nodes: ['SEDE_B'], verification: 'Pendiente conciliar local vs nube' },
  { id: 'RNF-009', title: 'Aislamiento fiscal / interno', type: 'RNF', status: 'implementado', code: 'Tablas fiscales vs internas', nodes: ['T3', 'T4'], verification: 'ArchitectureRulesTest' },
  { id: 'RNF-010', title: 'Notas de venta nunca a SUNAT', type: 'RNF', status: 'implementado', code: 'FiscalDocument rechaza NOTA_VENTA; salenote sin imports de voucher', nodes: ['S_NV', 'P_SUNAT', 'T4'], verification: 'ArchitectureRulesTest, VoucherRulesTest' },
  { id: 'RNF-011', title: 'Respaldo diario', type: 'RNF', status: 'parcial', code: 'backup-a/b (pg_dump cada 24 h, 7 días)', nodes: ['BACKUP'], verification: 'Compose validado; RTO ≤ 2 h no medido' },
  { id: 'RNF-012', title: 'HTTPS y hash de contraseñas', type: 'RNF', status: 'implementado', code: 'Caddy TLS; BCrypt; cookies Secure', nodes: ['PROXY', 'SEC', 'REDIS'], verification: 'Configuración' },
  { id: 'RNF-013', title: 'Concurrencia (≥ 15 usuarios)', type: 'RNF', status: 'parcial', code: '@Version, FOR UPDATE (venta↔documento, series, cola), 409', frontend: 'Mensaje «refresque»', nodes: ['STOCK', 'RESULT', 'LOCKS', 'CARGA'], verification: 'E2E paralelo ✓ · prueba de carga pendiente' },
  { id: 'RNF-014', title: 'Navegadores soportados', type: 'RNF', status: 'implementado', code: 'Chrome · Firefox · Edge · Brave', nodes: ['PC'] },
  { id: 'RNF-016', title: 'Windows 10/11', type: 'RNF', status: 'implementado', code: 'Cliente web, sin instalación', nodes: ['PC'] },
  { id: 'RNF-017', title: 'Stack backend', type: 'RNF', status: 'parcial', code: 'Implementado en Java 21 / Spring Boot 4 (el catálogo aún dice Node.js)', nodes: ['SEC'], verification: 'Pendiente actualizar documento' },
  { id: 'RNF-019', title: 'Impresión de documentos', type: 'RNF', status: 'implementado', code: 'A4DocumentPdfRenderer · EscPosPrintService', nodes: ['PDF', 'S_VEN'] },
];

export interface Change {
  n: number;
  before: string;
  after: string;
  why: string;
  nodes: string[];
  kind: 'propuesto→implementado' | 'nuevo' | 'corrección';
}

export const CHANGES: Change[] = [
  { n: 1, kind: 'propuesto→implementado', before: 'Comprobantes (recuadro discontinuo, EDU-003)', after: 'Módulo voucher: VoucherController, VoucherService, VoucherRepository; tablas tb_comprobantes, detalles y anulaciones', why: 'EDU-003 (crear, ver, anular, PDF) no existía en KODA.', nodes: ['C_VOU', 'S_VOU', 'R_VOU', 'T3'] },
  { n: 2, kind: 'propuesto→implementado', before: 'Pendientes fiscales (tabla propuesta)', after: 'tb_cola_envio_comprobantes (entidad FiscalDispatch)', why: 'RNF-002: separar el registro del comprobante de su envío.', nodes: ['T3', 'R_VOU'] },
  { n: 3, kind: 'propuesto→implementado', before: 'Proceso de envío · un proceso por sede · reintentos', after: 'FiscalDispatchScheduler (@Scheduled) + FiscalDispatchService con espera exponencial (30 s·2ⁿ, máx. 30 min)', why: 'El Hito 3 dejaba pendiente el mecanismo de reintento y su ubicación.', nodes: ['SCH', 'S_DSP'] },
  { n: 4, kind: 'propuesto→implementado', before: 'Flecha directa Proceso de envío → SUNAT', after: 'Puerto SunatGateway + adaptador SimulatedSunatGateway (app.sunat.mode=simulated)', why: 'Sin credenciales OSE: el puerto aísla el negocio y el simulador permite tumbar SUNAT.', nodes: ['P_SUNAT', 'A_SUNAT', 'SUNAT'] },
  { n: 5, kind: 'propuesto→implementado', before: 'Proxy HTTPS genérico', after: 'proxy-a / proxy-b (Caddy, TLS) en docker-compose.sedes.yml', why: 'RNF-012: concretar el componente de borde por instancia.', nodes: ['PROXY'] },
  { n: 6, kind: 'propuesto→implementado', before: 'Respaldo secundario · 24 h · RTO ≤ 2 h', after: 'backup-a / backup-b: pg_dump diario, retención 7 días, volumen propio', why: 'RNF-011. El RTO ≤ 2 h no está medido.', nodes: ['BACKUP'] },
  { n: 7, kind: 'propuesto→implementado', before: 'Instancia B · mismo diseño', after: 'Instancia B completa con series F002/B002/NV02 y redes internas', why: 'EDU-011 / RNF-005: series distintas por sede.', nodes: ['SEDE_B'] },
  { n: 8, kind: 'propuesto→implementado', before: 'Ventas simultáneas · prueba pendiente', after: 'Prueba ejecutada: una 201, otra 409 (GlobalExceptionHandler)', why: 'Antes el conflicto llegaba como 400 con mensaje técnico.', nodes: ['RESULT', 'GEH'] },
  { n: 9, kind: 'nuevo', before: '—', after: 'Módulo salenote (Controller/Service/Repository, tb_notas_venta)', why: 'EDU-012 sin dependencia hacia SUNAT (RNF-009/010).', nodes: ['C_NV', 'S_NV', 'R_NV', 'T4'] },
  { n: 10, kind: 'nuevo', before: '—', after: 'FiscalDocument rechaza NOTA_VENTA', why: 'Segunda barrera de RNF-010.', nodes: ['P_SUNAT'] },
  { n: 11, kind: 'nuevo', before: '—', after: 'orders.sale_document_type/ref + assignSaleDocument (FOR UPDATE)', why: 'Una venta admite un documento vigente; evita doble emisión.', nodes: ['S_VEN', 'LOCKS'] },
  { n: 12, kind: 'nuevo', before: '—', after: 'Módulo numbering: DocumentNumberingService + tb_series_documentos', why: 'Correlativo por tipo+serie con bloqueo pesimista.', nodes: ['S_SED', 'R_SED'] },
  { n: 13, kind: 'nuevo', before: '—', after: 'store_config con datos de sede + StoreConfigBootstrap (APP_BRANCH_*)', why: 'EDU-011: cada instancia conoce su RUC y series.', nodes: ['S_SED', 'C_SED'] },
  { n: 14, kind: 'nuevo', before: 'Otros módulos / diseño objetivo', after: 'Módulos supplier, employee, expense', why: 'EDU-006, EDU-009, EDU-008.', nodes: ['S_PRO', 'S_PER', 'S_EXP'] },
  { n: 15, kind: 'nuevo', before: '—', after: 'FinancialReportService + /reports/financial/*', why: 'EDU-010 con PDF.', nodes: ['S_REP'] },
  { n: 16, kind: 'nuevo', before: '—', after: 'A4DocumentPdfRenderer (common)', why: 'RNF-006 / RNF-019: PDF inmediato.', nodes: ['PDF'] },
  { n: 17, kind: 'corrección', before: 'Permiso denegado → 400', after: 'GlobalExceptionHandler con 403 / 409 / 422 / validación', why: 'Mensajes y códigos correctos.', nodes: ['GEH'] },
  { n: 18, kind: 'corrección', before: 'CashRegisterController usaba el repositorio', after: 'CashRegisterService', why: 'Se eliminó la violación de capas.', nodes: ['S_VEN', 'C_VEN'] },
  { n: 19, kind: 'corrección', before: 'Solo SUPERADMIN', after: 'Roles ADMINISTRADOR (ACT-001) y CAJERO (ACT-002)', why: 'Pantallas por rol del Hito 3.', nodes: ['S_ACC', 'ACT1', 'ACT2'] },
  { n: 20, kind: 'corrección', before: 'Purga de permisos suppliers.* en cada arranque', after: 'Purga retirada', why: 'EDU-006 los necesita.', nodes: ['S_ACC', 'S_PRO'] },
  { n: 21, kind: 'corrección', before: '/auth/register asignaba un rol USER inexistente', after: 'Auto-registro deshabilitado por defecto', why: 'EDU-001: las cuentas las crea el administrador.', nodes: ['S_ACC'] },
];

export const PENDING_DECISIONS = [
  { title: 'RNF-017', text: 'El catálogo aún indica Node.js para el backend; la implementación es Java 21 / Spring Boot 4.' },
  { title: 'RNF-008', text: 'Instalación local por sede frente a la nube: el despliegue por instancia funciona igual en un servidor local o una VM.' },
  { title: 'Comunicación de baja', text: 'Se registra requiere_baja_sunat al anular un comprobante aceptado, pero el envío de la baja no está implementado.' },
  { title: 'Adaptador OSE real', text: 'Requiere credenciales y certificado digital del emisor.' },
  { title: 'Prueba de carga', text: 'RNF-013: meta ≥ 15 usuarios simultáneos por sede, aún sin medir.' },
  { title: 'RTO ≤ 2 h', text: 'RNF-011: el respaldo existe, el tiempo de recuperación no está medido.' },
];

export const STYLE_PILLARS = [
  { title: 'Cliente-servidor web distribuido', text: 'Los puestos usan el navegador; cada sede es una instancia completa e independiente.', color: '#1F4E79' },
  { title: 'Monolito modular por capas', text: 'Presentación → Aplicación → Negocio → Datos, con módulos por área del negocio.', color: '#1D6B57' },
  { title: 'Integración fiscal asíncrona', text: 'El comprobante se guarda primero; un proceso lo envía después por un puerto/adaptador.', color: '#5B3A8C' },
];
