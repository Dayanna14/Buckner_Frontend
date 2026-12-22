# RedBeca · ¿El front cumple los 154 requisitos?

Revisión del 22-12-2026. Cada requisito funcional del documento de requisitos (capítulo 7) se comparó con las pantallas del front (`src/app/app.routes.ts`) y con los endpoints del backend. Después de la primera revisión se agregaron las pantallas que faltaban, solo en el front: el backend no se cambió.

- ✅ **Cumple:** hay una pantalla para hacerlo o la app lo hace sola (tarea automática del backend).
- 🟡 **Parcial:** se puede hacer, pero falta una parte de lo que pide el requisito.

> Muchas consultas del front filtran la lista completa en el navegador en lugar de llamar al endpoint de búsqueda del backend. El resultado es el mismo.

## Resumen

| Épica | Requisitos | ✅ | 🟡 |
|---|---|---|---|
| EP-01 Usuarias | RF-01 a RF-10 | 10 | 0 |
| EP-02 Roles y delegadas | RF-11 a RF-22 | 12 | 0 |
| EP-03 Zonas y rotaciones | RF-23 a RF-37 | 15 | 0 |
| EP-04 Entrega de limpieza | RF-38 a RF-53 | 16 | 0 |
| EP-05 Menús | RF-54 a RF-65 | 12 | 0 |
| EP-06 Platos | RF-66 a RF-74 | 9 | 0 |
| EP-07 Compras y rendiciones | RF-75 a RF-90 | 15 | 1 |
| EP-08 Productos e inventario | RF-91 a RF-101 | 11 | 0 |
| EP-09 Basura | RF-102 a RF-109 | 8 | 0 |
| EP-10 Avisos | RF-110 a RF-120 | 11 | 0 |
| EP-11 Gastos y reportes | RF-121 a RF-132 | 12 | 0 |
| EP-12 Ingreso y egreso | RF-133 a RF-142 | 10 | 0 |
| EP-13 Consultas de apoyo | RF-143 a RF-154 | 12 | 0 |
| **Total** | **154** | **153** | **1** |

## Lo único que queda a medias

- 🟡 **RF-86 Evidencias alternativas.** Se puede subir otra foto de la boleta, pero el backend no tiene un campo para marcarla como «evidencia alternativa». Si un gasto no tiene boleta, se usa la justificación y su autorización (RF-123).

## Lo que se agregó en esta revisión

| Requisitos | Qué se puede hacer ahora | Dónde (ruta) | Backend que usa |
|---|---|---|---|
| RF-17, RF-18, RF-19, RF-143 | Ver quiénes pueden ser delegadas, sortear entre las que menos veces lo fueron, y aprobar o rechazar con motivo. Al aprobar, se abre «Programar periodo» con la candidata elegida. | `/delegadas/sorteo` (también desde el Panel y desde Delegadas) | `/api/propuestas-delegacion` |
| RF-54 a RF-58 | Botón «Armar la semana sola» o «Rehacer propuesta» en Armar menú. Avisa de los platos que se repiten de los últimos 30 días. Las restricciones pendientes ya bloqueaban el envío. | `/cocina/armar` | `POST /api/menus-semanales/generar`, `/repetidos/{id}` |
| RF-75, RF-76, RF-77 | Calcular la lista desde el menú aprobado, para cuántas chicas es, y descontar lo que hay en la despensa. Después se crea la lista. | `/compras/generar` («Desde el menú») | `POST /api/listas-compra/generar`, `/calculo` |
| RF-81, RF-87, RF-88, RF-89 | Rendir la compra: marcar cada producto como comprado o no encontrado, anotar su precio, ver lo recibido, lo gastado y el vuelto. La administración aprueba u observa. | `/compras/rendicion/:id` (también desde «Rendir la compra» en Compras de la semana) | `/api/rendiciones-compra`, `/api/items-lista` |
| RF-89, RF-90, RF-152 | Lista de rendiciones por revisar, con diferencia, sin rendir y el historial de las aprobadas. | `/compras/rendiciones` | `/api/rendiciones-compra` |
| RF-123, RF-124 | Corregir un gasto: queda escrito qué cambió y por qué. Autorizar un gasto sin boleta. Anular un gasto: no se borra y deja de sumar. | `/gastos/detalle/:id` (toca un gasto en «Todos los gastos») | `/api/gastos`, `/api/historial-gastos` |
| RF-126, RF-130 | Filtrar los gastos por responsable y ver solo los que están por revisar: boleta sin confirmar, o sin boleta ni justificación autorizada. | `/gastos/todos` | `/api/gastos`, `/api/comprobantes` |
| RF-131, RF-132 | Revisar el reporte del mes: ver los gastos pendientes, aprobarlo u observarlo, ver quién lo revisó y compararlo con el mes anterior. | `/gastos/reporte/:id` (toca un reporte en Gastos y reportes) | `/api/aprobaciones-reporte`, `/api/reportes-mensuales` |
| RF-142, RF-145, RF-146, RF-147, RF-149, RF-151 | Pantalla «Consultas»: entregas atrasadas, zonas con más rechazos, tareas de cada chica (marca a las que tienen más o menos que el promedio), lo que más se consume, gastos por mes con la variación, e ingresos y egresos. | `/consultas` (menú de administración y «Más») | `/api/reportes/*` |
| RF-114, RF-120 | Buscar avisos por fechas y por quién los publicó, incluidos los retirados, y ver si alguien los editó o retiró. | `/avisos/buscar` | `/api/avisos/buscar`, `/api/historial-avisos` |
| RF-08 | Filtro por rol en Usuarias. | `/chicas/listar` | — |
| RF-106 | La chica toca «Ya la saqué» en su turno de basura y avisa a la administración. La administración lo marca como «Cumplido» en Turnos de la casa (el backend solo deja que la administración cambie un turno). | `/limpieza/mis-turnos` y `/turnos/casa` | `/api/notificaciones`, `PUT /api/turnos` |

