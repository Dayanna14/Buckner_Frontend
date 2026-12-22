# Mapa de estilos del mockup (Figma "Mockup simple · 3 roles")

Medidas tomadas del Figma (archivo `mOTHMBHy22fxI4xn1I942f`, página `104:75`).
Las variables CSS están en `src/styles.css`, dentro de `.pagina-clara`. Cada componente las usa en su propio `.css`.

## Tamaños de pantalla

| | Laptop (≥1024) | Tablet (640–1023) | Celular (<640) |
|---|---|---|---|
| Menú | lateral 250 px | barra arriba 84 px + pestañas abajo 87 px | barra arriba 104 px + pestañas abajo 87 px |
| Relleno del contenido | 30 / 36 / 40 / 36 | 22 / 32 / 120 / 32 | 22 / 18 / 120 / 18 |
| Espacio entre tarjetas | 22 | 20 | 16 |
| Columnas | 2 (tarjetas mitad y mitad) | 1 | 1 |
| Ancho | llena el espacio junto al menú (máx. 1400) | todo el ancho | todo el ancho |

## Colores (`--c-*`)

| Uso | Color |
|---|---|
| Fondo de la página | `#f6f2fb` |
| Texto principal | `#1d1f5a` |
| Texto gris (subtítulos, detalles) | `#5b5f86` |
| Morado (enlaces, «Ver todo») | `#6b52c7` |
| Morado suave (fondos de íconos, botón secundario) | `#efeafe` |
| Tarjeta | `#ffffff` |
| Fila dentro de tarjeta | `#faf8ff` |
| Borde suave | `#eae7f5` |
| Menú lateral | degradado `#1d1f5a → #2d1f44` |
| Tarjeta grande (heroe) | degradado `#3f3381 → #512f5c`, texto blanco |
| Botón principal | degradado `#91d2f4 → #cba2ea → #ed9e6f`, texto `#1d1f5a` |
| Botón Yady | degradado `#73b8f5 → #9e73eb → #f28c73`, texto blanco |
| Aviso naranja (cuenta regresiva) | `#ed9e6f` |

### Etiquetas (chips) y cajitas de ícono

| Tipo | Fondo | Texto |
|---|---|---|
| Naranja (urgente, días, limpieza por corregir, menú) | `#fff4ea` | `#d97833` |
| Morado (hoy, reunión, revisar) | `#efeafe` | `#6b52c7` |
| Verde (hecho, mes siguiente, limpieza aceptada) | `#e7f8f0` | `#2fb37f` |
| Gris (informativo, día, basura) | `#f1f0f6` | `#5b5f86` |
| Amarillo (nuevo, avisos) | `#fff6e0` | `#bf8c0d` |
| Rojo (retirar, error) | `#fff0ee` | `#d9534f` |

## Letras

| Elemento | Fuente | Tamaño | Color |
|---|---|---|---|
| Título de la página (h1) | Fraunces Bold | 30 (tablet 28, celular 26) | texto |
| Subtítulo de la página | Nunito Regular | 15 | gris |
| Título de tarjeta (h2) | Fraunces Bold | 18 | texto |
| Título del heroe | Fraunces Bold | 28 | blanco |
| Texto del heroe | Nunito SemiBold | 15 | `#e5e0fa` |
| Título de fila | Nunito ExtraBold | 16 (15 en listas largas) | texto |
| Detalle de fila | Nunito SemiBold | 13 (12.5 en menú) | gris |
| Etiqueta (chip) | Nunito Black, MAYÚSCULAS | 11 | según tipo |
| Chip del heroe (Entregada…) | Nunito ExtraBold | 12 | blanco |
| Enlace de tarjeta («Ver todos») | Nunito ExtraBold | 13 | morado |
| Botón | Nunito ExtraBold | 15 | texto |
| Fecha arriba a la derecha | Nunito ExtraBold | 14 | texto |
| Número grande (días, horas) | Fraunces Bold | 22 | blanco |
| Etiqueta del número | Nunito SemiBold | 11 | `#e5e0fa` |
| Etiqueta de día de la semana | Nunito ExtraBold | 10.5 | según tipo |
| Menú: logo «Red ✦ Beca» | Fraunces Bold | 26 | `#cba2ea` |
| Menú: rol (USUARIA) | Nunito Black | 11 | `#ed9e6f` |
| Menú: opción | Nunito Bold 16 (activa ExtraBold) | 16 | blanco |

## Formas

| Elemento | Radio | Relleno | Sombra |
|---|---|---|---|
| Tarjeta | 22 | 20 (heroe 24) | `0 8px 24px rgba(63,51,129,.08)` |
| Fila dentro de tarjeta | 14 | 12 / 14 (o 14 / 16) | ninguna |
| Cajita de ícono | 11 (36×36) | — | — |
| Etiqueta (chip) | 99 | 5 / 10 (pequeña 3 / 9) | — |
| Botón | 14 | 13 / 20, alto 46 | — |
| Campo de formulario | 14 | 14 / 16, fondo `#faf8ff`, borde `#eae7f5` | — |
| Día de «Tu semana» | 16 | 10 / 4 | — |
| Botón Yady | 99 | 8 / 20 / 8 / 8 | `0 10px 28px rgba(51,26,128,.30)` |

## Espacios

- Entre filas dentro de una tarjeta: 10–12.
- Entre el título de la tarjeta y su contenido: 14.
- Entre título y subtítulo de la página: 6.
- Entre etiquetas: 6.
