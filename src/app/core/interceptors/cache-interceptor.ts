import { HttpEvent, HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { Observable, finalize, shareReplay, tap } from 'rxjs';
import { environment } from '../../../environments/environment';

// Memoria corta de las consultas al backend, para que la app se sienta rápida:
// - Si dos partes de la pantalla piden lo mismo a la vez, sale un solo pedido.
// - Lo que se pidió hace menos de 1 minuto se reutiliza al cambiar de pantalla.
// - Los catálogos (platos, recetas, zonas…) casi no cambian: se reutilizan 10 minutos.
// - Cualquier cambio (guardar, editar, borrar, entregar, iniciar sesión) borra la memoria,
//   así nunca se muestra un dato viejo después de hacer algo.
const DURACION_MS = 60_000;
const DURACION_CATALOGO_MS = 600_000;
const CATALOGOS = ['platos', 'versiones-receta', 'ingredientes-plato', 'zonas', 'items-revision-zona', 'grupos-limpieza', 'grupos-limpieza-zonas', 'categorias-gasto'];

export function duracionDe(url: string): number {
  const recurso = /\/api\/([^/?]+)$/.exec(url)?.[1] ?? '';
  return CATALOGOS.includes(recurso) ? DURACION_CATALOGO_MS : DURACION_MS;
}

interface Guardado {
  hasta: number;
  respuesta$: Observable<HttpEvent<unknown>>;
}

const memoria = new Map<string, Guardado>();

export function borrarMemoriaConsultas(): void {
  memoria.clear();
}

export const cacheInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(environment.base)) {
    return next(req);
  }
  if (req.method !== 'GET') {
    borrarMemoriaConsultas();
    return next(req).pipe(finalize(() => borrarMemoriaConsultas()));
  }
  if (req.responseType !== 'json') {
    return next(req);
  }

  // La memoria es por sesión: otra cuenta no ve lo de la anterior
  const sesion = typeof sessionStorage !== 'undefined' ? sessionStorage.getItem('token') ?? '' : '';
  const clave = sesion.slice(-24) + ' ' + req.urlWithParams;
  const ahora = Date.now();
  const g = memoria.get(clave);
  if (g && g.hasta > ahora) {
    return g.respuesta$;
  }

  const respuesta$ = next(req).pipe(
    tap({
      next: (e) => {
        // Solo se guardan las respuestas correctas
        if (e instanceof HttpResponse && (e.status < 200 || e.status >= 300)) memoria.delete(clave);
      },
      error: () => memoria.delete(clave),
    }),
    shareReplay({ bufferSize: 1, refCount: false }),
  );
  memoria.set(clave, { hasta: ahora + duracionDe(req.urlWithParams), respuesta$ });
  return respuesta$;
};