## Lo que ya estaba completo

- **EP-01:** login, cierre de sesión, nueva usuaria, ficha, editar, dar de baja y reactivar, perfil y nombres de usuario sin duplicar.
- **EP-02:** roles en la ficha, una sola delegada activa por periodo, fechas e historial de periodos, terminar un periodo antes con su motivo y permisos que cambian solos.
- **EP-03:** zonas, puntos de revisión y compatibilidad. La rotación del día 25 y los grupos del día 24 se generan solos, Cocina va sola y se tiene en cuenta el esfuerzo de cada zona. Se pueden consultar los turnos por mes, zona y chica, y la Agrupación del mes.
- **EP-04:** entregar con foto, revisar punto por punto, corregir y pedir nueva revisión, plazos, aceptación automática y «Revisar el caso» cuando la chica y la revisora no se ponen de acuerdo.
- **EP-05:** modificar platos, aprobar, no publicar sin aprobación, menú de la semana, historial y aviso al publicar.
- **EP-06:** platos, recetas e ingredientes.
- **EP-07:** agregar y quitar productos de la lista, consultar listas, dinero recibido, total, vuelto y boletas.
- **EP-08:** productos, movimientos, reposición, conteo mensual y stock estimado frente al verificado.
- **EP-09:** turnos semanales automáticos, rotación, exclusión de las egresadas, Turnos de la casa, cambios de turno y recordatorios.
- **EP-10:** publicar, editar y retirar avisos, «Entendido» (lectura) y notificaciones.
- **EP-12:** ingreso, inducción, participación por actividad, egreso con fecha futura y desactivación automática.

## Cómo se probó

