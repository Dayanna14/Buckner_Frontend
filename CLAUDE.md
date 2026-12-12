# RedBeca (Buckner_Frontend) — reglas para Claude Code

App de gestión de la casa (residencia juvenil). Angular 21 + Angular Material. Backend: `C:\Proyectos\Buckner_backend` (Spring Boot, puerto 8087).
Habla con Dayis en español simple, tuteando.

## Regla principal: TODO como EcoRecicla
- Copiar el estilo de `C:\Proyectos\EcoRecicla_Frontend` (solo leerlo, NO modificarlo).
- Si algo nuevo es necesario (que no se usó en Eco), avisar antes y explicar por qué.
- Componentes: una carpeta por módulo en `src/app/components/<modulo>component/` con padre + `list`, `insert`, `update`, `buscar` (como `rolcomponent` de Eco).
  - Padre: `<app-menucomponent>` + `<router-outlet>`.
  - List: `MatTableDataSource` + `MatPaginator`, eliminar con `MatDialog` + `ng-template`, snackbar `noti-exito` / `noti-advertencia` / `noti-error`.
  - Insert/Update: `FormBuilder` + `Validators`, `ChangeDetectorRef.detectChanges()` después de cada respuesta.
- Services y models ya existen (`src/app/services`, `src/app/models`). No inventar endpoints: revisar los controllers del backend.

## Una sola app, vistas por rol
- Roles: `ADMIN` (la asistenta), `DELEGADA`, `USUARIA`. La delegada también es usuaria.
- Rutas en `app.routes.ts` con `canActivate: [authGuard, roleGuard]` y `data: { roles: [...] }`.
- `menucomponent` ya cambia según el rol (barra lateral ADMIN / barra abajo chicas).
- Páginas de la asistenta usan `<main class="pagina">`; páginas de las chicas `<main class="pagina-movil">`.

## Diseño (Figma "App final")
- Paleta Cosmos: variables `--rb-*` en `src/styles.css`. NUNCA rosado.
- Fuentes: Fraunces (títulos), Nunito (texto), Caveat (`.saludo`), JetBrains Mono (`.mono`, montos y códigos).
- Esquinas 16 px botones / 20 px tarjetas (`.tarjeta`, `.tarjeta-destacada`, `.btn-brillo`).
- Tarjetas de una misma fila con la misma altura, sin huecos.
- Nombres de ejemplo: Ana, Bea, Luna, Dani, Sofi, Vale, Mía. Nunca nombres reales.

## Orden de trabajo
1. ✓ Base: login, bienvenida, menú, inicio.
2. Módulos de la asistenta: chicas → zonas → limpieza (turnos) → platos → menús → despensa → compras → facturas → avisos.
3. Vistas de las chicas: hoy, mi zona, por recibir, menú del mes, compras, subir factura, despensa, roles del mes, avisos, asistente Yady.

## Comprobar
- `ng build` sin errores antes de decir que algo está listo.
- No subir claves ni contraseñas al código.
