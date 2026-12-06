# Arquitectura Koda Web

Página interactiva con la **arquitectura final del Sistema Logístico Titon (SLT)**, Grupo KODA.

El SLT es un sistema web para Servicios Generales Titon (venta de planchas, tubos y canaletas en Arequipa). Su arquitectura combina:

- **Cliente-servidor web:** cada sede es una instancia independiente con su propio RUC y base de datos.
- **Monolito modular por capas:** presentación (Next.js) → controladores REST → servicios → repositorios → PostgreSQL.
- **Integración fiscal asíncrona:** el comprobante se guarda primero y se envía a SUNAT después, con reintentos.

La página muestra el diagrama de componentes y permite recorrer sus 5 flujos paso a paso: acceso seguro, venta concurrente, reporte financiero, emisión de comprobante y envío a SUNAT.

**Tecnologías:** Vite · React · TypeScript · React Flow · Framer Motion.

## Instalación

Requisito: Node.js 18 o superior.

```bash
git clone https://github.com/ianthony4/Arquitectura_Koda_Web.git
cd Arquitectura_Koda_Web
npm install
npm run dev
```

Abrir **http://localhost:5180**.

## Uso

| Tecla | Acción |
|---|---|
| `1`–`5` | Abrir un flujo |
| `→` / `←` | Avanzar / retroceder pasos |
| `Esc` | Limpiar |
| `P` | Mostrar / ocultar panel lateral |
| `Ctrl K` | Buscar componente |

Clic en cualquier componente para ver su detalle.

> Si la carpeta `KODA-main` (código del sistema) está junto a este proyecto, `npm run dev` lee el código real y actualiza el diagrama; si no, usa el índice incluido en `src/data/code-index.json`.