- Las dos compilaciones (desarrollo y producción) pasan. Solo queda un aviso NG8102 que ya estaba antes, en `listacomprasemanacomponent.html`.
- **Con el backend real (22-12-2026, como administración):**
  - ✅ Sorteo de delegada: muestra las 5 elegibles, el sorteo guarda la propuesta y «Anular sorteo» la borra. Al probarlo salió un error de pantalla en modo desarrollo (NG0100); se corrigió y ya no aparece.
  - ✅ Armar la semana sola: armó la semana del 4 al 10 de enero con 6 platos variados y la dejó en borrador.
  - ✅ Lista desde el menú: muestra bien el aviso de que no hay menú aprobado. El backend rechaza el cálculo de un borrador, como debe.
  - ✅ Consultas, Buscar avisos, Todos los gastos, Rendiciones y Turnos de la casa cargan con los datos reales sin errores.
  - **Con datos de prueba creados en la base local:**
    - ✅ Menú del 4 de enero enviado y aprobado con «Solo aprobar», sin publicarlo a las chicas.
    - ✅ Lista desde el menú: calcula 36 productos y cambia según el número de chicas. Se corrigió que ese número saliera vacío: ahora usa `/api/users/activas`, igual que el backend. La lista 4 se creó con todos los productos.
    - ✅ Rendición de la lista 4: con S/ 100 recibidos y una boleta de S/ 85.50, guarda los productos (comprado / no encontrado, con precio) y calcula los S/ 14.50 que deben volver. No deja aprobar mientras haya una boleta sin confirmar, y después la aprueba y aparece en el historial.
    - ✅ Gastos: registrar, corregir con motivo (el historial guarda qué cambió), autorizar sin boleta y anular.
    - ✅ Reporte de diciembre: generar, observar, autorizar el gasto pendiente y aprobar; luego queda listo para descargar.
    - ⏳ Sin probar: «Ya la saqué» y «Cumplido», porque son pantallas de residente.
  - **Errores encontrados y corregidos:**
    - `/api/users` no trae los roles. Avisos, Panel de usuarias, Reportar despensa, Armar menú, Mi limpieza y Buscar avisos ahora los cruzan con `/api/roles` (`conRoles` en `usuarias-util.ts`). Antes, por ejemplo, el panel de avisos no encontraba a ninguna chica.
    - Al pasar de un gasto a otro, Angular reutilizaba la pantalla y «Anular» actuaba sobre el gasto anterior. Ahora Detalle del gasto, Reporte y Rendición se recargan cada vez que cambia el id de la ruta.
    - No había cómo generar el reporte del mes. Se agregó «Generar reporte de…» en Gastos y reportes.
    - El total del reporte se guarda al generarlo. Si después cambian los gastos, el reporte avisa y ofrece «Actualizar total», y no deja aprobar hasta actualizarlo.
    - No había cómo confirmar una boleta sin vuelto. Se agregó «Confirmar boleta» en el panel de Facturas.
    - Textos: «la boleta / las N boletas», «el gasto pendiente» y el título «Reporte de diciembre». La hora de revisión de la rendición ahora se guarda en hora de Lima.
  - ✅ Rendición, Detalle del gasto y Reporte pasaron a signals, como el Sorteo. Se volvieron a probar guardando (marcar un producto con precio; observar el reporte, corregir el gasto y volver a aprobar) y ya no aparecen avisos NG0100. El menú lateral y el Panel también pasaron a signals: ya no queda ningún aviso NG0100 al recorrer 10 pantallas.
  - ✅ Los gastos anulados ya no suman en el Panel («gastado en diciembre») ni en el total y el gráfico de Gastos y reportes. Antes el Panel mostraba S/ 151 cuando solo había S/ 58 activos.
