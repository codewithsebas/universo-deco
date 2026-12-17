# Universo Deco · tienda online y panel administrativo

Next.js 16 (App Router, Cache Components) + Supabase (Postgres, Auth, Storage) + Tailwind 4 + shadcn/ui.

## Puesta en marcha

```bash
pnpm install
pnpm dev
```

### Variables de entorno (`.env.local`, solo servidor)

| Variable | Uso |
|---|---|
| `SUPABASE_URL` | URL del proyecto |
| `SUPABASE_PUBLISHABLE_KEY` | Sesiones del panel (Supabase Auth) |
| `SUPABASE_SECRET_KEY` | Acceso del servidor a la base (nunca llega al navegador) |
| `SUPABASE_JWKS_URL` | Verificación de JWT (la usa `@supabase/ssr`) |
| `WOMPI_PUBLIC_KEY` | Llave pública de Wompi (`pub_test_…` o `pub_prod_…`) — **pendiente** |
| `WOMPI_INTEGRITY_SECRET` | Secreto de integridad (`test_integrity_…` / `prod_integrity_…`) — **pendiente** |
| `WOMPI_EVENTS_SECRET` | Secreto de eventos (`test_events_…` / `prod_events_…`) — **pendiente** |
| `SITE_URL` | Opcional: dominio público para las URL de retorno de pago |

Sin las tres variables de Wompi el pago en línea no se ofrece en el checkout (no se simula). En Wompi configura la URL de eventos `https://<dominio>/api/webhooks/wompi`.

### Primer acceso al panel

Entra a `/panel`. Si no existe ningún usuario, `/panel/registro` crea la cuenta del **propietario** (solo funciona una vez). Desde *Usuarios y permisos* se crean los demás.

## Arquitectura

- **Base de datos**: migraciones en `supabase/migrations/`. RLS activo en todas las tablas **sin políticas**: solo el servidor (clave secreta) lee y escribe. La lógica crítica vive en funciones transaccionales de Postgres:
  - `place_order` — precios, stock, cupón y envío calculados en la base; bloqueo de filas para evitar sobreventa; descuenta inventario y registra movimientos.
  - `set_order_status` — flujo de estados; cancelar restituye inventario y el uso del cupón.
  - `record_payment` — idempotente por referencia; aprueba, rechaza (libera stock) o reembolsa.
  - `adjust_stock` — entradas, salidas y conteos con historial.
  - `quote_cart`, `sales_stats`.
- **Tienda** (`app/(tienda)`): catálogo cacheado con `"use cache"` + `cacheTag("catalog")`, invalidado desde el panel con `updateTag`. El carrito vive en el navegador (solo IDs y cantidades); el servidor recotiza todo.
- **Panel** (`app/panel/(admin)`): protegido por `proxy.ts` (comprobación optimista) y por `requireStaff`/`authorize` en cada página y Server Action (rol activo en `staff`). Roles: propietario, administrador, ventas, bodega (`lib/permissions.ts`).
- **Escáner** (`/panel/escaner`): cámara con `BarcodeDetector` nativo o ZXing como respaldo, lectores USB/Bluetooth en modo teclado, entrada manual, entradas/salidas de inventario y asociación de códigos nuevos.
- **Pagos**: Wompi Web Checkout con firma de integridad, verificación de transacción al volver y webhook firmado (`lib/payments/wompi.ts`). Transferencia (activable al registrar los datos bancarios) y pago en el local.