- **Delegada (María del Milagro), con datos reales.** Se le pasó el cargo desde la administración: a Eva se le quitó el rol y se terminó antes su periodo (21/12/2026), y el periodo de María del Milagro (22/12/2026 al 31/01/2027) se activó con la automatización diaria.
  - ✅ Las 14 pantallas de administración (Consultas, Configuración, Aprobar menú, Gastos, Sorteo, Delegadas, Usuarias, etc.) la sacan aunque escriba la dirección. Sus 20 pantallas cargan.
  - ✅ Armar menú: armó sola la semana del 11 de enero, eligió a mano el plato del domingo y la envió a aprobación (menú 7, PROPUESTO); a la administración le llegó el aviso.
  - ✅ Compras: creó una lista de mercado, le agregó productos, subió una boleta (B001-0002, S/ 42.50, vuelto S/ 7.50) y marcó lo comprado con precio en la rendición.
  - ✅ Avisos: publicó, editó (con historial y aviso a las chicas) y retiró avisos. Buscar avisos funciona.
  - ✅ Despensa: reportó el aceite «por agotarse», lo vio en «Reportes de la casa», registró el ingreso de 5 L desde el reporte y este quedó RESUELTO.
  - ✅ Cambios de turno: registró que dayis no puede sacar la basura del 27/12 y que la reemplaza Eva, y lo aprobó. Pasar el turno a Eva lo hace la administración (el backend solo le permite a ella cambiar turnos).
  - ✅ Platos y recetas: creó «Sopa de verduras (prueba)» con dos ingredientes (versión 1).
  - Lo que se encontró y se corrigió:
    - La rendición la registra solo la administración (el backend responde 403 a la delegada). Ahora la delegada ve «Avisar que está lista», que le manda una notificación a la administración, y la administración ve «Registrar rendición».
    - No había pantalla para anotar el dinero que la administración entrega para una compra. Se agregó «Dinero entregado» en la rendición (solo administración).
    - Lista desde el menú: si la lista semanal de ese domingo ya existe, ahora lo avisa antes, desactiva «Crear la lista» y ofrece «Abrir la lista». Antes salía el error del backend con «/api/items-lista».
    - Al publicar un aviso no le llegaba notificación a nadie (el backend solo avisa cuando se edita). Ahora la app avisa a las demás residentes.
    - «Retirar» un aviso se guardaba como modificación. Ahora usa el retiro del backend y queda «RETIRO» en el historial.
    - Buscar avisos: la casilla «Incluir retirados» solo la ve la administración, porque el backend solo a ella le devuelve los retirados.
    - Textos «(s)»: «Falta 1 almuerzo», «2 ingredientes», «1 cambio de turno», «1 resultado», etc.
    - Lista desde el menú pasó a signals (tenía un NG0100 al cargar).
  - ✅ Recorrido de 21 pantallas como delegada después de recargar: sin errores en la consola.
  - ✅ Probado después con la administración (Rocío):
    - «Dinero entregado»: anotó S/ 50 para María del Milagro y la rendición calculó que debía volver S/ 7.50.
    - «Registrar rendición» de la lista 5 con S/ 7.50 devueltos; confirmó la boleta en Facturas («Recibí el vuelto») y aprobó la rendición. «Dinero entregado» se oculta una vez aprobada.
    - Aprobó el menú del 11 de enero con «Aprobar y publicar»: quedó PUBLICADO y les llegó el aviso a las 7 residentes.
    - «Pasar turno»: la basura del 27/12 pasó de dayis a Eva.
- **Residente (dayis), con datos reales.**
  - ✅ 21 de 22 pantallas de delegada y administración la sacan aunque escriba la dirección. «Revisar entrega» sí abre, como debe: según el mockup, cada residente revisa la limpieza de una compañera. Sus 12 pantallas cargan.
  - ✅ Avisos: «Entendido» en el aviso de la reunión («Sin leer» pasó de 1 a 0). Le llegan las notificaciones del menú publicado y del cambio de turno.
  - ✅ «¿Algo no está bien?» → «No puedo cumplir mi turno»: el pedido le llega a la delegada María del Milagro.
  - ✅ Subió una boleta de compra suelta (B002-0105, S/ 12.80), que queda «por confirmar»; reportó el azúcar como agotado.
  - ✅ Menú de la semana: el del 4 de enero está aprobado pero aún no se ve (se publica 2 días antes) y el del 11 de enero se ve con sus platos.
  - ✅ Mi perfil: la preferencia «Recibir correos» se guarda (se probó apagarla, recargar y volver a prenderla).
  - ✅ Yady responde con datos de la app: quién cocina hoy, qué falta comprar y cómo limpiar el baño.
  - ✅ Mi limpieza y Mis turnos: su entrega de diciembre ya estaba aceptada; la basura del 27/12 ya no le aparece porque pasó a Eva.
  - Lo que se encontró y se corrigió:
    - «Tu semana» (Inicio) ponía la reunión el día en que se publicó el aviso. Ahora la pone el día de la reunión, que se lee de la primera línea del mensaje.
    - «María Del Milagro» en «¿Algo no está bien?»: se quitó la mayúscula forzada.
    - «¿De qué compra?» al subir una boleta mostraba «SEMANAL · 2027-01-03». Ahora dice «Compra semanal · 3 ene.».
    - En Compras de la semana, un producto ya comprado ya no muestra «Se acabó».
  - ✅ Recorrido de 12 pantallas como residente después de recargar: sin errores en la consola.
- **Administración: repaso de las pantallas que antes solo se abrieron.**
  - ✅ Panel: chicas, gasto del mes, pedidos y «la delegada atiende 1 pedido» cuadran con los datos.
  - ✅ Usuarias: filtro por rol (Delegada → María del Milagro), búsqueda, «Necesitan algo» (dayis, inducción pendiente) y «De baja».
  - ✅ Ficha → Inducción: se registraron 2 de las 4 actividades de dayis. Ficha → Restricción: se registró una de prueba, se vinculó a «Atún» en «No apto para» y Armar menú marcó el encebollado del lunes 11 como PENDIENTE; después se quitó el vínculo y la restricción quedó inactiva.
  - ✅ Consultas: tareas por chica, gastos por mes e ingresos/egresos con los datos reales; los rangos de fechas cambian.
  - ✅ Turnos de la casa: «Cumplido» en la basura de Eva del 13/12.
  - ✅ Todos los gastos: filtros por mes y «Por revisar». (No se descargó el Excel en esta prueba.)
  - Lo que se encontró y se corrigió:
    - «Limpiezas al día» daba 100 % en el Panel y 29 % en Limpieza. Ahora las dos usan la misma regla: al día si la entrega fue aceptada, o si aún no vence el plazo y no fue rechazada.
    - Cocina y compras: «debería volver» restaba todo lo gastado de todo lo entregado (incluía la compra suelta de dayis y vueltos ya devueltos). Ahora suma solo el vuelto que falta registrar y dice «vuelto al día» cuando no falta nada.
    - Todos los gastos contaba los anulados («S/ 58 en 4 gastos»). Ahora dice «en 1 gasto (3 anulados)».
    - Los botones de eliminar de Turnos, Zonas, Grupos, Platos, Menús, Productos y Conteos decían «Sí, eliminar» en la lista y «Sí, sí, eliminar» al confirmar. Ahora dicen «Eliminar» y «Sí, eliminar».
    - «Registrar» inducción desde la ficha abre el formulario con la usuaria ya elegida.
  - ✅ Recorrido de 16 pantallas de administración después de recargar: sin errores en la consola.
  - Datos de prueba que quedan en la base local: menú del 4 de enero (aprobado) y menú 7 del 11 de enero (publicado), lista 4 con su entrega de dinero, boleta PRUEBA-0001 y rendición aprobada, lista 5 de mercado con S/ 50 entregados, boleta B001-0002 confirmada y rendición aprobada, categoría «Servicios (prueba)», gastos 1 a 4 (el 3 activo), el reporte de diciembre aprobado, avisos 6 a 8 (7 y 8 retirados), el ingreso de 5 L de aceite, el cambio de turno del 27/12 (la basura ya es de Eva) el plato «Sopa de verduras (prueba)», la boleta B002-0105 de dayis (por confirmar), el reporte de azúcar agotado el pedido de dayis a la delegada, 2 actividades de inducción de dayis, su restricción de prueba inactiva y la basura de Eva del 13/12 cumplida.

## Requisitos no funcionales (capítulo 8, RNF-01 a RNF-55)

Revisión del 22-12-2026 en local (front en `localhost:4200`, backend en `localhost:8087`). Lo que depende del servidor donde se publique se marca como «en el despliegue».

### Rendimiento (RNF-01 a RNF-05)
- ✅ RNF-01/02: 10 consultas habituales, 5 veces cada una: el 95 % responde en 0,04 s (máximo 0,06 s). El límite es 3 s.
- ✅ RNF-05: 20 sesiones a la vez, 120 pedidos: 0 errores; el 95 % en 0,11 s.
- ✅ RNF-03/04: el menú automático y las rotaciones se generan en menos de un segundo en las pruebas.
- ⏳ En el despliegue hay que repetir la medición: un servidor gratuito que «se duerme» tarda en despertar.

### Disponibilidad y respaldos (RNF-06 a RNF-09, RNF-37 a RNF-40)
- ⏳ Dependen del hosting y de la base de datos en la nube (respaldo diario, copia fuera del servidor y restauración). No se pueden probar en local.

### Seguridad y privacidad (RNF-10 a RNF-23)
- ✅ RNF-10: contraseñas con BCrypt.
- ✅ RNF-11: sin token, la API responde 401.
- ✅ RNF-12/13: cada rol tiene sus permisos en el backend. Por ejemplo, la delegada recibe 403 al registrar una rendición, aunque intente hacerlo directo por HTTP.
- ✅ RNF-14: Vercel y el hosting del backend usan HTTPS.
- ✅ RNF-16: las claves del backend van en variables de entorno y `secrets.properties` no se sube a Git. En el front solo hay claves públicas (Supabase publishable y Cloudinary sin firma).
- ✅ RNF-18: la sesión vence a las 5 horas.
- ✅ RNF-22: dar de baja no borra el historial.
- ✅ RNF-36: los errores devuelven un mensaje claro, sin detalles internos.
- ✅ Las cuentas que se registran solas nacen desactivadas hasta que la administración las aprueba.
- 🟡 RNF-17/23: hay historial de avisos, entregas y gastos, pero no un registro general de quién vio qué.
- 🟡 RNF-21: las fotos se ven solo con su enlace (un código imposible de adivinar), pero el enlace no pide iniciar sesión.

### Usabilidad y accesibilidad (RNF-24 a RNF-30)
- ✅ RNF-24: 77 pantallas revisadas a 320, 768 y 1366 px; nada se sale del borde. Se corrigió:
  - la barra de arriba, que no entraba en celulares de 320 px;
  - las tarjetas de números del Panel y del Inventario;
  - las rejillas de dos columnas;
  - las pestañas de Avisos;
  - la paginación y las filas de las tablas;
  - las filas de Inducción, Zonas, Mis turnos y Periodos de delegada.
- ✅ RNF-25/26/27: textos en español, campos obligatorios marcados y confirmación antes de borrar, anular o aprobar.
- ✅ RNF-28: se agregó un contorno morado que siempre muestra dónde está el foco al usar Tab. La tabla de productos ahora se elige con Enter, y Escape cierra la foto en grande y a Yady.
- ✅ RNF-29: se midió el contraste del texto en 30 pantallas. Se oscurecieron las etiquetas de las pestañas de abajo, los chips de colores («Al día», «Por acabarse», «Delegada», «Egresó»), los botones «Eliminar» y las notas en gris. Solo quedan en 4,2:1 los días de otro mes en el calendario de Mis turnos, que son decorativos.
- ⏳ RNF-30: falta la prueba con al menos 5 chicas.

### Integridad (RNF-31 a RNF-36)
- ✅ Hay llaves foráneas, se rechaza una segunda lista semanal para el mismo domingo y los montos usan BigDecimal.

### Mantenibilidad y compatibilidad (RNF-41 a RNF-55)
- ✅ RNF-41: el backend está organizado en controladores, servicios, repositorios y entidades.
- ✅ RNF-43: el código está en Git.
- ✅ RNF-44: la documentación de la API está en `/swagger-ui/index.html`.
- ✅ RNF-49: la API intercambia JSON.
- ✅ RNF-51 a RNF-54: se pueden agregar usuarias, platos, productos y zonas sin tocar el código.
- 🟡 RNF-45: hay 23 pruebas automáticas (tareas automáticas y grupos de limpieza) y todas pasan. Faltan pruebas de permisos y de cálculos.
- 🟡 RNF-46: la base se actualiza con `ddl-auto=update` más `scripts/migracion_backend.sql`; no se usa Flyway.
- ⏳ RNF-47/48: probado en Chromium, que es el motor de Chrome y Edge. Falta Firefox y un celular real Android/iOS.

## Otras pruebas (22-12-2026)
- ✅ **Descargas a Excel (CSV):** gastos del mes, Todos los gastos, reporte, facturas y periodos de delegada. Se abren con tildes. Al de gastos se le agregó la columna «Estado» para que se distingan los anulados, y el enlace de descarga ahora espera un momento antes de liberarse, como necesita Firefox.
- ✅ **Fotos reales:** se subió la foto de una boleta a Cloudinary (boleta 4, B003-0207, S/ 8,40, compra suelta), y se ve en el panel de facturas. También se subió una foto de prueba a Supabase (`evidencias/pruebas/…`), donde se guardan las fotos de limpieza.
- Arreglo: «Subir una boleta» elegía por defecto la lista con la fecha más nueva, aunque fuera de otra semana. Ahora elige la compra actual.
- ✅ **Tareas automáticas:** `@EnableScheduling` está activo y los horarios son: todos los días a las 00:05, la rotación mensual el día 25 a la 1:00, los grupos el día 24 a la 1:00 y los turnos de basura y compras los lunes a las 00:30. Todos usan la hora de Lima. Las 15 pruebas de automatizaciones y las 7 de grupos pasan.
  - ⚠️ En un hosting gratuito que se duerme, estas tareas no corren si el servidor está dormido a esa hora. Hay que mantenerlo despierto (por ejemplo, con un ping cada 10 minutos) o usar un plan que no se duerma.
